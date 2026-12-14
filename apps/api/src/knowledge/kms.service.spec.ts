/**
 * KmsService (DESIGN §13.4, G6 + V1 da auditoria de reuso).
 * Cobre: approve como DECISÃO NO BANCO com sync pending-sync (a API nunca
 * escreve o arquivo de entrada); approve sem banco falha explicitamente;
 * resolve como pending-sync sem tocar em entradas; evolution-report (status,
 * fila, pending-sync, cobertura, crescimento).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KmsService } from './kms.service';
import { validateSync } from 'class-validator';
import { CreateKmsDraftDto, CreateKmsEntryDto } from './kms-draft.dto';

function fixtureDir() {
  const root = join(tmpdir(), `kms-svc-${Date.now()}`);
  const kdir = join(root, 'content', 'knowledge');
  mkdirSync(join(kdir, 'entries'), { recursive: true });
  mkdirSync(join(kdir, 'review-queue'), { recursive: true });
  const entry = {
    version: 1, slug: 'funcoes', title: 'Funções em Python', topicIds: ['funcoes'],
    status: 'active', currentVersion: 1, supersededByEntry: null, supersededAt: null, supersedeReason: null,
    versions: [
      { version: 1, status: 'active', summary: 'Base.', keyExamples: [], contributions: [{ kind: 'drive', driveFileId: 'f1', lessonId: 'x', contributedAt: '2026-10-24T00:00:00.000Z', changeKind: 'created' }], marketContext: [], createdAt: '2026-10-24T00:00:00.000Z', supersededBy: null, supersededAt: null, supersedeReason: null },
      { version: 2, status: 'draft', summary: 'Enriquecida.', keyExamples: [], contributions: [{ kind: 'drive', driveFileId: 'f1', lessonId: 'x', contributedAt: '2026-10-24T00:00:00.000Z', changeKind: 'created' }, { kind: 'drive', driveFileId: 'f2', lessonId: 'y', contributedAt: '2026-10-24T00:00:00.000Z', changeKind: 'enriched' }], marketContext: [], createdAt: '2026-10-24T00:00:00.000Z', supersededBy: null, supersededAt: null, supersedeReason: null },
    ],
  };
  writeFileSync(join(kdir, 'entries', 'funcoes.json'), JSON.stringify(entry));
  writeFileSync(join(kdir, 'review-queue', 'review-20261024-001.json'), JSON.stringify({
    id: 'review-20261024-001', kind: 'ambiguous-match',
    sourceRef: { kind: 'drive', driveFileId: 'f2', lessonId: 'y' },
    candidates: [{ entrySlug: 'funcoes', score: 65, matchReasons: ['topico-primario'] }],
    confidence: 65, status: 'open', decision: null, resolvedBy: null, resolvedAt: null, createdAt: '2026-10-24T00:00:00.000Z',
  }));
  writeFileSync(join(kdir, 'extraction-registry.json'), JSON.stringify({
    version: 1, scope: 'python', records: [
      { driveFileId: 'f1', status: 'extracted', lessonId: 'x', entrySlugs: ['funcoes'] },
      { driveFileId: 'f9', status: 'pending', entrySlugs: [] },
    ],
  }));
  return join(root, 'content');
}

/** Prisma falso em memória, com a superfície usada por approveVersion/evolutionReport. */
function fakePrisma() {
  const versions = [
    { entryId: 'e1', version: 1, status: 'active', supersededBy: null, supersededAt: null, supersedeReason: null },
    { entryId: 'e1', version: 2, status: 'draft', supersededBy: null, supersededAt: null, supersedeReason: null },
  ];
  const entry = { id: 'e1', slug: 'funcoes', status: 'active', currentVersion: 1, versions };
  const changelog: any[] = [];
  const tx = {
    $queryRaw: jest.fn(async () => [{ id: 'e1' }]),
    knowledgeEntryVersion: {
      update: jest.fn(async ({ where, data }: any) => {
        const v = versions.find((x) => x.entryId === where.entryId_version.entryId && x.version === where.entryId_version.version);
        if (!v) throw new Error('versão inexistente no falso');
        Object.assign(v, data);
        return v;
      }),
    },
    knowledgeEntry: {
      findUnique: jest.fn(async () => ({ ...entry, versions: versions.map((v) => ({ ...v })) })),
      update: jest.fn(async ({ data }: any) => { Object.assign(entry, data); return entry; }),
    },
    knowledgeChangelog: {
      create: jest.fn(async ({ data }: any) => { changelog.push(data); return data; }),
      aggregate: jest.fn(async () => ({ _max: { seq: changelog.reduce((m: number, c: any) => Math.max(m, c.seq || 0), 0) } })),
    },
  };
  return {
    state: { entry, versions, changelog },
    $queryRawUnsafe: jest.fn(async () => [{ entries: 'knowledge_entries', versions: 'knowledge_entry_versions', changelog: 'knowledge_changelog' }]),
    $transaction: jest.fn(async (cb: any) => cb(tx)),
    knowledgeEntry: {
      findUnique: jest.fn(async () => ({ ...entry, versions: versions.map((v) => ({ ...v })) })),
      findMany: jest.fn(async () => [{ ...entry, versions: versions.map((v) => ({ ...v })) }]),
    },
  };
}

