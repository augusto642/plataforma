/**
 * Simulador determinístico do programa de exemplo da aula:
 *
 *   precos = [...]
 *   total = 0
 *   for preco in precos:
 *       total = total + preco
 *   print(total)
 *
 * Não interpreta Python: apenas reproduz, passo a passo, as regras deste
 * programa fixo para alimentar as visualizações. Código de aluno só é
 * executado no sandbox (ver piston.ts).
 */

export type TracePhase = 'inicio' | 'lista' | 'acumulador' | 'pega' | 'soma' | 'fim' | 'saida';

export interface TraceStep {
  phase: TracePhase;
  /** Linha destacada (1 a 5); 0 antes de o programa começar. */
  line: number;
  /** Posição do item associado a `preco` nesta volta; -1 fora de uma volta. */
  current: number;
  /** Quantos itens já foram somados em `total`. */
  visited: number;
  /** Número da volta (1, 2, 3...); 0 fora do laço. */
  lap: number;
  listReady: boolean;
  preco: number | null;
  total: number | null;
  calc: { left: number; right: number; result: number } | null;
  output: string | null;
  title: string;
  detail: string;
}

export const MAX_ITEMS = 5;
export const MIN_VALUE = 1;
export const MAX_VALUE = 15;
export const DEFAULT_VALUES = [12, 8, 5];

export function formatList(values: number[]): string {
  return `[${values.join(', ')}]`;
}

export function programLines(values: number[]): string[] {
  return [
    `precos = ${formatList(values)}`,
    'total = 0',
    'for preco in precos:',
    '    total = total + preco',
    'print(total)',
  ];
}

export function sumOf(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0);
}

export function buildTrace(values: number[]): TraceStep[] {
  const count = values.length;
  const steps: TraceStep[] = [];
  const base = { current: -1, visited: 0, lap: 0, listReady: true, preco: null, total: null, calc: null, output: null };

  steps.push({
    ...base, phase: 'inicio', line: 0, listReady: false,
    title: 'Antes de começar',
    detail: 'Nenhuma linha foi executada: ainda não existe nenhuma variável.',
  });
  steps.push({
    ...base, phase: 'lista', line: 1,
    title: 'A lista é criada',
    detail: count === 0
      ? 'precos passa a se referir a uma lista vazia.'
      : `precos passa a se referir a uma lista com ${count} ${count === 1 ? 'valor' : 'valores'}.`,
  });
  steps.push({
    ...base, phase: 'acumulador', line: 2, total: 0,
    title: 'O acumulador começa em 0',
    detail: 'total é criado antes do laço, para guardar a soma parcial.',
  });

  let total = 0;
  values.forEach((value, index) => {
    steps.push({
      ...base, phase: 'pega', line: 3, current: index, visited: index, lap: index + 1, preco: value, total,
      title: `Volta ${index + 1}: preco recebe ${value}`,
      detail: `O for pega o ${index + 1}º item da lista e o associa a preco.`,
    });
    const result = total + value;
    steps.push({
      ...base, phase: 'soma', line: 4, current: index, visited: index + 1, lap: index + 1, preco: value, total: result,
      calc: { left: total, right: value, result },
      title: `Volta ${index + 1}: total passa a valer ${result}`,
      detail: `Python calcula ${total} + ${value} e associa o resultado, ${result}, a total.`,
    });
    total = result;
  });

  const last = count > 0 ? values[count - 1] : null;
  steps.push({
    ...base, phase: 'fim', line: 3, visited: count, preco: last, total,
    title: 'Não há mais itens',
    detail: count === 0
      ? 'A lista está vazia: o corpo do laço não é executado nenhuma vez e preco nem chega a existir.'
      : 'O laço termina e o programa segue para a próxima linha sem indentação. preco continua com o último valor recebido.',
  });
  steps.push({
    ...base, phase: 'saida', line: 5, visited: count, preco: last, total, output: String(total),
    title: 'O resultado aparece',
    detail: `print(total) mostra ${total} na tela.`,
  });
  return steps;
}

export type PredictionVerdict = 'correct' | 'last-item' | 'first-item' | 'lap-count' | 'other';

/** Classifica um palpite para a saída final, apontando confusões comuns. */
export function judgePrediction(values: number[], guess: number): PredictionVerdict {
  if (guess === sumOf(values)) return 'correct';
  if (values.length > 1 && guess === values[values.length - 1]) return 'last-item';
  if (values.length > 1 && guess === values[0]) return 'first-item';
  if (guess === values.length) return 'lap-count';
  return 'other';
}
