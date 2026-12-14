import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KnowledgeIngestionController } from './knowledge-ingestion.controller';

describe('admin knowledge ingestion status', () => {
  const prisma = { $queryRaw: jest.fn() };
  const controller = () => new KnowledgeIngestionController(prisma as never);
  const previousData = process.env.KNOWLEDGE_INGEST_DATA_DIR;
  const previousContent = process.env.KNOWLEDGE_CONTENT_DIR;

  afterEach(() => {
    if (previousData === undefined) delete process.env.KNOWLEDGE_INGEST_DATA_DIR;
    else process.env.KNOWLEDGE_INGEST_DATA_DIR = previousData;
    if (previousContent === undefined) delete process.env.KNOWLEDGE_CONTENT_DIR;
    else process.env.KNOWLEDGE_CONTENT_DIR = previousContent;
  });

  it('displays an unconfigured state without guessing paths', async () => {
    delete process.env.KNOWLEDGE_INGEST_DATA_DIR;
    expect(await controller().status()).toEqual({ configured: false });
  });

  it('returns sanitized state with failures first and does not expose errors', async () => {
    const root = mkdtempSync(join(tmpdir(), 'ingestion-status-'));
    try {
      process.env.KNOWLEDGE_INGEST_DATA_DIR = root;
      process.env.KNOWLEDGE_CONTENT_DIR = root;
      mkdirSync(join(root, 'knowledge'));
      writeFileSync(join(root, 'knowledge', 'extraction-registry.json'), JSON.stringify({ records: [
        { driveFileId: 'ok', fileName: 'Nota', status: 'pending', privateData: 'secret',
          mimeType: 'text/plain', modifiedTime: '2026-01-02T00:00:00Z', sizeBytes: 4 },
        { driveFileId: 'bad', fileName: 'Vídeo', status: 'changed' },
      ] }));
      writeFileSync(join(root, 'knowledge-ingest-state.json'), JSON.stringify({ files: {
        ok: { status: 'completed', lessonId: 'python/lesson', revision: 'previous-revision' },
        bad: { status: 'failed', stage: 'resumo', error: 'secret' },
      } }));
      const result = await controller().status();
      expect(result.configured).toBe(true);
      if (!result.configured) throw new Error('expected configured');
      expect(result.files.map((file) => file.id)).toEqual(['bad', 'ok']);
      expect(result.files[0]).toMatchObject({ lastStatus: 'failed', stage: 'resumo' });
      expect(result.files[1].changedSinceLastAttempt).toBe(true);
      expect(JSON.stringify(result)).not.toContain('secret');
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('reports corrupt state instead of claiming no failures', async () => {
    const root = mkdtempSync(join(tmpdir(), 'ingestion-status-'));
    try {
      process.env.KNOWLEDGE_INGEST_DATA_DIR = root;
      process.env.KNOWLEDGE_CONTENT_DIR = root;
      mkdirSync(join(root, 'knowledge'));
      writeFileSync(join(root, 'knowledge', 'extraction-registry.json'), JSON.stringify({ records: [] }));
      writeFileSync(join(root, 'knowledge-ingest-state.json'), '{"files":null}');
      await expect(controller().status()).rejects.toThrow('Estado de ingestão inválido');
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('compares only the stored source versions and refuses unrelated files', async () => {
    const root = mkdtempSync(join(tmpdir(), 'ingestion-compare-'));
    try {
      process.env.KNOWLEDGE_INGEST_DATA_DIR = root;
      process.env.KNOWLEDGE_CONTENT_DIR = root;
      const dir = join(root, 'knowledge', 'lessons', 'python');
      mkdirSync(dir, { recursive: true });
      const previous = `python/drive-${'a'.repeat(32)}`;
      const current = `python/drive-${'b'.repeat(32)}`;
      writeFileSync(join(root, 'knowledge-ingest-state.json'), JSON.stringify({ files: {
        source: { status: 'completed', lessonId: current, previous: { lessonId: previous } },
      } }));
      const save = (id: string, driveFileId: string, summary: string) => {
        writeFileSync(join(dir, `${id.split('/')[1]}.json`), JSON.stringify({ id, driveFileId, summary, reviewStatus: 'draft' }));
      };
      save(previous, 'source', 'Anterior');
      save(current, 'source', 'Novo');
      const instance = controller();
      expect(await instance.compare('source')).toMatchObject({ previous: { summary: 'Anterior' }, current: { summary: 'Novo' } });
      save(previous, 'other', 'Não pertence à fonte');
      await expect(instance.compare('source')).rejects.toThrow('Versão de origem não encontrada');
      await expect(instance.compare('../other')).rejects.toThrow('Identificador inválido');
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('matches only active current KMS versions with the same Drive source', async () => {
    const root = mkdtempSync(join(tmpdir(), 'ingestion-published-'));
    const previousStore = process.env.KNOWLEDGE_STORE;
    try {
      process.env.KNOWLEDGE_STORE = 'file';
      process.env.KNOWLEDGE_INGEST_DATA_DIR = root;
      process.env.KNOWLEDGE_CONTENT_DIR = root;
      const lessons = join(root, 'knowledge', 'lessons', 'python');
      const entries = join(root, 'knowledge', 'entries');
      mkdirSync(lessons, { recursive: true });
      mkdirSync(entries, { recursive: true });
      const lessonId = `python/drive-${'a'.repeat(32)}`;
      writeFileSync(join(root, 'knowledge-ingest-state.json'), JSON.stringify({ files: { source: { status: 'completed', lessonId } } }));
      writeFileSync(join(lessons, `${lessonId.split('/')[1]}.json`), JSON.stringify({ id: lessonId, driveFileId: 'source', summary: 'Novo' }));
      const save = (slug: string, status: string, currentVersion: number, versionStatus: string, driveFileId: string) =>
        writeFileSync(join(entries, `${slug}.json`), JSON.stringify({ slug, title: slug, status, currentVersion, versions: [
          { version: 1, status: versionStatus, summary: 'Publicado', contributions: [{ kind: 'drive', driveFileId }] },
        ] }));
      save('match', 'active', 1, 'active', 'source');
      save('other', 'active', 1, 'active', 'other');
      save('old', 'archived', 2, 'active', 'source');
      save('draft', 'draft', 1, 'draft', 'source');
      save('archived', 'archived', 1, 'active', 'source');
      expect(await controller().comparePublished('source')).toEqual({
        current: { id: lessonId, summary: 'Novo' },
        published: [{ slug: 'match', title: 'match', version: 1, summary: 'Publicado' }],
        truncated: false,
      });
      save('invalid', 'active', 2, 'active', 'source');
      await expect(controller().comparePublished('source')).rejects.toThrow('Versão KMS ativa inválida');
      writeFileSync(join(lessons, `${lessonId.split('/')[1]}.json`), JSON.stringify({ id: lessonId, driveFileId: 'other', summary: 'Privado' }));
      await expect(controller().comparePublished('source')).rejects.toThrow('Versão de origem não encontrada');
    } finally {
      if (previousStore === undefined) delete process.env.KNOWLEDGE_STORE;
      else process.env.KNOWLEDGE_STORE = previousStore;
      rmSync(root, { recursive: true, force: true });
    }
  });
});
