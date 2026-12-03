'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { CareerGoal, ExperienceLevel, WeeklyTimeCommitment } from '@plataforma/contracts';
import {
  CAREER_GOALS,
  CAREER_GOAL_GROUPS,
  CAREER_GOAL_MAP,
  type CareerGoalGroupId,
} from '../../../(app)/register/data/registrationOptions';
import styles from './perfil-inicial-prototype.module.css';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(useGSAP);
  gsap.ticker.lagSmoothing(0);
}

const FEATURED_GOAL_IDS: CareerGoal[] = [
  'frontend',
  'backend',
  'fullstack',
  'ai',
  'data_science',
  'devops',
];

const EXPERIENCE_OPTIONS: Array<{
  id: ExperienceLevel;
  label: string;
  detail: string;
  lumiMode: string;
}> = [
  {
    id: 'beginner',
    label: 'Estou começando',
    detail: 'Lógica do zero, passo a passo e pistas iniciais da tutora.',
    lumiMode: 'Pistas passo a passo',
  },
  {
    id: 'junior',
    label: 'Júnior',
    detail: 'Já escrevo funções; foco em resolver testes no sandbox.',
    lumiMode: 'Pistas sob demanda',
  },
  {
    id: 'mid',
    label: 'Pleno',
    detail: 'Prática direta com casos de borda, revisão e simulador.',
    lumiMode: 'Foco em casos de borda',
  },
];

const CADENCE_OPTIONS: Array<{
  id: WeeklyTimeCommitment;
  label: string;
  dailyPace: string;
}> = [
  { id: '5h', label: '5h/sem', dailyPace: '~45 min/dia' },
  { id: '10h', label: '10h/sem', dailyPace: '~1h30/dia' },
  { id: '20h', label: '20h/sem', dailyPace: '~3h/dia' },
];

interface AreaGuide {
  whatDoes: string;
  realApps: string[];
  roles: string;
}

const GROUP_ACCENT_COLORS: Record<CareerGoalGroupId, string> = {
  dev_web: '#04d361',
  ai_data: '#a78bfa',
  cloud_infra: '#22d3ee',
  specialties: '#f59e0b',
  career_product: '#fb7185',
};

const AREA_GUIDES: Partial<Record<CareerGoal, AreaGuide>> = {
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

function useSlidingIndicator<T extends string>(
  trackRef: React.RefObject<HTMLDivElement | null>,
  pillRef: React.RefObject<HTMLSpanElement | null>,
  activeKey: T,
  activeSelector: string,
  enabled = true,
) {
  const mountedRef = useRef(false);

  const sync = (animate: boolean) => {
    const track = trackRef.current;
    const pill = pillRef.current;
    if (!track || !pill) return;
    const target = track.querySelector<HTMLElement>(activeSelector);
    if (!target) return;

    const vars: gsap.TweenVars = {
      x: target.offsetLeft,
      y: target.offsetTop,
      width: target.offsetWidth,
      height: target.offsetHeight,
    };

    if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(pill, vars);
      return;
    }

    gsap.to(pill, {
      ...vars,
      duration: 0.26,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };

  useGSAP(
    () => {
      if (!enabled) {
        mountedRef.current = false;
        return;
      }
      sync(mountedRef.current);
      mountedRef.current = true;
    },
    { dependencies: [activeKey, enabled], scope: trackRef },
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!enabled || !track || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => sync(false));
    ro.observe(track);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey, enabled]);
}

