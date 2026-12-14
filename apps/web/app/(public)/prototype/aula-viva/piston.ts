import { API_BASE, apiFetch } from '../../../lib/apiClient';

/**
 * Execução dos exercícios: o código do aluno vai para POST /submissions/playground,
 * que o encaminha ao sandbox Piston. Nada é executado no navegador nem no processo
 * da API. Sem resposta válida do sandbox, o resultado é uma falha explícita: não
 * existe execução alternativa, avaliação local nem XP.
 */

export interface SandboxExecution {
  status: 'passed' | 'failed' | 'error';
  kind: string;
  durationMs: number;
  stdout: string;
  stderr: string;
  errorMessage?: string;
}

export type RunOutcome =
  | { state: 'executed'; execution: SandboxExecution }
  | { state: 'unauthenticated' }
  | { state: 'rate_limited' }
  | { state: 'rejected' }
  | { state: 'unreachable' };

export interface Exercise {
  id: string;
  title: string;
  statement: string;
  starter: string;
  expected: string;
  /** Dicas progressivas, sem entregar a solução pronta. */
  hints: string[];
  /** Retorno específico para saídas incorretas previsíveis. */
  outputHints: Record<string, string>;
}

function isExecution(value: unknown): value is SandboxExecution {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.kind === 'string' && typeof candidate.status === 'string'
    && typeof candidate.stdout === 'string' && typeof candidate.stderr === 'string';
}

export async function runInSandbox(code: string, signal?: AbortSignal): Promise<RunOutcome> {
  let response: Response;
  try {
    response = await apiFetch(`${API_BASE}/submissions/playground`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: 'python', code, stdin: '' }),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    return { state: 'unreachable' };
  }
  if (response.status === 401) return { state: 'unauthenticated' };
  if (response.status === 429) return { state: 'rate_limited' };
  if (!response.ok) return { state: 'rejected' };
  try {
    const body: unknown = await response.json();
    return isExecution(body) ? { state: 'executed', execution: body } : { state: 'rejected' };
  } catch {
    return { state: 'rejected' };
  }
}

export function normalizeOutput(output: string): string {
  return output.replace(/\r\n/g, '\n').split('\n').map((line) => line.trimEnd()).join('\n').trim();
}

export interface PythonError {
  name: string;
  message: string;
  line: number | null;
  explanation: string;
}

const ERROR_EXPLANATIONS: Record<string, string> = {
  IndentationError: 'A indentação está inconsistente. As linhas do corpo do laço precisam do mesmo recuo (4 espaços) logo abaixo da linha do for.',
  TabError: 'Há mistura de tabulações e espaços na indentação. Use apenas espaços.',
  SyntaxError: 'Python não conseguiu ler esta linha. Confira se a linha do for termina com dois-pontos e se parênteses e aspas estão fechados.',
  NameError: 'Um nome foi usado antes de existir. Confira a grafia: Python diferencia cada letra, inclusive maiúsculas e minúsculas.',
  TypeError: 'A operação recebeu valores de tipos incompatíveis, por exemplo somar texto com número.',
  ZeroDivisionError: 'O programa tentou dividir por zero.',
  IndexError: 'O programa pediu uma posição que não existe na lista.',
  ValueError: 'Um valor tem o tipo certo, mas um conteúdo que a operação não aceita.',
};

/** Extrai o tipo, a mensagem e a linha do último erro de um traceback do Python. */
export function parsePythonError(stderr: string): PythonError | null {
  const lines = stderr.replace(/\r\n/g, '\n').split('\n').map((line) => line.trim()).filter(Boolean);
  for (let index = lines.length - 1; index >= 0; index--) {
    const match = /^([A-Za-z_][\w.]*(?:Error|Exception|Interrupt))(?::\s*(.*))?$/.exec(lines[index]);
    if (!match) continue;
    const name = match[1].split('.').pop() ?? match[1];
    const lineNumbers = [...stderr.matchAll(/line (\d+)/g)].map((item) => Number(item[1]));
    return {
      name,
      message: match[2] ?? '',
      line: lineNumbers.length ? lineNumbers[lineNumbers.length - 1] : null,
      explanation: ERROR_EXPLANATIONS[name] ?? 'O programa parou por causa de um erro. Leia a última linha da mensagem: ela diz o tipo do erro e o motivo.',
    };
  }
  return null;
}

export type Verdict =
  | { kind: 'correct' }
  | { kind: 'needs_loop' }
  | { kind: 'wrong_output'; received: string; hint: string }
  | { kind: 'no_output' }
  | { kind: 'program_error'; error: PythonError | null }
  | { kind: 'timeout' }
  | { kind: 'output_limit' }
  | { kind: 'sandbox_unavailable'; message: string }
  | { kind: 'not_executed'; message: string };

const LOOP_PATTERN = /^[ \t]*for[ \t]+[^\n]+[ \t]+in[ \t]+[^\n]+:/m;

/**
 * Retorno formativo sobre uma execução real. Compara apenas a saída visível do
 * exercício; não substitui os testes de avaliação dos cursos e não concede XP.
 */
export function judgeExecution(exercise: Exercise, code: string, execution: SandboxExecution): Verdict {
  if (execution.kind === 'sandbox_unavailable') {
    return { kind: 'sandbox_unavailable', message: execution.errorMessage ?? '' };
  }
  if (execution.kind === 'timeout') return { kind: 'timeout' };
  if (execution.kind === 'output_limit') return { kind: 'output_limit' };
  if (execution.kind === 'unsupported') {
    return { kind: 'not_executed', message: execution.errorMessage ?? 'Esta linguagem não está disponível no sandbox.' };
  }
  if (execution.status !== 'passed') {
    return { kind: 'program_error', error: parsePythonError(execution.stderr) };
  }
  const received = normalizeOutput(execution.stdout);
  if (!received) return { kind: 'no_output' };
  if (received !== normalizeOutput(exercise.expected)) {
    return {
      kind: 'wrong_output',
      received,
      hint: exercise.outputHints[received] ?? 'Acompanhe o valor da variável a cada volta, como na visualização, e compare com o que você esperava.',
    };
  }
  return LOOP_PATTERN.test(code) ? { kind: 'correct' } : { kind: 'needs_loop' };
}
