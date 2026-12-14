import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AddOrgMemberDto, CreateOrganizationDto, UpdateOrganizationDto } from './dto/organizations.dto';
import { AdminListQueryDto } from '../common/dto/admin-list-query.dto';

/**
 * Fase 4 premium (desenho §5.2) — base técnica B2B, SÓ o enabler.
 * Sem prospecção comercial, sem SLA, sem ciclo de vendas, sem cobrança
 * B2B na v1 (licença concedida por admin da plataforma).
 *
 * Licenças: `seats` vs `count(members)` — convite bloqueado ao atingir
 * o teto (erro claro, sem overbooking silencioso).
 * Convite por e-mail na v1: resolve o usuário pelo e-mail e o adiciona
 * como membro; NÃO há disparo de e-mail (a plataforma não tem mailer
 * para isso) — por isso o membro pode sair sozinho (`leave`) e o
 * "aceite" formal por e-mail fica como trabalho futuro, sem ser fingido.
 * Dashboard de equipe: reuso — membros + contagem de matrículas e
 * XP/nível (nenhuma query nova de analytics na v1). Trilhas por cargo
 * são geradas pelo gerador dinâmico da frente KMS, não aqui.
 */

interface Actor {
  userId: string;
  role: string;
}

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  async listAdmin({ page, limit, search }: AdminListQueryDto) {
    const where: Prisma.OrganizationWhereInput = search?.trim()
      ? { name: { contains: search.trim(), mode: 'insensitive' } } : {};
    const [data, total] = await Promise.all([
      this.prisma.organization.findMany({
        where, skip: (page - 1) * limit, take: limit,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: { id: true, name: true, seats: true, companyId: true, _count: { select: { members: true } } },
      }),
      this.prisma.organization.count({ where }),
    ]);
    return { data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async create(actor: Actor, dto: CreateOrganizationDto) {
    if (actor.role !== Role.admin) {
      throw new ForbiddenException('Só admin da plataforma cria organizações');
    }
    if (dto.companyId) {
      const company = await this.prisma.company.findUnique({
        where: { id: dto.companyId },
        select: { id: true },
      });
      if (!company) throw new NotFoundException('Empresa não encontrada');
    }
    if (dto.name.trim().length < 2) throw new BadRequestException('Informe o nome da organização.');
    return this.prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: { name: dto.name.trim(), seats: dto.seats, companyId: dto.companyId ?? null },
      });
      await tx.adminAuditEvent.create({ data: {
        adminId: actor.userId, action: 'organization.created', targetType: 'organization',
        targetId: org.id, changedFields: ['name', 'seats'],
      } });
      return org;
    });
  }

  async update(actor: Actor, orgId: string, dto: UpdateOrganizationDto) {
    if (actor.role !== Role.admin) throw new ForbiddenException('Só admin da plataforma altera organizações');
    if (dto.name.trim().length < 2) throw new BadRequestException('Informe o nome da organização.');
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM organizations WHERE id = ${orgId}::uuid FOR UPDATE`;
      await this.getOrgOrThrow(orgId, tx);
      const used = await tx.orgMember.count({ where: { orgId } });
      if (dto.seats < used) throw new ConflictException(`Há ${used} membros. Remova membros antes de reduzir as licenças.`);
      const org = await tx.organization.update({ where: { id: orgId }, data: { name: dto.name.trim(), seats: dto.seats } });
      await tx.adminAuditEvent.create({ data: {
        adminId: actor.userId, action: 'organization.updated', targetType: 'organization',
        targetId: orgId, changedFields: ['name', 'seats'],
      } });
      return org;
    });
  }

  private async getOrgOrThrow(orgId: string, db: Pick<Prisma.TransactionClient, 'organization'> = this.prisma) {
    const org = await db.organization.findUnique({ where: { id: orgId } });
    if (!org) throw new NotFoundException('Organização não encontrada');
    return org;
  }

  private async assertCanManageMembers(actor: Actor, orgId: string, db: Pick<Prisma.TransactionClient, 'orgMember'> = this.prisma): Promise<void> {
    if (actor.role === Role.admin) return;
    const membership = await db.orgMember.findUnique({
      where: { orgId_userId: { orgId, userId: actor.userId } },
      select: { role: true },
    });
    if (!membership || membership.role !== 'admin') {
      throw new ForbiddenException('Só admin da organização gerencia membros');
    }
  }

  private async assertCanViewDashboard(actor: Actor, orgId: string): Promise<void> {
    if (actor.role === Role.admin) return;
    const membership = await this.prisma.orgMember.findUnique({
      where: { orgId_userId: { orgId, userId: actor.userId } },
      select: { role: true },
    });
    if (!membership || membership.role !== 'admin') {
      throw new ForbiddenException('Só admin da organização vê o dashboard de equipe');
    }
  }

  async listMyOrgs(userId: string) {
    const memberships = await this.prisma.orgMember.findMany({
      where: { userId },
      include: { org: { select: { id: true, name: true, seats: true } } },
    });
    return memberships.map((m) => ({ ...m.org, myRole: m.role }));
  }

  async listMembers(actor: Actor, orgId: string) {
    await this.getOrgOrThrow(orgId);
    await this.assertCanViewDashboard(actor, orgId);
    return this.listMembersInternal(orgId);
  }

  private async listMembersInternal(orgId: string) {
    const members = await this.prisma.orgMember.findMany({
      where: { orgId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            careerTier: true,
            xp: true,
            level: true,
            _count: { select: { enrollments: true } },
          },
        },
      },
      orderBy: { user: { name: 'asc' } },
    });
    // Dashboard de equipe: nome e progresso são dados de gestão da turma/
    // equipe; e-mail NÃO é exposto aqui (não é necessário para gerir).
    return members.map((m) => ({
      userId: m.user.id,
      name: m.user.name,
      role: m.role,
      careerTier: m.user.careerTier,
      xp: m.user.xp,
      level: m.user.level,
      enrollmentsCount: m.user._count.enrollments,
    }));
  }

  async addMember(actor: Actor, orgId: string, dto: AddOrgMemberDto) {
    if (dto.role === 'admin' && actor.role !== Role.admin) {
      throw new ForbiddenException('Só admin da plataforma promove a admin da organização');
    }
    if (!dto.userId && !dto.email) {
      throw new BadRequestException('Informe userId ou email');
    }
    return this.prisma.$transaction(async (tx) => {
      // O mesmo bloqueio protege novas adesões e reduções de licenças.
      await tx.$queryRaw`SELECT id FROM organizations WHERE id = ${orgId}::uuid FOR UPDATE`;
      const org = await this.getOrgOrThrow(orgId, tx);
      await this.assertCanManageMembers(actor, orgId, tx);
      const target = dto.userId
        ? await tx.user.findUnique({ where: { id: dto.userId }, select: { id: true } })
        : await tx.user.findUnique({ where: { email: dto.email?.trim().toLowerCase() }, select: { id: true } });
      if (!target) throw new NotFoundException('Usuário não encontrado para o convite');
      const existing = await tx.orgMember.findUnique({
        where: { orgId_userId: { orgId, userId: target.id } },
        select: { id: true },
      });
      if (existing) throw new ConflictException('Usuário já é membro da organização');
      const used = await tx.orgMember.count({ where: { orgId } });
      if (used >= org.seats) {
        throw new ConflictException(
          `Limite de licenças atingido (${used}/${org.seats}) — convite bloqueado`,
        );
      }
      const member = await tx.orgMember.create({
        data: { orgId, userId: target.id, role: dto.role ?? 'member' },
      });
      await tx.adminAuditEvent.create({ data: {
        adminId: actor.userId, action: 'organization.member.added', targetType: 'organization',
        targetId: orgId, changedFields: ['members'],
      } });
      return member;
    });
  }

  async removeMember(actor: Actor, orgId: string, targetUserId: string) {
    await this.getOrgOrThrow(orgId);
    await this.assertCanManageMembers(actor, orgId);
    const membership = await this.prisma.orgMember.findUnique({
      where: { orgId_userId: { orgId, userId: targetUserId } },
      select: { id: true },
    });
    if (!membership) throw new NotFoundException('Membro não encontrado');
    await this.prisma.$transaction(async (tx) => {
      await tx.orgMember.delete({ where: { id: membership.id } });
      await tx.adminAuditEvent.create({ data: {
        adminId: actor.userId, action: 'organization.member.removed', targetType: 'organization',
        targetId: orgId, changedFields: ['members'],
      } });
    });
  }

  async leave(userId: string, orgId: string) {
    await this.getOrgOrThrow(orgId);
    const membership = await this.prisma.orgMember.findUnique({
      where: { orgId_userId: { orgId, userId } },
      select: { id: true },
    });
    if (!membership) throw new NotFoundException('Você não é membro desta organização');
    await this.prisma.orgMember.delete({ where: { id: membership.id } });
  }

  async getDashboard(actor: Actor, orgId: string) {
    const org = await this.getOrgOrThrow(orgId);
    await this.assertCanViewDashboard(actor, orgId);
    const members = await this.listMembersInternal(orgId);
    return {
      organization: { id: org.id, name: org.name, seats: org.seats, companyId: org.companyId },
      seatsUsed: members.length,
      seatsAvailable: Math.max(0, org.seats - members.length),
      members,
    };
  }
}
