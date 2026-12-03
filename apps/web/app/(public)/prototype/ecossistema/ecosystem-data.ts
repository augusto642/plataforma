export type ScreenId =
  | 'trilhas'
  | 'courses'
  | 'trilha'
  | 'desafios'
  | 'revisao'
  | 'diagnostico-nivel'
  | 'torre'
  | 'entrevista'
  | 'leaderboard'
  | 'certificacoes'
  | 'profile'
  | 'settings';

export type ScreenGroup = 'aprender' | 'praticar' | 'carreira';

export interface ScreenMeta {
  id: ScreenId;
  label: string;
  title: string;
  productionRoute: string;
  group: ScreenGroup;
  kicker: string;
  icon: 'grid' | 'track' | 'book' | 'code' | 'target' | 'folder' | 'refresh' | 'compass' | 'tower' | 'mic' | 'trophy' | 'award' | 'user' | 'settings';
  showInSidebar?: boolean;
}

export const ECOSYSTEM_SCREENS: ScreenMeta[] = [
  {
    id: 'trilhas',
    label: 'Trilhas',
    title: 'Catálogo de trilhas',
    productionRoute: '/trilhas',
    group: 'aprender',
    kicker: 'Aprender · Formações completas',
    icon: 'grid',
  },
  {
    id: 'courses',
    label: 'Cursos',
    title: 'Catálogo de cursos',
    productionRoute: '/courses',
    group: 'aprender',
    kicker: 'Aprender · Cursos por tecnologia',
    icon: 'grid',
  },
  {
    id: 'trilha',
    label: 'Minha Trilha',
    title: 'Fundamentos de JavaScript',
    productionRoute: '/trilha',
    group: 'aprender',
    kicker: 'Aprender · Módulo 2 em andamento',
    icon: 'track',
  },
  {
    id: 'desafios',
    label: 'Desafios & Projetos',
    title: 'Desafios e Projetos',
    productionRoute: '/desafios',
    group: 'praticar',
    kicker: 'Praticar · Desafios e projetos com repositório',
    icon: 'target',
  },
  {
    id: 'revisao',
    label: 'Revisão Espaçada',
    title: 'Fila de revisão espaçada',
    productionRoute: '/revisao',
    group: 'praticar',
    kicker: 'Retenção ativa · Repetição espaçada',
    icon: 'refresh',
  },
  {
    id: 'diagnostico-nivel',
    label: 'Diagnóstico de Nível',
    title: 'Diagnóstico de nível',
    productionRoute: '/diagnostico-nivel',
    group: 'praticar',
    kicker: 'Calibração · Recomendação de trilha',
    icon: 'compass',
    showInSidebar: false,
  },
  {
    id: 'torre',
    label: 'Torre de Desafios',
    title: 'Torre de Desafios',
    productionRoute: '/torre',
    group: 'praticar',
    kicker: 'Batalha por turno · Casa 7',
    icon: 'tower',
  },
  {
    id: 'entrevista',
    label: 'Simulador de Entrevista',
    title: 'Simulador de entrevista',
    productionRoute: '/entrevista',
    group: 'carreira',
    kicker: 'Carreira · Voz e texto técnico',
    icon: 'mic',
  },
  {
    id: 'leaderboard',
    label: 'Ranking e Ligas',
    title: 'Ranking e Faixas de XP',
    productionRoute: '/leaderboard',
    group: 'carreira',
    kicker: 'Competição saudável · XP acumulado por curso',
    icon: 'trophy',
  },
  {
    id: 'certificacoes',
    label: 'Certificados & Badges',
    title: 'Certificados e badges',
    productionRoute: '/certificacoes',
    group: 'carreira',
    kicker: 'Open Badges 3.0 · Ed25519',
    icon: 'award',
  },
  {
    id: 'profile',
    label: 'Meu Perfil',
    title: 'Alexandre',
    productionRoute: '/profile',
    group: 'carreira',
    kicker: 'Portfólio verificável · Privacidade sob controle',
    icon: 'user',
  },
  {
    id: 'settings',
    label: 'Configurações & LGPD',
    title: 'Configurações e privacidade',
    productionRoute: '/settings',
    group: 'carreira',
    kicker: 'Preferências, acessibilidade e LGPD',
    icon: 'settings',
  },
];

export interface TrackItem {
  id: string;
  title: string;
  focus: string;
  level: 'Iniciante' | 'Intermediário';
  courseIds: string[];
  estimatedHours: string;
  summary: string;
  coverSrc: string;
  progressPct?: number;
}

export const TRACKS_DATA: TrackItem[] = [
  {
    id: 'trilha-fullstack',
    title: 'Formação Full-Stack Júnior',
    focus: 'Web & APIs',
    level: 'Iniciante',
    courseIds: ['js-fundamentos', 'ts-apis', 'sql-modelagem'],
    estimatedHours: '56h',
    summary: 'Do JavaScript essencial às APIs em TypeScript e modelagem PostgreSQL.',
    coverSrc: '/cursos/covers/track-fullstack-cover.svg',
    progressPct: 42,
  },
  {
    id: 'trilha-backend',
    title: 'Backend, APIs & Dados',
    focus: 'Arquitetura',
    level: 'Intermediário',
    courseIds: ['ts-apis', 'sql-modelagem', 'py-estruturas'],
    estimatedHours: '58h',
    summary: 'APIs tipadas, consultas SQL eficientes e estruturas de dados em Python.',
    coverSrc: '/cursos/covers/track-backend-cover.svg',
  },
  {
    id: 'trilha-algoritmos',
    title: 'Base em Lógica & Algoritmos',
    focus: 'Fundamentos',
    level: 'Iniciante',
    courseIds: ['js-fundamentos', 'py-estruturas'],
    estimatedHours: '38h',
    summary: 'Raciocínio estruturado, funções puras e complexidade em duas linguagens.',
    coverSrc: '/cursos/covers/track-algoritmos-cover.svg',
  },
];

export type PlanTier = 'explorer' | 'pro' | 'career';

export interface EcosystemSharedState {
  selectedTrackId: string;
  selectedCourseTitle: string;
  activeExerciseId: string;
  activeIdeTitle: string;
  ideSolved: boolean;
  towerCleared: boolean;
  diagnosticCompleted: boolean;
  xpEarned: number;
  editorFontSize: number;
  defaultHintLevel: 1 | 2 | 3;
  dailyReviewGoal: number;
  publicProfile: boolean;
  talentVisible: boolean;
  planTier: PlanTier;
}

export const INITIAL_SHARED_STATE: EcosystemSharedState = {
  selectedTrackId: 'trilha-fullstack',
  selectedCourseTitle: 'Formação Full-Stack Júnior',
  activeExerciseId: 'aplicar-taxa',
  activeIdeTitle: 'Funções com retorno',
  ideSolved: false,
  towerCleared: false,
  diagnosticCompleted: false,
  xpEarned: 1840,
  editorFontSize: 14,
  defaultHintLevel: 1,
  dailyReviewGoal: 3,
  publicProfile: false,
  talentVisible: false,
  planTier: 'explorer',
};

