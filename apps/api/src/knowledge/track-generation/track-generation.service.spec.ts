/**
 * TrackGenerationService (DESIGN §4.5, Fase H — H2/H3/H4/H5/H8).
 * Sem rede, sem banco real, sem LLM real: provedor stub, fila falsa,
 * Prisma falso, diretório temporário. O worker real (BullMQ/Redis) é
 * verificado no boot + QA com stack local, não aqui.
 */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { Job } from 'bullmq';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  TrackGenerationService,
  assertSegmentActivatable,
  exerciseFloor,
  filterJobSamples,
  planFreshResearch,
} from './track-generation.service';
import { TechVersionResolver } from './tech-version.resolver';
import { TrackGenerationProcessor } from './track-generation.processor';

const GEN_AT = '2026-10-24T00:00:00.000Z';

function draftSegment(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    trackSlug: 'desenvolvedor-java',
    stageSlug: 'java-basico',
    title: 'Java básico',
    order: 1,
    segmentVersion: 1,
    status: 'draft',
    generatedAt: GEN_AT,
    activities: [
      {
        slug: 'java-basico-sintaxe-ex1', title: 'Ex 1', conceptTags: ['sintaxe'],
        testCode: 'assert soma(2, 3) == 5', hiddenTests: '', referenceSolution: 'def soma(a, b):\n    return a + b\n',
        lessonPayload: { activityKind: 'exercise' },
      },
    ],
    ...over,
  };
}

describe('TrackGenerationService — regras puras', () => {
  it('filtro de vagas: 730 dentro, 731 fora, sem data excluída', () => {
    const { valid, stale, undated } = filterJobSamples(
      [
        { postedAt: '2024-10-24' },
        { postedAt: '2024-10-23' },
        { postedAt: null },
        { postedAt: '2025-06-01' },
      ],
      GEN_AT,
    );
    expect(valid.length).toBe(2);
    expect(stale).toBe(1);
    expect(undated).toBe(1);
  });

  it('piso: 40% reprova; 60% com tópico a 1 reprova; 3 por tópico + 50% aprova', () => {
    const mk = (kind: string, topic: string) => ({ conceptTags: [topic], lessonPayload: { activityKind: kind } });
    expect(exerciseFloor([mk('exercise', 'a'), mk('theory', 'a'), mk('theory', 'a'), mk('theory', 'a'), mk('theory', 'a')]).ok).toBe(false);
    const thin = [mk('exercise', 'a'), mk('exercise', 'a'), mk('exercise', 'a'), mk('exercise', 'b'), mk('theory', 'a')];
    expect(exerciseFloor(thin).ok).toBe(false); // tópico b com 1
    const ok = [mk('exercise', 'a'), mk('exercise', 'a'), mk('exercise', 'a'), mk('exercise', 'b'), mk('exercise', 'b'), mk('exercise', 'b')];
    expect(exerciseFloor(ok).ok).toBe(true);
  });

  it('gate de ativação: PENDENTE reprova; testes reais + solução aprovam', () => {
    const pending = draftSegment({
      activities: [{ slug: 'x', testCode: '# PENDENTE-AUTORIA-ADMIN: testes', hiddenTests: '', referenceSolution: '', lessonPayload: { activityKind: 'exercise' } }],
    });
    expect(assertSegmentActivatable(pending as never).length).toBeGreaterThan(0);
    expect(assertSegmentActivatable(draftSegment() as never)).toEqual([]);
  });

  it('frescor: vagas sempre frescas; roadmap 90d; vídeos/repos 30d', () => {
    const plan = planFreshResearch({ collectedAt: GEN_AT, id: 'research-x' }, '2026-12-01T00:00:00.000Z');
    expect(plan.jobs.mode).toBe('fresh');
    expect(plan.web.mode).toBe('reused');
    expect(plan.videosRepos.mode).toBe('fresh');
  });
});

