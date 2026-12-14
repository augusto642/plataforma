/**
 * KnowledgeService / FileKnowledgeRepository — só lições approved chegam à
 * tutora; base vazia => comportamento inalterado (regressão zero).
 */
import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DbKnowledgeRepository, FileKnowledgeRepository, KnowledgeService, KnowledgeUnavailableError } from './knowledge.service';
import { PrismaService } from '../prisma/prisma.service';

function fixtureDir() {
  const root = join(tmpdir(), `know-spec-${Date.now()}`);
  const dir = join(root, 'content', 'knowledge', 'lessons', 'trilha-python');
  mkdirSync(dir, { recursive: true });
  const lesson = (id: string, status: string, topics: string[]) => ({
    id, lessonTitle: id, courseName: 'Trilha Python', summary: 'Resumo próprio.',
    topics, prerequisites: [], difficulty: 'beginner', reviewStatus: status,
  });
  writeFileSync(join(dir, 'a.json'), JSON.stringify(lesson('trilha-python/a', 'approved', ['funcoes'])));
  writeFileSync(join(dir, 'b.json'), JSON.stringify(lesson('trilha-python/b', 'draft', ['funcoes'])));
  return join(root, 'content');
}

describe('DbKnowledgeRepository', () => {
    it('não consulta o banco quando não há tópicos ou o limite é zero', async () => {
      const prisma = { $queryRaw: jest.fn() };
      const repo = new DbKnowledgeRepository(prisma as unknown as PrismaService);
      await expect(repo.findByTopics([])).resolves.toEqual([]);
      await expect(repo.findEntriesByTopics(['x'], { limit: 0 })).resolves.toEqual([]);
      expect(prisma.$queryRaw).not.toHaveBeenCalled();
    });

    it('seleciona a versão atual mesmo quando outra versão ativa aparece primeiro', async () => {
      const prisma = { knowledgeEntry: { findUnique: jest.fn().mockResolvedValue({
        slug: 'x', title: 'X', status: 'active', currentVersion: 2, topicIds: ['x'],
        versions: [
          { version: 1, summary: 'antiga', contributions: [], keyExamples: [] },
          { version: 2, summary: 'atual', contributions: [], keyExamples: [] },
        ],
      }) } };
      const repo = new DbKnowledgeRepository(prisma as unknown as PrismaService);
      await expect(repo.findEntryBySlug('x')).resolves.toMatchObject({ version: 2, summary: 'atual' });
    });
  });

  describe('seleção do armazenamento de conhecimento', () => {
    it('rejeita configuração de banco sem Prisma em vez de trocar para arquivos', () => {
      const previous = process.env.KNOWLEDGE_STORE;
      try {
        process.env.KNOWLEDGE_STORE = 'db';
        expect(() => new KnowledgeService()).toThrow('KNOWLEDGE_STORE=db exige PrismaService');
      } finally {
        if (previous === undefined) delete process.env.KNOWLEDGE_STORE;
        else process.env.KNOWLEDGE_STORE = previous;
      }
    });

    it('não interpreta falha do banco como acervo vazio na geração', async () => {
      const previous = process.env.KNOWLEDGE_STORE;
      try {
        process.env.KNOWLEDGE_STORE = 'db';
        const prisma = { $queryRaw: jest.fn().mockRejectedValue(new Error('database offline')) };
        const service = new KnowledgeService(prisma as unknown as PrismaService);
        await expect(service.approvedContext(['x']))
          .rejects.toThrow('Armazenamento de conhecimento indisponível');
      } finally {
        if (previous === undefined) delete process.env.KNOWLEDGE_STORE;
        else process.env.KNOWLEDGE_STORE = previous;
      }
    });

    it('propaga falhas de buscas individuais e estatísticas, sem inventar resultados vazios', async () => {
      const previous = process.env.KNOWLEDGE_STORE;
      try {
        process.env.KNOWLEDGE_STORE = 'db';
        const failure = new Error('banco indisponível');
        const fail = jest.fn().mockRejectedValue(failure);
        const prisma = {
          $queryRaw: fail,
          knowledgeLesson: { findUnique: fail, count: fail },
          knowledgeSource: { count: fail },
          knowledgeEntry: { findUnique: fail },
        };
        const service = new KnowledgeService(prisma as unknown as PrismaService);
        for (const call of [
          () => service.findByTopics(['x']),
          () => service.findEntriesByTopics(['x']),
          () => service.findById('x'),
          () => service.findEntryBySlug('x'),
          () => service.stats(),
        ]) {
          await expect(call()).rejects.toBeInstanceOf(KnowledgeUnavailableError);
        }
      } finally {
        if (previous === undefined) delete process.env.KNOWLEDGE_STORE;
        else process.env.KNOWLEDGE_STORE = previous;
      }
    });

    it('sinaliza arquivo inválido e se recupera quando é corrigido', async () => {
      const root = mkdtempSync(join(tmpdir(), 'knowledge-invalid-'));
      const previousStore = process.env.KNOWLEDGE_STORE;
      const previousDir = process.env.KNOWLEDGE_CONTENT_DIR;
      try {
        process.env.KNOWLEDGE_STORE = 'file';
        process.env.KNOWLEDGE_CONTENT_DIR = root;
        const dir = join(root, 'knowledge', 'lessons');
        mkdirSync(dir, { recursive: true });
        const file = join(dir, 'lesson.json');
        writeFileSync(file, '{invalid');
        const service = new KnowledgeService();
        await expect(service.findByTopics(['loops'])).rejects.toBeInstanceOf(KnowledgeUnavailableError);
        writeFileSync(file, JSON.stringify({
          id: 'one', lessonTitle: 'Lesson', courseName: 'Course', summary: 'Summary',
          topics: ['loops'], reviewStatus: 'approved',
        }));
        await expect(service.findByTopics(['loops'])).resolves.toHaveLength(1);
      } finally {
        if (previousStore === undefined) delete process.env.KNOWLEDGE_STORE;
        else process.env.KNOWLEDGE_STORE = previousStore;
        if (previousDir === undefined) delete process.env.KNOWLEDGE_CONTENT_DIR;
        else process.env.KNOWLEDGE_CONTENT_DIR = previousDir;
        rmSync(root, { recursive: true, force: true });
      }
    });
  });