export interface LgpdExportPreviewPayload {
  exportVersion: string;
  prototypeNotice: string;
  account: {
    displayName: string;
    handle: string;
    emailRedacted: string;
    plan: PlanTier;
    portfolioVisibility: 'private' | 'public';
    talentPortalVisible: boolean;
  };
  preferences: {
    defaultHintLevel: 1 | 2 | 3;
    dailyReviewGoal: number;
    editorFontSize: number;
    reducedMotion: boolean;
  };
  progress: {
    selectedTrackId: string;
    xpEarned: number;
    ideSolved: boolean;
    towerCleared: boolean;
    diagnosticCompleted: boolean;
  };
  submissions: Array<{
    exerciseId: string;
    title: string;
    codeSnapshot: string;
    status: 'passed' | 'in_progress';
  }>;
  excludedSensitiveFields: readonly string[];
}

export function buildLgpdExportPreview(
  sharedState: EcosystemSharedState,
  reducedMotion: boolean
): LgpdExportPreviewPayload {
  const exercise = getIdeExercise(sharedState.activeExerciseId);
  return {
    exportVersion: '1.0',
    prototypeNotice: 'Previa local ilustrativa sem dados reais de conta.',
    account: {
      displayName: 'Alexandre',
      handle: '@alexandre',
      emailRedacted: 'al***@exemplo.dev',
      plan: sharedState.planTier,
      portfolioVisibility: sharedState.publicProfile ? 'public' : 'private',
      talentPortalVisible: sharedState.talentVisible,
    },
    preferences: {
      defaultHintLevel: sharedState.defaultHintLevel,
      dailyReviewGoal: sharedState.dailyReviewGoal,
      editorFontSize: sharedState.editorFontSize,
      reducedMotion,
    },
    progress: {
      selectedTrackId: sharedState.selectedTrackId,
      xpEarned: sharedState.xpEarned,
      ideSolved: sharedState.ideSolved,
      towerCleared: sharedState.towerCleared,
      diagnosticCompleted: sharedState.diagnosticCompleted,
    },
    submissions: [
      {
        exerciseId: exercise.id,
        title: exercise.title,
        codeSnapshot: exercise.starterCode,
        status: sharedState.ideSolved ? 'passed' : 'in_progress',
      },
    ],
    excludedSensitiveFields: ['session_cookies', 'refresh_tokens', 'password_hash'],
  };
}

export interface IdeExercisePreset {
  id: string;
  title: string;
  prompt: string;
  starterCode: string;
  visibleTests: { input: string; expected: string }[];
  hints: [string, string, string];
  requiredTokens: string[];
  failureHint: string;
}

export const IDE_EXERCISES: Record<string, IdeExercisePreset> = {
  'aplicar-taxa': {
    id: 'aplicar-taxa',
    title: 'Funções com retorno',
    prompt:
      'Corrija aplicarTaxa(valor, percentual) retornando o valor acrescido da taxa com 2 casas decimais, ou null quando valor <= 0 ou percentual estiver fora de 0..100.',
    starterCode: `function aplicarTaxa(valor, percentual) {
  // TODO: valide também valor <= 0 e percentual > 100
  if (percentual < 0) {
    return null;
  }
  const taxa = valor * (percentual / 100);
  return Number((valor + taxa).toFixed(2));
}`,
    visibleTests: [
      { input: 'aplicarTaxa(100, 10)', expected: '110' },
      { input: 'aplicarTaxa(0, 10)', expected: 'null' },
      { input: 'aplicarTaxa(100, 120)', expected: 'null' },
    ],
    hints: [
      'Quais entradas além de percentual negativo tornam o cálculo de taxa inválido?',
      'Confira os dois parâmetros: o valor da compra pode ser zero ou negativo, e a taxa pode passar de 100%?',
      'Passo estrutural: amplie a verificação no topo da função para cobrir valor mínimo e teto percentual antes do cálculo.',
    ],
    requiredTokens: ['return null', 'valor <= 0', 'percentual < 0', 'percentual > 100'],
    failureHint: 'O código inicial ainda não trata valor <= 0 nem percentual > 100. Ajuste a condição de guarda e execute novamente.',
  },
  'duplicados': {
    id: 'duplicados',
    title: 'Detectar pedidos duplicados em lote',
    prompt:
      'Implemente temDuplicado(ids) retornando true se houver algum ID repetido na lista, utilizando um Set para evitar busca O(N²).',
    starterCode: `function temDuplicado(ids) {
  // TODO: use um Set para detectar repetições em O(N)
  return false;
}`,
    visibleTests: [
      { input: 'temDuplicado(["a1", "b2", "a1"])', expected: 'true' },
      { input: 'temDuplicado(["a1", "b2", "c3"])', expected: 'false' },
      { input: 'temDuplicado([])', expected: 'false' },
    ],
    hints: [
      'Como saber em tempo constante se um ID já apareceu antes ao percorrer o array?',
      'Crie um new Set() antes do laço e verifique seen.has(id) antes de chamar seen.add(id).',
      'Passo estrutural: percorra os IDs; se o Set já contiver o item, retorne true; ao final, retorne false.',
    ],
    requiredTokens: ['new Set', '.has(', 'return true'],
    failureHint: 'Implemente a verificação com new Set() e retorne true ao encontrar o primeiro ID repetido.',
  },
  'cli-financeiro': {
    id: 'cli-financeiro',
    title: 'Projeto · CLI Financeiro',
    prompt:
      'Implemente somarCentavos(valores) convertendo strings monetárias válidas para inteiros em centavos e ignorando entradas inválidas (<= 0).',
    starterCode: `function somarCentavos(valores) {
  // TODO: converta para centavos inteiros evitando erro de ponto flutuante
  let total = 0;
  return total;
}`,
    visibleTests: [
      { input: 'somarCentavos([10.1, 20.2])', expected: '3030' },
      { input: 'somarCentavos([-5, 10])', expected: '1000' },
      { input: 'somarCentavos([])', expected: '0' },
    ],
    hints: [
      'Por que 0.1 + 0.2 em ponto flutuante gera imprecisão financeira em JavaScript?',
      'Multiplique cada valor positivo por 100 e use Math.round(...) antes de acumular.',
      'Passo estrutural: filtre ou ignore valores <= 0 e acumule Math.round(v * 100) em total.',
    ],
    requiredTokens: ['Math.round', '100', 'for'],
    failureHint: 'Converta cada valor positivo multiplicando por 100 com Math.round dentro de um laço.',
  },
};

export function getIdeExercise(exerciseId: string): IdeExercisePreset {
  return IDE_EXERCISES[exerciseId] ?? IDE_EXERCISES['aplicar-taxa'];
}

export function isValidScreenId(value: string | null | undefined): value is ScreenId {
  return ECOSYSTEM_SCREENS.some((s) => s.id === value);
}

export interface CourseItem {
  id: string;
  title: string;
  language: 'JavaScript' | 'TypeScript' | 'Python' | 'SQL & Dados';
  level: 'Iniciante' | 'Intermediário';
  modulesCount: number;
  challengesCount: number;
  estimatedHours: string;
  fitTag: string;
  summary: string;
  coverSrc: string;
  progressPct?: number;
}