describe('TrackGenerationService — draft determinístico', () => {
  it('reserva revisões guiadas para o formulário com proveniência', async () => {
    const svc = new TrackGenerationService();
    await expect(svc.importSegment('guided-candidate', 'projeto', {}, 'admin')).rejects.toThrow('formulário da referência');
  });

  it('registra falha do acervo e não cria draft quando a consulta falha', async () => {
    const error = new Error('Armazenamento de conhecimento indisponível');
    const knowledge = { approvedContext: jest.fn().mockRejectedValue(error) };
    const state = { start: jest.fn().mockResolvedValue(true), fail: jest.fn().mockResolvedValue(undefined) };
    const svc = new TrackGenerationService(undefined, undefined, undefined, undefined, undefined, undefined, undefined, knowledge as never, state as never);
    const build = jest.spyOn(svc, 'buildSegmentDraft');
    const data = {
      goal: 'Python', goalSlug: 'python', stageSlug: 'inicio', stageTitle: 'Início',
      topics: ['funcoes'], stageOrder: 1, trigger: 'T3' as const,
    };
    const processor = new TrackGenerationProcessor(svc);
    await expect(processor.process({ name: 'generate-segment', data } as Job<typeof data>)).rejects.toBe(error);
    expect(knowledge.approvedContext).toHaveBeenCalledWith(['funcoes']);
    expect(state.fail).toHaveBeenCalledWith(data, error);
    expect(build).not.toHaveBeenCalled();
  });

  it('buildSegmentDraft: 1 tópico ⇒ 4 atividades, piso ok, marketAligned só com amostra válida', () => {
    const svc = new TrackGenerationService(undefined, undefined, undefined, undefined, undefined, undefined);
    const { segment, report } = svc.buildSegmentDraft(
      {
        goal: 'desenvolvedor Java', goalSlug: 'desenvolvedor-java', stageSlug: 'java-basico',
        stageTitle: 'Java básico', topics: ['sintaxe'], stageOrder: 1, language: 'java', trigger: 'T4',
      },
      {
        id: 'research-x', collectedAt: GEN_AT, sourcesUnavailable: [],
        market: {
          skills: [
            { skill: 'sintaxe', samples: [{ postedAt: '2025-06-01', sourceUrl: 'https://vagas.example/1' }, { postedAt: '2024-10-23', sourceUrl: 'https://vagas.example/velha' }] },
          ],
        },
      } as never,
      GEN_AT,
      {
        lessons: [{ id: 'python/v1/sintaxe', title: 'Sintaxe', courseName: 'Python', summary: 'Resumo aprovado.', topics: ['sintaxe'], prerequisites: [], difficulty: 'beginner' }],
        entries: [{ slug: 'sintaxe', title: 'Sintaxe KMS', version: 2, summary: 'Conceito aprovado.', markdownExcerpt: '', keyExamples: [], topicIds: ['sintaxe'], courseName: 'Python', lessonTitle: 'Sintaxe', lessonId: 'python/v1/sintaxe' }],
        promptBlock: 'Resumo aprovado.', citation: 'Python — Sintaxe',
      },
    );
    expect((segment.activities as unknown[]).length).toBe(4);
    for (const activity of segment.activities as Array<{ lessonPayload: { knowledgeSources: unknown[]; kmsEntries: unknown[] } }>) {
      expect(activity.lessonPayload.knowledgeSources).toEqual([{ id: 'python/v1/sintaxe' }]);
      expect(activity.lessonPayload.kmsEntries).toEqual([{ slug: 'sintaxe', version: 2 }]);
    }
    expect((report as { marketAligned: boolean }).marketAligned).toBe(true);
    expect((report as { sources: { jobs: { skills: Array<{ skill: string; sampleSize: number }> } } }).sources.jobs.skills[0].sampleSize).toBe(1);
  });

  it('buildSegmentDraft: jobs em sourcesUnavailable ⇒ sem selo de mercado (fail-closed por fonte)', () => {
    const svc = new TrackGenerationService(undefined, undefined, undefined, undefined, undefined, undefined);
    const { report } = svc.buildSegmentDraft(
      {
        goal: 'g', goalSlug: 'g', stageSlug: 's', stageTitle: 'S', topics: ['sintaxe'], stageOrder: 1, trigger: 'T4',
      },
      { id: 'research-x', collectedAt: GEN_AT, sourcesUnavailable: ['jobs'], market: { skills: [{ skill: 'sintaxe', samples: [{ postedAt: '2025-06-01' }] }] } } as never,
      GEN_AT,
    );
    expect((report as { marketAligned: boolean }).marketAligned).toBe(false);
  });
});

