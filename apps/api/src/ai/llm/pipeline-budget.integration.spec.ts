import { ConfigService } from '@nestjs/config';
import { HttpException } from '@nestjs/common';
import { randomInt } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { PipelineBudgetService } from './pipeline-budget.service';

const integration = process.env.KNOWLEDGE_DB_INTEGRATION === '1' ? describe : describe.skip;

integration('orçamento do pipeline no PostgreSQL', () => {
  const day = new Date(Date.UTC(2100, 0, 1) + randomInt(0, 36500) * 86400000);
  let prisma: PrismaService;
  let ownsBudget = false;

  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL!);
    if (!['localhost', '127.0.0.1'].includes(url.hostname) || !/local|test/.test(url.pathname)) {
      throw new Error('integração exige banco local/teste isolado');
    }
    prisma = new PrismaService();
    await prisma.pipelineDailyBudget.create({ data: { day, used: 0 } });
    ownsBudget = true;
  });

  afterAll(async () => {
    if (!prisma) return;
    try {
      if (ownsBudget) {
        await prisma.pipelineCallReservation.deleteMany({ where: { day } });
        await prisma.pipelineDailyBudget.delete({ where: { day } });
      }
    } finally {
      await prisma.$disconnect();
    }
  });

  function budget(cap: string) {
    const service = new PipelineBudgetService(prisma, new ConfigService({ PIPELINE_LLM_DAILY_CAP: cap }));
    Object.defineProperty(service, 'today', { value: () => day });
    return service;
  }

  it('desfaz a reserva de orçamento quando o registro da chamada falha', async () => {
    const service = budget('3');
    await expect(service.reserve('x'.repeat(65), 'integration', 'no-network')).rejects.toThrow();
    expect(await service.status()).toMatchObject({ used: 0, remaining: 3 });
    expect(await prisma.pipelineCallReservation.count({ where: { day } })).toBe(0);
  });

  it('limita reservas concorrentes e preserva estado e resultado após reabrir o serviço', async () => {
    const service = budget('3');
    const calls = await Promise.allSettled(Array.from({ length: 12 }, () =>
      service.reserve('knowledge-pipeline', 'integration', 'no-network')));
    const accepted = calls.filter((call): call is PromiseFulfilledResult<string> => call.status === 'fulfilled');
    const rejected = calls.filter((call): call is PromiseRejectedResult => call.status === 'rejected');
    expect(accepted).toHaveLength(3);
    expect(rejected).toHaveLength(9);
    for (const call of rejected) {
      expect(call.reason).toBeInstanceOf(HttpException);
      expect(call.reason.getStatus()).toBe(429);
    }
    await service.finish(accepted[0].value, 'success');
    const reopenedPrisma = new PrismaService();
    try {
      const reopened = new PipelineBudgetService(reopenedPrisma, new ConfigService({ PIPELINE_LLM_DAILY_CAP: '3' }));
      Object.defineProperty(reopened, 'today', { value: () => day });
      expect(await reopened.status()).toMatchObject({ used: 3, remaining: 0 });
      await expect(reopened.reserve('knowledge-pipeline', 'integration', 'no-network'))
        .rejects.toMatchObject({ status: 429 });
      expect(await reopenedPrisma.pipelineCallReservation.count({ where: { day } })).toBe(3);
      expect(await reopenedPrisma.pipelineCallReservation.findUnique({ where: { id: accepted[0].value } }))
        .toMatchObject({ outcome: 'success', finishedAt: expect.any(Date) });
    } finally {
      await reopenedPrisma.$disconnect();
    }
  }, 30000);
});