export const COURSES_DATA: CourseItem[] = [
  {
    id: 'js-fundamentos',
    title: 'Fundamentos de JavaScript',
    language: 'JavaScript',
    level: 'Iniciante',
    modulesCount: 5,
    challengesCount: 32,
    estimatedHours: '18h',
    fitTag: 'Em andamento · 68%',
    summary: 'Funções puras, validação de entrada e depuração no sandbox.',
    coverSrc: '/cursos/covers/javascript-cover.svg',
    progressPct: 68,
  },
  {
    id: 'ts-apis',
    title: 'TypeScript para APIs REST',
    language: 'TypeScript',
    level: 'Intermediário',
    modulesCount: 6,
    challengesCount: 28,
    estimatedHours: '24h',
    fitTag: 'Backend & APIs',
    summary: 'Tipagem estrita, contratos compartilhados e testes unitários.',
    coverSrc: '/cursos/covers/typescript-cover.svg',
  },
  {
    id: 'py-estruturas',
    title: 'Python e Estruturas de Dados',
    language: 'Python',
    level: 'Iniciante',
    modulesCount: 5,
    challengesCount: 30,
    estimatedHours: '20h',
    fitTag: 'Base algorítmica',
    summary: 'Listas, dicionários, complexidade O(N) e manipulação segura.',
    coverSrc: '/cursos/covers/python-cover.svg',
  },
  {
    id: 'sql-modelagem',
    title: 'Modelagem e Consultas SQL',
    language: 'SQL & Dados',
    level: 'Intermediário',
    modulesCount: 4,
    challengesCount: 22,
    estimatedHours: '14h',
    fitTag: 'Dados & SQL',
    summary: 'Joins, índices compostos e integridade em PostgreSQL.',
    coverSrc: '/cursos/covers/sql-cover.svg',
  },
];

export interface TrackActivity {
  id: number;
  title: string;
  concept: string;
  type: 'Aula' | 'Sandbox' | 'Torre' | 'Projeto';
  duration: string;
  xp: number;
  status: 'done' | 'current' | 'locked';
  transferBadge?: string;
}

export interface TrackModuleSummary {
  id: string;
  number: number;
  title: string;
  summary: string;
  completedCount: number;
  totalCount: number;
  estimatedTime: string;
  status: 'done' | 'current' | 'upcoming';
}

export const TRACK_MODULES: TrackModuleSummary[] = [
  {
    id: 'mod-1',
    number: 1,
    title: 'Variáveis, tipos e controle de fluxo',
    summary: 'Declaração segura, operadores estritos e ramificações claras.',
    completedCount: 5,
    totalCount: 5,
    estimatedTime: '1h 10min',
    status: 'done',
  },
  {
    id: 'mod-2',
    number: 2,
    title: 'Funções e escopo',
    summary: 'Escopo léxico, early return, validação de bordas e aplicação na Torre.',
    completedCount: 2,
    totalCount: 5,
    estimatedTime: '1h 16min',
    status: 'current',
  },
  {
    id: 'mod-3',
    number: 3,
    title: 'Coleções, objetos e imutabilidade',
    summary: 'Transformação com map/filter/reduce e detecção de duplicados em O(N).',
    completedCount: 0,
    totalCount: 6,
    estimatedTime: '1h 45min',
    status: 'upcoming',
  },
];

export const TRACK_ACTIVITIES: TrackActivity[] = [
  {
    id: 6,
    title: 'Escopo de bloco com let e const',
    concept: 'Escopo léxico e previsibilidade de estado',
    type: 'Aula',
    duration: '8 min',
    xp: 30,
    status: 'done',
  },
  {
    id: 7,
    title: 'Cláusulas de guarda em entradas nulas',
    concept: 'Early return antes do fluxo principal',
    type: 'Sandbox',
    duration: '15 min',
    xp: 60,
    status: 'done',
    transferBadge: 'Testes aprovados',
  },
  {
    id: 8,
    title: 'Funções com retorno e validação de entrada',
    concept: 'Validação de domínio e precisão decimal',
    type: 'Sandbox',
    duration: '18 min',
    xp: 80,
    status: 'current',
    transferBadge: '3 casos ocultos',
  },
  {
    id: 9,
    title: 'Duelo na Torre: Guardião da Casa 7',
    concept: 'Transferência de lógica sob pressão',
    type: 'Torre',
    duration: '10 min',
    xp: 100,
    status: 'locked',
  },
  {
    id: 10,
    title: 'Etapa 1: Calculadora de descontos no repositório',
    concept: 'Commit validado e testes unitários no Gitea',
    type: 'Projeto',
    duration: '25 min',
    xp: 150,
    status: 'locked',
  },
];

export type ChallengeDifficulty = 'Inicial' | 'Iniciante' | 'Intermediário' | 'Avançado';

export interface ChallengeRequirement {
  icon: 'code' | 'layers' | 'terminal' | 'database' | 'compass' | 'sparkles';
  title: string;
  detail: string;
}

export interface ChallengeItem {
  id: string;
  title: string;
  summary: string;
  scenario: string;
  fullBriefing: string;
  deliverables: string[];
  pitfalls: string[];
  coverSrc: string;
  previewImageSrc: string;
  previewCaption: string;
  language: 'HTML/CSS' | 'JavaScript' | 'TypeScript' | 'Python' | 'SQL';
  topic: 'Frontend' | 'Full-Stack' | 'Backend' | 'Dados';
  difficulty: ChallengeDifficulty;
  stackTags: string[];
  visibleTests: number;
  hiddenTests: number;
  acceptancePct: number;
  estimatedMinutes: number;
  status: 'solved' | 'draft' | 'pending';
  xp: number;
  requirements: ChallengeRequirement[];
  acceptanceCriteria: string[];
}