describe('TrackGenerationService — redação LLM com teto e backoff', () => {
  it('redação válida aplica descrições; 429 duas vezes ⇒ 3ª tentativa vence (teto 3)', async () => {
    let calls = 0;
    const llm = {
      isAvailable: true,
      complete: async () => {
        calls++;
        if (calls < 3) throw new Error('429 rate limit exceeded');
        return JSON.stringify({ activities: [{ slug: 'java-basico-sintaxe-ex1', description: 'Enunciado redigido pelo modelo.', instructions: 'Resolva.' }] });
      },
    };
    const svc = new TrackGenerationService(undefined, undefined, undefined, llm as never, undefined, undefined);
    const segment = draftSegment();
    const out = await svc.redactSegmentWithLlm(segment as never, { delayMs: async () => undefined });
    expect(out.calls).toBe(3);
    expect(out.applied).toBe(1);
    expect((segment.activities as Array<{ description: string }>)[0].description).toBe('Enunciado redigido pelo modelo.');
    expect(calls).toBe(3);
  });

  it('429 sempre ⇒ falha após 3 tentativas e nada é aplicado', async () => {
    const llm = { isAvailable: true, complete: async () => { throw new Error('429 rate limit exceeded'); } };
    const svc = new TrackGenerationService(undefined, undefined, undefined, llm as never, undefined, undefined);
    await expect(svc.redactSegmentWithLlm(draftSegment() as never, { delayMs: async () => undefined })).rejects.toThrow(/após 3 tentativas/);
  });

  it('sem LLM ⇒ erro explícito (fail-closed, sem redação fingida)', async () => {
    const svc = new TrackGenerationService(undefined, undefined, undefined, undefined, undefined, undefined);
    await expect(svc.redactSegmentWithLlm(draftSegment() as never)).rejects.toThrow(/LLM provider unavailable/);
  });

  it('cliente injetado mas desabilitado não é um LLM disponível', async () => {
    const complete = jest.fn();
    const svc = new TrackGenerationService(undefined, undefined, undefined, { isAvailable: false, complete } as never);
    expect(svc.hasLlm()).toBe(false);
    await expect(svc.redactSegmentWithLlm(draftSegment())).rejects.toThrow(/LLM provider unavailable/);
    expect(complete).not.toHaveBeenCalled();
  });

  it('redação com slug desconhecido é rejeitada (nunca cria atividade)', async () => {
    const llm = { isAvailable: true, complete: async () => JSON.stringify({ activities: [{ slug: 'atividade-inventada', description: 'x', instructions: 'y' }] }) };
    const svc = new TrackGenerationService(undefined, undefined, undefined, llm as never, undefined, undefined);
    await expect(svc.redactSegmentWithLlm(draftSegment() as never, { delayMs: async () => undefined })).rejects.toThrow(/slug desconhecido/);
  });
});

