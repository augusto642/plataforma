import { INestApplication, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Request, Response, NextFunction } from 'express';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { KnowledgeFeedbackController } from './knowledge-feedback.controller';

describe('knowledge feedback', () => {
  it('stores only the category and voluntary rating', async () => {
    const create = jest.fn().mockResolvedValue({ id: 'random' });
    const deleteMany = jest.fn().mockResolvedValue({ count: 0 });
    const controller = new KnowledgeFeedbackController({ knowledgeFeedback: { create, deleteMany } } as never);
    await expect(controller.submit({ kind: 'search', helpful: true })).resolves.toEqual({ recorded: true });
    expect(create).toHaveBeenCalledWith({ data: { kind: 'search', helpful: true }, select: { id: true } });
    expect(deleteMany).toHaveBeenCalledWith({ where: { createdAt: { lt: expect.any(Date) } } });
  });

  describe('knowledge feedback HTTP contract', () => {
    let app: INestApplication;
    const create = jest.fn().mockResolvedValue({ id: 'random' });
    const deleteMany = jest.fn().mockResolvedValue({ count: 0 });
    const groupBy = jest.fn().mockResolvedValue([]);

    beforeAll(async () => {
      const module = await Test.createTestingModule({
        controllers: [KnowledgeFeedbackController],
        providers: [{ provide: PrismaService, useValue: { knowledgeFeedback: { create, deleteMany, groupBy } } }],
      }).overrideGuard(JwtAuthGuard).useValue({
        canActivate: (context: { switchToHttp: () => { getRequest: () => { user?: unknown } } }) => {
          if (!context.switchToHttp().getRequest().user) throw new UnauthorizedException();
          return true;
        },
      }).compile();
      app = module.createNestApplication();
      app.use((req: Request & { user?: { role: string } }, _res: Response, next: NextFunction) => {
        if (req.headers['x-test-role']) req.user = { role: String(req.headers['x-test-role']) };
        next();
      });
      app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
      await app.init();
    });
    afterAll(async () => { await app.close(); });

    it('requires authentication and rejects free text or invalid categories', async () => {
      await request(app.getHttpServer()).post('/knowledge/feedback').send({ kind: 'search', helpful: true }).expect(401);
      for (const body of [
        { kind: 'other', helpful: true },
        { kind: 'search', helpful: 'true' },
        { kind: 'search', helpful: true, query: 'personal text' },
      ]) await request(app.getHttpServer()).post('/knowledge/feedback').set('x-test-role', 'student').send(body).expect(400);
      expect(create).not.toHaveBeenCalled();
      await request(app.getHttpServer()).post('/knowledge/feedback').set('x-test-role', 'student')
        .send({ kind: 'search', helpful: true }).expect(201).expect('Cache-Control', 'no-store');
      await request(app.getHttpServer()).post('/knowledge/feedback').set('x-test-role', 'student')
        .send({ kind: 'job_recommendation', helpful: false }).expect(201);
      expect(create).toHaveBeenLastCalledWith({
        data: { kind: 'job_recommendation', helpful: false }, select: { id: true },
      });
    });

    it('restricts the aggregate summary to administrators', async () => {
      await request(app.getHttpServer()).get('/knowledge/feedback/summary').set('x-test-role', 'student').expect(403);
      await request(app.getHttpServer()).get('/knowledge/feedback/summary').set('x-test-role', 'admin')
        .expect(200).expect('Cache-Control', 'no-store');
      expect(groupBy).toHaveBeenCalledTimes(1);
    });
  });

  it('summarizes the last 30 days without exposing individual records', async () => {
    const groupBy = jest.fn().mockResolvedValue([
      { kind: 'search', helpful: true, _count: { _all: 3 } },
      { kind: 'recommendation', helpful: false, _count: { _all: 1 } },
    ]);
    const controller = new KnowledgeFeedbackController({ knowledgeFeedback: { groupBy } } as never);
    expect(await controller.summary()).toEqual({
      windowDays: 30,
      categories: [
        { kind: 'search', helpful: 3, notHelpful: 0 },
        { kind: 'recommendation', helpful: 0, notHelpful: 1 },
        { kind: 'job_recommendation', helpful: 0, notHelpful: 0 },
      ],
    });
    expect(groupBy).toHaveBeenCalledWith(expect.objectContaining({ where: { createdAt: { gte: expect.any(Date) } } }));
  });
});