export const CHALLENGES_DATA: ChallengeItem[] = [
  {
    id: 'c1',
    title: 'Landing Page de Produto SaaS',
    summary: 'Construa uma página completa de produto com hero, grade de benefícios, preços e layout responsivo.',
    scenario:
      'Você recebeu o briefing de lançamento de um produto SaaS para desenvolvedores e precisa transformar o layout em uma página rápida, acessível e fiel em qualquer tela.',
    fullBriefing:
      'Neste projeto completo de frontend, você assumirá o papel de pessoa desenvolvedora responsável pela página oficial de lançamento de uma plataforma SaaS voltada a times de engenharia. O objetivo é construir uma landing page moderna, leve e com alta legibilidade, partindo do zero em HTML5 e CSS3 puros sem depender de frameworks pesados.\n\nA página deve ser organizada em cinco blocos principais: barra de navegação superior com marca e links de seção, seção Hero com título de impacto, subtítulo explicativo e chamada principal (CTA), grade de benefícios com 3 colunas no desktop, bloco comparativo de planos com destaque visual no plano recomendado e rodapé semântico com links institucionais.\n\nNa camada visual, mantenha uma hierarquia clara entre fundo principal, superfícies de cards e elementos interativos. Botões primários devem se destacar sem competir com textos secundários, e todos os títulos precisam seguir uma escala tipográfica consistente entre mobile e desktop.\n\nPara responsividade, utilize uma abordagem mobile-first: comece definindo o fluxo em coluna única para 375px, ajuste espaçamentos e colunas intermediárias em 768px (tablet) e libere o grid completo de 3 colunas a partir de 1120px, garantindo que imagens e tabelas nunca causem rolagem horizontal.\n\nPor fim, cuide da acessibilidade desde a primeira linha: use tags semânticas (header, nav, main, section, footer), textos alternativos descritivos, foco visível (:focus-visible) para navegação por teclado e contraste mínimo 4.5:1 em textos e rótulos.',
    deliverables: [
      'index.html estruturado com landmarks semânticas e meta viewport configurada',
      'styles.css com variáveis de cor/tipografia, CSS Grid, Flexbox e breakpoints responsivos',
      'Seção de planos com destaque acessível para a opção recomendada e CTA funcional',
    ],
    pitfalls: [
      'Evitar larguras fixas em pixels (ex.: width: 1200px) que quebram telas menores',
      'Não pular níveis de heading (h1 direto para h4) nem usar div clicável no lugar de button/a',
      'Não depender apenas de cor para indicar estado ativo ou erro sem contraste suficiente',
    ],
    coverSrc: '/desafios/covers/c1-taxa.svg',
    previewImageSrc: '/desafios/previews/c1-preview.jpg',
    previewCaption: 'Prévia de referência da landing page com seção hero, cards de recursos e contraste acessível.',
    language: 'HTML/CSS',
    topic: 'Frontend',
    difficulty: 'Inicial',
    stackTags: ['HTML5', 'CSS3', 'Design', 'Responsividade'],
    visibleTests: 4,
    hiddenTests: 3,
    acceptancePct: 84,
    estimatedMinutes: 45,
    status: 'draft',
    xp: 120,
    requirements: [
      {
        icon: 'code',
        title: 'HTML5 Semântico',
        detail: 'Estruturar header, main, section, article e footer com hierarquia lógica de títulos (h1 → h2 → h3).',
      },
      {
        icon: 'layers',
        title: 'CSS Grid e Flexbox',
        detail: 'Alinhar a barra superior, o hero em duas colunas e a grade de benefícios sem hacks de posicionamento.',
      },
      {
        icon: 'sparkles',
        title: 'Design & Hierarquia Visual',
        detail: 'Aplicar escala tipográfica, contraste mínimo AA (4.5:1) e tokens consistentes de cor e espaçamento.',
      },
      {
        icon: 'compass',
        title: 'Responsividade Mobile-First',
        detail: 'Adaptar colunas e menus com media queries para funcionar de 375px a 1440px sem rolagem horizontal.',
      },
    ],
    acceptanceCriteria: [
      'Layout fluido de 3 colunas no desktop colapsando suavemente para 1 coluna no mobile',
      'Botões e links com estado hover, foco visível por teclado e contraste mínimo 4.5:1',
      'Zero overflow horizontal em larguras de 375px, 768px e 1440px',
    ],
  },
  {
    id: 'c2',
    title: 'Checkout com Desconto e Validação',
    summary: 'Implemente o fluxo interativo de carrinho com regras de cupom, validação de entrada e feedback imediato.',
    scenario:
      'Construa o módulo de resumo de compra de um e-commerce: o usuário aplica cupons, altera quantidades e o sistema valida entradas inválidas em tempo real antes de fechar o pedido.',
    fullBriefing:
      'Neste desafio prático de JavaScript e interface responsiva, você vai construir o módulo completo de resumo e fechamento de pedido de uma loja virtual. Em versões anteriores do sistema, entradas inválidas — como quantidades zeradas, valores negativos ou cupons acima de 100% — passavam direto para o cálculo e geravam cobranças inconsistentes.\n\nSua missão é separar claramente a lógica pura de cálculo e validação (testável de forma isolada no Sandbox) da camada de interface que atualiza subtotal, valor do desconto, total final e mensagens de feedback em tempo real. Todos os cálculos monetários devem evitar imprecisões clássicas de ponto flutuante (como 0.1 + 0.2) e devolver resultados arredondados em 2 casas decimais.\n\nAs regras de negócio exigem cláusulas de guarda explícitas no topo da função: qualquer valor menor ou igual a zero ou percentual fora do intervalo 0..100 deve retornar null imediatamente, sem executar cálculos parciais. Quando válido, o desconto progressivo é aplicado sobre o subtotal e formatado de maneira determinística.\n\nNa experiência do usuário, o formulário precisa sinalizar erros de preenchimento com mensagens acessíveis (aria-live), manter o layout alinhado tanto no desktop quanto no celular e bloquear o envio enquanto houver inconsistências nos dados informados.',
    deliverables: [
      'Função pura aplicarTaxa(valor, percentual) com cláusulas de guarda e retorno numérico preciso',
      'Resumo de compra responsivo atualizando subtotal, desconto e total sem recarregar a página',
      'Validação inline de formulário com feedback acessível para leitores de tela',
    ],
    pitfalls: [
      'Evitar operações diretas de ponto flutuante sem arredondamento controlado (ex.: 19.99 * 0.1)',
      'Não retornar string formatada na função de cálculo quando os testes esperam Number ou null',
      'Não confiar apenas em atributos HTML required sem validar as regras na lógica JavaScript',
    ],
    coverSrc: '/desafios/covers/c2-duplicados.svg',
    previewImageSrc: '/desafios/previews/c2-preview.jpg',
    previewCaption: 'Painel de checkout e conciliação exibindo validação de pedidos e descontos aplicados.',
    language: 'JavaScript',
    topic: 'Frontend',
    difficulty: 'Iniciante',
    stackTags: ['HTML5', 'CSS3', 'JavaScript', 'Responsividade'],
    visibleTests: 3,
    hiddenTests: 4,
    acceptancePct: 72,
    estimatedMinutes: 50,
    status: 'pending',
    xp: 140,
    requirements: [
      {
        icon: 'terminal',
        title: 'JavaScript ES2022 & DOM',
        detail: 'Escrever funções puras de cálculo separadas da manipulação de eventos de formulário.',
      },
      {
        icon: 'layers',
        title: 'HTML & CSS Responsivo',
        detail: 'Estilizar estados de erro, sucesso, resumo de valores e botão de confirmação em qualquer tela.',
      },
      {
        icon: 'compass',
        title: 'Validação Defensiva',
        detail: 'Tratar valores nulos, negativos ou fora da faixa com cláusulas de guarda e cálculo em centavos.',
      },
    ],
    acceptanceCriteria: [
      'Bloquear quantidades <= 0 e cupons fora da faixa permitida retornando null',
      'Atualizar subtotal, desconto e total com precisão de 2 casas decimais',
      'Exibir feedback acessível (aria-live) para erros de formulário sem recarregar a página',
    ],
  },
  {
    id: 'c3',
    title: 'API REST Paginada com Contratos Tipados',
    summary: 'Projete e valide endpoints paginados por cursor em TypeScript com tratamento uniforme de erros.',
    scenario:
      'Os clientes web e mobile consomem o endpoint GET /v1/orders para listar pedidos em tempo real. Você precisa eliminar respostas ambíguas criando um contrato tipado e previsível.',
    fullBriefing:
      'Neste projeto de backend em TypeScript, você será responsável por especificar e implementar o contrato do endpoint GET /v1/orders, usado simultaneamente pelo painel web administrativo e pelo aplicativo mobile. Como a base possui milhares de pedidos, a paginação tradicional por OFFSET ficou lenta e passou a duplicar itens quando novos pedidos entram durante a navegação.\n\nVocê deverá implementar paginação baseada em cursor (cursor-based pagination) com filtros opcionais de status, garantindo que o retorno utilize discriminated unions (ok: true | false) para que qualquer consumidor da API tenha narrowing automático de tipos sem recorrer a any ou casts inseguros.\n\nNo caso de sucesso (ok: true), o payload deve retornar items (array tipado de pedidos), nextCursor (string opaca para a próxima página ou null quando atingir o final da coleção) e metadata de contagem. A consulta precisa buscar limit + 1 registros internamente para detectar com precisão se existe uma página seguinte sem disparar queries extras.\n\nAlém do fluxo feliz, o serviço deve validar rigorosamente os parâmetros de query — rejeitando limites negativos, valores acima do teto máximo permitido (ex.: > 100) ou cursores malformados com respostas estruturadas 400 ou 422 contendo código de erro e motivo legível.\n\nPor fim, escreva testes unitários e de contrato cobrindo primeira página, páginas intermediárias, última página com nextCursor: null, lista vazia e rejeição determinística de parâmetros inválidos.',
    deliverables: [
      'Contratos TypeScript genéricos PaginatedResponse<T> com discriminated union (ok: true | false)',
      'Handler de listagem com paginação por cursor estável e limite máximo validado',
      'Suíte de testes cobrindo bordas de paginação, última página e códigos HTTP 400/422',
    ],
    pitfalls: [
      'Evitar OFFSET em listas dinâmicas sujeitas a inserções concorrentes',
      'Não retornar undefined em nextCursor quando a última página for alcançada (usar null explícito)',
      'Nunca usar any ou as unknown as para silenciar erros de tipagem no narrowing',
    ],
    coverSrc: '/desafios/covers/c3-paginacao.svg',
    previewImageSrc: '/desafios/previews/c3-preview.jpg',
    previewCaption: 'Inspetor de API REST mostrando payload paginado com cursor e status 200 OK.',
    language: 'TypeScript',
    topic: 'Backend',
    difficulty: 'Intermediário',
    stackTags: ['TypeScript', 'APIs REST', 'Contratos', 'Testes'],
    visibleTests: 3,
    hiddenTests: 5,
    acceptancePct: 61,
    estimatedMinutes: 60,
    status: 'pending',
    xp: 180,
    requirements: [
      {
        icon: 'code',
        title: 'TypeScript Estrito & Generics',
        detail: 'Modelar interfaces genéricas PaginatedResult<T> e discriminated unions com ok: true | false.',
      },
      {
        icon: 'terminal',
        title: 'Design de APIs REST',
        detail: 'Aplicar paginação por cursor, códigos HTTP semânticos (200, 400, 422) e validação de query.',
      },
      {
        icon: 'compass',
        title: 'Testes de Contrato e Borda',
        detail: 'Validar última página (nextCursor: null), listas vazias e limites fora do intervalo permitido.',
      },
    ],
    acceptanceCriteria: [
      'Garantir narrowing automático pelo campo discriminante ok sem uso de any',
      'Retornar nextCursor: string | null corretamente na última página',
      'Responder 400 ou 422 com payload estruturado para limites ou cursores inválidos',
    ],
  },
  {
    id: 'c4',
    title: 'Painel de Telemetria em Tempo Real',
    summary: 'Desenvolva a visualização de métricas com janela deslizante O(N) e cards responsivos.',
    scenario:
      'O serviço de telemetria recebe milhares de eventos por segundo e precisa identificar o intervalo contínuo de k minutos com maior carga sem travar o processamento.',
    fullBriefing:
      'Neste desafio avançado de engenharia em Python, você vai desenvolver o núcleo de análise do painel de telemetria responsável por detectar janelas críticas de tráfego em tempo real. A implementação ingênua anterior recalculava a soma de k elementos a cada posição, resultando em complexidade quadrática O(N×k) e atrasos nos alertas.\n\nVocê deverá reescrever o processador usando a técnica de janela deslizante (Sliding Window) para manter complexidade temporal estritamente linear O(N) e uso constante de memória O(1), mesmo em lotes acima de 100.000 medições consecutivas.\n\nO algoritmo precisa calcular a soma inicial dos primeiros k elementos e, a partir do índice k, apenas somar o elemento que entra na janela e subtrair o elemento que sai (janela += nums[i] - nums[i - k]). Isso elimina laços aninhados e garante tempo de resposta previsível.\n\nTambém é obrigatório tratar todos os casos extremos de produção: séries inteiramente negativas (sem assumir máximo inicial igual a zero), tamanho de janela k <= 0 ou maior que o total de pontos (retornando None) e empates determinísticos para exibição consistente no dashboard.',
    deliverables: [
      'Função max_sliding_window(nums, k) em Python com complexidade O(N) e espaço O(1)',
      'Validação segura para k <= 0, listas vazias e séries com valores negativos',
      'Resumo de métricas de pico e janela crítica compatível com o painel de telemetria',
    ],
    pitfalls: [
      'Não usar sum(nums[i:i+k]) dentro do laço, pois gera cópia de slice e complexidade O(N×k)',
      'Não inicializar max_sum = 0 quando todos os números da série puderem ser negativos',
      'Não esquecer de validar k <= 0 antes de acessar índices da lista',
    ],
    coverSrc: '/desafios/covers/c4-janela.svg',
    previewImageSrc: '/desafios/previews/c4-preview.jpg',
    previewCaption: 'Dashboard de telemetria destacando a janela contínua de pico em tempo real.',
    language: 'Python',
    topic: 'Full-Stack',
    difficulty: 'Avançado',
    stackTags: ['Python', 'Algoritmos O(N)', 'Telemetria', 'Testes'],
    visibleTests: 3,
    hiddenTests: 5,
    acceptancePct: 47,
    estimatedMinutes: 75,
    status: 'pending',
    xp: 220,
    requirements: [
      {
        icon: 'sparkles',
        title: 'Python & Estruturas de Dados',
        detail: 'Manipular sequências numéricas grandes com fatiamento eficiente e tipagem clara.',
      },
      {
        icon: 'terminal',
        title: 'Janela Deslizante O(N)',
        detail: 'Substituir somas repetidas por atualização incremental em O(1) por passo.',
      },
      {
        icon: 'compass',
        title: 'Casos Extremos e Escala',
        detail: 'Lidar com séries menores que k, valores negativos e lotes com 100.000+ medições.',
      },
    ],
    acceptanceCriteria: [
      'Processar 100.000 pontos em tempo linear O(N) e memória auxiliar O(1)',
      'Retornar None quando len(nums) < k ou k <= 0',
      'Suportar séries inteiramente negativas sem inicializar o máximo em 0',
    ],
  },
  {
    id: 'c5',
    title: 'Painel SQL de Assinaturas SaaS',
    summary: 'Modele consultas PostgreSQL indexadas com agregação condicional e zero N+1.',
    scenario:
      'O painel administrativo de faturamento estava disparando uma query por tenant para contar assinaturas ativas, degradando o banco em horários de pico.',
    fullBriefing:
      'Neste desafio prático de banco de dados com PostgreSQL, você precisa otimizar a consulta principal do painel financeiro SaaS. O código legado executava uma listagem de tenants seguida de múltiplas queries individuais para contabilizar assinaturas ativas, gerando o clássico problema N+1 e alto consumo de conexões.\n\nSua tarefa é consolidar essa leitura em uma única consulta SQL declarativa usando LEFT JOIN entre tenants e subscriptions, combinada com GROUP BY e agregação condicional COUNT(*) FILTER (WHERE status = ACTIVE).\n\nTenants recém-criados ou sem nenhuma assinatura ativa devem continuar aparecendo no relatório com contagem 0 — por isso o uso de LEFT JOIN (e não INNER JOIN) e filtro dentro do FILTER/ON em vez de WHERE global são essenciais para não descartar registros válidos.\n\nPor fim, a ordenação precisa ser 100% determinística por nome do tenant e id, permitindo uso direto com paginação e leitura eficiente via índices compostos no PostgreSQL.',
    deliverables: [
      'Consulta SQL única consolidando tenants e assinaturas ativas sem N+1',
      'Agregação condicional com COUNT(*) FILTER preservando tenants com 0 assinaturas',
      'Ordenação determinística e compatibilidade com índices compostos',
    ],
    pitfalls: [
      'Não colocar s.status = ACTIVE na cláusula WHERE, pois isso transforma o LEFT JOIN em INNER JOIN',
      'Evitar subqueries correlacionadas dentro do SELECT que escalam mal com muitos tenants',
      'Não omitir critérios de desempate no ORDER BY',
    ],
    coverSrc: '/desafios/covers/c5-sql-assinaturas.svg',
    previewImageSrc: '/desafios/previews/c5-preview.jpg',
    previewCaption: 'Estúdio PostgreSQL exibindo plano Index Only Scan com execução em 2.1ms.',
    language: 'SQL',
    topic: 'Dados',
    difficulty: 'Intermediário',
    stackTags: ['PostgreSQL', 'Modelagem', 'Índices', 'Performance'],
    visibleTests: 2,
    hiddenTests: 4,
    acceptancePct: 68,
    estimatedMinutes: 40,
    status: 'solved',
    xp: 160,
    requirements: [
      {
        icon: 'database',
        title: 'SQL Relacional & Joins',
        detail: 'Combinar tabelas tenants e subscriptions via LEFT JOIN preservando tenants sem plano ativo.',
      },
      {
        icon: 'layers',
        title: 'Agregação Condicional',
        detail: 'Utilizar GROUP BY e COUNT(*) FILTER (WHERE status = ACTIVE) em vez de subqueries.',
      },
      {
        icon: 'terminal',
        title: 'Índices & Plano de Execução',
        detail: 'Evitar N+1 e garantir leitura eficiente por índice composto.',
      },
    ],
    acceptanceCriteria: [
      'Incluir todos os tenants no resultado, exibindo 0 quando não houver assinaturas ativas',
      'Eliminar subqueries correlacionadas dentro do SELECT',
      'Ordenar por nome do tenant e id de forma 100% determinística',
    ],
  },
  {
    id: 'c6',
    title: 'Pipeline Distribuído de Logs por Bucket',
    summary: 'Consolide eventos assíncronos fora de ordem por minuto com saída determinística.',
    scenario:
      'Workers distribuídos enviam logs com atraso variável de rede. O sistema precisa consolidar esses eventos em janelas de 1 minuto sem perder ordem nem estabilidade.',
    fullBriefing:
      'Neste projeto avançado de observabilidade em Python, você vai construir o agregador responsável por receber fluxos de eventos vindos de múltiplos workers distribuídos, cujas mensagens frequentemente chegam fora de ordem cronológica devido a latência de rede e retentativas.\n\nO pipeline deve extrair e validar cada timestamp, agrupar os registros em buckets por minuto (HH:MM) utilizando estruturas eficientes como defaultdict e ordenar tanto as chaves temporais quanto os eventos internos de forma determinística.\n\nAlém da agregação principal, o módulo precisa descartar ou sinalizar registros malformados sem interromper o lote inteiro, garantindo resiliência operacional quando um worker envia payload parcial.\n\nMesmo quando múltiplos logs compartilharem exatamente o mesmo segundo ou quando o lote de entrada vier vazio, a saída do agregador deve permanecer reprodutível para alimentar gráficos de volume e disparar alertas confiáveis.',
    deliverables: [
      'Função de agrupamento por janela de minuto (HH:MM) em Python com defaultdict',
      'Ordenação determinística das janelas e desempate estável para timestamps idênticos',
      'Tratamento seguro de listas vazias e timestamps inválidos',
    ],
    pitfalls: [
      'Não assumir que a lista de entrada já vem ordenada cronologicamente',
      'Evitar mutar objetos de evento originais durante a normalização de buckets',
      'Não depender da ordem de inserção do dicionário sem ordenar as chaves de saída',
    ],
    coverSrc: '/desafios/covers/c6-eventos.svg',
    previewImageSrc: '/desafios/previews/c6-preview.jpg',
    previewCaption: 'Timeline de observabilidade com eventos agrupados em buckets por minuto.',
    language: 'Python',
    topic: 'Backend',
    difficulty: 'Avançado',
    stackTags: ['Python', 'Observabilidade', 'Dicionários', 'Determinismo'],
    visibleTests: 2,
    hiddenTests: 5,
    acceptancePct: 42,
    estimatedMinutes: 70,
    status: 'pending',
    xp: 240,
    requirements: [
      {
        icon: 'sparkles',
        title: 'Python & defaultdict',
        detail: 'Agrupar eventos assíncronos em buckets por minuto com baixa sobrecarga de memória.',
      },
      {
        icon: 'layers',
        title: 'Normalização de Timestamps',
        detail: 'Extrair HH:MM com segurança e validar formatos inconsistentes de entrada.',
      },
      {
        icon: 'compass',
        title: 'Ordenação Determinística',
        detail: 'Garantir saída reprodutível mesmo quando múltiplos eventos chegam no mesmo segundo.',
      },
    ],
    acceptanceCriteria: [
      'Agrupar eventos fora de ordem no bucket HH:MM correto',
      'Preservar ordem determinística nos empates de timestamp',
      'Retornar estrutura vazia válida quando a lista de eventos estiver vazia',
    ],
  },
];

