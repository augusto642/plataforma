import type React from 'react';

export type StageKey = 'write' | 'test' | 'clue';
export type ChallengeId = 'dobro' | 'conversao' | 'maioridade';

export const HERO_STAGES: Record<
  StageKey,
  {
    label: string;
    codeExpr: string;
    fixed: boolean;
    tests: Array<{ input: string; output: string; expected: string; pass: boolean }>;
    clue: string;
  }
> = {
  write: {
    label: '01 · Escreva',
    codeExpr: 'valor + 4',
    fixed: false,
    tests: [
      { input: '2', output: '6', expected: 'Esperado: 6', pass: true },
      { input: '0', output: '4', expected: 'Esperado: 0', pass: false },
      { input: '-1', output: '3', expected: 'Esperado: -3', pass: false },
    ],
    clue: 'Para 2, somar 4 deu 6. Para 0, devolveu 4 em vez de 0. Que operação triplica qualquer entrada?',
  },
  test: {
    label: '02 · Teste',
    codeExpr: 'valor * 3',
    fixed: true,
    tests: [
      { input: '2', output: '6', expected: 'Correto', pass: true },
      { input: '0', output: '0', expected: 'Correto', pass: true },
      { input: '-1', output: '-3', expected: 'Correto', pass: true },
    ],
    clue: 'Os 3 casos passaram. Na plataforma, a tutora pede que você explique por que a regra funciona para negativos.',
  },
  clue: {
    label: '03 · Pista',
    codeExpr: 'valor + valor + valor',
    fixed: true,
    tests: [
      { input: '2', output: '6', expected: 'Correto', pass: true },
      { input: '0', output: '0', expected: 'Correto', pass: true },
      { input: '-1', output: '-3', expected: 'Correto', pass: true },
    ],
    clue: 'Somar valor três vezes também passa nos testes. O ponto central é entender quando cada forma faz sentido.',
  },
};

export const CHALLENGES: Record<
  ChallengeId,
  {
    id: ChallengeId;
    topic: string;
    name: string;
    fn: string;
    prompt: string;
    initial: string;
    defaultOp: string;
    defaultNum: string;
    isComparison?: boolean;
    ops: Array<[string, string]>;
    hints: [string, string, string];
    cases: Array<{ input: number; expected: number | boolean }>;
  }
> = {
  dobro: {
    id: 'dobro',
    topic: 'Operações',
    name: 'Devolva o dobro',
    fn: 'dobro',
    prompt: 'valor é o número recebido. Ajuste o cálculo para devolver o dobro (ex.: 4 → 8).',
    initial: 'valor + 2',
    defaultOp: '+',
    defaultNum: '2',
    ops: [
      ['+', 'Somar'],
      ['-', 'Subtrair'],
      ['*', 'Multiplicar'],
      ['/', 'Dividir'],
    ],
    hints: [
      'Dobrar é usar a mesma quantidade duas vezes. Com 4 em cada parte, quanto resulta?',
      'Teste com zero: o dobro de 0 é 0, mas somar 2 devolve 2. Qual regra vale para positivo, zero e negativo?',
      'Use multiplicação por 2 ou some valor com ele mesmo e execute de novo.',
    ],
    cases: [
      { input: 4, expected: 8 },
      { input: 0, expected: 0 },
      { input: -3, expected: -6 },
    ],
  },
  conversao: {
    id: 'conversao',
    topic: 'Conversão',
    name: 'Minutos em segundos',
    fn: 'segundos',
    prompt: 'valor representa minutos inteiros. Converta essa duração para segundos (ex.: 2 → 120).',
    initial: 'valor + 60',
    defaultOp: '+',
    defaultNum: '60',
    ops: [
      ['+', 'Somar'],
      ['-', 'Subtrair'],
      ['*', 'Multiplicar'],
      ['/', 'Dividir'],
    ],
    hints: [
      'Um minuto tem 60 segundos. Em 2 minutos há dois blocos de 60 segundos.',
      'Somar 60 funciona para 1 minuto (1 + 60 = 61 em vez de 60). Veja o que acontece com 0 minutos.',
      'Multiplique o total de minutos pela quantidade de segundos em cada minuto.',
    ],
    cases: [
      { input: 2, expected: 120 },
      { input: 5, expected: 300 },
      { input: 0, expected: 0 },
    ],
  },
  maioridade: {
    id: 'maioridade',
    topic: 'Comparação',
    name: 'Maior de idade',
    fn: 'maiorDeIdade',
    prompt: 'valor é a idade. Retorne true a partir dos 18 anos completos e false abaixo disso.',
    initial: 'valor > 18',
    defaultOp: '>',
    defaultNum: '18',
    isComparison: true,
    ops: [
      ['>', 'Maior que'],
      ['>=', 'Maior ou igual'],
      ['<', 'Menor que'],
      ['<=', 'Menor ou igual'],
      ['===', 'Igual a'],
      ['!==', 'Diferente de'],
    ],
    hints: [
      'Quem acabou de fazer 18 anos deve receber true ou false?',
      'O operador > exige um valor acima de 18 e deixa exatamente 18 anos de fora.',
      'Troque pelo operador que inclui o próprio limite (maior ou igual a 18).',
    ],
    cases: [
      { input: 17, expected: false },
      { input: 18, expected: true },
      { input: 21, expected: true },
    ],
  },
};