describe('KmsService', () => {
  it('V1: approve registra a decisão no banco com pending-sync e NÃO toca no arquivo', async () => {
    const dir = fixtureDir();
    const prisma = fakePrisma();
    const svc = new KmsService(dir, prisma as any);
    const approved = await svc.approveVersion('funcoes', 2, 'admin-uuid-7');
    expect(approved.approvedBy).toBe('admin-uuid-7');
    expect(approved.previousActive).toBe(1);
    expect(approved.sync).toBe('pending-sync');
    expect(prisma.state.versions.find((v) => v.version === 2)?.status).toBe('active');
    expect(prisma.state.versions.find((v) => v.version === 1)?.status).toBe('superseded');
    expect(prisma.state.changelog.some((c: any) => c.actor === 'admin:admin-uuid-7')).toBe(true);
    // seq explícito (schema delta não tem default): superseded=1, enriched=2.
    expect(prisma.state.changelog.map((c: any) => c.seq)).toEqual([1, 2]);
    // Arquivo intacto: v2 segue draft até o kms-apply --sync-db.
    const fileEntry = await svc.getEntry('funcoes');
    expect(fileEntry.currentVersion).toBe(1);
    expect(fileEntry.versions[1].status).toBe('draft');
    // O relatório vê a decisão pendente (banco active × arquivo draft).
    const report = await svc.evolutionReport();
    expect(report.queue.pendingSyncVersions).toEqual([{ slug: 'funcoes', version: 2, sync: 'pending-sync' }]);
  });

  it('V1: approve sem banco falha explicitamente (nunca finge aplicar)', async () => {
    const svc = new KmsService(fixtureDir());
    await expect(svc.approveVersion('funcoes', 2, 'admin-1')).rejects.toThrow(/espelho no banco/);
  });

  it('resolve fica pending-sync sem tocar na entrada; relatório cobre fila e cobertura', async () => {
    const svc = new KmsService(fixtureDir());
    const resolved = await svc.resolveReviewItem('review-20261024-001', { action: 'dismiss', reason: 'duplicata descartada' } as any, 'admin-uuid-7');
    expect(resolved.status).toBe('resolved');
    expect(resolved.resolvedBy).toBe('admin-uuid-7');
    expect(resolved.sync).toBe('pending-sync');
    expect((await svc.getEntry('funcoes')).currentVersion).toBe(1);

    const report = await svc.evolutionReport();
    expect(report.entriesByStatus.active).toBe(1);
    expect(report.versionsByStatus.active).toBe(1);
    expect(report.queue.pendingSync.map((p: any) => p.id)).toEqual(['review-20261024-001']);
    expect(report.coverage).toEqual({ totalFiles: 2, fed: 1, unfed: 1 });
    expect(report.changelogTotal).toBe(0);
  });

  it('listEntries e changelog paginado (arquivo)', async () => {
    const svc = new KmsService(fixtureDir());
    expect((await svc.listEntries())[0]).toMatchObject({ slug: 'funcoes', status: 'active', currentVersion: 1, topicIds: ['funcoes'] });
    // Changelog do arquivo vazio aqui (aprovações vivem no banco até o sync).
    expect((await svc.listChangelog({ entrySlug: 'funcoes', page: 1, limit: 10 })).pagination.total).toBe(0);
  });

  it('consulta entradas e versões no banco quando KNOWLEDGE_STORE=db, sem checkout', async () => {
    const previousStore = process.env.KNOWLEDGE_STORE;
    process.env.KNOWLEDGE_STORE = 'db';
    const entry = {
      id: 'python-id', slug: 'python', title: 'Python', status: 'active', currentVersion: 1, topicIds: ['python'],
      versions: [{ version: 1, status: 'active', summary: 'Resumo', linkedSlugs: ['aprovado'] }, { version: 2, status: 'draft', linkedSlugs: ['rascunho'] }],
    };
    const prisma = {
      knowledgeEntry: { findMany: jest.fn().mockResolvedValue([entry]), findUnique: jest.fn().mockResolvedValue(entry) },
      knowledgeChangelog: {
        groupBy: jest.fn().mockResolvedValue([{ entrySlug: 'python', _max: { occurredAt: new Date('2026-01-01T00:00:00Z') } }]),
        findMany: jest.fn().mockResolvedValue([{ seq: 1, entrySlug: 'python' }]),
      },
      adminAuditEvent: { groupBy: jest.fn().mockResolvedValue([]) },
    };
    try {
      const svc = new KmsService(join(tmpdir(), 'kms-ausente'), prisma as any);
      await expect(svc.listEntries()).resolves.toEqual([expect.objectContaining({
        slug: 'python', topicIds: ['python'], linkedSlugs: ['aprovado'], versionsCount: 2, draftVersions: 1, lastChange: '2026-01-01T00:00:00.000Z',
      })]);
      await expect(svc.getEntry('python')).resolves.toEqual(expect.objectContaining({ slug: 'python', changelog: [{ seq: 1, entrySlug: 'python' }] }));
      prisma.knowledgeEntry.findUnique.mockResolvedValueOnce(null);
      await expect(svc.getEntry('ausente')).rejects.toThrow('entrada KMS não encontrada');
    } finally {
      if (previousStore === undefined) delete process.env.KNOWLEDGE_STORE;
      else process.env.KNOWLEDGE_STORE = previousStore;
    }
  });

  it('cria rascunho versionado no banco sem alterar a versão ativa e audita o autor', async () => {
    const previousStore = process.env.KNOWLEDGE_STORE;
    process.env.KNOWLEDGE_STORE = 'db';
    const latest = {
      version: 2, status: 'draft', baseVersion: 1, keyExamples: ['exemplo'],
      contributions: [{ kind: 'drive', lessonId: 'original' }], marketContext: null,
      provenance: { sourceReference: 'manual-python', license: 'licença confirmada' },
    };
    const current = { ...latest, version: 1, status: 'active', baseVersion: null };
    const entry = { id: 'entry-uuid', slug: 'funcoes', status: 'active', currentVersion: 1, versions: [latest, current] };
    const tx = {
      $queryRaw: jest.fn().mockResolvedValue([{ id: entry.id }]),
      knowledgeEntry: { findUnique: jest.fn().mockResolvedValue(entry) },
      knowledgeEntryVersion: { create: jest.fn().mockResolvedValue({ version: 3, baseVersion: 1, status: 'draft' }) },
      knowledgeChangelog: {
        aggregate: jest.fn().mockResolvedValue({ _max: { seq: 4 } }),
        create: jest.fn().mockResolvedValue({}),
      },
      adminAuditEvent: { create: jest.fn().mockResolvedValue({}) },
    };
    const prisma = { $transaction: jest.fn(async (callback) => callback(tx)) };
    try {
      const svc = new KmsService(undefined, prisma as any);
      const dto = { expectedCurrentVersion: 1, expectedLatestVersion: 2, summary: 'Resumo atualizado', contentMarkdown: '# Nota', linkedSlugs: [] };
      await expect(svc.createDraft('funcoes', dto, 'admin-uuid')).resolves.toEqual({
        slug: 'funcoes', version: 3, baseVersion: 1, status: 'draft',
      });
      expect(tx.knowledgeEntryVersion.create).toHaveBeenCalledWith({ data: expect.objectContaining({
        entryId: entry.id, version: 3, status: 'draft', baseVersion: 1, contentMarkdown: '# Nota',
        provenance: latest.provenance,
        contributions: [latest.contributions[0], expect.objectContaining({ kind: 'admin', adminId: 'admin-uuid' })],
      }) });
      expect(tx.adminAuditEvent.create).toHaveBeenCalledWith({ data: expect.objectContaining({
        adminId: 'admin-uuid', action: 'knowledge.entry.draft_created', targetId: entry.id,
      }) });
      expect(tx.knowledgeChangelog.create).toHaveBeenCalledWith({ data: expect.objectContaining({
        seq: 5, entrySlug: 'funcoes', changeType: 'draft-created', version: 3,
      }) });
      tx.knowledgeEntryVersion.create.mockClear();
      await expect(svc.createDraft('funcoes', { ...dto, expectedLatestVersion: 1 }, 'admin-uuid'))
        .rejects.toThrow('A entrada foi alterada');
      expect(tx.knowledgeEntryVersion.create).not.toHaveBeenCalled();
      process.env.KNOWLEDGE_STORE = 'file';
      await expect(svc.createDraft('funcoes', dto, 'admin-uuid')).rejects.toThrow('exigem KNOWLEDGE_STORE=db');
    } finally {
      if (previousStore === undefined) delete process.env.KNOWLEDGE_STORE;
      else process.env.KNOWLEDGE_STORE = previousStore;
    }
  });

  it('recusa publicar rascunho Markdown antes da implementação da publicação', async () => {
    const prisma = fakePrisma();
    prisma.state.versions[1] = { ...prisma.state.versions[1], contentMarkdown: '# Nota' } as typeof prisma.state.versions[number];
    const svc = new KmsService(fixtureDir(), prisma as any);
    await expect(svc.approveVersion('funcoes', 2, 'admin-1')).rejects.toThrow('aprovação legada');
    expect(prisma.state.changelog).toEqual([]);
  });

  it('valida limites e conteúdo obrigatório dos rascunhos', () => {
    const dto = Object.assign(new CreateKmsDraftDto(), {
      expectedCurrentVersion: 1, expectedLatestVersion: 2, summary: 'Resumo', contentMarkdown: '# Nota', linkedSlugs: [],
    });
    expect(validateSync(dto)).toEqual([]);
    dto.summary = ' '.repeat(2);
    dto.contentMarkdown = 'x'.repeat(100001);
    dto.expectedLatestVersion = 0;
    expect(validateSync(dto).map((error) => error.property)).toEqual(
      expect.arrayContaining(['summary', 'contentMarkdown', 'expectedLatestVersion']),
    );
  });

  it('recusa vínculos inválidos ao criar rascunhos', async () => {
    const previousStore = process.env.KNOWLEDGE_STORE;
    process.env.KNOWLEDGE_STORE = 'db';
    const entry = {
      id: 'e1', slug: 'funcoes', status: 'active', currentVersion: 1,
      versions: [{ version: 1, status: 'active', contributions: [], keyExamples: [], marketContext: null }],
    };
    const tx = {
      $queryRaw: jest.fn(), knowledgeEntry: { findUnique: jest.fn().mockResolvedValue(entry), findMany: jest.fn().mockResolvedValue([]) },
      knowledgeEntryVersion: { create: jest.fn() }, adminAuditEvent: { create: jest.fn() },
    };
    const svc = new KmsService(undefined, { $transaction: async (cb: any) => cb(tx) } as any);
    const dto = { expectedCurrentVersion: 1, expectedLatestVersion: 1, summary: 'Resumo', contentMarkdown: '# Nota', linkedSlugs: ['funcoes'] };
    try {
      await expect(svc.createDraft('funcoes', dto, 'admin')).rejects.toThrow('si mesma');
      await expect(svc.createDraft('funcoes', { ...dto, linkedSlugs: ['inexistente'] }, 'admin')).rejects.toThrow('não existem');
      expect(tx.knowledgeEntryVersion.create).not.toHaveBeenCalled();
      expect(validateSync(Object.assign(new CreateKmsDraftDto(), { ...dto, linkedSlugs: ['x', 'x'] })).map((error) => error.property)).toContain('linkedSlugs');
    } finally {
      if (previousStore === undefined) delete process.env.KNOWLEDGE_STORE;
      else process.env.KNOWLEDGE_STORE = previousStore;
    }
  });
});

