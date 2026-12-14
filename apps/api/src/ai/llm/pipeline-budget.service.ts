import { HttpException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PipelineBudgetService {
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) {}

  private cap(): number {
    const raw = String(this.config.get('PIPELINE_LLM_DAILY_CAP') ?? '200');
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw))) {
      throw new ServiceUnavailableException('PIPELINE_LLM_DAILY_CAP deve ser um inteiro não negativo');
    }
    return Number(raw);
  }

  private today(): Date {
    return new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
  }

  async status() {
    const day = this.today();
    const cap = this.cap();
    const row = await this.prisma.pipelineDailyBudget.findUnique({ where: { day } });
    const used = row?.used ?? 0;
    return { date: day.toISOString().slice(0, 10), cap, used, remaining: Math.max(0, cap - used), store: 'postgresql' };
  }

  async reserve(purpose: string, provider: string, model: string): Promise<string> {
    const cap = this.cap();
    const day = this.today();
    if (cap === 0) throw new HttpException('orçamento do pipeline esgotado', 429);
    return this.prisma.$transaction(async (tx) => {
      const reserved = await tx.$queryRaw<Array<{ used: number }>>`
        INSERT INTO "pipeline_daily_budgets" ("day", "used") VALUES (${day}::date, 1)
        ON CONFLICT ("day") DO UPDATE SET "used" = "pipeline_daily_budgets"."used" + 1
        WHERE "pipeline_daily_budgets"."used" < ${cap}
        RETURNING "used"
      `;
      if (!reserved.length) throw new HttpException('orçamento do pipeline esgotado', 429);
      const reservation = await tx.pipelineCallReservation.create({ data: { day, purpose, provider, model } });
      return reservation.id;
    });
  }

  async finish(id: string, outcome: 'success' | 'error' | 'cancelled'): Promise<void> {
    await this.prisma.pipelineCallReservation.update({ where: { id }, data: { outcome, finishedAt: new Date() } });
  }
}