export interface GuidedProjectItem {
  id: string;
  title: string;
  stack: string;
  repoName: string;
  coverSrc: string;
  level: 'Iniciante' | 'Intermediário';
  estimatedHours: string;
  xp: number;
  completedMilestones: number;
  totalMilestones: number;
  status: 'in_progress' | 'not_started';
  summary: string;
  milestones: string[];
}

export const PROJECTS_DATA: GuidedProjectItem[] = [
  {
    id: 'cli-financeiro',
    title: 'CLI Financeiro',
    stack: 'Node.js · TypeScript · Testes unitários',
    repoName: 'gitea/alexandre/cli-financeiro',
    coverSrc: '/projetos/covers/cli-financeiro.svg',
    level: 'Iniciante',
    estimatedHours: '4h',
    xp: 320,
    completedMilestones: 2,
    totalMilestones: 4,
    status: 'in_progress',
    summary: 'Categorização de lançamentos em CSV, cálculo seguro em centavos e resumo mensal direto no terminal.',
    milestones: ['Parser de CSV com validação', 'Cálculo em centavos sem ponto flutuante', 'Relatório por categoria', 'Cobertura de bordas no Gitea'],
  },
  {
    id: 'url-shortener',
    title: 'API de Encurtador de URLs',
    stack: 'TypeScript · REST · PostgreSQL',
    repoName: 'gitea/alexandre/url-shortener',
    coverSrc: '/projetos/covers/url-shortener.svg',
    level: 'Intermediário',
    estimatedHours: '6h',
    xp: 450,
    completedMilestones: 0,
    totalMilestones: 4,
    status: 'not_started',
    summary: 'Geração de slugs curtos sem colisão, expiração configurável, índice único e contagem agregada de acessos.',
    milestones: ['Validação estrita de URL', 'Persistência e índice único', 'Redirecionamento seguro', 'Rate limit básico'],
  },
];

