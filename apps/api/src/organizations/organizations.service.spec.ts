import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { OrganizationsService } from './organizations.service';

describe('Gestão administrativa de organizações', () => {
  const admin = { userId: 'admin-1', role: 'admin' };
  const prisma = {
    $transaction: jest.fn(),
    $queryRaw: jest.fn(),
    organization: { findUnique: jest.fn(), update: jest.fn(), create: jest.fn() },
    user: { findUnique: jest.fn() },
    orgMember: { findUnique: jest.fn(), count: jest.fn(), create: jest.fn(), delete: jest.fn() },
    adminAuditEvent: { create: jest.fn() },
  };
  const service = new OrganizationsService(prisma as never);
  beforeEach(() => {
    jest.resetAllMocks();
    prisma.$transaction.mockImplementation((fn) => fn(prisma));
    prisma.organization.findUnique.mockResolvedValue({ id: 'org-1', name: 'Equipe', seats: 1 });
    prisma.organization.update.mockResolvedValue({ id: 'org-1' });
    prisma.orgMember.count.mockResolvedValue(1);
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
  });

  it('não permite reduzir licenças abaixo da ocupação', async () => {
    await expect(service.update(admin, 'org-1', { name: 'Equipe', seats: 0 })).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.organization.update).not.toHaveBeenCalled();
    expect(prisma.$queryRaw).toHaveBeenCalled();
  });

  it('não permite mais membros que licenças e bloqueia a mesma organização antes de contar', async () => {
    await expect(service.addMember(admin, 'org-1', { email: 'pessoa@example.test' })).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.orgMember.create).not.toHaveBeenCalled();
    expect(prisma.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(prisma.orgMember.count.mock.invocationCallOrder[0]);
  });

  it('registra alteração e auditoria na mesma transação e propaga falha de auditoria', async () => {
    await service.update(admin, 'org-1', { name: 'Equipe nova', seats: 2 });
    expect(prisma.adminAuditEvent.create).toHaveBeenCalledWith({ data: {
      adminId: admin.userId, action: 'organization.updated', targetType: 'organization', targetId: 'org-1', changedFields: ['name', 'seats'],
    } });
    prisma.adminAuditEvent.create.mockRejectedValue(new Error('audit unavailable'));
    await expect(service.update(admin, 'org-1', { name: 'Equipe nova', seats: 2 })).rejects.toThrow('audit unavailable');
  });

  it('recusa operador sem papel administrativo e nomes em branco', async () => {
    await expect(service.update({ userId: 'student', role: 'student' }, 'org-1', { name: 'Equipe', seats: 1 })).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.create(admin, { name: '  ', seats: 1 })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
