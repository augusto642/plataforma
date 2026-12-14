import { BadRequestException } from '@nestjs/common';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KnowledgeContextController } from './knowledge-context.controller';
import { KnowledgeService } from './knowledge.service';

describe('contexto de conhecimento para o aluno', () => {
  it('disponibiliza apenas resumos e identificação das fontes aprovadas', async () => {
    const approvedContext = jest.fn().mockResolvedValue({
      lessons: [{ id: 'a', title: 'Funções', courseName: 'Python', summary: 'Resumo', privateField: 'oculto' }],
      entries: [{ slug: 'funcoes', title: 'Funções', version: 2, summary: 'Nota', markdownExcerpt: 'não expor' }],
      promptBlock: 'não expor',
    });
    const controller = new KnowledgeContextController({ approvedContext } as unknown as KnowledgeService);

    await expect(controller.getContext('funcoes,funcoes')).resolves.toEqual({
      lessons: [{ id: 'a', title: 'Funções', courseName: 'Python', summary: 'Resumo' }],
      entries: [{ slug: 'funcoes', title: 'Funções', version: 2, summary: 'Nota' }],
    });
    expect(approvedContext).toHaveBeenCalledWith(['funcoes']);
  });

  it('recusa tópicos inválidos e propaga falhas da base', async () => {
    const approvedContext = jest.fn().mockRejectedValue(new Error('base indisponível'));
    const controller = new KnowledgeContextController({ approvedContext } as unknown as KnowledgeService);

    await expect(controller.getContext('funcoes,../outro')).rejects.toBeInstanceOf(BadRequestException);
    expect(approvedContext).not.toHaveBeenCalled();
    await expect(controller.getContext('funcoes')).rejects.toThrow('base indisponível');
  });

  it('integra o acervo de arquivos sem expor conteúdo não aprovado', async () => {
    const root = mkdtempSync(join(tmpdir(), 'student-knowledge-'));
    const previousStore = process.env.KNOWLEDGE_STORE;
    const previousDir = process.env.KNOWLEDGE_CONTENT_DIR;
    try {
      process.env.KNOWLEDGE_STORE = 'file';
      process.env.KNOWLEDGE_CONTENT_DIR = root;
      const lessons = join(root, 'knowledge', 'lessons');
      const entries = join(root, 'knowledge', 'entries');
      mkdirSync(lessons, { recursive: true });
      mkdirSync(entries, { recursive: true });
      const lesson = { lessonTitle: 'Funções', courseName: 'Python', summary: 'Resumo aprovado', topics: ['funcoes'] };
      writeFileSync(join(lessons, 'approved.json'), JSON.stringify({ ...lesson, id: 'aprovada', reviewStatus: 'approved' }));
      writeFileSync(join(lessons, 'draft.json'), JSON.stringify({ ...lesson, id: 'rascunho', reviewStatus: 'draft' }));
      const entry = {
        title: 'Funções KMS', topicIds: ['funcoes'], currentVersion: 1,
        versions: [{ version: 1, status: 'active', summary: 'Conceito', keyExamples: ['solução'], contributions: [] }],
      };
      writeFileSync(join(entries, 'active.json'), JSON.stringify({ ...entry, slug: 'ativo', status: 'active' }));
      writeFileSync(join(entries, 'draft.json'), JSON.stringify({ ...entry, slug: 'rascunho', status: 'draft' }));

      const result = await new KnowledgeContextController(new KnowledgeService()).getContext('funcoes');
      expect(result.lessons.map(({ id }) => id)).toEqual(['aprovada']);
      expect(result.entries).toEqual([{ slug: 'ativo', title: 'Funções KMS', version: 1, summary: 'Conceito' }]);
      expect(JSON.stringify(result)).not.toContain('solução');
    } finally {
      if (previousStore === undefined) delete process.env.KNOWLEDGE_STORE;
      else process.env.KNOWLEDGE_STORE = previousStore;
      if (previousDir === undefined) delete process.env.KNOWLEDGE_CONTENT_DIR;
      else process.env.KNOWLEDGE_CONTENT_DIR = previousDir;
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('filtra busca por texto, tema e nível sem retornar rascunhos', async () => {
    const root = mkdtempSync(join(tmpdir(), 'student-knowledge-search-'));
    const previousStore = process.env.KNOWLEDGE_STORE;
    const previousDir = process.env.KNOWLEDGE_CONTENT_DIR;
    try {
      process.env.KNOWLEDGE_STORE = 'file';
      process.env.KNOWLEDGE_CONTENT_DIR = root;
      const dir = join(root, 'knowledge', 'lessons');
      mkdirSync(dir, { recursive: true });
      const lesson = { lessonTitle: 'Funções Python', courseName: 'Python', summary: 'Retorno de valores', topics: ['funcoes'], difficulty: 'beginner' };
      for (const [file, overrides] of Object.entries({
        approved: { id: 'aprovada', reviewStatus: 'approved' },
        draft: { id: 'rascunho', reviewStatus: 'draft' },
        wrongTopic: { id: 'outro-tema', reviewStatus: 'approved', topics: ['loops'] },
        wrongLevel: { id: 'outro-nivel', reviewStatus: 'approved', difficulty: 'advanced' },
        wrongQuery: { id: 'outro-texto', reviewStatus: 'approved', lessonTitle: 'Laços', summary: 'Repetir' },
      })) writeFileSync(join(dir, `${file}.json`), JSON.stringify({ ...lesson, ...overrides }));
      const controller = new KnowledgeContextController(new KnowledgeService());
      const result = await controller.search('retorno', 'funcoes', 'beginner');
      expect(result.lessons.map(({ id }) => id)).toEqual(['aprovada']);
      expect(result.entries).toEqual([]);
      expect(result.entriesExcludedByLevel).toBe(true);
      await expect(controller.lesson('rascunho')).rejects.toThrow('Conteúdo não encontrado');
      await expect(controller.search('', '', 'beginner')).rejects.toBeInstanceOf(BadRequestException);
      await expect(controller.search('teste', '', 'invalido')).rejects.toBeInstanceOf(BadRequestException);
    } finally {
      if (previousStore === undefined) delete process.env.KNOWLEDGE_STORE;
      else process.env.KNOWLEDGE_STORE = previousStore;
      if (previousDir === undefined) delete process.env.KNOWLEDGE_CONTENT_DIR;
      else process.env.KNOWLEDGE_CONTENT_DIR = previousDir;
      rmSync(root, { recursive: true, force: true });
    }
  });
});
