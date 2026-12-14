import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import type { Request, Response, NextFunction } from 'express';
import request from 'supertest';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { CertificatesController } from '../courses/certificates.controller';
import { CertificateService } from '../courses/certificate.service';
import { OrganizationsController } from '../organizations/organizations.controller';
import { OrganizationsService } from '../organizations/organizations.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminListQueryDto } from '../common/dto/admin-list-query.dto';

describe('Dashboard administrativo: autorização e contratos HTTP', () => {
  let app: INestApplication;
  const certificateList = jest.fn();
  const organizationList = jest.fn();
  const contactsList = jest.fn();

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [AdminController, CertificatesController, OrganizationsController],
      providers: [
        { provide: AdminService, useValue: { listContactMessages: contactsList } },
        { provide: CertificateService, useValue: { listAdmin: certificateList } },
        { provide: OrganizationsService, useValue: { listAdmin: organizationList } },
      ],
    }).overrideGuard(JwtAuthGuard).useValue({ canActivate: () => true }).compile();
    app = module.createNestApplication();
    app.use((req: Request & { user?: { role: string } }, _res: Response, next: NextFunction) => {
      req.user = { role: String(req.headers['x-test-role'] ?? 'student') };
      next();
    });
    app.useGlobalGuards(new RolesGuard(new Reflector()));
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
  });
  afterAll(async () => { await app.close(); });
  beforeEach(() => {
    jest.clearAllMocks();
    for (const mock of [certificateList, organizationList, contactsList]) {
      mock.mockResolvedValue({ data: [], pagination: { page: 1, total: 0, totalPages: 0, limit: 25 } });
    }
  });

  it.each(['/certificates/admin', '/organizations/admin', '/admin/contact-messages'])('nega %s a alunos e instrutores', async (path) => {
    await request(app.getHttpServer()).get(path).expect(403);
    await request(app.getHttpServer()).get(path).set('x-test-role', 'instructor').expect(403);
    expect(certificateList).not.toHaveBeenCalled();
    expect(organizationList).not.toHaveBeenCalled();
    expect(contactsList).not.toHaveBeenCalled();
  });

  it.each(['/certificates/admin', '/organizations/admin', '/admin/contact-messages'])('valida paginação em %s', async (path) => {
    for (const query of ['page=0', 'page=abc', 'limit=101', 'page=1.5', 'search=' + 'x'.repeat(201)]) {
      await request(app.getHttpServer()).get(`${path}?${query}`).set('x-test-role', 'admin').expect(400);
    }
    await request(app.getHttpServer()).get(`${path}?page=2&limit=10&search=Base`).set('x-test-role', 'admin')
      .expect(200).expect('Cache-Control', 'no-store');
    expect([certificateList, organizationList, contactsList].some((mock) => mock.mock.calls.some(([query]) => query.page === 2 && query.limit === 10 && query.search === 'Base'))).toBe(true);
  });
});

describe('Listagens administrativas paginadas', () => {
  it('pagina certificados sem selecionar dados de autenticação', async () => {
    const prisma = { certificate: { findMany: jest.fn().mockResolvedValue([{ id: 'cert' }]), count: jest.fn().mockResolvedValue(26) } };
    const service = new CertificateService(prisma as never);
    const result = await service.listAdmin({ page: 2, limit: 25, search: ' Python ' });
    expect(result.pagination).toEqual({ page: 2, limit: 25, total: 26, totalPages: 2 });
    expect(prisma.certificate.findMany).toHaveBeenCalledWith(expect.objectContaining({
      skip: 25, take: 25, select: expect.objectContaining({ user: { select: { id: true, name: true } } }),
      where: expect.objectContaining({ OR: expect.arrayContaining([{ title: { contains: 'Python', mode: 'insensitive' } }]) }),
    }));
  });

  it('lista organizações globais com ocupação sem exigir filiação do administrador', async () => {
    const prisma = { organization: { findMany: jest.fn().mockResolvedValue([]), count: jest.fn().mockResolvedValue(0) } };
    const service = new OrganizationsService(prisma as never);
    expect(await service.listAdmin(new AdminListQueryDto())).toMatchObject({ data: [], pagination: { total: 0 } });
    expect(prisma.organization.findMany).toHaveBeenCalledWith(expect.objectContaining({
      take: 25, skip: 0, select: expect.objectContaining({ _count: { select: { members: true } } }),
    }));
  });
});
