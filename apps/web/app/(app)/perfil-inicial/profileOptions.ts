import type { CareerGoal, ExperienceLevel, WeeklyTimeCommitment } from '@plataforma/contracts';
import type { CareerGoalGroupId } from '../register/data/registrationOptions';

export const FEATURED_GOAL_IDS: CareerGoal[] = [
  'frontend',
  'backend',
  'fullstack',
  'ai',
  'data_science',
  'devops',
];

export type ExperienceSelection = ExperienceLevel | 'unknown';

export const EXPERIENCE_OPTIONS: Array<{
  id: ExperienceSelection;
  label: string;
  detail: string;
}> = [
  {
    id: 'beginner',
    label: 'Estou começando',
    detail: 'Lógica do zero, passo a passo e pistas iniciais da tutora.',
  },
  {
    id: 'junior',
    label: 'Júnior',
    detail: 'Já escrevo funções; foco em resolver testes no sandbox.',
  },
  {
    id: 'mid',
    label: 'Pleno',
    detail: 'Prática direta com casos de borda, revisão e simulador.',
  },
  {
    id: 'unknown',
    label: 'Não sei',
    detail: 'Responda se já programou e explique um desafio para definirmos seu nível.',
  },
];

export const CADENCE_OPTIONS: Array<{
  id: WeeklyTimeCommitment;
  label: string;
  dailyPace: string;
}> = [
  { id: '5h', label: '5h/sem', dailyPace: '~45 min/dia' },
  { id: '10h', label: '10h/sem', dailyPace: '~1h30/dia' },
  { id: '20h', label: '20h/sem', dailyPace: '~3h/dia' },
];

export interface AreaGuide {
  whatDoes: string;
  realApps: string[];
  roles: string;
}

export const GROUP_ACCENT_COLORS: Record<CareerGoalGroupId, string> = {
  dev_web: '#04d361',
  ai_data: '#a78bfa',
  cloud_infra: '#22d3ee',
  specialties: '#f59e0b',
  career_product: '#fb7185',
};