describe('TrackGenerationService — conteúdo completo por IA', () => {
  const interactiveLesson = {
    sections: ['Conceito', 'Prática'].map((title) => ({ title, content: 'Explicação',
      question: { prompt: 'Qual?', options: ['Sim', 'Não'], correctIndex: 0, explanation: 'Veja o conceito.' } })),
    example: { code: 'print(1)', stdin: '', expectedOutput: '1' },
    visual: { type: 'concept-flow', title: 'Como funciona', objects: ['Entrada', 'Resultado'],
      steps: [{ title: 'Entrada', description: 'Veja a entrada.', activeObject: 0 },
        { title: 'Resultado', description: 'Veja o resultado.', activeObject: 1 }] },
  };
  const data = {
    goal: 'Python', goalSlug: 'python', stageSlug: 'funcoes', stageTitle: 'Funções',
    topics: ['funcoes'], stageOrder: 1, language: 'python', trigger: 'T3' as const,
    generationMode: 'ai-complete' as const, includeProject: true,
  };
  const item = (slug: string, theory = false) => ({
    slug, description: 'Enunciado e explicação.', instructions: 'Implemente a função.',
    personalizedGuidance: ['beginner', 'junior', 'mid'].flatMap((level) => [
      { level, careerGoals: [], text: `Orientação ${level}` },
      { level, careerGoals: ['backend'], text: `Orientação backend ${level}` },
    ]),
    ...(theory ? { interactiveLesson } : { initialCode: 'def f(): pass', testCode: 'assert f() == 1',
      hiddenTests: 'assert f() != 0', referenceSolution: 'def f(): return 1',
      negativeSolutions: ['def f(): return 2', 'def f(): return 3'] }),
  });
  const llm = () => ({
    isAvailable: true, providerId: 'test', model: 'test-model', complete: jest.fn()
      .mockResolvedValueOnce(JSON.stringify({ activities: [
        item('funcoes-funcoes-teoria', true), item('funcoes-funcoes-ex1'),
        item('funcoes-funcoes-ex2'), item('funcoes-funcoes-ex3'),
      ] }))
      .mockResolvedValueOnce(JSON.stringify({ activities: [item('funcoes-projeto')] })),
  });

  it('gera teoria, exercícios e projeto em lotes, preservando a revisão em rascunho', async () => {
    const client = llm();
    const service = new TrackGenerationService(undefined, undefined, undefined, client as never);
    const { segment } = service.buildSegmentDraft(data, null);
    const report = await service.generateCompleteSegmentWithLlm(segment, { targetLevel: 'junior', learningObjective: 'Construir uma API' });
    const activities = segment.activities as Array<{ slug: string; description: string; referenceSolution: string; lessonPayload: { activityKind: string; reviewStatus: string } }>;
    expect(activities).toHaveLength(5);
    expect(activities[0].description).toBe('Enunciado e explicação.');
    expect(activities[1].referenceSolution).toBe('def f(): return 1');
    expect(activities[4].lessonPayload).toMatchObject({ activityKind: 'project', reviewStatus: 'draft' });
    expect(activities[0].lessonPayload).toMatchObject({ contentOrigin: 'llm-generated-draft', targetLevel: 'junior', learningObjective: 'Construir uma API' });
    expect(activities[0].lessonPayload).toMatchObject({ personalizedGuidance: expect.arrayContaining([expect.objectContaining({ level: 'beginner' }), expect.objectContaining({ level: 'junior' }), expect.objectContaining({ level: 'mid' })]) });
    expect(activities[0].lessonPayload).toMatchObject({ interactiveLesson });
    expect(client.complete.mock.calls[0][0].messages[1].content).toContain('Construir uma API');
    expect(report).toEqual({ source: 'llm', provider: 'test', model: 'test-model', calls: 2, status: 'draft-unvalidated' });
    expect(client.complete).toHaveBeenCalledWith(expect.objectContaining({ purpose: 'knowledge-generation', jsonMode: true }));
  });

  it('não salva aula interativa ausente ou inválida', async () => {
    const client = llm();
    client.complete.mockReset().mockResolvedValue(JSON.stringify({ activities: [
      { ...item('funcoes-funcoes-teoria', true), interactiveLesson: { ...interactiveLesson, sections: [] } },
      item('funcoes-funcoes-ex1'), item('funcoes-funcoes-ex2'), item('funcoes-funcoes-ex3'),
    ] }));
    const service = new TrackGenerationService(undefined, undefined, undefined, client as never);
    const { segment } = service.buildSegmentDraft(data, null);
    const before = JSON.stringify(segment);
    await expect(service.generateCompleteSegmentWithLlm(segment)).rejects.toThrow('nenhum rascunho foi salvo');
    expect(JSON.stringify(segment)).toBe(before);
  });

  it('rejeita geração sem visualização ou com índice de objeto inválido', async () => {
    for (const visual of [undefined, { ...interactiveLesson.visual, steps: [{ title: 'Passo', description: 'Descrição', activeObject: 2 }, interactiveLesson.visual.steps[0]] }]) {
      const client = llm();
      client.complete.mockReset().mockResolvedValue(JSON.stringify({ activities: [
        { ...item('funcoes-funcoes-teoria', true), interactiveLesson: { ...interactiveLesson, visual } },
        item('funcoes-funcoes-ex1'), item('funcoes-funcoes-ex2'), item('funcoes-funcoes-ex3'),
      ] }));
      const service = new TrackGenerationService(undefined, undefined, undefined, client as never);
      const { segment } = service.buildSegmentDraft(data, null);
      const before = JSON.stringify(segment);
      await expect(service.generateCompleteSegmentWithLlm(segment)).rejects.toThrow('nenhum rascunho foi salvo');
      expect(JSON.stringify(segment)).toBe(before);
    }
  });

  it('não aplica lote parcial se uma resposta posterior for inválida', async () => {
    const client = llm();
    client.complete.mockReset().mockResolvedValueOnce(JSON.stringify({ activities: [
      item('funcoes-funcoes-teoria', true), item('funcoes-funcoes-ex1'),
      item('funcoes-funcoes-ex2'), item('funcoes-funcoes-ex3'),
    ] })).mockResolvedValue(JSON.stringify({ activities: [item('slug-inventado')] }));
    const service = new TrackGenerationService(undefined, undefined, undefined, client as never);
    const { segment } = service.buildSegmentDraft(data, null);
    const before = JSON.stringify(segment);
    await expect(service.generateCompleteSegmentWithLlm(segment)).rejects.toThrow('nenhum rascunho foi salvo');
    expect(JSON.stringify(segment)).toBe(before);
    expect(client.complete).toHaveBeenCalledTimes(4);
  });

  it('não salva rascunho quando faltam orientações para algum nível', async () => {
    const client = llm();
    const incomplete = { ...item('funcoes-funcoes-teoria', true),
      personalizedGuidance: [{ level: 'beginner', careerGoals: [], text: 'Comece pelo básico.' }] };
    client.complete.mockReset().mockResolvedValue(JSON.stringify({ activities: [
      incomplete, item('funcoes-funcoes-ex1'), item('funcoes-funcoes-ex2'), item('funcoes-funcoes-ex3'),
    ] }));
    const service = new TrackGenerationService(undefined, undefined, undefined, client as never);
    const { segment } = service.buildSegmentDraft(data, null);
    const before = JSON.stringify(segment);
    await expect(service.generateCompleteSegmentWithLlm(segment)).rejects.toThrow('nenhum rascunho foi salvo');
    expect(JSON.stringify(segment)).toBe(before);
  });

  it('recusa campos incompletos e não registra o rascunho', async () => {
    const client = llm();
    client.complete.mockReset().mockResolvedValue(JSON.stringify({ activities: [
      item('funcoes-funcoes-teoria', true), { ...item('funcoes-funcoes-ex1'), hiddenTests: '' },
      item('funcoes-funcoes-ex2'), item('funcoes-funcoes-ex3'),
    ] }));
    const service = new TrackGenerationService(undefined, undefined, undefined, client as never);
    const { segment } = service.buildSegmentDraft(data, null);
    await expect(service.generateCompleteSegmentWithLlm(segment)).rejects.toThrow('nenhum rascunho foi salvo');
    expect(client.complete).toHaveBeenCalledTimes(3);
  });

  it('não substitui falha do provedor por conteúdo fictício', async () => {
    const client = llm();
    client.complete.mockReset().mockRejectedValue(new Error('provedor indisponível'));
    const service = new TrackGenerationService(undefined, undefined, undefined, client as never);
    const { segment } = service.buildSegmentDraft(data, null);
    await expect(service.generateCompleteSegmentWithLlm(segment)).rejects.toThrow('provedor indisponível');
    expect(client.complete).toHaveBeenCalledTimes(1);
  });

  it('recusa geração completa indisponível e limita a quantidade de tópicos', () => {
    const noProvider = new TrackGenerationService();
    expect(() => noProvider.validateGenerationOptions(data)).toThrow('provedor');
    const service = new TrackGenerationService(undefined, undefined, undefined, llm() as never);
    expect(() => service.validateGenerationOptions({ ...data, topics: ['a', 'b', 'c', 'd'] })).toThrow('1 a 3 tópicos');
    expect(() => service.validateGenerationOptions({ ...data, generationMode: 'template' })).toThrow('projeto gerado');
  });
});