export interface ReviewCardItem {
  id: string;
  title: string;
  concept: string;
  dueLabel: string;
  intervalDays: number;
  prompt: string;
  hint: string;
  codeSnippet: string;
  clozePrompt: string;
  clozeOptions: [string, string, string];
  clozeAnswer: string;
  clozeExplanation: string;
}

export const REVIEW_QUEUE_DATA: ReviewCardItem[] = [
  {
    id: 'rev-1',
    title: 'Desconto progressivo',
    concept: 'Cláusula de guarda & valores limite',
    dueLabel: 'Vence hoje',
    intervalDays: 4,
    prompt: 'Por que validar percentual < 0 ou percentual > 100 antes de multiplicar o valor?',
    hint: 'Pense no que acontece se um caller enviar -10 sem validação prévia.',
    codeSnippet: 'if (percentual < 0 || percentual > 100) return null;',
    clozePrompt: 'if (percentual ___ 0 || percentual > 100) return null;',
    clozeOptions: ['<', '>', '==='],
    clozeAnswer: '<',
    clozeExplanation: 'Valores negativos (< 0) devem ser rejeitados antes de multiplicar.',
  },
  {
    id: 'rev-2',
    title: 'Escopo com let e const',
    concept: 'Imutabilidade de referência',
    dueLabel: 'Vence hoje',
    intervalDays: 2,
    prompt: 'Qual a vantagem prática de preferir const por padrão em funções curtas?',
    hint: 'Observe como isso reduz reatribuições acidentais durante a leitura.',
    codeSnippet: 'const total = itens.reduce((acc, n) => acc + n, 0);',
    clozePrompt: '___ total = itens.reduce((acc, n) => acc + n, 0);',
    clozeOptions: ['const', 'var', 'let'],
    clozeAnswer: 'const',
    clozeExplanation: 'const comunica que a variável não será reatribuída naquele escopo.',
  },
  {
    id: 'rev-3',
    title: 'Retorno antecipado',
    concept: 'Redução de aninhamento (else desnecessário)',
    dueLabel: 'Amanhã',
    intervalDays: 7,
    prompt: 'Como o early return reduz a carga cognitiva ao ler uma função com 3 validações?',
    hint: 'Compare ler blocos aninhados vs sair da função assim que a pré-condição falha.',
    codeSnippet: 'if (!entradaValida) return { ok: false };',
    clozePrompt: 'if (!entradaValida) ___ { ok: false };',
    clozeOptions: ['return', 'break', 'throw'],
    clozeAnswer: 'return',
    clozeExplanation: 'return encerra a função imediatamente e evita aninhar o fluxo feliz.',
  },
];