export default function PerfilInicialPrototypePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const goalsGridRef = useRef<HTMLDivElement>(null);
  const groupTabsRef = useRef<HTMLDivElement>(null);
  const groupPillRef = useRef<HTMLSpanElement>(null);
  const expTrackRef = useRef<HTMLDivElement>(null);
  const expPillRef = useRef<HTMLSpanElement>(null);
  const cadenceRowRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const goalAreaMounted = useRef(false);
  const prevShowAllRef = useRef(false);
  const selectionMounted = useRef(false);
  const cadenceMounted = useRef(false);
  const previewMounted = useRef(false);
  const helperMounted = useRef(false);

  const [selectedGoal, setSelectedGoal] = useState<CareerGoal | null>('fullstack');
  const [showAllGoals, setShowAllGoals] = useState(false);
  const [activeGroup, setActiveGroup] = useState<CareerGoalGroupId>('dev_web');
  const [experience, setExperience] = useState<ExperienceLevel>('junior');
  const [cadence, setCadence] = useState<WeeklyTimeCommitment>('10h');
  const [previewAction, setPreviewAction] = useState<'saved' | 'skipped' | null>(null);

  const visibleGoals = showAllGoals
    ? CAREER_GOALS.filter((item) => item.group === activeGroup)
    : FEATURED_GOAL_IDS.map((id) => CAREER_GOAL_MAP[id]).filter(Boolean);

  const selectedGoalOption = selectedGoal ? CAREER_GOAL_MAP[selectedGoal] : null;
  const cardAccent = selectedGoalOption
    ? GROUP_ACCENT_COLORS[selectedGoalOption.group]
    : GROUP_ACCENT_COLORS.dev_web;
  const selectedExpOption =
    EXPERIENCE_OPTIONS.find((item) => item.id === experience) ?? EXPERIENCE_OPTIONS[0];
  const selectedCadenceOption =
    CADENCE_OPTIONS.find((item) => item.id === cadence) ?? CADENCE_OPTIONS[1];
  const areaGuide: AreaGuide = (selectedGoal && AREA_GUIDES[selectedGoal]) || {
    whatDoes:
      selectedGoalOption?.desc ??
      'Desenvolve soluções digitais aplicando lógica, colaboração em equipe e boas práticas de engenharia.',
    realApps: [
      'Produtos digitais em fintechs, e-commerces e plataformas de educação.',
      'Sistemas internos usados por equipes de operação, atendimento e vendas.',
      'Aplicações web e móveis desenvolvidas em startups e empresas de tecnologia.',
    ],
    roles: 'Engenheiro(a) de Software · Desenvolvedor(a) · Especialista Técnico',
  };

  useSlidingIndicator(expTrackRef, expPillRef, experience, '[aria-checked="true"]', true);
  useSlidingIndicator(groupTabsRef, groupPillRef, activeGroup, '[aria-selected="true"]', showAllGoals);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

        tl.from('[data-enter="top"]', {
          y: -8,
          opacity: 0,
          duration: 0.34,
          clearProps: 'transform,opacity',
        })
          .from(
            '[data-enter="head"]',
            {
              y: 12,
              opacity: 0,
              duration: 0.4,
              stagger: 0.06,
              clearProps: 'transform,opacity',
            },
            '-=0.2',
          )
          .from(
            '[data-enter="section"]',
            {
              y: 14,
              opacity: 0,
              duration: 0.42,
              stagger: 0.07,
              clearProps: 'transform,opacity',
            },
            '-=0.24',
          )
          .from(
            '[data-enter="control"]',
            {
              y: 8,
              opacity: 0,
              duration: 0.3,
              stagger: { amount: 0.22, from: 'start' },
              clearProps: 'transform,opacity',
            },
            '-=0.3',
          )
          .from(
            '[data-enter="card"]',
            {
              x: 16,
              opacity: 0,
              duration: 0.48,
              clearProps: 'transform,opacity',
            },
            '-=0.45',
          );
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  useGSAP(
    () => {
      if (!goalAreaMounted.current) {
        goalAreaMounted.current = true;
        prevShowAllRef.current = showAllGoals;
        return;
      }
      const toggledOpen = showAllGoals && !prevShowAllRef.current;
      prevShowAllRef.current = showAllGoals;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      if (toggledOpen) {
        gsap.from('[data-group-tabs]', {
          y: -6,
          opacity: 0,
          duration: 0.22,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }

      gsap.fromTo(
        '[data-goal-pill]',
        { y: 6, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.24,
          stagger: { amount: 0.14, from: 'start' },
          ease: 'power3.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        },
      );
    },
    { dependencies: [showAllGoals, activeGroup], scope: rootRef },
  );

  useGSAP(
    () => {
      if (!selectionMounted.current) {
        selectionMounted.current = true;
        return;
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const selectedPill = goalsGridRef.current?.querySelector<HTMLElement>('[aria-checked="true"]');
      if (!selectedPill) return;

      gsap.fromTo(
        selectedPill,
        { scale: 0.97 },
        { scale: 1, duration: 0.24, ease: 'power3.out', clearProps: 'transform' },
      );

      const checkPoly = selectedPill.querySelector<SVGPolylineElement>('polyline');
      if (checkPoly) {
        const len = Math.ceil(checkPoly.getTotalLength());
        gsap.fromTo(
          checkPoly,
          { strokeDasharray: len, strokeDashoffset: len },
          {
            strokeDashoffset: 0,
            duration: 0.24,
            ease: 'power2.out',
            clearProps: 'strokeDasharray,strokeDashoffset',
          },
        );
      }
    },
    { dependencies: [selectedGoal, showAllGoals, activeGroup], scope: goalsGridRef },
  );

  useGSAP(
    () => {
      if (!cadenceMounted.current) {
        cadenceMounted.current = true;
        return;
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const activeCard = cadenceRowRef.current?.querySelector<HTMLElement>('[aria-checked="true"]');
      if (activeCard) {
        gsap.fromTo(
          activeCard,
          { scale: 0.98 },
          { scale: 1, duration: 0.24, ease: 'power3.out', clearProps: 'transform' },
        );
      }
    },
    { dependencies: [cadence], scope: cadenceRowRef },
  );

  useGSAP(
    () => {
      if (!previewMounted.current) {
        previewMounted.current = true;
        return;
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      gsap.fromTo(
        '[data-card-bar]',
        { scaleX: 0 },
        { scaleX: 1, duration: 0.38, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' },
      );
      gsap.fromTo(
        '[data-preview-card]',
        { scale: 0.99 },
        { scale: 1, duration: 0.28, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' },
      );
      gsap.fromTo(
        '[data-preview-val]',
        { y: 8, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.28,
          stagger: 0.045,
          ease: 'power3.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        },
      );
      gsap.fromTo(
        '[data-real-item]',
        { x: -8, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.28,
          stagger: 0.055,
          delay: 0.06,
          ease: 'power3.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        },
      );
    },
    { dependencies: [selectedGoal], scope: previewRef },
  );

  useGSAP(
    () => {
      if (!helperMounted.current) {
        helperMounted.current = true;
        return;
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.fromTo(
        '[data-helper]',
        { y: 3, opacity: 0.45 },
        { y: 0, opacity: 1, duration: 0.18, ease: 'power2.out', clearProps: 'transform,opacity' },
      );
    },
    { dependencies: [selectedGoal, experience], scope: rootRef },
  );

  useGSAP(
    () => {
      if (!previewAction) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.fromTo(
        '[data-action-feedback]',
        { y: 6, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.22, ease: 'power3.out', clearProps: 'transform,opacity' },
      );
    },
    { dependencies: [previewAction], scope: rootRef },
  );

  return (
    <div
      ref={rootRef}
      className={styles.page}
      style={{ '--page-accent': cardAccent } as React.CSSProperties}
    >
      <header className={styles.topbar} data-enter="top">
        <Link href="/" aria-label="Nexus Code — início">
          <Image src="/nexus-home/logo.svg" alt="Nexus Code" width={142} height={34} priority />
        </Link>
        <div className={styles.topMeta}>
          <span className={styles.protoLabel}>Protótipo</span>
          <Link href="/perfil-inicial" className={styles.topLink}>
            Atual ↗
          </Link>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.formColumn}>
          <header className={styles.headerBlock}>
            <h1 className={styles.title} data-enter="head">
              Configure seu ponto de partida
            </h1>
            <p className={styles.subtitle} data-enter="head">
              Opcional · ajusta sua primeira trilha de estudos e o ritmo semanal.
            </p>
          </header>

          <section className={styles.section} data-enter="section">
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionNum}>01 ·</span>
                <span>Área prioritária</span>
              </h2>
              <button
                type="button"
                className={styles.expandBtn}
                onClick={() => setShowAllGoals((prev) => !prev)}
                aria-expanded={showAllGoals}
              >
                {showAllGoals ? 'Principais' : `Todas (${CAREER_GOALS.length})`}
              </button>
            </div>

            {showAllGoals && (
              <div
                ref={groupTabsRef}
                className={styles.groupTabs}
                data-group-tabs
                role="tablist"
                aria-label="Categorias"
              >
                <span ref={groupPillRef} className={styles.groupTabIndicator} aria-hidden="true" />
                {CAREER_GOAL_GROUPS.map((group) => {
                  const isActive = group.id === activeGroup;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveGroup(group.id)}
                      className={`${styles.groupTab} ${isActive ? styles.groupTabActive : ''}`}
                    >
                      {group.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div
              ref={goalsGridRef}
              className={`${styles.goalsGrid} ${showAllGoals ? styles.goalsGridExpanded : ''}`}
              role="radiogroup"
              aria-label="Objetivo de carreira"
            >
              {visibleGoals.map((goal) => {
                const isSelected = selectedGoal === goal.id;
                return (
                  <button
                    key={goal.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    data-enter="control"
                    data-goal-pill
                    onClick={() => {
                      setSelectedGoal(goal.id);
                      setPreviewAction(null);
                    }}
                    className={`${styles.goalPill} ${isSelected ? styles.goalPillSelected : ''}`}
                  >
                    <span>{goal.title}</span>
                    <span className={styles.checkSlot} aria-hidden="true">
                      {isSelected && (
                        <svg
                          className={styles.checkIcon}
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className={styles.helperLine} data-helper="goal">
              {selectedGoalOption ? selectedGoalOption.desc : 'Selecione uma área para começar.'}
            </p>
          </section>

          <section className={styles.section} data-enter="section">
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionNum}>02 ·</span>
                <span>Experiência</span>
              </h2>
            </div>

            <div
              ref={expTrackRef}
              className={styles.segmentedTrack}
              role="radiogroup"
              aria-label="Nível de experiência"
            >
              <span ref={expPillRef} className={styles.segmentIndicator} aria-hidden="true" />
              {EXPERIENCE_OPTIONS.map((opt) => {
                const active = experience === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-enter="control"
                    onClick={() => {
                      setExperience(opt.id);
                      setPreviewAction(null);
                    }}
                    className={`${styles.segmentBtn} ${active ? styles.segmentBtnActive : ''}`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className={styles.helperLine} data-helper="exp">
              {selectedExpOption.detail}
            </p>
          </section>

          <section className={styles.section} data-enter="section">
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionNum}>03 ·</span>
                <span>Ritmo semanal</span>
              </h2>
            </div>

            <div ref={cadenceRowRef} className={styles.cadenceRow} role="radiogroup" aria-label="Tempo semanal">
              {CADENCE_OPTIONS.map((opt) => {
                const active = cadence === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-enter="control"
                    onClick={() => {
                      setCadence(opt.id);
                      setPreviewAction(null);
                    }}
                    className={`${styles.cadenceBtn} ${active ? styles.cadenceBtnSelected : ''}`}
                  >
                    <span className={styles.cadenceValue}>{opt.label}</span>
                    <span className={styles.cadenceMeta}>{opt.dailyPace}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className={styles.confirmZone} data-enter="section">
            <div className={styles.actionsRow}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => setPreviewAction('saved')}
              >
                Aplicar na trilha
              </button>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => setPreviewAction('skipped')}
              >
                Pular por agora
              </button>
            </div>

            {previewAction === 'saved' && (
              <div className={styles.actionFeedback} data-action-feedback role="status">
                Prévia: em produção, salva ({selectedGoalOption?.title ?? 'Padrão'} ·{' '}
                {selectedExpOption.label} · {selectedCadenceOption.label}) e abre{' '}
                <code>/dashboard</code>.
              </div>
            )}

            {previewAction === 'skipped' && (
              <div
                className={`${styles.actionFeedback} ${styles.actionFeedbackSkipped}`}
                data-action-feedback
                role="status"
              >
                Prévia: dispensa esta etapa e abre os desafios em <code>/desafios</code>.
              </div>
            )}
          </div>
        </div>

        <aside ref={previewRef} className={styles.previewColumn} aria-label="Detalhes da área" data-enter="card">
          <div
            className={styles.previewCard}
            data-preview-card
            style={{ '--card-accent': cardAccent } as React.CSSProperties}
          >
            <div className={styles.cardAccentBar} data-card-bar aria-hidden="true" />
            <div className={styles.previewBody}>
              <div className={styles.previewTrackHead}>
                <span className={styles.previewKicker} data-preview-val>
                  {selectedGoalOption ? selectedGoalOption.category : 'Área de atuação'}
                </span>
                <h2 className={styles.previewTrackName} data-preview-val>
                  {selectedGoalOption ? selectedGoalOption.title : 'Escolha uma área'}
                </h2>
                <p className={styles.previewRoleDesc} data-preview-val>
                  {areaGuide.whatDoes}
                </p>
              </div>

              <div className={styles.previewSection} data-preview-val>
                <h3 className={styles.previewSectionTitle}>Onde você pode trabalhar</h3>
                <ul className={styles.realAppsList}>
                  {areaGuide.realApps.map((app) => (
                    <li key={app} className={styles.realAppsItem} data-real-item>
                      {app}
                    </li>
                  ))}
                </ul>
              </div>

              <div className={styles.previewSection} data-preview-val>
                <h3 className={styles.previewSectionTitle}>Cargos comuns na área</h3>
                <p className={styles.rolesText}>{areaGuide.roles}</p>
              </div>
            </div>

            <div className={styles.previewFooter}>
              Protótipo visual isolado · sem gravação em conta.
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