describe('TrackGenerationProcessor — conteúdo por IA', () => {
  const data = {
    goal: 'Python', goalSlug: 'python', stageSlug: 'funcoes', stageTitle: 'Funções',
    topics: ['funcoes'], stageOrder: 1, trigger: 'T3' as const, generationMode: 'ai-complete' as const,
  };
  function setup() {
    const report: Record<string, unknown> = { marketAligned: false };
    const service = {
      state: { start: jest.fn().mockResolvedValue(true), fail: jest.fn() },
      validateGenerationOptions: jest.fn(), collectFreshResearch: jest.fn().mockResolvedValue(null),
      approvedContext: jest.fn().mockResolvedValue({ promptBlock: '' }),
      buildSegmentDraft: jest.fn().mockReturnValue({ segment: { activities: [{}] }, report }),
      generateCompleteSegmentWithLlm: jest.fn().mockResolvedValue({ source: 'llm', status: 'draft-unvalidated' }),
      writeSegmentFiles: jest.fn().mockResolvedValue(undefined),
    };
    return { service, report, processor: new TrackGenerationProcessor(service as never) };
  }
  it('salva somente após geração completa, com proveniência não validada', async () => {
    const { processor, service, report } = setup();
    await processor.process({ name: 'generate-segment', data } as Job<typeof data>);
    expect(service.writeSegmentFiles).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      aiGeneration: { source: 'llm', status: 'draft-unvalidated' },
    }));
    expect(report.aiGeneration).toEqual({ source: 'llm', status: 'draft-unvalidated' });
  });
  it('marca falha sem salvar quando a geração falha', async () => {
    const { processor, service } = setup();
    const error = new Error('IA indisponível');
    service.generateCompleteSegmentWithLlm.mockRejectedValue(error);
    await expect(processor.process({ name: 'generate-segment', data } as Job<typeof data>)).rejects.toBe(error);
    expect(service.writeSegmentFiles).not.toHaveBeenCalled();
    expect(service.state.fail).toHaveBeenCalledWith(data, error);
  });
});

