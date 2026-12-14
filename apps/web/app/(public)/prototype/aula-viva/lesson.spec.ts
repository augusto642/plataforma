import { describe, expect, it } from 'vitest';
import { exercises } from './lesson';
import { judgeExecution, normalizeOutput, parsePythonError, type SandboxExecution } from './piston';
import { buildTrace, judgePrediction, programLines } from './trace';

function execution(overrides: Partial<SandboxExecution>): SandboxExecution {
  return { status: 'passed', kind: 'passed', durationMs: 40, stdout: '', stderr: '', ...overrides };
}

describe('simulação do laço for', () => {
  it('alterna entre pegar um item e acumular, na ordem da lista', () => {
    const trace = buildTrace([12, 8, 5]);
    expect(trace.map((step) => step.phase)).toEqual([
      'inicio', 'lista', 'acumulador', 'pega', 'soma', 'pega', 'soma', 'pega', 'soma', 'fim', 'saida',
    ]);
    expect(trace.filter((step) => step.phase === 'soma').map((step) => step.total)).toEqual([12, 20, 25]);
    expect(trace[5]).toMatchObject({ line: 3, current: 1, visited: 1, lap: 2, preco: 8, total: 12 });
    expect(trace[6].calc).toEqual({ left: 12, right: 8, result: 20 });
    expect(trace.at(-1)).toMatchObject({ line: 5, output: '25', preco: 5 });
  });

  it('mantém cada passo dentro das linhas do programa exibido', () => {
    const values = [3, 15];
    const lines = programLines(values).length;
    expect(buildTrace(values).every((step) => step.line >= 0 && step.line <= lines)).toBe(true);
    expect(programLines(values)[0]).toBe('precos = [3, 15]');
  });

  it('não executa o corpo para uma lista vazia', () => {
    const trace = buildTrace([]);
    expect(trace.map((step) => step.phase)).toEqual(['inicio', 'lista', 'acumulador', 'fim', 'saida']);
    expect(trace.at(-1)).toMatchObject({ output: '0', preco: null, total: 0 });
  });

  it('reconhece confusões comuns no palpite da saída', () => {
    expect(judgePrediction([12, 8, 5], 25)).toBe('correct');
    expect(judgePrediction([12, 8, 5], 5)).toBe('last-item');
    expect(judgePrediction([12, 8, 5], 12)).toBe('first-item');
    expect(judgePrediction([12, 8, 5], 3)).toBe('lap-count');
    expect(judgePrediction([1, 1, 1], 3)).toBe('correct');
    expect(judgePrediction([], 0)).toBe('correct');
    expect(judgePrediction([12, 8, 5], 99)).toBe('other');
  });
});

describe('retorno formativo dos exercícios', () => {
  const [soma, contagem] = exercises;
  const loopCode = 'pontos = [10, 20, 30]\ntotal = 0\nfor ponto in pontos:\n    total = total + ponto\nprint(total)\n';

  it('aceita a saída esperada somente quando o código usa um laço', () => {
    expect(judgeExecution(soma, loopCode, execution({ stdout: '60\n' }))).toEqual({ kind: 'correct' });
    expect(judgeExecution(soma, 'print(60)', execution({ stdout: '60\r\n' }))).toEqual({ kind: 'needs_loop' });
  });

  it('explica saídas incorretas previsíveis de cada exercício', () => {
    const replaced = judgeExecution(soma, loopCode, execution({ stdout: '30\n' }));
    expect(replaced).toMatchObject({ kind: 'wrong_output', received: '30' });
    expect(replaced.kind === 'wrong_output' && replaced.hint).toContain('último item');
    const everyLap = judgeExecution(soma, loopCode, execution({ stdout: '10\n30\n60\n' }));
    expect(everyLap.kind === 'wrong_output' && everyLap.hint).toContain('dentro do laço');
    const summed = judgeExecution(contagem, loopCode, execution({ stdout: '26' }));
    expect(summed.kind === 'wrong_output' && summed.hint).toContain('contar');
    expect(judgeExecution(soma, loopCode, execution({ stdout: '  \n' }))).toEqual({ kind: 'no_output' });
  });

  it('nunca trata uma falha do sandbox como resposta avaliada', () => {
    const unavailable = execution({ status: 'error', kind: 'sandbox_unavailable', stdout: '60', errorMessage: 'Fila cheia.' });
    expect(judgeExecution(soma, loopCode, unavailable)).toEqual({ kind: 'sandbox_unavailable', message: 'Fila cheia.' });
    expect(judgeExecution(soma, loopCode, execution({ status: 'failed', kind: 'timeout', stdout: '60' }))).toEqual({ kind: 'timeout' });
    expect(judgeExecution(soma, loopCode, execution({ status: 'failed', kind: 'unsupported' })).kind).toBe('not_executed');
  });

  it('identifica o erro e a linha em um traceback do Python', () => {
    const stderr = 'Traceback (most recent call last):\n  File "/piston/jobs/x/main.py", line 4, in <module>\n    total = total + pontoo\nNameError: name \'pontoo\' is not defined\n';
    const verdict = judgeExecution(soma, loopCode, execution({ status: 'failed', kind: 'runtime_error', stderr }));
    expect(verdict).toMatchObject({ kind: 'program_error', error: { name: 'NameError', line: 4 } });
    expect(parsePythonError('  File "main.py", line 3\n    for ponto in pontos\n                       ^\nSyntaxError: expected \':\'\n'))
      .toMatchObject({ name: 'SyntaxError', line: 3, message: "expected ':'" });
    expect(parsePythonError('Killed')).toBeNull();
  });

  it('ignora diferenças de fim de linha e espaços finais na comparação', () => {
    expect(normalizeOutput('60  \r\n\r\n')).toBe('60');
    expect(normalizeOutput('1\r\n2 \n')).toBe('1\n2');
  });
});