function kmsFixtureDir() {
  const root = join(tmpdir(), `know-kms-${Date.now()}`);
  const entries = join(root, 'content', 'knowledge', 'entries');
  mkdirSync(entries, { recursive: true });
  const entry = (slug: string, status: string, currentVersion: number, versions: any[], topicIds: string[]) => ({
    version: 1, slug, title: slug, topicIds, status, currentVersion,
    supersededByEntry: null, supersededAt: null, supersedeReason: null, versions,
  });
  const v = (version: number, status: string) => ({
    version, status, summary: 'Resumo próprio.', keyExamples: [],
    contributions: [{ kind: 'drive', driveFileId: 'f1', lessonId: 'trilha-python/a', contributedAt: '2026-10-24T00:00:00.000Z', changeKind: 'created' }],
    marketContext: [], createdAt: '2026-10-24T00:00:00.000Z', supersededBy: null, supersededAt: null, supersedeReason: null,
  });
  writeFileSync(join(entries, 'funcoes.json'), JSON.stringify(entry('funcoes', 'active', 2, [v(1, 'superseded'), v(2, 'active')], ['funcoes'])));
  writeFileSync(join(entries, 'rascunho.json'), JSON.stringify(entry('rascunho', 'draft', 0, [v(1, 'draft')], ['funcoes'])));
  writeFileSync(join(entries, 'draft-com-versao-ativa.json'), JSON.stringify(entry('draft-com-versao-ativa', 'draft', 1, [v(1, 'active')], ['funcoes'])));
  writeFileSync(join(entries, 'antiga.json'), JSON.stringify(entry('antiga', 'superseded', 0, [v(1, 'superseded')], ['funcoes'])));
  return join(root, 'content');
}

