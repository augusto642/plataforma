import { Body, Controller, Get, Header, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { IsBoolean, IsIn } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

class KnowledgeFeedbackDto {
  @IsIn(['search', 'recommendation', 'job_recommendation'])
  kind!: 'search' | 'recommendation' | 'job_recommendation';

  @IsBoolean()
  helpful!: boolean;
}

@Controller('knowledge/feedback')
@UseGuards(JwtAuthGuard)
export class KnowledgeFeedbackController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  async submit(@Body() dto: KnowledgeFeedbackDto) {
    const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    await this.prisma.knowledgeFeedback.deleteMany({ where: { createdAt: { lt: cutoff } } });
    await this.prisma.knowledgeFeedback.create({
      data: { kind: dto.kind, helpful: dto.helpful },
      select: { id: true },
    });
    return { recorded: true };
  }

  @Get('summary')
  @UseGuards(RolesGuard)
  @Roles(Role.admin)
  @Header('Cache-Control', 'no-store')
  async summary() {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const groups = await this.prisma.knowledgeFeedback.groupBy({
      by: ['kind', 'helpful'], where: { createdAt: { gte: since } }, _count: { _all: true },
    });
    return {
      windowDays: 30,
      categories: (['search', 'recommendation', 'job_recommendation'] as const).map((kind) => ({
        kind,
        helpful: groups.find((group) => group.kind === kind && group.helpful)?._count._all ?? 0,
        notHelpful: groups.find((group) => group.kind === kind && !group.helpful)?._count._all ?? 0,
      })),
    };
  }
}