export interface CertificateItem {
  id: string;
  title: string;
  issuer: string;
  issuedAt: string;
  status: 'issued' | 'in_progress';
  credentialId: string;
  criteria: string;
  jsonLdPreview: string;
}

export const CERTIFICATES_DATA: CertificateItem[] = [
  {
    id: 'cert-js',
    title: 'Fundamentos de Lógica JS',
    issuer: 'Nexus Code · Open Badges 3.0 (Ed25519)',
    issuedAt: '14 nov 2026',
    status: 'issued',
    credentialId: 'urn:uuid:nexus-ob3-8f41-9c2a',
    criteria: '100% dos desafios obrigatórios aprovados no sandbox isolado + projeto prático.',
    jsonLdPreview: `{
  "@context": ["https://www.w3.org/ns/credentials/v2", "https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json"],
  "type": ["VerifiableCredential", "OpenBadgeCredential"],
  "id": "urn:uuid:nexus-ob3-8f41-9c2a",
  "issuer": "did:web:nexuscode.dev.br",
  "credentialStatus": { "type": "BitstringStatusListEntry", "statusPurpose": "revocation" },
  "credentialSubject": { "achievement": { "name": "Fundamentos de Lógica JS" } },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-rdfc-2022",
    "verificationMethod": "did:web:nexuscode.dev.br#ed25519-key-1",
    "proofPurpose": "assertionMethod"
  }
}`,
  },
  {
    id: 'cert-git',
    title: 'Fluxo Git & Commits',
    issuer: 'Nexus Code · Open Badges 3.0 (Ed25519)',
    issuedAt: '21 nov 2026',
    status: 'issued',
    credentialId: 'urn:uuid:nexus-ob3-4b12-7e09',
    criteria: '5 commits verificados no repositório Git com mensagens semânticas e testes verdes.',
    jsonLdPreview: `{
  "@context": ["https://www.w3.org/ns/credentials/v2", "https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json"],
  "type": ["VerifiableCredential", "OpenBadgeCredential"],
  "id": "urn:uuid:nexus-ob3-4b12-7e09",
  "issuer": "did:web:nexuscode.dev.br",
  "credentialStatus": { "type": "BitstringStatusListEntry", "statusPurpose": "revocation" },
  "credentialSubject": { "achievement": { "name": "Fluxo Git & Commits" } },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-rdfc-2022",
    "verificationMethod": "did:web:nexuscode.dev.br#ed25519-key-1",
    "proofPurpose": "assertionMethod"
  }
}`,
  },
  {
    id: 'cert-fn',
    title: 'Funções & Modularização',
    issuer: 'Nexus Code · Open Badges 3.0 (Ed25519)',
    issuedAt: 'Em progresso (68%)',
    status: 'in_progress',
    credentialId: 'pendente',
    criteria: 'Concluir Módulo 2 e vencer o Guardião da Casa 7 na Torre de Desafios.',
    jsonLdPreview: '{}',
  },
];

export function evaluateDiagnosticAnswer(selectedOption: string): {
  correct: boolean;
  recommendedTrackId: string;
  explanation: string;
} {
  if (selectedOption === '12') {
    return {
      correct: true,
      recommendedTrackId: 'js-fundamentos',
      explanation: 'Correto! A função acumula 2 + 4 + 6 = 12 e retorna o total. Recomendamos continuar no Módulo 2 de Fundamentos de JavaScript.',
    };
  }
  return {
    correct: false,
    recommendedTrackId: 'js-fundamentos',
    explanation: 'Quase lá: observe que o acumulador começa em 0 e soma cada item do array [2, 4, 6]. Recomendamos reforçar o Módulo 1 (Variáveis e Laços) antes de avançar.',
  };
}