describe('TrackGenerationService — fila, aprovação e progresso', () => {
  const state = {
    prepare: jest.fn().mockResolvedValue({ status: 'planned' }),
    track: jest.fn().mockResolvedValue({ stages: [{ stageSlug: 'java-basico', topics: ['sintaxe'] }, { stageSlug: 'spring-boot', topics: ['spring-boot'] }] }),
    list: jest.fn().mockResolvedValue([
      { stageSlug: 'java-basico', title: 'Java básico', order: 1, status: 'active' },
      { stageSlug: 'spring-boot', title: 'Spring Boot', order: 2, status: 'planned' },
    ]),
  };
  it('limita tentativas automáticas de job com IA e rejeita opções diferentes em job existente', async () => {
    const queue = { getJob: jest.fn().mockResolvedValue(null), add: jest.fn() };
    const provider = { isAvailable: true };
    const service = new TrackGenerationService(queue as never, undefined, undefined, provider as never, undefined, undefined, undefined, undefined, state as never);
    const data = { goal: 'g', goalSlug: 'g', stageSlug: 's', stageTitle: 'S', topics: ['a'], stageOrder: 1,
      trigger: 'T3' as const, generationMode: 'ai-complete' as const, includeProject: true };
    await service.enqueueSegment(data);
    expect(queue.add).toHaveBeenCalledWith('generate-segment', data, expect.objectContaining({ attempts: 1 }));
    queue.getJob.mockResolvedValue({ data: { generationMode: 'template' }, getState: async () => 'waiting' });
    await expect(service.enqueueSegment(data)).rejects.toThrow('outras opções de geração');
  });

  it('enqueue dedupa job existente (T1+T2 ⇒ 1 job)', async () => {
    const added: Array<unknown> = [];
    const fakeQueue = {
      getJob: async () => ({ data: {}, getState: async () => 'waiting' }),
      add: async (...a: unknown[]) => { added.push(a); return {}; },
    };
    const svc = new TrackGenerationService(fakeQueue as never, undefined, undefined, undefined, undefined, undefined, undefined, undefined, state as never);
    const res = await svc.enqueueSegment({
      goal: 'g', goalSlug: 'g', stageSlug: 's', stageTitle: 'S', topics: ['a'], stageOrder: 1, trigger: 'T2',
    });
    expect(res.deduped).toBe(true);
    expect(added.length).toBe(0);
    const fakeQueue2 = { getJob: async () => null, add: async (...a: unknown[]) => { added.push(a); return {}; } };
    const svc2 = new TrackGenerationService(fakeQueue2 as never, undefined, undefined, undefined, undefined, undefined, undefined, undefined, state as never);
    const res2 = await svc2.enqueueSegment({
      goal: 'g', goalSlug: 'g', stageSlug: 's', stageTitle: 'S', topics: ['a'], stageOrder: 1, trigger: 'T1',
    });
    expect(res2.queued).toBe(true);
    expect(res2.jobId).toBe('track-g-seg-1-v1');
    // H2 (complemento): o job é criado com retry até 3 + backoff exponencial.
    expect((added[0] as Array<unknown>)[2]).toMatchObject({ jobId: 'track-g-seg-1-v1', attempts: 3, backoff: { type: 'exponential' } });
    expect(() => Reflect.get(Job.prototype, 'validateOptions').call({ opts: { jobId: res2.jobId }, name: 'generate-segment' }, { data: '{}' })).not.toThrow();
  });

  it('retoma o job falho em vez de adicionar novamente o mesmo ID', async () => {
    const job = { data: {}, getState: jest.fn().mockResolvedValue('failed'), retry: jest.fn().mockResolvedValue(undefined) };
    const queue = { getJob: jest.fn().mockResolvedValue(job), add: jest.fn() };
    const svc = new TrackGenerationService(queue as never, undefined, undefined, undefined, undefined, undefined, undefined, undefined, state as never);
    await svc.enqueueSegment({ goal: 'g', goalSlug: 'g', stageSlug: 's', stageTitle: 'S', topics: ['a'], stageOrder: 1, trigger: 'T3' });
    expect(job.retry).toHaveBeenCalledWith('failed');
    expect(queue.add).not.toHaveBeenCalled();
  });

  it('T1 (complemento): concluir seg. 1 enfileira seg. 2 planned; anterior incompleto ⇒ no-op', async () => {
    const fakePrisma = {
      course: {
        findUnique: async () => ({
          id: 'course-1',
          activities: [
            { id: 'a1', slug: 'jb-ex1', order: 1, lessonPayload: { segment: { stageSlug: 'java-basico' } } },
            { id: 'a2', slug: 'jb-ex2', order: 2, lessonPayload: { segment: { stageSlug: 'java-basico' } } },
          ],
        }),
      },
      submission: { findMany: async () => [{ activityId: 'a1' }, { activityId: 'a2' }] },
    };
    const added: Array<unknown> = [];
    const fakeQueue = { getJob: async () => null, add: async (...a: unknown[]) => { added.push(a); return {}; } };
    const svc = new TrackGenerationService(fakeQueue as never, undefined, undefined, undefined, undefined, fakePrisma as never, undefined, undefined, state as never);
    const res = await svc.triggerNextAfterCompletion({ goalSlug: 'desenvolvedor-java', courseSlug: 'curso-x', userId: 'user-1' });
    expect(res.action).toBe('queued');
    expect(res.completedStageSlug).toBe('java-basico');
    expect(res.nextStageSlug).toBe('spring-boot');
    expect(res.jobId).toBe('track-desenvolvedor-java-seg-2-v1');
    expect((added[0] as Array<unknown>)[1]).toMatchObject({ trigger: 'T1', stageSlug: 'spring-boot' });
    // Anterior incompleto ⇒ no-op, sem job.
    const fakePrisma2 = {
      course: { findUnique: async () => ({
        id: 'course-1',
        activities: [{ id: 'a1', slug: 'jb-ex1', order: 1, lessonPayload: { segment: { stageSlug: 'java-basico' } } }],
      }) },
      submission: { findMany: async () => [] },
    };
    const added2: Array<unknown> = [];
    const svc2 = new TrackGenerationService({ getJob: async () => null, add: async (...a: unknown[]) => { added2.push(a); return {}; } } as never, undefined, undefined, undefined, undefined, fakePrisma2 as never, undefined, undefined, state as never);
    const res2 = await svc2.triggerNextAfterCompletion({ goalSlug: 'desenvolvedor-java', courseSlug: 'curso-x', userId: 'user-1' });
    expect(res2.action).toBe('noop');
    expect(added2.length).toBe(0);
  });

  it('segmentProgress deriva completed de Submission passed (sem campo novo)', async () => {
    const fakePrisma = {
      course: {
        findUnique: async () => ({
          id: 'course-1',
          activities: [
            { id: 'a1', slug: 's1-ex1', order: 1, lessonPayload: { segment: { stageSlug: 's1' } } },
            { id: 'a2', slug: 's1-ex2', order: 2, lessonPayload: { segment: { stageSlug: 's1' } } },
            { id: 'a3', slug: 's2-ex1', order: 3, lessonPayload: { segment: { stageSlug: 's2' } } },
          ],
        }),
      },
      submission: {
        findMany: async () => [{ activityId: 'a1' }, { activityId: 'a2' }],
      },
    };
    const svc = new TrackGenerationService(undefined, undefined, undefined, undefined, undefined, fakePrisma as never);
    const progress = await svc.segmentProgress('user-1', 'curso-x');
    expect(progress.segments.find((s) => s.stageSlug === 's1')?.completed).toBe(true);
    expect(progress.segments.find((s) => s.stageSlug === 's2')?.completed).toBe(false);
    expect(progress.currentStageSlug).toBe('s2');
  });
});

