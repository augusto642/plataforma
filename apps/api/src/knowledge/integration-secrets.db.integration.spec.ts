import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { IntegrationSecretsService } from './integration-secrets.service';

const integration = process.env.KNOWLEDGE_DB_INTEGRATION === '1' ? describe : describe.skip;

integration('cofre de integrações no PostgreSQL isolado', () => {
  it('grava cifrado e audita na mesma transação', async () => {
    const url = new URL(process.env.DATABASE_URL!);
    if (!['localhost', '127.0.0.1'].includes(url.hostname) || !/local|test/.test(url.pathname)) {
      throw new Error('integração exige banco local/teste isolado');
    }
    const previous = process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY;
    process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY = 'ab'.repeat(32);
    const prisma = new PrismaService();
    try {
      await prisma.$connect();
      const rollback = new Error('descartar fixture');
      await expect(prisma.$transaction(async (tx) => {
        await tx.$executeRaw`CREATE TEMP TABLE knowledge_integration_secrets (name text PRIMARY KEY, ciphertext text NOT NULL, updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP) ON COMMIT DROP`;
        await tx.$executeRaw`CREATE TABLE public.admin_audit_events (id uuid PRIMARY KEY, admin_id uuid NOT NULL, action varchar(64) NOT NULL, target_type varchar(32) NOT NULL, target_id uuid NOT NULL, previous_value varchar(32), new_value varchar(32), changed_fields text[] NOT NULL DEFAULT ARRAY[]::text[], created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP)`;
        const service = new IntegrationSecretsService({
          $queryRaw: tx.$queryRaw.bind(tx),
          $transaction: (fn: (value: typeof tx) => Promise<unknown>) => fn(tx),
        } as unknown as PrismaService);
        await service.save('YOUTUBE_API_KEY', 'private-integration-test', randomUUID());
        const rows = await tx.$queryRaw<Array<{ ciphertext: string }>>`SELECT ciphertext FROM knowledge_integration_secrets`;
        expect(rows[0].ciphertext).not.toContain('private-integration-test');
        expect(await service.get('YOUTUBE_API_KEY')).toBe('private-integration-test');
        const audit = await tx.$queryRaw<Array<{ action: string; changed_fields: string[] }>>`SELECT action, changed_fields FROM admin_audit_events`;
        expect(audit).toEqual([{ action: 'knowledge.integration.secret.updated', changed_fields: ['YOUTUBE_API_KEY'] }]);
        expect(await service.remove('YOUTUBE_API_KEY', randomUUID())).toBe(true);
        expect(await service.remove('YOUTUBE_API_KEY', randomUUID())).toBe(false);
        throw rollback;
      })).rejects.toBe(rollback);
    } finally {
      await prisma.$disconnect();
      if (previous === undefined) delete process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY;
      else process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY = previous;
    }
  });
});