export function evaluateDiagnosticSession(step1Correct: boolean, step2Correct: boolean): {
  score: number;
  correct: boolean;
  recommendedTrackId: string;
  explanation: string;
} {
  const score = (step1Correct ? 1 : 0) + (step2Correct ? 1 : 0);
  if (score === 2) {
    return {
      score,
      correct: true,
      recommendedTrackId: 'js-fundamentos',
      explanation: '2/2 acertos! Você domina laços acumuladores e cláusulas de guarda. Recomendamos seguir direto no Módulo 2 de Fundamentos de JavaScript.',
    };
  }
  if (score === 1) {
    return {
      score,
      correct: false,
      recommendedTrackId: 'js-fundamentos',
      explanation: step1Correct
        ? '1/2 acertos: você acertou a soma em laço, mas vale revisar cláusulas de guarda antes de avançar para os testes da Torre.'
        : '1/2 acertos: você identificou o retorno antecipado, mas recomendamos revisar acumuladores em laços no Módulo 1.',
    };
  }
  return {
    score,
    correct: false,
    recommendedTrackId: 'js-fundamentos',
    explanation: '0/2 acertos: recomendamos iniciar pelo Módulo 1 (Variáveis, Laços e Retorno) para construir base sólida sem pressa.',
  };
}

export interface ProfileStackItem {
  name: string;
  dot: string;
}

export interface ProfileLanguageShare {
  name: string;
  pct: number;
  color: string;
}

export interface ProfileChallengeDifficulty {
  label: string;
  solved: number;
  total: number;
  color: string;
}

export interface ProfileHistoryItem {
  id: string;
  period: string;
  title: string;
  place: string;
  summary: string;
  details: string;
  dotColor: string;
}

export interface ProfileAchievementItem {
  id: string;
  title: string;
  detail: string;
  accent: string;
}

export interface ProfileHeatmapDay {
  key: string;
  level: number;
  count: number;
  label: string;
}

export const PROFILE_STACK_ITEMS: ProfileStackItem[] = [
  { name: 'TypeScript', dot: '#3178C6' },
  { name: 'JavaScript', dot: '#F1E05A' },
  { name: 'Node.js', dot: '#04D361' },
  { name: 'PostgreSQL', dot: '#38BDF8' },
  { name: 'Docker', dot: '#00E5FF' },
  { name: 'Git', dot: '#FFA116' },
  { name: 'Linux', dot: '#94A3B8' },
];

export const PROFILE_LANGUAGE_SHARE: ProfileLanguageShare[] = [
  { name: 'TypeScript', pct: 48, color: '#3178C6' },
  { name: 'JavaScript', pct: 28, color: '#F1E05A' },
  { name: 'SQL', pct: 16, color: '#38BDF8' },
  { name: 'Shell', pct: 8, color: '#89E051' },
];

export const PROFILE_CHALLENGE_BREAKDOWN: ProfileChallengeDifficulty[] = [
  { label: 'Básico', solved: 63, total: 70, color: '#04D361' },
  { label: 'Intermediário', solved: 58, total: 75, color: '#00E5FF' },
  { label: 'Avançado', solved: 27, total: 45, color: '#8257E5' },
];

export const PROFILE_HISTORY_ITEMS: ProfileHistoryItem[] = [
  {
    id: 'h1',
    period: '2026',
    title: 'Trilha Fundamentos e Algoritmos',
    place: 'Nexus Code',
    summary: 'Desafios resolvidos em ambiente isolado com foco em lógica e testes.',
    details: 'Taxa de aprovação de 94% na primeira execução. Prática diária com revisão de código.',
    dotColor: '#04D361',
  },
  {
    id: 'h2',
    period: '2026',
    title: 'Projeto cli-financeiro',
    place: 'Repositório Gitea',
    summary: 'Aplicação de linha de comando em TypeScript para conciliação financeira.',
    details: '14 commits registrados, validação de entrada e suíte de testes automatizados.',
    dotColor: '#8257E5',
  },
];

export const PROFILE_ACHIEVEMENTS: ProfileAchievementItem[] = [
  {
    id: 'a1',
    title: '14 dias seguidos',
    detail: 'Sequência atual de prática diária.',
    accent: '#F59E0B',
  },
  {
    id: 'a2',
    title: 'cli-financeiro · 2/4 marcos',
    detail: 'Parser CSV e cálculo em centavos validados com testes.',
    accent: '#04D361',
  },
  {
    id: 'a3',
    title: '10 envios sem erro',
    detail: 'Submissões aprovadas na primeira tentativa.',
    accent: '#00E5FF',
  },
  {
    id: 'a4',
    title: 'Variáveis e fluxo',
    detail: 'Módulo 1 concluído na trilha Fundamentos.',
    accent: '#8257E5',
  },
];

export const HEATMAP_DAYS_COUNT = 182;
export const PROFILE_STREAK_DAYS = 14;

export function getNextHeatmapCellIndex(
  idx: number,
  key: string,
  total: number = HEATMAP_DAYS_COUNT,
  rows: number = 7,
): { nextIdx: number | null; handled: boolean } {
  if (key === 'ArrowDown') return { nextIdx: Math.min(total - 1, idx + 1), handled: true };
  if (key === 'ArrowUp') return { nextIdx: Math.max(0, idx - 1), handled: true };
  if (key === 'ArrowRight') {
    return { nextIdx: idx + rows < total ? idx + rows : null, handled: true };
  }
  if (key === 'ArrowLeft') {
    return { nextIdx: idx - rows >= 0 ? idx - rows : null, handled: true };
  }
  if (key === 'Home') return { nextIdx: 0, handled: true };
  if (key === 'End') return { nextIdx: total - 1, handled: true };
  return { nextIdx: null, handled: false };
}

export function buildProfileHeatmapDays(ideSolved: boolean): ProfileHeatmapDay[] {
  const days: ProfileHeatmapDay[] = [];
  const base = new Date(Date.UTC(2026, 11, 1));
  for (let i = HEATMAP_DAYS_COUNT - 1; i >= 0; i--) {
    const d = new Date(base.getTime());
    d.setUTCDate(d.getUTCDate() - i);
    const seed = Math.sin(i * 733) * 10000;
    const rand = seed - Math.floor(seed);
    const isRecent = i < PROFILE_STREAK_DAYS;
    let level = 0;
    let count = 0;
    if (isRecent) {
      level = rand > 0.45 ? 4 : rand > 0.2 ? 3 : 2;
      count = level * 2 + 1;
    } else if (rand > 0.82) {
      level = 4;
      count = 7;
    } else if (rand > 0.62) {
      level = 3;
      count = 4;
    } else if (rand > 0.4) {
      level = 2;
      count = 2;
    } else if (rand > 0.24) {
      level = 1;
      count = 1;
    }
    if (i === 0 && ideSolved) {
      count += 1;
      level = Math.min(4, Math.max(1, level));
    }
    days.push({
      key: d.toISOString().slice(0, 10),
      level,
      count,
      label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', timeZone: 'UTC' }),
    });
  }
  return days;
}