export const SOCRATIC_LEVELS: Record<1 | 2 | 3, { badge: string; student: string; reply: string }> = {
  1: {
    badge: 'Nível 1 · Pergunta conceitual',
    student: 'return valor + 2; // falhou para 0 e -3',
    reply: 'Para valor = 4 sua função devolve 8, mas para valor = 0 devolve 2. O que significa dobrar zero?',
  },
  2: {
    badge: 'Nível 2 · Foco no defeito',
    student: 'Ainda estou somando 2 em todo caso...',
    reply: 'Somar 2 adiciona um valor fixo. Compare o comportamento para 4, 0 e -3 usando multiplicação.',
  },
  3: {
    badge: 'Nível 3 · Estrutura sem cola',
    student: 'Como generalizar para positivo, zero e negativo?',
    reply: 'Troque a soma fixa por uma operação que escale proporcionalmente o parâmetro valor.',
  },
};

export const IDE_DEMOS = [
  {
    id: 'js',
    label: 'situacaoNota.js',
    lang: 'JavaScript',
    code: 'function situacaoNota(nota) {\n  if (nota >= 7) return "Aprovado";\n  return "Revisão";\n}',
    tests: [
      { call: 'situacaoNota(8)', out: '"Aprovado"', time: '14ms' },
      { call: 'situacaoNota(7)', out: '"Aprovado"', time: '12ms' },
      { call: 'situacaoNota(5)', out: '"Revisão"', time: '11ms' },
    ],
  },
  {
    id: 'py',
    label: 'calcular_media.py',
    lang: 'Python',
    code: 'def calcular_media(a, b):\n  media = (a + b) / 2\n  return round(media, 1)',
    tests: [
      { call: 'calcular_media(8, 10)', out: '9.0', time: '16ms' },
      { call: 'calcular_media(5, 6)', out: '5.5', time: '14ms' },
      { call: 'calcular_media(0, 10)', out: '5.0', time: '15ms' },
    ],
  },
] as const;

export type TowerTileType = 'code' | 'quiz' | 'minigame' | 'item' | 'final';

export const TOWER_QUIZ_SQUARES = new Set([3, 8, 13, 18, 23]);
export const TOWER_MINIGAME_SQUARES = new Set([6, 15, 24]);
export const TOWER_ITEM_SQUARES = new Set([10, 20, 27]);

export function getTowerTileType(square: number): TowerTileType {
  if (square === 30) return 'final';
  if (TOWER_QUIZ_SQUARES.has(square)) return 'quiz';
  if (TOWER_MINIGAME_SQUARES.has(square)) return 'minigame';
  if (TOWER_ITEM_SQUARES.has(square)) return 'item';
  return 'code';
}

export interface TowerSquareNode {
  square: number;
  x: number;
  y: number;
  arc: number;
  type: TowerTileType;
}

const COL_X = [98, 186, 274, 362, 450, 538] as const;
const ROW_Y = [114, 196, 278, 360, 442] as const;
const HAIRPIN_R = 41;
const HAIRPIN_LEN = Math.PI * HAIRPIN_R;
const STEP_LEN = 88;

