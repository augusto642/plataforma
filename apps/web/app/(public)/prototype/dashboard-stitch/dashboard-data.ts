export type IconName =
  | 'grid'
  | 'track'
  | 'tower'
  | 'tutor'
  | 'arrow'
  | 'check'
  | 'code'
  | 'target'
  | 'calendar'
  | 'medal'
  | 'brain'
  | 'chat'
  | 'shield'
  | 'layers'
  | 'menu'
  | 'close'
  | 'sparkles'
  | 'search'
  | 'clock'
  | 'flame';

export type SkillFilter = 'all' | 'tech' | 'soft';

export interface TutorContext {
  id: 'default' | 'review';
  contextLabel: string;
  prefill: string;
  hints: [string, string, string];
  chips: string[];
}

export const DEFAULT_TUTOR_CONTEXT: TutorContext = {
  id: 'default',
  contextLabel: 'desconto.js · Módulo 2, Atividade 8',
  prefill: '',
  hints: [
    'Nível 1 (Direção): Em calcularDesconto(valor, percentual), qual cálculo transforma o percentual em valor descontado antes do return?',
    'Nível 2 (Estrutura): Primeiro calcule o desconto com (valor * percentual) / 100. Depois, subtraia esse resultado de valor.',
    'Nível 3 (Verificação): Teste com valor = 200 e percentual = 15. Calcule quanto é 15% de 200 e valide se o return devolve a diferença correta.',
  ],
  chips: ['Checar parâmetros', 'Revisar return'],
};

export const REVIEW_TUTOR_CONTEXT: TutorContext = {
  id: 'review',
  contextLabel: 'Revisão espaçada · Condições',
  prefill: 'Como estruturar faixas de desconto progressivo sem repetir condições?',
  hints: [
    'Nível 1 (Direção): Pense na ordem das condições: se você testar a maior faixa primeiro com else if, o que acontece com as faixas menores?',
    'Nível 2 (Estrutura): Ordene do maior limite para o menor (ex.: >= 500, depois >= 200). Assim cada else if já garante que o anterior falhou.',
    'Nível 3 (Verificação): Teste os limites exatos (199, 200, 500) para confirmar que nenhum valor cai na faixa errada.',
  ],
  chips: ['Ordem do else if', 'Casos de borda'],
};

export const SKILLS_DATA = [
  { name: 'JavaScript', current: 62, initial: 20, icon: 'code' as IconName, category: 'tech' as const },
  { name: 'Lógica', current: 70, initial: 35, icon: 'brain' as IconName, category: 'tech' as const },
  { name: 'HTML/CSS', current: 78, initial: 45, icon: 'layers' as IconName, category: 'tech' as const },
  { name: 'Git', current: 48, initial: 10, icon: 'track' as IconName, category: 'tech' as const },
  { name: 'Persistência', current: 82, initial: 60, icon: 'target' as IconName, category: 'soft' as const },
  { name: 'Colaboração', current: 55, initial: 40, icon: 'chat' as IconName, category: 'soft' as const },
  { name: 'Comunicação', current: 60, initial: 45, icon: 'tutor' as IconName, category: 'soft' as const },
];

export const TOWER_MILESTONES = [
  { step: '1–6', label: 'Concluídas', state: 'done' as const },
  { step: '7', label: 'Casa atual', state: 'current' as const },
  { step: '15', label: 'Checkpoint', state: 'upcoming' as const },
  { step: '20', label: 'Desafio', state: 'upcoming' as const },
  { step: '30', label: 'Guardião', state: 'boss' as const },
];

export function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getContextualTutorReply(context: TutorContext, question: string): string {
  const normalized = question.toLowerCase();
  if (context.id === 'review' || normalized.includes('else') || normalized.includes('desconto progressivo')) {
    return 'Ao encadear if / else if da maior faixa para a menor, cada condição seguinte já exclui as anteriores. Verifique qual limite deve ser testado primeiro para evitar sobreposição.';
  }
  if (normalized.includes('parâmetro') || normalized.includes('parametro')) {
    return 'Os parâmetros (valor, percentual) chegam prontos na chamada da função. Você não precisa redeclará-los com let; use-os direto na expressão antes do return.';
  }
  return 'Identifique o valor que entra na função e o cálculo que transforma os dados antes de usar return para devolver o resultado ao chamador.';
}
