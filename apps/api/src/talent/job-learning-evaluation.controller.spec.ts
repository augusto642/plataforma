import { INestApplication, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { JobLearningEvaluationController } from './job-learning-evaluation.controller';
import { JobLearningEvaluationService } from './job-learning-evaluation.service';

describe('contrato de avaliação por vaga', () => {
  let app: INestApplication;
  const service = { submit: jest.fn().mockResolvedValue({ recorded: true }), coverage: jest.fn().mockResolvedValue({}), feedbackSummary: jest.fn().mockResolvedValue({}) };
  const job = '10000000-0000-4000-8000-000000000001';
  const activity = '30000000-0000-4000-8000-000000000001';

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [JobLearningEvaluationController],
      providers: [{ provide: JobLearningEvaluationService, useValue: service }],
    }).overrideGuard(JwtAuthGuard).useValue({
      canActivate: (context: { switchToHttp: () => { getRequest: () => { user?: unknown } } }) => {
        if (!context.switchToHttp().getRequest().user) throw new UnauthorizedException();
        return true;
      },
    }).compile();
    app = module.createNestApplication();
    app.use((req: Request & { user?: { role: string; sub: string } }, _res: Response, next: NextFunction) => {
      if (req.headers['x-test-role']) req.user = { role: String(req.headers['x-test-role']), sub: 'user' };
      next();
    });
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
  });
  afterAll(async () => { await app.close(); });

  it('exige autenticação e aceita apenas resposta e referências válidas', async () => {
    const path = `/talent/job-learning/${job}/feedback`;
    await request(app.getHttpServer()).post(path).send({ skill: 'git', activityId: activity, helpful: true }).expect(401);
    await request(app.getHttpServer()).post(path).set('x-test-role', 'student')
      .send({ skill: 'git', activityId: activity, helpful: true, comment: 'texto' }).expect(400);
    await request(app.getHttpServer()).post(path).set('x-test-role', 'student')
      .send({ skill: 'git', activityId: activity, helpful: true }).expect(201).expect('Cache-Control', 'no-store');
    expect(service.submit).toHaveBeenCalledWith('user', job, 'git', activity, true);
  });

  it.each(['/talent/job-learning/coverage', '/talent/job-learning/feedback/summary'])(
    'restringe %s ao administrador', async (path) => {
      await request(app.getHttpServer()).get(path).set('x-test-role', 'student').expect(403);
      await request(app.getHttpServer()).get(path).set('x-test-role', 'admin').expect(200).expect('Cache-Control', 'no-store');
    },
  );
});