export const TOWER_TRACK_D = [
  `M ${COL_X[0]} ${ROW_Y[0]} L ${COL_X[5]} ${ROW_Y[0]}`,
  `A ${HAIRPIN_R} ${HAIRPIN_R} 0 0 1 ${COL_X[5]} ${ROW_Y[1]}`,
  `L ${COL_X[0]} ${ROW_Y[1]}`,
  `A ${HAIRPIN_R} ${HAIRPIN_R} 0 0 0 ${COL_X[0]} ${ROW_Y[2]}`,
  `L ${COL_X[5]} ${ROW_Y[2]}`,
  `A ${HAIRPIN_R} ${HAIRPIN_R} 0 0 1 ${COL_X[5]} ${ROW_Y[3]}`,
  `L ${COL_X[0]} ${ROW_Y[3]}`,
  `A ${HAIRPIN_R} ${HAIRPIN_R} 0 0 0 ${COL_X[0]} ${ROW_Y[4]}`,
  `L ${COL_X[5]} ${ROW_Y[4]}`,
].join(' ');

export const TOWER_SQUARES: TowerSquareNode[] = (() => {
  const nodes: TowerSquareNode[] = [];
  let cumArc = 0;
  for (let row = 0; row < 5; row += 1) {
    const leftToRight = row % 2 === 0;
    for (let step = 0; step < 6; step += 1) {
      const square = row * 6 + step + 1;
      const col = leftToRight ? step : 5 - step;
      if (square > 1) {
        cumArc += step === 0 ? HAIRPIN_LEN : STEP_LEN;
      }
      nodes.push({
        square,
        x: COL_X[col],
        y: ROW_Y[row],
        arc: cumArc,
        type: getTowerTileType(square),
      });
    }
  }
  return nodes;
})();

export const TOWER_TOTAL_ARC = TOWER_SQUARES[TOWER_SQUARES.length - 1].arc;

export const DIE_FACE_ANGLES: Record<number, { rx: number; ry: number }> = {
  1: { rx: 0, ry: 0 },
  2: { rx: -90, ry: 0 },
  3: { rx: 0, ry: -90 },
  4: { rx: 0, ry: 90 },
  5: { rx: 90, ry: 0 },
  6: { rx: 0, ry: 180 },
};

export const DIE_FACE_PIP_SLOTS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export const DICE_PIPS: Record<number, Array<[number, number]>> = {
  1: [[12, 12]],
  2: [
    [7.5, 7.5],
    [16.5, 16.5],
  ],
  3: [
    [7.5, 7.5],
    [12, 12],
    [16.5, 16.5],
  ],
  4: [
    [7.5, 7.5],
    [16.5, 7.5],
    [7.5, 16.5],
    [16.5, 16.5],
  ],
  5: [
    [7.5, 7.5],
    [16.5, 7.5],
    [12, 12],
    [7.5, 16.5],
    [16.5, 16.5],
  ],
  6: [
    [7.5, 6.8],
    [16.5, 6.8],
    [7.5, 12],
    [16.5, 12],
    [7.5, 17.2],
    [16.5, 17.2],
  ],
};

export interface TowerTurn {
  id: number;
  roll: 1 | 2 | 3 | 4 | 5 | 6;
  fromSquare: number;
  toSquare: number;
  type: TowerTileType;
  tierLabel: string;
  timeLimitLabel: string;
  title: string;
  text: string;
  previewLabel: string;
  previewCodeOrDetail: string;
  previewOutcome: string;
}