describe('publicação de rascunhos no banco', () => {
  const previousStore = process.env.KNOWLEDGE_STORE;
  beforeEach(() => { process.env.KNOWLEDGE_STORE = 'db'; });
  afterEach(() => {
    if (previousStore === undefined) delete process.env.KNOWLEDGE_STORE;
    else process.env.KNOWLEDGE_STORE = previousStore;
  });

  describe('criação de entradas KMS no banco', () => {
    const previousStore = process.env.KNOWLEDGE_STORE;
    beforeEach(() => { process.env.KNOWLEDGE_STORE = 'db'; });
    afterEach(() => {
      if (previousStore === undefined) delete process.env.KNOWLEDGE_STORE;
      else process.env.KNOWLEDGE_STORE = previousStore;
    });

    describe('moderação KMS no banco', () => {
      const previousStore = process.env.KNOWLEDGE_STORE;
      beforeEach(() => { process.env.KNOWLEDGE_STORE = 'db'; });
      afterEach(() => {
        if (previousStore === undefined) delete process.env.KNOWLEDGE_STORE;
        else process.env.KNOWLEDGE_STORE = previousStore;
      });

      it('serve fila e changelog do banco e persiste uma resolução auditada', async () => {
        const now = new Date('2026-12-01T10:00:00Z');
        const item = {
          id: 'review-uuid', stableId: 'review-1', kind: 'ambiguous-match', sourceRef: { lessonId: 'lesson-1' },
          candidates: [{ entrySlug: 'python' }], confidence: 0.72, status: 'open', decision: null,
          resolvedBy: null, resolvedAt: null, createdAt: now,
        };
        const audit = jest.fn();
        const tx = {
          $queryRaw: jest.fn(),
          knowledgeReviewItem: {
            findUnique: jest.fn(async () => item.status === 'open' ? item : { ...item }),
            update: jest.fn(async ({ data }: any) => Object.assign(item, data)),
          },
          knowledgeEntry: { findUnique: jest.fn().mockResolvedValue({ id: 'entry-id' }) },
          adminAuditEvent: { create: audit },
        };
        const changelogRows = [{ seq: 4, entrySlug: 'python', changeType: 'published', occurredAt: now }];
        const prisma = {
          knowledgeReviewItem: {
            findMany: jest.fn(async ({ where }: any) => where.status === 'open' ? [item] : []),
            findUnique: jest.fn().mockResolvedValue(null),
          },
          knowledgeChangelog: {
            findMany: jest.fn().mockResolvedValue(changelogRows), count: jest.fn().mockResolvedValue(1),
          },
          $transaction: jest.fn(async (callback: any) => callback(tx)),
        };
        const svc = new KmsService(undefined, prisma as any);
        await expect(svc.listReviewQueue()).resolves.toMatchObject({
          open: [expect.objectContaining({ id: 'review-1', kind: 'ambiguous-match' })], counts: { open: 1, resolved: 0 },
        });
        await expect(svc.getReviewItem('review-1')).rejects.toThrow('item da fila não encontrado');
        const result = await svc.resolveReviewItem('review-1', { action: 'enrich', targetEntrySlug: 'python', reason: 'Fonte duplicada' } as any, 'admin-id');
        expect(result).toMatchObject({ status: 'resolved', sync: 'applied', resolvedBy: 'admin-id' });
        expect(audit).toHaveBeenCalledWith({ data: expect.objectContaining({ action: 'knowledge.review_item.resolved', targetId: 'review-uuid' }) });
        await expect(svc.listChangelog({ entrySlug: 'python', page: 2, limit: 1 })).resolves.toMatchObject({
          data: changelogRows, pagination: { page: 2, limit: 1, total: 1 },
        });
        await expect(svc.listChangelog({ from: 'invalid' })).rejects.toThrow('data válida');
      });

      it('rejeita uma versão com motivo e arquiva a entrada com retirada da tutora', async () => {
        const entry = { id: 'entry-id', slug: 'python', status: 'active', currentVersion: 1 };
        const version = { id: 'version-id', version: 2, status: 'draft', contentMarkdown: '# Rascunho', reviewNote: null };
        const tx = {
          $queryRaw: jest.fn(),
          knowledgeEntry: { findUnique: jest.fn(async () => ({ ...entry })), update: jest.fn(async ({ data }: any) => Object.assign(entry, data)) },
          knowledgeEntryVersion: {
            findUnique: jest.fn().mockResolvedValue(version),
            update: jest.fn(async ({ data }: any) => Object.assign(version, data)),
          },
          knowledgeChangelog: { aggregate: jest.fn().mockResolvedValue({ _max: { seq: 0 } }), create: jest.fn() },
          adminAuditEvent: { create: jest.fn() },
        };
        const svc = new KmsService(undefined, { $transaction: async (callback: any) => callback(tx) } as any);
        await expect(svc.rejectDraft('python', 2, 'Conteúdo incompleto', 'admin-id')).resolves.toMatchObject({
          status: 'rejected', reason: 'Conteúdo incompleto',
        });
        expect(version.reviewNote).toBe('Conteúdo incompleto');
        await expect(svc.archiveEntry('python', 'Conteúdo desatualizado', 'admin-id')).resolves.toEqual({
          slug: 'python', status: 'archived', reason: 'Conteúdo desatualizado',
        });
        expect(entry.status).toBe('archived');
        expect(entry).toHaveProperty('archiveReason', 'Conteúdo desatualizado');
        expect(tx.knowledgeChangelog.create).toHaveBeenCalledTimes(2);
        await expect(svc.archiveEntry('python', 'Repetido', 'admin-id')).rejects.toThrow('já está arquivada');
      });

      it('reporta estado de banco sem fingir cobertura do importador legado', async () => {
        const prisma = {
          knowledgeEntry: { findMany: jest.fn().mockResolvedValue([]) },
          knowledgeReviewItem: { findMany: jest.fn().mockResolvedValue([]) },
          knowledgeChangelog: { findMany: jest.fn().mockResolvedValue([]) },
        };
        const svc = new KmsService(join(tmpdir(), 'checkout-inexistente'), prisma as any);
        await expect(svc.evolutionReport()).resolves.toMatchObject({
          entriesByStatus: {}, versionsByStatus: {}, coverage: null,
          coverageSource: expect.stringContaining('legado'), changelogTotal: 0,
        });
      });
    });

    it('cria entrada e primeira versão como draft com tópico, vínculos e auditoria', async () => {
      const entry = { id: 'new-entry', slug: 'fundamentos-python', title: 'Fundamentos de Python', status: 'draft', currentVersion: 1, topicIds: ['python'] };
      const tx = {
        $queryRaw: jest.fn(),
        knowledgeEntry: {
          findUnique: jest.fn().mockResolvedValue(null),
          findMany: jest.fn().mockResolvedValue([{ slug: 'funcoes' }]),
          create: jest.fn().mockResolvedValue(entry),
        },
        knowledgeEntryVersion: { create: jest.fn().mockResolvedValue({ version: 1, status: 'draft' }) },
        knowledgeChangelog: {
          aggregate: jest.fn().mockResolvedValue({ _max: { seq: 0 } }),
          create: jest.fn().mockResolvedValue({}),
        },
        adminAuditEvent: { create: jest.fn().mockResolvedValue({}) },
      };
      const prisma = { $transaction: jest.fn(async (callback: any) => callback(tx)) };
      const svc = new KmsService(undefined, prisma as any);
      const dto = {
        slug: entry.slug, title: entry.title, topicIds: ['python'], summary: 'Resumo para a tutora.',
        contentMarkdown: '# Fundamentos', linkedSlugs: ['funcoes'],
        provenance: { sourceReference: 'manual-python', author: 'Equipe Nexus', license: 'Licença interna' },
      };
      await expect(svc.createEntryDraft(dto, 'admin-id')).resolves.toEqual({
        slug: entry.slug, version: 1, baseVersion: 1, status: 'draft',
      });
      expect(tx.$queryRaw).toHaveBeenCalled();
      expect(tx.knowledgeEntry.create).toHaveBeenCalledWith({ data: {
        slug: dto.slug, title: dto.title, topicIds: dto.topicIds, status: 'draft', currentVersion: 1,
      } });
      expect(tx.knowledgeEntryVersion.create).toHaveBeenCalledWith({ data: expect.objectContaining({
        entryId: entry.id, version: 1, status: 'draft', baseVersion: 1, contentMarkdown: dto.contentMarkdown,
        linkedSlugs: dto.linkedSlugs, keyExamples: [],
        provenance: dto.provenance,
        contributions: [expect.objectContaining({ kind: 'admin', adminId: 'admin-id', changeKind: 'created' })],
      }) });
      expect(tx.adminAuditEvent.create).toHaveBeenCalledWith({ data: expect.objectContaining({
        adminId: 'admin-id', action: 'knowledge.entry.created_draft', targetId: entry.id,
      }) });
      expect(tx.knowledgeChangelog.create).toHaveBeenCalledWith({ data: expect.objectContaining({
        seq: 1, entrySlug: entry.slug, changeType: 'created',
      }) });
    });

    it('bloqueia slug existente e vínculos inválidos antes de criar linhas', async () => {
      const tx = {
        $queryRaw: jest.fn(),
        knowledgeEntry: {
          findUnique: jest.fn().mockResolvedValue({ id: 'existing' }),
          findMany: jest.fn().mockResolvedValue([]),
          create: jest.fn(),
        },
        knowledgeEntryVersion: { create: jest.fn() },
        adminAuditEvent: { create: jest.fn() },
      };
      const svc = new KmsService(undefined, { $transaction: async (callback: any) => callback(tx) } as any);
      const dto = {
        slug: 'nova-nota', title: 'Nova nota', topicIds: ['python'], summary: 'Resumo',
        contentMarkdown: '# Nota', linkedSlugs: ['alvo'],
      };
      await expect(svc.createEntryDraft(dto, 'admin')).rejects.toThrow('Já existe');
      expect(tx.knowledgeEntry.create).not.toHaveBeenCalled();
      tx.knowledgeEntry.findUnique.mockResolvedValue(null);
      await expect(svc.createEntryDraft(dto, 'admin')).rejects.toThrow('não existem');
      expect(tx.knowledgeEntry.create).not.toHaveBeenCalled();
    });

    it('valida campos e capacidade conforme o modo de armazenamento', async () => {
      const dto = Object.assign(new CreateKmsEntryDto(), {
        slug: 'nota-valida', title: 'Nota válida', topicIds: ['python'], summary: 'Resumo',
        contentMarkdown: '# Nota', linkedSlugs: [],
      });
      expect(validateSync(dto)).toEqual([]);
      dto.provenance = { sourceUrl: 'not-a-url' } as any;
      expect(validateSync(dto).map((error) => error.property)).toContain('provenance');
      dto.slug = 'Slug inválido';
      dto.topicIds = ['python', 'python'];
      expect(validateSync(dto).map((error) => error.property)).toEqual(expect.arrayContaining(['slug', 'topicIds']));
      expect(await new KmsService(undefined).getEntryCapabilities()).toEqual({ canCreateEntries: false });
      const readyPrisma = { $queryRaw: jest.fn().mockResolvedValue([{ ready: true }]) };
      expect(await new KmsService(undefined, readyPrisma as any).getEntryCapabilities()).toEqual({ canCreateEntries: true });
      expect(readyPrisma.$queryRaw).toHaveBeenCalled();
    });
  });

  function setup() {
    const current = {
      id: 'v1', version: 1, status: 'active', summary: 'Antigo', contentMarkdown: '# Antigo', baseVersion: null,
      linkedSlugs: [], keyExamples: [], contributions: [], marketContext: null,
    };
    const draft = {
      ...current, id: 'v2', version: 2, status: 'draft', summary: 'Novo', contentMarkdown: '# Novo', baseVersion: 1,
      linkedSlugs: ['repeticao'],
    };
    const state = {
      entry: { id: 'e1', slug: 'funcoes', title: 'Funções', status: 'active', currentVersion: 1, topicIds: ['python'], versions: [current, draft] },
      targets: ['repeticao'], audits: [] as any[],
    };
    const audit = jest.fn(async (data: any) => data);
    const prisma = {
      knowledgeEntry: { findUnique: jest.fn(async () => structuredClone(state.entry)) },
      knowledgeChangelog: { findMany: jest.fn().mockResolvedValue([]) },
      $transaction: jest.fn(async (callback: any) => {
        const working = structuredClone(state);
        const tx = {
          $queryRaw: jest.fn(),
          knowledgeEntry: {
            findUnique: jest.fn(async () => working.entry),
            findMany: jest.fn(async () => working.targets.map((slug) => ({ slug }))),
            update: jest.fn(async ({ data }: any) => Object.assign(working.entry, data)),
          },
          knowledgeEntryVersion: {
            update: jest.fn(async ({ where, data }: any) => Object.assign(working.entry.versions.find((item) => item.id === where.id)!, data)),
          },
          knowledgeChangelog: {
            aggregate: jest.fn(async () => ({ _max: { seq: 0 } })),
            create: jest.fn(async () => ({})),
          },
          adminAuditEvent: { create: jest.fn(async ({ data }: any) => { await audit(data); working.audits.push(data); }) },
        };
        const result = await callback(tx);
        Object.assign(state, working);
        return result;
      }),
    };
    return { state, audit, svc: new KmsService(undefined, prisma as any) };
  }

  it('publica somente a versão revisada, registra auditoria e rejeita reaplicação', async () => {
    const { state, svc } = setup();
    const detail = await svc.getEntry('funcoes');
    const hash = detail.versions.find((v: any) => v.version === 2)!.reviewHash!;
    await expect(svc.publishDraft('funcoes', 2, hash, 'admin')).resolves.toMatchObject({ status: 'active', version: 2 });
    expect(state.entry.currentVersion).toBe(2);
    expect(state.entry.versions.map((v) => v.status)).toEqual(['superseded', 'active']);
    expect(state.entry.versions[1].linkedSlugs).toEqual(['repeticao']);
    expect(state.audits).toEqual([expect.objectContaining({ action: 'knowledge.entry.published', adminId: 'admin' })]);
    await expect(svc.publishDraft('funcoes', 2, hash, 'admin')).rejects.toThrow('não é um rascunho');
  });

  it('inclui procedência no hash e bloqueia publicação se ela mudar após revisão', async () => {
    const { state, svc } = setup();
    const detail = await svc.getEntry('funcoes');
    const hash = detail.versions.find((version: any) => version.version === 2)!.reviewHash!;
    Object.assign(state.entry.versions[1], { provenance: { license: 'licença atualizada' } });
    await expect(svc.publishDraft('funcoes', 2, hash, 'admin')).rejects.toThrow('mudou');
    expect(state.entry.currentVersion).toBe(1);
  });

  it('publica a primeira versão de uma entrada nova sem revelar o rascunho antes', async () => {
    const { state, svc } = setup();
    state.entry.status = 'draft';
    state.entry.versions = [{
      ...state.entry.versions[1], id: 'v1', version: 1, status: 'draft', baseVersion: 1,
      summary: 'Primeiro resumo', contentMarkdown: '# Primeira versão', linkedSlugs: [],
    }];
    const details = await svc.getEntry('funcoes');
    const hash = details.versions[0].reviewHash!;
    await expect(svc.publishDraft('funcoes', 1, hash, 'admin')).resolves.toMatchObject({ version: 1, status: 'active' });
    expect(state.entry.status).toBe('active');
    expect(state.entry.currentVersion).toBe(1);
    expect(state.entry.versions[0].status).toBe('active');
    expect(state.audits).toEqual([expect.objectContaining({ action: 'knowledge.entry.published' })]);
  });

  it('rejeita revisão alterada, base desatualizada e vínculo inexistente', async () => {
    const { state, svc } = setup();
    const detail = await svc.getEntry('funcoes');
    const hash = detail.versions.find((v: any) => v.version === 2)!.reviewHash!;
    state.entry.versions[1].summary = 'Mudou';
    await expect(svc.publishDraft('funcoes', 2, hash, 'admin')).rejects.toThrow('mudou');
    state.entry.versions[1].summary = 'Novo';
    state.entry.title = 'Título alterado';
    await expect(svc.publishDraft('funcoes', 2, hash, 'admin')).rejects.toThrow('mudou');
    state.entry.title = 'Funções';
    state.entry.versions[1].baseVersion = 0;
    await expect(svc.publishDraft('funcoes', 2, hash, 'admin')).rejects.toThrow('mudou');
    state.entry.versions[1].baseVersion = 1;
    state.targets = [];
    await expect(svc.publishDraft('funcoes', 2, hash, 'admin')).rejects.toThrow('não existem');
    expect(state.entry.currentVersion).toBe(1);
    expect(state.audits).toEqual([]);
  });

  it('não confirma atualizações quando a auditoria falha', async () => {
    const { state, audit, svc } = setup();
    const hash = (await svc.getEntry('funcoes')).versions.find((v: any) => v.version === 2)!.reviewHash!;
    audit.mockRejectedValueOnce(new Error('audit unavailable'));
    await expect(svc.publishDraft('funcoes', 2, hash, 'admin')).rejects.toThrow('audit unavailable');
    expect(state.entry.currentVersion).toBe(1);
    expect(state.entry.versions.map((v) => v.status)).toEqual(['active', 'draft']);
    expect(state.audits).toEqual([]);
  });
});
