import { PrismaService } from '../prisma/prisma.service';
import { randomUUID } from 'node:crypto';
import { DbKnowledgeRepository } from './knowledge.service';
import { KmsService } from './kms.service';

const integration = process.env.KNOWLEDGE_DB_INTEGRATION === '1' ? describe : describe.skip;

integration('busca de conhecimento no PostgreSQL', () => {
  let prisma: PrismaService;

  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL!);
    if (!['localhost', '127.0.0.1'].includes(url.hostname) || !/local|test/.test(url.pathname)) {
      throw new Error('integração exige banco local/teste isolado');
    }
    prisma = new PrismaService();
    await prisma.$connect();
  });

  afterAll(async () => {
    if (prisma) await prisma.$disconnect();
  });

  it('classifica antes do limite e seleciona somente versões atuais aprovadas', async () => {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`CREATE TEMP TABLE knowledge_sources (id text PRIMARY KEY, name text NOT NULL) ON COMMIT DROP`;
      await tx.$executeRaw`CREATE TEMP TABLE knowledge_lessons (stable_id text, source_id text, title text, summary text, topics text[], prerequisites text[], difficulty text, review_status text) ON COMMIT DROP`;
      await tx.$executeRaw`CREATE TEMP TABLE knowledge_entries (id text, slug text, title text, topic_ids text[], status text, current_version int) ON COMMIT DROP`;
      await tx.$executeRaw`CREATE TEMP TABLE knowledge_entry_versions (entry_id text, version int, status text, summary text, key_examples text[], contributions jsonb, content_markdown text, linked_slugs text[] DEFAULT ARRAY[]::text[]) ON COMMIT DROP`;
      await tx.$executeRaw`INSERT INTO knowledge_sources VALUES ('s', 'Curso')`;
      await tx.$executeRaw`INSERT INTO knowledge_lessons VALUES
        ('a-low', 's', 'Baixa', 'baixa', ARRAY['x'], ARRAY[]::text[], 'beginner', 'approved'),
        ('b-tie', 's', 'Empate', 'empate', ARRAY['x'], ARRAY[]::text[], 'beginner', 'approved'),
        ('z-high', 's', 'Alta', 'alta', ARRAY['x', 'y'], ARRAY[]::text[], 'beginner', 'approved'),
        ('draft', 's', 'Rascunho', 'rascunho', ARRAY['x', 'y'], ARRAY[]::text[], 'beginner', 'draft')`;
      await tx.$executeRaw`INSERT INTO knowledge_entries VALUES
        ('low', 'a-low', 'Baixa', ARRAY['x'], 'active', 1),
        ('tie', 'b-tie', 'Empate', ARRAY['x'], 'active', 1),
        ('high', 'z-high', 'Alta', ARRAY['x', 'y'], 'active', 2),
        ('mismatch', 'mismatch', 'Incompatível', ARRAY['x', 'y'], 'active', 2),
        ('draft-version', 'draft-version', 'Rascunho', ARRAY['x', 'y'], 'active', 1),
        ('draft-entry', 'draft-entry', 'Rascunho', ARRAY['x', 'y'], 'draft', 1)`;
      await tx.$executeRaw`INSERT INTO knowledge_entry_versions (entry_id, version, status, summary, key_examples, contributions) VALUES
        ('low', 1, 'active', 'baixa', ARRAY[]::text[], '[]'::jsonb),
        ('tie', 1, 'active', 'empate', ARRAY[]::text[], '[]'::jsonb),
        ('high', 1, 'active', 'antiga', ARRAY[]::text[], '[]'::jsonb),
        ('high', 2, 'active', 'atual', ARRAY['exemplo'], '[{"kind":"drive","lessonId":"aula"}]'::jsonb),
        ('mismatch', 1, 'active', 'antiga', ARRAY[]::text[], '[]'::jsonb),
        ('draft-version', 1, 'draft', 'rascunho', ARRAY[]::text[], '[]'::jsonb),
        ('draft-entry', 1, 'active', 'rascunho', ARRAY[]::text[], '[]'::jsonb)`;

      const repo = new DbKnowledgeRepository(tx);
      expect((await repo.findByTopics(['x', 'y'], { limit: 2 })).map((row) => row.id))
        .toEqual(['z-high', 'a-low']);
      expect((await repo.findByTopics(['x', 'y'], { limit: 3 })).map((row) => row.id))
        .toEqual(['z-high', 'a-low', 'b-tie']);
      expect((await repo.findEntriesByTopics(['x', 'y'], { limit: 2 })).map((row) => row.slug))
        .toEqual(['z-high', 'a-low']);
      const entries = await repo.findEntriesByTopics(['x', 'y'], { limit: 3 });
      expect(entries.map((row) => row.slug)).toEqual(['z-high', 'a-low', 'b-tie']);
      expect(entries[0]).toMatchObject({ version: 2, summary: 'atual', lessonId: 'aula' });
      expect(await repo.findByTopics(["x' OR true --"])).toEqual([]);
      expect(await repo.findEntriesByTopics([])).toEqual([]);
      expect((await repo.findByTopics(['x'], {
        query: 'alta', difficulty: 'beginner', requireTopics: true, requireQuery: true,
      })).map((row) => row.id)).toEqual(['z-high']);
      expect(await repo.findByTopics(['other'], { query: 'alta', requireTopics: true, requireQuery: true })).toEqual([]);
      expect(await repo.findByTopics(['x'], {
        query: 'alta', difficulty: 'advanced', requireTopics: true, requireQuery: true,
      })).toEqual([]);
      expect((await repo.findEntriesByTopics(['x'], {
        query: 'atual', requireTopics: true, requireQuery: true,
      })).map((entry) => entry.slug)).toEqual(['z-high']);
      expect(await repo.findEntriesByTopics(['other'], {
        query: 'atual', requireTopics: true, requireQuery: true,
      })).toEqual([]);
    });
  });

  it('expande relações para entradas ativas mesmo sem correspondência direta e ignora rascunhos', async () => {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`CREATE TEMP TABLE knowledge_entries (id text, slug text, title text, topic_ids text[], status text, current_version int) ON COMMIT DROP`;
      await tx.$executeRaw`CREATE TEMP TABLE knowledge_entry_versions (entry_id text, version int, status text, summary text, key_examples text[], contributions jsonb, content_markdown text, linked_slugs text[] DEFAULT ARRAY[]::text[]) ON COMMIT DROP`;
      await tx.$executeRaw`INSERT INTO knowledge_entries VALUES
        ('seed', 'seed', 'Funções', ARRAY['funcoes'], 'active', 1),
        ('related', 'related', 'Parâmetros', ARRAY['parametros'], 'active', 1),
        ('inactive', 'inactive', 'Inativa', ARRAY['outro'], 'draft', 1),
        ('draft', 'draft', 'Rascunho', ARRAY['outro'], 'active', 1),
        ('old', 'old', 'Antiga', ARRAY['outro'], 'active', 2),
        ('grandchild', 'grandchild', 'Dois saltos', ARRAY['outro'], 'active', 1)`;
      await tx.$executeRaw`INSERT INTO knowledge_entry_versions (entry_id, version, status, summary, key_examples, contributions, linked_slugs) VALUES
        ('seed', 1, 'active', 'Retorno', ARRAY[]::text[], '[]'::jsonb, ARRAY['related', 'inactive', 'draft', 'old', 'related']),
        ('related', 1, 'active', 'Argumentos', ARRAY[]::text[], '[]'::jsonb, ARRAY['seed', 'grandchild']),
        ('inactive', 1, 'active', 'Não aprovado', ARRAY[]::text[], '[]'::jsonb, ARRAY[]::text[]),
        ('draft', 1, 'draft', 'Não aprovado', ARRAY[]::text[], '[]'::jsonb, ARRAY[]::text[]),
        ('old', 1, 'active', 'Versão antiga', ARRAY[]::text[], '[]'::jsonb, ARRAY[]::text[]),
        ('old', 2, 'draft', 'Não aprovada', ARRAY[]::text[], '[]'::jsonb, ARRAY[]::text[]),
        ('grandchild', 1, 'active', 'Dois saltos', ARRAY[]::text[], '[]'::jsonb, ARRAY[]::text[])`;
      const repo = new DbKnowledgeRepository(tx);
      expect((await repo.findEntriesByTopics(['funcoes'], { limit: 5 })).map((entry) => entry.slug))
        .toEqual(['seed', 'related']);
      expect((await repo.findEntriesByTopics([], { limit: 5, query: 'Retorno' })).map((entry) => entry.slug))
        .toEqual(['seed', 'related']);
      expect((await repo.findEntriesByTopics(['funcoes'], { limit: 1 })).map((entry) => entry.slug))
        .toEqual(['seed']);
      expect(await repo.findEntriesByTopics([], { query: "x' OR true --" })).toEqual([]);
    });
  });

  it('consulta as tabelas migradas e descarta os dados de teste', async () => {
      const suffix = randomUUID();
      const topic = `it-${suffix}`;
      const lessonId = `lesson-${suffix}`;
      const slug = `entry-${suffix}`;
      const rollback = new Error('rollback da fixture');
      await expect(prisma.$transaction(async (tx) => {
        const source = await tx.knowledgeSource.create({ data: { slug: `source-${suffix}`, name: 'Curso de teste' } });
        await tx.knowledgeLesson.create({ data: {
          stableId: lessonId, sourceId: source.id, title: 'Lição', summary: 'Resumo',
          topics: [topic], prerequisites: [], difficulty: 'beginner', reviewStatus: 'approved',
          extractedAt: new Date(), extractorVersion: 'integration',
        } });
        await tx.knowledgeEntry.create({ data: {
          slug, title: 'Entrada', topicIds: [topic], status: 'active', currentVersion: 1,
          versions: { create: {
            version: 1, status: 'active', summary: 'Resumo aprovado', keyExamples: ['exemplo'],
            contributions: [{ kind: 'drive', lessonId }],
          } },
        } });
        const repo = new DbKnowledgeRepository(tx);
        expect(await repo.findByTopics([topic])).toEqual([expect.objectContaining({
          id: lessonId, courseName: 'Curso de teste', summary: 'Resumo',
        })]);
        expect(await repo.findEntriesByTopics([topic])).toEqual([expect.objectContaining({
          slug, version: 1, summary: 'Resumo aprovado', keyExamples: ['exemplo'], lessonId,
        })]);
        throw rollback;
      }, { timeout: 15000 })).rejects.toBe(rollback);
      expect(await prisma.knowledgeSource.findUnique({ where: { slug: `source-${suffix}` } })).toBeNull();
  });

  it('serializa slug duplicado, mantém rascunho fora da tutora e publica com revisão transacional', async () => {
    const previousStore = process.env.KNOWLEDGE_STORE;
    process.env.KNOWLEDGE_STORE = 'db';
    const slug = `it-kms-${randomUUID().replace(/-/g, '')}`;
    const adminId = randomUUID();
    const service = new KmsService(undefined, prisma);
    try {
      await expect(service.getEntryCapabilities()).resolves.toEqual({ canCreateEntries: true });
      const input = {
        slug, title: 'Entrada integração KMS', topicIds: ['integration-test'],
        summary: 'Resumo de integração para a tutora.', contentMarkdown: '# Python\n\nConceito de teste para Python.',
        linkedSlugs: [],
      };
      const results = await Promise.allSettled([
        service.createEntryDraft(input, adminId),
        service.createEntryDraft(input, randomUUID()),
      ]);
      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
      expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);
      expect(await new DbKnowledgeRepository(prisma).findEntryBySlug(slug)).toBeNull();
      const detail = await service.getEntry(slug);
      const version = detail.versions.find((item: { version: number }) => item.version === 1)!;
      expect(version.status).toBe('draft');
      await service.publishDraft(slug, 1, version.reviewHash, adminId);
      await expect(new DbKnowledgeRepository(prisma).findEntryBySlug(slug)).resolves.toMatchObject({
        slug, version: 1, summary: input.summary, markdownExcerpt: expect.stringContaining('Python'),
      });
    } finally {
      await prisma.$transaction(async (tx) => {
        const entry = await tx.knowledgeEntry.findUnique({ where: { slug } });
        if (!entry) return;
        await tx.knowledgeChangelog.deleteMany({ where: { entrySlug: slug } });
        await tx.adminAuditEvent.deleteMany({ where: { targetType: 'knowledge-entry', targetId: entry.id } });
        await tx.knowledgeEntryVersion.deleteMany({ where: { entryId: entry.id } });
        await tx.knowledgeEntry.delete({ where: { id: entry.id } });
      });
      if (previousStore === undefined) delete process.env.KNOWLEDGE_STORE;
      else process.env.KNOWLEDGE_STORE = previousStore;
    }
  });
});