export const TOWER_TURNS: TowerTurn[] = [
  {
    id: 0,
    roll: 5,
    fromSquare: 1,
    toSquare: 6,
    type: 'minigame',
    tierLabel: 'Fácil',
    timeLimitLabel: '1:30',
    title: 'Minijogo · Casa 6',
    text: 'Encontre a linha com bug ou complete a expressão antes de o cronômetro zerar.',
    previewLabel: 'Trecho com falha para corrigir',
    previewCodeOrDetail: 'if (idade > 18) return "Adulto"; // e quem tem 18?',
    previewOutcome: 'Trocar > por >= evita recuar 1 casa',
  },
  {
    id: 1,
    roll: 4,
    fromSquare: 6,
    toSquare: 10,
    type: 'item',
    tierLabel: 'Fácil',
    timeLimitLabel: 'Item',
    title: 'Item de apoio · Casa 10',
    text: 'Casas de item liberam recursos para usar nos próximos desafios do andar.',
    previewLabel: 'Escudo Protetor + Ampulheta Mística',
    previewCodeOrDetail: 'Escudo: evita o recuo de 1 casa se errar · Ampulheta: +60s no turno',
    previewOutcome: 'Guardado no inventário da partida',
  },
  {
    id: 2,
    roll: 6,
    fromSquare: 10,
    toSquare: 16,
    type: 'code',
    tierLabel: 'Médio',
    timeLimitLabel: '3:00',
    title: 'Desafio de código · Casa 16',
    text: 'Escreva a função no editor e envie para avaliação automática antes do tempo limite.',
    previewLabel: 'Andar 1 · Lógica e variáveis',
    previewCodeOrDetail: 'function contarPares(lista) { return lista.filter(n => n % 2 === 0).length; }',
    previewOutcome: 'Testes validados no servidor em sandbox',
  },
  {
    id: 3,
    roll: 2,
    fromSquare: 16,
    toSquare: 18,
    type: 'quiz',
    tierLabel: 'Médio',
    timeLimitLabel: '3:00',
    title: 'Pergunta rápida · Casa 18',
    text: 'Responda uma questão objetiva sobre fluxo de controle para defender sua posição.',
    previewLabel: 'Checagem de raciocínio',
    previewCodeOrDetail: 'Qual entrada faz o laço while (n > 0) parar na primeira leitura?',
    previewOutcome: 'Acertou: permanece na casa 18',
  },
  {
    id: 4,
    roll: 6,
    fromSquare: 18,
    toSquare: 24,
    type: 'minigame',
    tierLabel: 'Difícil',
    timeLimitLabel: '5:00',
    title: 'Minijogo · Casa 24',
    text: 'Reta final do andar: descubra a saída correta sem ajuda externa no cronômetro.',
    previewLabel: 'Previsão de saída',
    previewCodeOrDetail: 'const acc = [2, 4, 6].reduce((s, v) => s + v, 0); // saída?',
    previewOutcome: 'Resposta: 12 · libera o avanço para o topo',
  },
  {
    id: 5,
    roll: 6,
    fromSquare: 24,
    toSquare: 30,
    type: 'final',
    tierLabel: 'Guardião',
    timeLimitLabel: '7:00',
    title: 'Guardião do andar · Casa 30',
    text: 'O desafio final do andar tem 7 minutos para testar tudo que você praticou até o topo.',
    previewLabel: 'Desafio final · Casa 30',
    previewCodeOrDetail: 'Resolva o problema completo e vença o Guardião para liberar o próximo andar.',
    previewOutcome: 'Andar 1 concluído · Próximo: Arrays e laços',
  },
];

export function getHopPath(fromSquare: number, toSquare: number): number[] {
  if (toSquare >= fromSquare) {
    const path: number[] = [];
    for (let s = fromSquare + 1; s <= toSquare; s += 1) path.push(s);
    return path.length ? path : [toSquare];
  }
  // Wrap to start cleanly
  return [1, ...Array.from({ length: toSquare - 1 }, (_, i) => i + 2)];
}

export type EvalResult = { ok: true; value: number | boolean } | { ok: false; reason: string };

