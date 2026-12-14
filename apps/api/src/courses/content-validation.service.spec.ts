import { ContentValidationService } from './content-validation.service';
import { contentHash, parsePipelineSnapshot } from '../knowledge/track-generation/pipeline-content';

describe('ContentValidationService', () => {
  const runner = { executeInSandbox: jest.fn(), executePractice: jest.fn() };
  const service = new ContentValidationService({} as never, runner as never);
  const activity = {
    slug: 'soma', language: 'python' as const, initialCode: 'def soma(a, b):\n    pass',
    testCode: 'assert soma(1, 2) == 3', hiddenTests: 'assert soma(0, 0) == 0',
    referenceSolution: 'def soma(a, b):\n    return a + b',
    timeLimitMs: 5000, memoryLimitMb: 256, lessonPayload: { activityKind: 'exercise' },
  };
  const passed = {
    status: 'passed', kind: 'passed', maxScore: 2, score: 2, durationMs: 10,
    testCases: [{ passed: true }, { passed: true, isHidden: true }],
  };

  beforeEach(() => { runner.executeInSandbox.mockReset(); runner.executePractice.mockReset(); });

  const interactiveLesson = {
    sections: ['Primeira', 'Segunda'].map((title) => ({ title, content: 'Texto',
      question: { prompt: 'Pergunta?', options: ['Sim', 'Não'], correctIndex: 0, explanation: 'Explicação' } })),
    example: { code: 'print(1)', stdin: '', expectedOutput: '1' },
  };
  const theory = { ...activity, lessonPayload: { activityKind: 'theory', interactiveLesson } };

  it('valida campos interativos na revisão sem alterar aulas antigas', () => {
    const snapshot = { trackSlug: 'python', stageSlug: 'basico', title: 'Básico', order: 1,
      activities: [{ ...theory, title: 'Aula', description: 'Texto', instructions: '', conceptTags: [] }] };
    expect(parsePipelineSnapshot(snapshot).activities[0].lessonPayload).toEqual(theory.lessonPayload);
    const invalidSection = { ...interactiveLesson.sections[0], question: { ...interactiveLesson.sections[0].question, correctIndex: 2 } };
    expect(() => parsePipelineSnapshot({ ...snapshot, activities: [{ ...snapshot.activities[0],
      lessonPayload: { activityKind: 'theory', interactiveLesson: { ...interactiveLesson, sections: [invalidSection, interactiveLesson.sections[1]] } } }] })).toThrow('Aula interativa inválida');
    const old = { ...snapshot, activities: [{ ...snapshot.activities[0], lessonPayload: { activityKind: 'theory' } }] };
    expect(parsePipelineSnapshot(old).activities[0].lessonPayload).toEqual({ activityKind: 'theory' });
  });

  it('valida o exemplo interativo e ainda exige exercício validado', async () => {
    runner.executePractice.mockResolvedValue({ status: 'passed', stdout: '1\n' });
    runner.executeInSandbox.mockResolvedValueOnce(passed).mockResolvedValueOnce({ ...passed, status: 'failed', testCases: [{ passed: false }] });
    await service.validateActivities([theory, activity]);
    expect(runner.executePractice).toHaveBeenCalledWith('python', 'print(1)', { stdin: '', timeLimitMs: 5000, memoryLimitMb: 256 });
    await expect(service.validateActivities([theory])).rejects.toThrow('pelo menos um exercício');
  });

  it.each([
    [{ status: 'error', kind: 'sandbox_unavailable', stdout: '' }, 'exemplo não executou'],
    [{ status: 'passed', stdout: '2' }, 'saída do exemplo diverge'],
  ])('bloqueia exemplo com falha ou saída incorreta', async (result, message) => {
    runner.executePractice.mockResolvedValue(result);
    await expect(service.validateActivities([theory, activity])).rejects.toThrow(message);
    expect(runner.executeInSandbox).not.toHaveBeenCalled();
  });

  it('rejeita aula interativa malformada e não executa teoria antiga', async () => {
    await expect(service.validateActivities([{ ...theory, lessonPayload: { activityKind: 'theory', interactiveLesson: {} } }])).rejects.toThrow('aula interativa inválida');
    const invalidVisual = { type: 'concept-flow', title: 'Visual', objects: ['A', 'B'],
      steps: [{ title: 'Um', description: 'Primeiro', activeObject: 0 }, { title: 'Dois', description: 'Segundo', activeObject: 5 }] };
    await expect(service.validateActivities([{ ...theory, lessonPayload: { activityKind: 'theory', interactiveLesson: { ...interactiveLesson, visual: invalidVisual } } }])).rejects.toThrow('aula interativa inválida');
    await expect(service.validateActivities([{ ...activity, lessonPayload: { activityKind: 'theory' } }])).rejects.toThrow('pelo menos um exercício');
    expect(runner.executePractice).not.toHaveBeenCalled();
  });

  it('executa referência, testes públicos/ocultos e controle negativo no sandbox', async () => {
    runner.executeInSandbox.mockResolvedValueOnce(passed).mockResolvedValueOnce({ ...passed, status: 'failed', kind: 'failed', testCases: [{ passed: false }] });
    const result = await service.validateActivities([activity]);
    expect(result.activities).toEqual([{ slug: 'soma', publicTests: 1, hiddenTests: 1, durationMs: 20 }]);
    expect(runner.executeInSandbox).toHaveBeenNthCalledWith(1, expect.objectContaining({ code: activity.referenceSolution, testScript: activity.testCode, hiddenTests: activity.hiddenTests }));
    expect(runner.executeInSandbox).toHaveBeenNthCalledWith(2, expect.objectContaining({ code: activity.initialCode }));
  });

  it.each(['compile_error', 'runtime_error', 'sandbox_unavailable', 'timeout'])('reprova referência com %s sem publicar', async (kind) => {
    runner.executeInSandbox.mockResolvedValueOnce({ ...passed, status: 'error', kind, testCases: [] });
    await expect(service.validateActivities([activity])).rejects.toThrow('referência reprovada');
    expect(runner.executeInSandbox).toHaveBeenCalledTimes(1);
  });

  it('reprova teste tautológico e sandbox indisponível no controle negativo', async () => {
    runner.executeInSandbox.mockResolvedValueOnce(passed).mockResolvedValueOnce(passed);
    await expect(service.validateActivities([activity])).rejects.toThrow('também aprovam o código inicial');
    runner.executeInSandbox.mockResolvedValueOnce(passed).mockResolvedValueOnce({ status: 'error', kind: 'sandbox_unavailable', testCases: [] });
    await expect(service.validateActivities([activity])).rejects.toThrow('inconclusivo');
  });

  it('reprova comentários, ausência de teste público e curso sem exercícios', async () => {
    runner.executeInSandbox.mockResolvedValueOnce({ ...passed, maxScore: 0, testCases: [] });
    await expect(service.validateActivities([{ ...activity, testCode: '# comentário', hiddenTests: '' }])).rejects.toThrow('referência reprovada');
    runner.executeInSandbox.mockResolvedValueOnce({ ...passed, testCases: [{ passed: true, isHidden: true }] });
    await expect(service.validateActivities([activity])).rejects.toThrow('nenhum teste público');
    await expect(service.validateActivities([{ ...activity, lessonPayload: { activityKind: 'theory' } }])).rejects.toThrow('pelo menos um exercício');
  });

  it('bloqueia testes que deixam passar uma solução incorreta', async () => {
    runner.executeInSandbox
      .mockResolvedValueOnce(passed)
      .mockResolvedValueOnce({ ...passed, status: 'failed', kind: 'failed', testCases: [{ passed: false }] })
      .mockResolvedValueOnce(passed);
    await expect(service.validateActivities([{ ...activity, negativeSolutions: ['def soma(a,b): return a', 'def soma(a,b): return b'] }]))
      .rejects.toThrow('testes aprovam uma solução incorreta');
  });

  it('valida dois controles incorretos no Piston e registra a quantidade', async () => {
    const mutation = { ...passed, status: 'failed', kind: 'failed', testCases: [{ passed: true }, { passed: false }] };
    runner.executeInSandbox.mockResolvedValueOnce(passed)
      .mockResolvedValueOnce({ ...passed, status: 'failed', kind: 'failed', testCases: [{ passed: false }] })
      .mockResolvedValueOnce(mutation).mockResolvedValueOnce(mutation);
    const result = await service.validateActivities([{ ...activity, negativeSolutions: ['def soma(a,b): return a', 'def soma(a,b): return b'] }]);
    expect(result.activities[0]).toMatchObject({ negativeSolutionsChecked: 2, durationMs: 40 });
  });

  it('não conta erro de compilação como detecção de solução incorreta', async () => {
    runner.executeInSandbox.mockResolvedValueOnce(passed)
      .mockResolvedValueOnce({ ...passed, status: 'failed', kind: 'failed', testCases: [{ passed: false }] })
      .mockResolvedValueOnce({ ...passed, status: 'failed', kind: 'compile_error', testCases: [{ passed: false, kind: 'compile_error' }] });
    await expect(service.validateActivities([{ ...activity, negativeSolutions: ['inválido', 'def soma(a,b): return b'] }]))
      .rejects.toThrow('controle de qualidade inconclusivo');
  });

  it('não publica atividade marcada sem seus controles privados', async () => {
    await expect(service.validateActivities([{ ...activity, lessonPayload: { activityKind: 'exercise', testQualityControls: 'required' } }]))
      .rejects.toThrow('controles de qualidade obrigatórios ausentes');
    expect(runner.executeInSandbox).not.toHaveBeenCalled();
  });

  it('reaplica controles privados da revisão ao publicar uma trilha', async () => {
    const controls = ['def soma(a,b): return a', 'def soma(a,b): return b'];
    const snapshot = parsePipelineSnapshot({ trackSlug: 'python', stageSlug: 'basico', title: 'Básico', order: 1,
      activities: [{ ...activity, title: 'Soma', description: 'Some', instructions: '', conceptTags: [], negativeSolutions: controls }] });
    const prisma = { course: { findMany: jest.fn().mockResolvedValue([{ id: 'course', activities: [activity],
      pipelineRevision: { payload: snapshot, contentHash: contentHash(snapshot) } }]) } };
    const publication = new ContentValidationService(prisma as never, runner as never);
    runner.executeInSandbox.mockResolvedValueOnce(passed)
      .mockResolvedValueOnce({ ...passed, status: 'failed', kind: 'failed', testCases: [{ passed: false }] })
      .mockResolvedValueOnce(passed);
    await expect(publication.validateCourses(['course'])).rejects.toThrow('testes aprovam uma solução incorreta');
    expect(runner.executeInSandbox).toHaveBeenLastCalledWith(expect.objectContaining({ code: controls[0] }));
  });
});