export const AREA_GUIDES: Partial<Record<CareerGoal, AreaGuide>> = {
  frontend: {
    whatDoes:
      'Constrói as telas, formulários, navegação e interações que cada pessoa usa no navegador — equilibrando velocidade, clareza visual e acessibilidade.',
    realApps: [
      'Painéis web de conta, fatura e cartão no Nubank, com foco em leitura rápida.',
      'Fluxo de busca, cardápio e acompanhamento de pedido ao vivo no iFood.',
      'Interfaces colaborativas e editores no navegador, como Figma e Notion.',
    ],
    roles: 'Desenvolvedor(a) Front-end · UI Engineer · Web Developer',
  },
  backend: {
    whatDoes:
      'Desenvolve a estrutura por trás das telas: regras de negócio, autenticação, pagamentos, integrações e armazenamento seguro em bancos de dados.',
    realApps: [
      'Processamento de pagamentos, antifraude e repasses na Stone e no PagSeguro.',
      'Motor de pedidos, rotas de entrega e estoque em tempo real no iFood e Mercado Livre.',
      'APIs que conectam aplicativos bancários ao Pix e a sistemas de parceiros.',
    ],
    roles: 'Desenvolvedor(a) Back-end · Engenheiro(a) de APIs · Software Engineer',
  },
  fullstack: {
    whatDoes:
      'Atua de ponta a ponta no produto digital, conectando a experiência na tela às regras do servidor e ao banco de dados para entregar soluções completas.',
    realApps: [
      'Ferramentas de produtividade, quadros e documentos como Linear e Notion.',
      'Plataformas de ensino, portais do aluno e sistemas internos de operação.',
      'Produtos digitais em startups, levando uma ideia do protótipo ao ar.',
    ],
    roles: 'Desenvolvedor(a) Full-stack · Product Engineer · Software Engineer',
  },
  ai: {
    whatDoes:
      'Integra modelos de linguagem, busca inteligente e automação em produtos reais, cuidando da precisão, utilidade e segurança das respostas.',
    realApps: [
      'Sistemas de recomendação de músicas, séries e compras no Spotify e Mercado Livre.',
      'Buscadores inteligentes e assistentes de atendimento em bancos e educação.',
      'Ferramentas de resumo, tradução e apoio personalizado ao aprendizado.',
    ],
    roles: 'Engenheiro(a) de IA · Machine Learning Engineer · Especialista em LLM',
  },
  data_science: {
    whatDoes:
      'Analisa grandes volumes de informação, constrói indicadores e identifica padrões para orientar decisões estratégicas e prever cenários.',
    realApps: [
      'Detecção de compras suspeitas e análise de risco de crédito no Itaú e no Nubank.',
      'Previsão de demanda, estoque e preços dinâmicos no Magazine Luiza e na Rappi.',
      'Estudos de retenção e comportamento de uso em plataformas por assinatura.',
    ],
    roles: 'Cientista de Dados · Analista de Dados · Analytics Engineer',
  },
  devops: {
    whatDoes:
      'Organiza a infraestrutura em nuvem e as rotinas automáticas de publicação para que sites e aplicativos funcionem com estabilidade e escala.',
    realApps: [
      'Infraestrutura de streaming de vídeo e alta disponibilidade na Netflix.',
      'Ambientes em nuvem e entregas contínuas na AWS, GitHub e Cloudflare.',
      'Monitoramento de sistemas críticos de bancos e lojas em datas de pico.',
    ],
    roles: 'Engenheiro(a) DevOps · SRE · Platform Engineer',
  },
  security: {
    whatDoes:
      'Protege sistemas, dados pessoais e transações contra invasões, vazamentos e falhas de acesso, fortalecendo a confiança no produto.',
    realApps: [
      'Proteção de transferências instantâneas e autenticação em bancos digitais e no Pix.',
      'Defesa contra ataques de rede e proteção de aplicações em escala na Cloudflare.',
      'Auditorias de segurança e conformidade com a LGPD em empresas de tecnologia.',
    ],
    roles: 'Engenheiro(a) de Segurança · AppSec · Analista de Segurança',
  },
  qa: {
    whatDoes:
      'Planeja cenários reais de uso, investiga falhas e cria validações contínuas para garantir que cada novidade chegue estável ao usuário.',
    realApps: [
      'Fluxos de compra, carrinho e pagamento no Mercado Livre antes de cada atualização.',
      'Operações financeiras e aplicativos de investimento na XP Investimentos.',
      'Sistemas corporativos e plataformas de cursos na Totvs e na Hotmart.',
    ],
    roles: 'Analista de QA · Engenheiro(a) de Qualidade · SDET',
  },
  mobile: {
    whatDoes:
      'Cria aplicativos para Android e iOS cuidando de gestos, notificações, câmera, localização e bom funcionamento mesmo com internet instável.',
    realApps: [
      'Aplicativos de delivery e rastreamento em tempo real como iFood e Uber.',
      'Contas digitais, carteira e pagamentos por aproximação no Nubank e PicPay.',
      'Apps de navegação, trânsito e mobilidade urbana como Waze e 99.',
    ],
    roles: 'Desenvolvedor(a) Mobile · Engenheiro(a) Android · Engenheiro(a) iOS',
  },
  blockchain: {
    whatDoes:
      'Desenvolve aplicações descentralizadas, registros auditáveis e contratos digitais com foco em transparência e verificação criptográfica.',
    realApps: [
      'Corretoras e plataformas de custódia de ativos digitais como Mercado Bitcoin e Foxbit.',
      'Sistemas de rastreabilidade, tokenização e liquidação em redes abertas.',
      'Protocolos financeiros e carteiras digitais no ecossistema Ethereum.',
    ],
    roles: 'Desenvolvedor(a) Blockchain · Smart Contract Developer · Web3 Engineer',
  },
  architect: {
    whatDoes:
      'Define como diferentes sistemas se comunicam, escolhe padrões de longo prazo e garante que a tecnologia acompanhe o crescimento do negócio.',
    realApps: [
      'Plataformas financeiras e meios de pagamento com alto volume diário de transações.',
      'Sistemas que integram estoque, logística, faturamento e atendimento ao cliente.',
      'Ecossistemas distribuídos em grandes bancos, seguradoras e varejistas.',
    ],
    roles: 'Arquiteto(a) de Software · Solutions Architect · Principal Engineer',
  },
  data_engineering: {
    whatDoes:
      'Constrói fluxos que coletam, limpam e organizam dados vindos de aplicativos e sistemas para que times de análise e produto tomem melhores decisões.',
    realApps: [
      'Consolidação de eventos de compra e navegação no iFood e Mercado Livre.',
      'Repositórios de dados e relatórios regulatórios em instituições financeiras.',
      'Painéis de métricas operacionais em tempo real para logística e atendimento.',
    ],
    roles: 'Engenheiro(a) de Dados · Analytics Platform Engineer',
  },
  cloud_architect: {
    whatDoes:
      'Projeta ambientes em nuvem seguros, econômicos e resilientes, equilibrando velocidade de resposta, disponibilidade e custo operacional.',
    realApps: [
      'Infraestruturas distribuídas em várias regiões para streaming e jogos online.',
      'Ambientes em nuvem de fintechs, seguradoras e plataformas de saúde digital.',
      'Modernização de sistemas legados para serviços gerenciados na AWS, GCP ou Azure.',
    ],
    roles: 'Arquiteto(a) Cloud · Cloud Engineer · Infrastructure Lead',
  },
  platform_engineering: {
    whatDoes:
      'Cria ferramentas internas e fluxos padronizados para que outros times de tecnologia lancem produtos com mais autonomia, segurança e rapidez.',
    realApps: [
      'Portais internos de engenharia em empresas como Spotify e Nubank.',
      'Ambientes padronizados para criação rápida de novos serviços internos.',
      'Automação de acessos, bancos e monitoramento para dezenas de equipes.',
    ],
    roles: 'Platform Engineer · Developer Experience (DevEx) Engineer',
  },
  mlops: {
    whatDoes:
      'Leva modelos de inteligência artificial do laboratório para o uso real em produção, monitorando qualidade, custo e atualização contínua.',
    realApps: [
      'Atualização contínua de modelos de recomendação em marketplaces e streaming.',
      'Monitoramento de modelos de crédito e prevenção a fraudes em bancos digitais.',
      'Infraestrutura de treinamento e resposta rápida em empresas de IA aplicada.',
    ],
    roles: 'Engenheiro(a) de MLOps · ML Infrastructure Engineer',
  },
  automation_rpa: {
    whatDoes:
      'Automatiza rotinas repetitivas entre planilhas, sistemas internos, notas fiscais e atendimentos, reduzindo falhas manuais e ganhando escala.',
    realApps: [
      'Conciliação financeira, emissão de notas e cadastros em escritórios e indústrias.',
      'Integração automática entre ERP, CRM e portais públicos.',
      'Fluxos internos de operação em seguradoras, bancos e transportadoras.',
    ],
    roles: 'Desenvolvedor(a) RPA · Especialista em Automação',
  },
  design: {
    whatDoes:
      'Une pesquisa com usuários, clareza visual e construção de interfaces, participando desde os primeiros rascunhos até o produto no ar.',
    realApps: [
      'Sistemas de design compartilhados por dezenas de telas em apps como Nubank.',
      'Fluxos simples de cadastro, compra e assinatura em produtos SaaS e fintechs.',
      'Experiências digitais acessíveis para educação, saúde e serviços públicos.',
    ],
    roles: 'Product Designer · UI/UX Designer · Design Engineer',
  },
  product_manager: {
    whatDoes:
      'Investiga necessidades reais das pessoas, prioriza o que gera mais valor e alinha design, engenharia e negócio em torno de objetivos claros.',
    realApps: [
      'Evolução contínua de produtos em fintechs, edtechs e grandes marketplaces.',
      'Descoberta e lançamento de novos recursos em aplicativos de consumo em massa.',
      'Gestão de metas, experimentos e métricas de uso em empresas de software.',
    ],
    roles: 'Product Manager (PM) · Product Owner (PO)',
  },
  freelancer: {
    whatDoes:
      'Desenvolve sites, sistemas sob medida e automações para clientes diretos, cuidando tanto da entrega técnica quanto da relação comercial.',
    realApps: [
      'Sites institucionais, páginas de lançamento e lojas virtuais para negócios locais.',
      'Painéis administrativos e integrações personalizadas para pequenas empresas.',
      'Consultoria técnica pontual para agências e startups em crescimento.',
    ],
    roles: 'Desenvolvedor(a) Freelancer · Consultor(a) Independente',
  },
  global: {
    whatDoes:
      'Prepara sua atuação técnica e comunicação para trabalhar remotamente em times internacionais, com documentação clara e padrão global.',
    realApps: [
      'Times distribuídos de produto em empresas de tecnologia na América do Norte e Europa.',
      'Consultorias internacionais atendendo clientes em múltiplos fusos horários.',
      'Projetos globais de código aberto e plataformas SaaS em inglês.',
    ],
    roles: 'Remote Software Engineer · International Tech Specialist',
  },
  lead: {
    whatDoes:
      'Orienta decisões técnicas de equipe, apoia o crescimento de outras pessoas desenvolvedoras e conecta prioridades de produto com execução.',
    realApps: [
      'Squads multidisciplinares em bancos digitais, varejistas e plataformas SaaS.',
      'Coordenação técnica entre times de front-end, back-end, dados e produto.',
      'Definição de padrões de qualidade, revisões e mentorias dentro da empresa.',
    ],
    roles: 'Tech Lead · Engineering Manager · Staff Engineer',
  },
  startup: {
    whatDoes:
      'Transforma ideias em produtos digitais reais com foco em validação rápida, contato próximo com usuários e entregas frequentes.',
    realApps: [
      'Primeiras versões de aplicativos e plataformas SaaS em estágio inicial.',
      'Experimentos de produto para validar mercado antes de escalar a operação.',
      'Times enxutos onde cada pessoa participa do produto como um todo.',
    ],
    roles: 'Founding Engineer · Product Builder · Technical Co-founder',
  },
  hackathons: {
    whatDoes:
      'Pratica criação rápida em equipe sob prazo curto, saindo de um problema aberto para uma demonstração funcional em poucas horas.',
    realApps: [
      'Maratonas de inovação promovidas por bancos, universidades e grandes empresas.',
      'Protótipos rápidos para desafios sociais, ambientais e de cidades inteligentes.',
      'Programas de aceleração e seleção de talentos em tecnologia.',
    ],
    roles: 'Prototipador(a) Rápido(a) · Competidor(a) · Product Hacker',
  },
  gamedev: {
    whatDoes:
      'Desenvolve mecânicas, física, inteligência de personagens, interfaces e desempenho em tempo real para jogos e experiências interativas.',
    realApps: [
      'Jogos mobile e multiplataforma em estúdios independentes e grandes publicadoras.',
      'Simuladores 3D, treinamentos interativos e experiências gamificadas na web.',
      'Sistemas de partida online, placares e economia dentro de jogos.',
    ],
    roles: 'Game Developer · Gameplay Programmer · Technical Artist',
  },
  embedded_iot: {
    whatDoes:
      'Programa placas, sensores e dispositivos conectados que coletam sinais do mundo físico e se comunicam com redes e painéis digitais.',
    realApps: [
      'Maquininhas de pagamento, rastreadores veiculares e fechaduras inteligentes.',
      'Monitoramento agrícola, industrial e de energia em tempo real.',
      'Equipamentos médicos, automação residencial e dispositivos vestíveis.',
    ],
    roles: 'Engenheiro(a) de Sistemas Embarcados · Desenvolvedor(a) IoT · Firmware Engineer',
  },
};