export function evaluateExpression(challengeId: ChallengeId, rawExpr: string, value: number): EvalResult {
  const withoutSemi = rawExpr.trim().replace(/;+\s*$/, '');
  if (!withoutSemi) {
    return { ok: false, reason: 'Digite uma expressão após return antes de executar.' };
  }
  if (withoutSemi.includes(',')) {
    return { ok: false, reason: 'Use ponto decimal (ex.: 2.5) em vez de vírgula.' };
  }
  if (/valor\s*[+\-*/]\s*$/.test(withoutSemi) || /^\s*[+\-*/]/.test(withoutSemi)) {
    return { ok: false, reason: 'Complete a expressão: falta um número ou valor junto ao operador.' };
  }

  const cleaned = withoutSemi.replace(/\s+/g, ' ');
  const challenge = CHALLENGES[challengeId];

  if (!challenge.isComparison) {
    if (/^(?:valor\s*\+\s*valor|2\s*\*\s*valor|valor\s*\*\s*2)$/i.test(cleaned)) {
      return { ok: true, value: Number((value * 2).toFixed(10)) };
    }
    if (/^(?:60\s*\*\s*valor|valor\s*\*\s*60)$/i.test(cleaned)) {
      return { ok: true, value: Number((value * 60).toFixed(10)) };
    }
    const numLeft = cleaned.match(/^(-?(?:\d+(?:\.\d+)?|\.\d+))\s*([+*])\s*valor$/);
    if (numLeft) {
      const n = Number(numLeft[1]);
      if (!Number.isFinite(n)) return { ok: false, reason: 'Número fora do limite permitido.' };
      const res = numLeft[2] === '+' ? n + value : n * value;
      return { ok: true, value: Number(res.toFixed(10)) };
    }
    const arith = cleaned.match(/^valor\s*([+\-*/])\s*(-?(?:\d+(?:\.\d+)?|\.\d+))$/);
    if (arith) {
      const op = arith[1];
      const n = Number(arith[2]);
      if (!Number.isFinite(n)) return { ok: false, reason: 'Número fora do limite permitido.' };
      if (op === '/' && n === 0) {
        return { ok: false, reason: 'Divisão por zero não é permitida.' };
      }
      const res = op === '+' ? value + n : op === '-' ? value - n : op === '*' ? value * n : value / n;
      return { ok: true, value: Number(res.toFixed(10)) };
    }
    if (/(===|!==|>=|<=|>|<)/.test(cleaned)) {
      return { ok: false, reason: 'Comparações são usadas no desafio Maioridade. Aqui use +, -, * ou /.' };
    }
    return { ok: false, reason: 'Use apenas valor, números e um operador (+, -, *, /) neste editor.' };
  }

  const cmp = cleaned.match(/^valor\s*(===|!==|>=|<=|>|<)\s*(-?(?:\d+(?:\.\d+)?|\.\d+))$/);
  if (!cmp) {
    return { ok: false, reason: 'Compare valor com um número usando >, >=, <, <=, === ou !==.' };
  }
  const [, op, numStr] = cmp;
  const target = Number(numStr);
  if (!Number.isFinite(target)) return { ok: false, reason: 'Número fora do limite permitido.' };
  if (op === '>') return { ok: true, value: value > target };
  if (op === '>=') return { ok: true, value: value >= target };
  if (op === '<') return { ok: true, value: value < target };
  if (op === '<=') return { ok: true, value: value <= target };
  if (op === '===') return { ok: true, value: value === target };
  return { ok: true, value: value !== target };
}

export function describeGuidedMeaning(op: string, num: string): string {
  const n = num.trim() || '0';
  const labels: Record<string, string> = {
    '+': `somar ${n} ao valor recebido`,
    '-': `subtrair ${n} do valor recebido`,
    '*': `multiplicar o valor recebido por ${n}`,
    '/': `dividir o valor recebido por ${n}`,
    '>': `verificar se valor é maior que ${n}`,
    '>=': `verificar se valor é maior ou igual a ${n}`,
    '<': `verificar se valor é menor que ${n}`,
    '<=': `verificar se valor é menor ou igual a ${n}`,
    '===': `verificar se valor é igual a ${n}`,
    '!==': `verificar se valor é diferente de ${n}`,
  };
  return labels[op] ?? `aplicar ${op} ${n}`;
}

export function handleTabKeyNav(
  e: React.KeyboardEvent,
  keys: string[],
  current: string,
  onSelect: (next: string) => void,
) {
  const idx = keys.indexOf(current);
  if (idx === -1) return;
  let nextIdx = -1;
  if (e.key === 'ArrowRight') nextIdx = (idx + 1) % keys.length;
  else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + keys.length) % keys.length;
  else if (e.key === 'Home') nextIdx = 0;
  else if (e.key === 'End') nextIdx = keys.length - 1;
  if (nextIdx === -1) return;
  e.preventDefault();
  onSelect(keys[nextIdx]);
  const list = e.currentTarget.parentElement;
  const buttons = list?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  buttons?.[nextIdx]?.focus();
}