describe('TechVersionResolver', () => {
  const fetchStub = (routes: Record<string, unknown>) => async (url: string) => {
    for (const [prefix, body] of Object.entries(routes)) {
      if (url.startsWith(prefix)) return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
    }
    return { ok: false, status: 404, json: async () => null, text: async () => '' };
  };

  it('endoflife confirma versão estável; pré-release nunca vence', async () => {
    const resolver = new TechVersionResolver(fetchStub({
      'https://endoflife.date/api/java.json': { latest: '26-beta1', lts: '25' },
    }) as never);
    const out = await resolver.resolve('java');
    expect(out.version).toBe('25'); // beta descartado, lts estável vence
    expect(out.status).toBe('confirmed');
    expect(out.source).toMatch(/endoflife/);
  });

  it('sem fonte ⇒ unconfirmed com version null e lastKnown rotulado, nunca número chutado', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'tech-versions-'));
    writeFileSync(join(dir, 'tech-versions.json'), JSON.stringify({ java: { version: '25' } }));
    const resolver = new TechVersionResolver(fetchStub({}) as never, join(dir, 'tech-versions.json'));
    const out = await resolver.resolve('java');
    expect(out.version).toBeNull();
    expect(out.status).toBe('unconfirmed');
    expect(out.lastKnown).toBe('25');
  });

});