describe('FileKnowledgeRepository', () => {
  it('seleciona trecho pela consulta sem diferenciar acentos e omite blocos de código', async () => {
    const root = mkdtempSync(join(tmpdir(), 'knowledge-excerpt-'));
    try {
      const dir = join(root, 'knowledge', 'entries');
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'entrada.json'), JSON.stringify({
        slug: 'entrada', title: 'Entrada', topicIds: ['outro'], status: 'active', currentVersion: 1,
        versions: [{
          version: 1, status: 'active', summary: 'Resumo', contributions: [], keyExamples: [],
          contentMarkdown: '# Introdução\n\nTexto inicial.\n\n# Retorno\n\nA função devolve valores.\n\n```python\nsegredo\n```\n\n# Exceções\n\nTrate falhas.',
        }],
      }));
      const repo = new FileKnowledgeRepository(root);
      const [entry] = await repo.findEntriesByTopics(['outro'], { query: 'FUNCAO' });
      expect(entry.markdownExcerpt).toContain('A função devolve valores');
      expect(entry.markdownExcerpt).not.toContain('Texto inicial');
      expect(entry.markdownExcerpt).not.toContain('segredo');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('updates cached results when approval changes or a lesson is removed', async () => {
    const root = mkdtempSync(join(tmpdir(), 'knowledge-cache-'));
    try {
      const dir = join(root, 'knowledge', 'lessons');
      mkdirSync(dir, { recursive: true });
      const file = join(dir, 'lesson.json');
      const lesson = { id: 'one', lessonTitle: 'Lesson', courseName: 'Course', summary: 'Summary', topics: ['loops'], reviewStatus: 'approved' };
      writeFileSync(file, JSON.stringify(lesson));
      const repo = new FileKnowledgeRepository(root);
      expect(await repo.findById('one')).not.toBeNull();
      writeFileSync(file, JSON.stringify({ ...lesson, reviewStatus: 'draft' }));
      expect(await repo.findByTopics(['loops'])).toEqual([]);
      unlinkSync(file);
      expect(await repo.findById('one')).toBeNull();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('só approved por tópico; draft nunca vaza para a tutora', async () => {
    const repo = new FileKnowledgeRepository(fixtureDir());
    const found = await repo.findByTopics(['funcoes']);
    expect(found.map((l) => l.id)).toEqual(['trilha-python/a']);
    expect(await repo.findById('trilha-python/b')).toBeNull();
    expect(await repo.stats()).toEqual({ lessonsApproved: 1, lessonsDraft: 1, sources: 1 });
  });

  it('base vazia => lista vazia (tutora Sprint 22 inalterada)', async () => {
    const repo = new FileKnowledgeRepository(join(tmpdir(), 'inexistente-xyz'));
    expect(await repo.findByTopics(['funcoes'])).toEqual([]);
  });

  it('KMS: só versão active de entrada active; draft e superseded invisíveis', async () => {
    const repo = new FileKnowledgeRepository(kmsFixtureDir());
    const found = await repo.findEntriesByTopics(['funcoes']);
    expect(found.map((e) => e.slug)).toEqual(['funcoes']);
    expect(found[0].version).toBe(2);
    expect(await repo.findEntryBySlug('rascunho')).toBeNull();
    expect(await repo.findEntryBySlug('draft-com-versao-ativa')).toBeNull();
    expect(await repo.findEntryBySlug('antiga')).toBeNull();
    expect((await repo.findEntryBySlug('funcoes'))?.version).toBe(2);
  });

  describe('KnowledgeService — contexto compartilhado', () => {
    it('combina lições e KMS aprovados, limita resumos e mantém citações', async () => {
      const service = new KnowledgeService();
      jest.spyOn(service, 'findByTopics').mockResolvedValue([{
        id: 'python/v1/funcoes', title: 'Funções', courseName: 'Python', summary: 'x'.repeat(1500),
        topics: ['funcoes'], prerequisites: [], difficulty: 'beginner',
      }]);
      jest.spyOn(service, 'findEntriesByTopics').mockResolvedValue([{
        slug: 'funcoes', title: 'Funções KMS', version: 2, summary: 'Conceito aprovado.',
        markdownExcerpt: 'Trecho complementar.', keyExamples: [], topicIds: ['funcoes'], courseName: 'Python', lessonTitle: 'Funções', lessonId: 'python/v1/funcoes',
      }]);
      const context = await service.approvedContext(['funcoes']);
      expect(context.lessons[0].summary).toHaveLength(1200);
      expect(context.promptBlock).toContain('Conceito aprovado.');
      expect(context.promptBlock).toContain('Trecho complementar.');
      expect(context.promptBlock).not.toContain('x'.repeat(1201));
      expect(context.citation).toContain('python/v1/funcoes');
      expect(context.citation).toContain('funcoes');
      expect(service.findByTopics).toHaveBeenCalledWith(['funcoes'], { limit: 3 });
      expect(service.findEntriesByTopics).toHaveBeenCalledWith(['funcoes'], { limit: 3 });
    });
  });
});
