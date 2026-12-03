'use client';

import Link from 'next/link';
import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  INITIAL_SHARED_STATE,
  buildLgpdExportPreview,
  type PlanTier,
} from '../../ecosystem-data';
import styles from '../../ecosystem.module.css';
import { ProtoIcon, type ProtoIconName } from '../shared/ProtoIcon';
import type { ScreenComponentProps } from '../shared/ScreenProps';

export type SettingsTabId =
  | 'conta'
  | 'lumi'
  | 'editor'
  | 'git'
  | 'plano'
  | 'seguranca'
  | 'a11y'
  | 'lgpd';

type SettingsNavGroup = 'geral' | 'plataforma';

type AccentKey = 'purple' | 'violet' | 'cyan' | 'emerald' | 'amber' | 'gold' | 'green' | 'rose';

const ACCENT_STYLES: Record<
  AccentKey,
  {
    iconBox: string;
    tabActive: string;
    tabIcon: string;
    glow: string;
    topLine: string;
    dot: string;
    segmentActive: string;
  }
> = {
  purple: {
    iconBox: 'border-[#8257E5]/35 bg-[#8257E5]/15 text-[#C4B5FD]',
    tabActive: 'border-[#8257E5]/40 bg-[#8257E5]/15 text-white shadow-[0_0_20px_-8px_rgba(130,87,229,0.7)]',
    tabIcon: 'text-[#C4B5FD]',
    glow: 'radial-gradient(600px circle at 12% 0%, rgba(130,87,229,0.16), transparent 60%)',
    topLine: 'from-[#8257E5]/80 via-[#C4B5FD]/40 to-transparent',
    dot: 'bg-[#8257E5]',
    segmentActive: 'bg-[#8257E5]/25 text-white border border-[#8257E5]/40',
  },
  violet: {
    iconBox: 'border-[#A855F7]/35 bg-[#A855F7]/15 text-[#E9D5FF]',
    tabActive: 'border-[#A855F7]/40 bg-[#A855F7]/15 text-white shadow-[0_0_20px_-8px_rgba(168,85,247,0.7)]',
    tabIcon: 'text-[#D8B4FE]',
    glow: 'radial-gradient(600px circle at 12% 0%, rgba(168,85,247,0.16), transparent 60%)',
    topLine: 'from-[#A855F7]/80 via-[#38BDF8]/35 to-transparent',
    dot: 'bg-[#A855F7]',
    segmentActive: 'bg-[#A855F7]/25 text-white border border-[#A855F7]/40',
  },
  cyan: {
    iconBox: 'border-[#38BDF8]/35 bg-[#38BDF8]/15 text-[#7DD3FC]',
    tabActive: 'border-[#38BDF8]/40 bg-[#38BDF8]/12 text-white shadow-[0_0_20px_-8px_rgba(56,189,248,0.6)]',
    tabIcon: 'text-[#7DD3FC]',
    glow: 'radial-gradient(600px circle at 12% 0%, rgba(56,189,248,0.14), transparent 60%)',
    topLine: 'from-[#38BDF8]/80 via-[#8257E5]/35 to-transparent',
    dot: 'bg-[#38BDF8]',
    segmentActive: 'bg-[#38BDF8]/20 text-white border border-[#38BDF8]/40',
  },
  emerald: {
    iconBox: 'border-[#34D399]/35 bg-[#34D399]/15 text-[#6EE7B7]',
    tabActive: 'border-[#34D399]/40 bg-[#34D399]/12 text-white shadow-[0_0_20px_-8px_rgba(52,211,153,0.6)]',
    tabIcon: 'text-[#6EE7B7]',
    glow: 'radial-gradient(600px circle at 12% 0%, rgba(52,211,153,0.14), transparent 60%)',
    topLine: 'from-[#34D399]/80 via-[#38BDF8]/30 to-transparent',
    dot: 'bg-[#34D399]',
    segmentActive: 'bg-[#34D399]/20 text-white border border-[#34D399]/40',
  },
  amber: {
    iconBox: 'border-[#F59E0B]/35 bg-[#F59E0B]/15 text-[#FCD34D]',
    tabActive: 'border-[#F59E0B]/40 bg-[#F59E0B]/12 text-white shadow-[0_0_20px_-8px_rgba(245,158,11,0.6)]',
    tabIcon: 'text-[#FCD34D]',
    glow: 'radial-gradient(600px circle at 12% 0%, rgba(245,158,11,0.14), transparent 60%)',
    topLine: 'from-[#F59E0B]/80 via-[#FB7185]/30 to-transparent',
    dot: 'bg-[#F59E0B]',
    segmentActive: 'bg-[#F59E0B]/20 text-white border border-[#F59E0B]/40',
  },
  gold: {
    iconBox: 'border-[#FBBF24]/35 bg-[#FBBF24]/15 text-[#FDE68A]',
    tabActive: 'border-[#FBBF24]/40 bg-[#FBBF24]/12 text-white shadow-[0_0_20px_-8px_rgba(251,191,36,0.6)]',
    tabIcon: 'text-[#FDE68A]',
    glow: 'radial-gradient(600px circle at 12% 0%, rgba(251,191,36,0.15), transparent 60%)',
    topLine: 'from-[#FBBF24]/80 via-[#8257E5]/35 to-transparent',
    dot: 'bg-[#FBBF24]',
    segmentActive: 'bg-[#FBBF24]/20 text-white border border-[#FBBF24]/40',
  },
  green: {
    iconBox: 'border-[#04D361]/35 bg-[#04D361]/15 text-[#4ADE80]',
    tabActive: 'border-[#04D361]/40 bg-[#04D361]/12 text-white shadow-[0_0_20px_-8px_rgba(4,211,97,0.6)]',
    tabIcon: 'text-[#4ADE80]',
    glow: 'radial-gradient(600px circle at 12% 0%, rgba(4,211,97,0.14), transparent 60%)',
    topLine: 'from-[#04D361]/80 via-[#38BDF8]/30 to-transparent',
    dot: 'bg-[#04D361]',
    segmentActive: 'bg-[#04D361]/20 text-white border border-[#04D361]/40',
  },
  rose: {
    iconBox: 'border-[#FB7185]/35 bg-[#FB7185]/15 text-[#FDA4AF]',
    tabActive: 'border-[#FB7185]/40 bg-[#FB7185]/12 text-white shadow-[0_0_20px_-8px_rgba(251,113,133,0.6)]',
    tabIcon: 'text-[#FDA4AF]',
    glow: 'radial-gradient(600px circle at 12% 0%, rgba(251,113,133,0.14), transparent 60%)',
    topLine: 'from-[#FB7185]/80 via-[#8257E5]/35 to-transparent',
    dot: 'bg-[#FB7185]',
    segmentActive: 'bg-[#FB7185]/20 text-white border border-[#FB7185]/40',
  },
};

export const SETTINGS_TABS: ReadonlyArray<{
  id: SettingsTabId;
  label: string;
  group: SettingsNavGroup;
  icon: ProtoIconName;
  accent: AccentKey;
}> = [
  { id: 'conta', label: 'Conta e perfil', group: 'geral', icon: 'layers', accent: 'purple' },
  { id: 'lumi', label: 'Tutora Lumi', group: 'geral', icon: 'sparkles', accent: 'violet' },
  { id: 'editor', label: 'Editor e Sandbox', group: 'geral', icon: 'code', accent: 'cyan' },
  { id: 'a11y', label: 'Acessibilidade', group: 'geral', icon: 'compass', accent: 'emerald' },
  { id: 'git', label: 'Repositórios Git', group: 'plataforma', icon: 'terminal', accent: 'amber' },
  { id: 'plano', label: 'Plano e faturamento', group: 'plataforma', icon: 'trophy', accent: 'gold' },
  { id: 'seguranca', label: 'Segurança', group: 'plataforma', icon: 'lock', accent: 'green' },
  { id: 'lgpd', label: 'Privacidade e LGPD', group: 'plataforma', icon: 'book', accent: 'rose' },
];

const HINT_LEVELS: ReadonlyArray<{ level: 1 | 2 | 3; short: string; detail: string }> = [
  {
    level: 1,
    short: 'Nível 1',
    detail: 'Pergunta guiada — estimula você a localizar o próximo passo sozinho.',
  },
  {
    level: 2,
    short: 'Nível 2',
    detail: 'Foco no conceito — aponta a regra ou o trecho do código que pede atenção.',
  },
  {
    level: 3,
    short: 'Nível 3',
    detail: 'Passo a passo parcial — mostra a estrutura sem entregar a solução pronta.',
  },
];

const PLAN_DETAILS: Record<
  PlanTier,
  { name: string; price: string; summary: string; includes: readonly string[] }
> = {
  explorer: {
    name: 'Explorer',
    price: 'R$ 0 / para sempre',
    summary: 'Plano gratuito da conta. Nível Iniciante completo com Sandbox Piston e Tutora Lumi.',
    includes: [
      'Desafios fundamentais do nível Iniciante',
      'Sandbox Linux Piston isolado',
      'Ranking por curso entre alunos matriculados',
      'Tutora de IA socrática no nível Iniciante',
      'Portfólio público sob controle LGPD',
    ],
  },
  pro: {
    name: 'Nexus Pro',
    price: 'Plano pago',
    summary: 'Libera a Tutora Lumi socrática em todas as trilhas e níveis de carreira.',
    includes: [
      'Tutora de IA socrática em todas as trilhas e níveis',
      'Tudo incluído no plano Explorer',
    ],
  },
  career: {
    name: 'Nexus Carreira',
    price: 'Plano pago',
    summary: 'Acompanhamento completo de trilhas, simulador técnico e portfólio verificável.',
    includes: [
      'Tutora de IA socrática em todas as trilhas e níveis',
      'Tudo incluído no plano Explorer',
    ],
  },
};

const EDITOR_PREVIEW_SNIPPET = `function aplicarTaxa(valor, percentual) {
  if (valor <= 0 || percentual < 0 || percentual > 100) return null;
  return Number((valor * (1 + percentual / 100)).toFixed(2));
}`;

const KEYBOARD_SHORTCUTS: ReadonlyArray<{ keys: string; label: string }> = [
  { keys: 'Ctrl + K', label: 'Paleta rápida de navegação do ecossistema' },
  { keys: '↑ ↓  ← →', label: 'Alternar seções com o foco na navegação lateral' },
  { keys: 'Home / End', label: 'Ir para a primeira ou última seção de configurações' },
  { keys: 'Esc', label: 'Fechar janelas, menu ou painel da Tutora Lumi' },
];

export function getNextSettingsTabIndex(
  currentIndex: number,
  key: string,
  total: number
): number | null {
  if (key === 'ArrowRight' || key === 'ArrowDown') return (currentIndex + 1) % total;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (currentIndex - 1 + total) % total;
  if (key === 'Home') return 0;
  if (key === 'End') return total - 1;
  return null;
}

function SectionHeader({
  icon,
  accent,
  title,
  subtitle,
}: {
  icon: ProtoIconName;
  accent: AccentKey;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-start gap-3.5 pt-5 pb-4">
      <span
        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${ACCENT_STYLES[accent].iconBox}`}
      >
        <ProtoIcon name={icon} size={19} />
      </span>
      <div className="min-w-0">
        <h2 className="text-lg font-semibold text-zinc-100 leading-snug">{title}</h2>
        <p className="text-sm text-zinc-400 mt-0.5 leading-relaxed">{subtitle}</p>
      </div>
    </div>
  );
}
function SettingRow({
  icon,
  accent = 'purple',
  title,
  description,
  control,
}: {
  icon?: ProtoIconName;
  accent?: AccentKey;
  title: string;
  description: string;
  control: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4">
      <div className="flex items-start gap-3 min-w-0 max-w-xl">
        {icon && (
          <span
            className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${ACCENT_STYLES[accent].iconBox}`}
          >
            <ProtoIcon name={icon} size={15} />
          </span>
        )}
        <div className="min-w-0">
          <p className="text-[15px] font-medium text-zinc-100 leading-snug">{title}</p>
          <p className="text-sm text-zinc-400 mt-0.5 leading-relaxed">{description}</p>
        </div>
      </div>
      <div className="shrink-0 flex items-center gap-2.5 sm:pl-3">{control}</div>
    </div>
  );
}

function MinimalSwitch({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D111C] ${
        checked
          ? 'border-[#04D361]/60 bg-[#04D361] shadow-[0_0_12px_rgba(4,211,97,0.45)]'
          : 'border-[#2A334D] bg-[#161B2E]'
      }`}
    >
      <span
        className={`pointer-events-none block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
          checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
        }`}
      />
    </button>
  );
}

function StatusTag({
  tone = 'muted',
  children,
}: {
  tone?: 'muted' | 'success' | 'accent';
  children: ReactNode;
}) {
  const toneClass =
    tone === 'success'
      ? 'border-[#04D361]/25 bg-[#04D361]/10 text-[#4ADE80]'
      : tone === 'accent'
        ? 'border-[#8257E5]/30 bg-[#8257E5]/10 text-[#C4B5FD]'
        : 'border-[#22293F] bg-[#111625] text-zinc-400';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs ${toneClass}`}
    >
      {children}
    </span>
  );
}

export function SettingsScreen({
  sharedState,
  onUpdateSharedState,
  reducedMotion,
  onToggleReducedMotion,
  onNavigate,
  onOpenTutor,
  onAnnounce,
}: ScreenComponentProps) {
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>('conta');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lgpdStatusMessage, setLgpdStatusMessage] = useState('');
  const [showExportPreview, setShowExportPreview] = useState(false);

  const lgpdPreviewJson = useMemo(
    () => JSON.stringify(buildLgpdExportPreview(sharedState, reducedMotion), null, 2),
    [sharedState, reducedMotion]
  );

  const isModified =
    sharedState.publicProfile !== INITIAL_SHARED_STATE.publicProfile ||
    sharedState.talentVisible !== INITIAL_SHARED_STATE.talentVisible ||
    sharedState.planTier !== INITIAL_SHARED_STATE.planTier ||
    sharedState.defaultHintLevel !== INITIAL_SHARED_STATE.defaultHintLevel ||
    sharedState.dailyReviewGoal !== INITIAL_SHARED_STATE.dailyReviewGoal ||
    sharedState.editorFontSize !== INITIAL_SHARED_STATE.editorFontSize ||
    reducedMotion;

  const activeHintDetail =
    HINT_LEVELS.find((h) => h.level === sharedState.defaultHintLevel)?.detail ?? '';
  const activePlan = PLAN_DETAILS[sharedState.planTier];

  const selectTab = (nextTab: SettingsTabId) => {
    setSettingsTab(nextTab);
    setConfirmDelete(false);
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const nextIdx = getNextSettingsTabIndex(idx, e.key, SETTINGS_TABS.length);
    if (nextIdx === null) return;
    e.preventDefault();
    selectTab(SETTINGS_TABS[nextIdx].id);
    tabRefs.current[nextIdx]?.focus();
  };

  const handleResetDefaults = () => {
    onUpdateSharedState({
      publicProfile: INITIAL_SHARED_STATE.publicProfile,
      talentVisible: INITIAL_SHARED_STATE.talentVisible,
      planTier: INITIAL_SHARED_STATE.planTier,
      defaultHintLevel: INITIAL_SHARED_STATE.defaultHintLevel,
      dailyReviewGoal: INITIAL_SHARED_STATE.dailyReviewGoal,
      editorFontSize: INITIAL_SHARED_STATE.editorFontSize,
    });
    onToggleReducedMotion(false);
    setConfirmDelete(false);
    setShowExportPreview(false);
    setLgpdStatusMessage('');
    onAnnounce('Configurações restauradas para os padrões desta prévia.');
  };

  const activeTabMeta =
    SETTINGS_TABS.find((t) => t.id === settingsTab) ?? SETTINGS_TABS[0];
  const activeAccent = ACCENT_STYLES[activeTabMeta.accent];

  const renderNavGroup = (group: SettingsNavGroup, heading: string) => (
    <div className="space-y-0.5">
      <p className="hidden md:block px-3 pb-1 pt-2 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
        {heading}
      </p>
      <div className="flex md:flex-col gap-1">
        {SETTINGS_TABS.map((tab, idx) => {
          if (tab.group !== group) return null;
          const isSelected = settingsTab === tab.id;
          const tabStyle = ACCENT_STYLES[tab.accent];
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`group flex items-center gap-2.5 whitespace-nowrap rounded-lg border px-3 py-2.5 text-left text-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] ${
                isSelected
                  ? `${tabStyle.tabActive} font-medium`
                  : 'border-transparent text-zinc-400 hover:border-[#1E2538] hover:bg-[#111625]/80 hover:text-zinc-200'
              }`}
            >
              <span className={isSelected ? tabStyle.tabIcon : 'text-zinc-500 group-hover:text-zinc-300'}>
                <ProtoIcon name={tab.icon} size={16} />
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className="relative rounded-2xl border border-[#1E2538]/80 bg-[#0A0E19]/55 backdrop-blur-sm p-4 sm:p-5 overflow-hidden"
      style={{
        backgroundImage: activeAccent.glow,
      }}
    >
      <div className="relative grid grid-cols-1 md:grid-cols-[224px_minmax(0,1fr)] gap-5 items-start">
        <nav
          role="tablist"
          aria-label="Seções de configuração"
          aria-orientation="vertical"
          className="flex md:flex-col gap-2 overflow-x-auto pb-1 md:pb-0 md:sticky md:top-6"
        >
          {renderNavGroup('geral', 'Geral')}
          {renderNavGroup('plataforma', 'Plataforma e conta')}
        </nav>

        <section
          key={settingsTab}
          id={`panel-${settingsTab}`}
          role="tabpanel"
          aria-labelledby={`tab-${settingsTab}`}
          className={`relative overflow-hidden rounded-xl border border-[#222B42]/90 bg-[#0D111C]/90 backdrop-blur-md px-5 sm:px-6 py-5 shadow-[0_12px_40px_-20px_rgba(0,0,0,0.8)] ${
            reducedMotion ? '' : styles.fadeInPanel
          }`}
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${activeAccent.topLine}`}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#1E2538]">
            <div className="flex items-center gap-2 text-[13px] text-zinc-400">
              <span className={`h-2 w-2 rounded-full ${activeAccent.dot}`} />
              <span>Prévia local · alterações refletem nesta sessão sem gravar no servidor</span>
            </div>
            {isModified && (
              <button
                type="button"
                onClick={handleResetDefaults}
                className="text-[13px] font-medium text-[#C4B5FD] hover:text-white underline underline-offset-4 cursor-pointer"
              >
                Restaurar padrões
              </button>
            )}
          </div>

          {settingsTab === 'conta' && (
            <div>
              <SectionHeader
                icon="layers"
                accent="purple"
                title="Conta e perfil"
                subtitle="Identidade cadastrada, perfil de aprendizagem e controles de visibilidade."
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-3 border-b border-[#1E2538]">
                <div className="rounded-lg bg-gradient-to-b from-[#13192B]/90 to-[#0B0F1A] border border-[#222B42] px-4 py-3.5">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#C4B5FD]">
                    <ProtoIcon name="layers" size={12} />
                    <span>Identidade</span>
                  </div>
                  <span className="block text-sm font-medium text-zinc-100 mt-1.5">
                    Alexandre <span className="font-mono text-zinc-400 font-normal">@alexandre</span>
                  </span>
                </div>
                <div className="rounded-lg bg-gradient-to-b from-[#13192B]/90 to-[#0B0F1A] border border-[#222B42] px-4 py-3.5">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#7DD3FC]">
                    <ProtoIcon name="lock" size={12} />
                    <span>E-mail</span>
                  </div>
                  <span className="block font-mono text-[13px] text-zinc-200 mt-1.5 break-all">
                    alexandre@exemplo.dev
                  </span>
                </div>
                <div className="rounded-lg bg-gradient-to-b from-[#13192B]/90 to-[#0B0F1A] border border-[#222B42] px-4 py-3.5">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#4ADE80]">
                    <ProtoIcon name="flame" size={12} />
                    <span>Carreira &amp; Progresso</span>
                  </div>
                  <span className="block text-sm text-zinc-200 mt-1.5">
                    Aluno · Júnior · <span className="font-mono text-[#4ADE80]">{sharedState.xpEarned} XP</span>
                  </span>
                </div>
              </div>

              <div className="divide-y divide-[#1E2538]">
                <SettingRow
                  icon="compass"
                  accent="purple"
                  title="Portfólio público"
                  description="Sincronizado com Meu Perfil. Começa privado por padrão LGPD até você habilitar o link compartilhável."
                  control={
                    <>
                      <span className="font-mono text-xs text-zinc-400">
                        {sharedState.publicProfile ? 'Público' : 'Privado'}
                      </span>
                      <MinimalSwitch
                        checked={sharedState.publicProfile}
                        label="Alternar visibilidade pública do portfólio"
                        onToggle={() => {
                          const next = !sharedState.publicProfile;
                          onUpdateSharedState({ publicProfile: next });
                          onAnnounce(
                            next
                              ? 'Portfólio definido como público nesta prévia.'
                              : 'Portfólio definido como privado (padrão LGPD).'
                          );
                        }}
                      />
                    </>
                  }
                />

                <SettingRow
                  icon="trophy"
                  accent="green"
                  title="Portal de Talentos"
                  description="Permite que empresas parceiras e recrutadores encontrem seu perfil técnico nas buscas (PATCH /users/me/talent-visibility)."
                  control={
                    <>
                      <span className="font-mono text-xs text-zinc-400">
                        {sharedState.talentVisible ? 'Visível' : 'Oculto'}
                      </span>
                      <MinimalSwitch
                        checked={sharedState.talentVisible}
                        label="Alternar visibilidade no Portal de Talentos"
                        onToggle={() => {
                          const next = !sharedState.talentVisible;
                          onUpdateSharedState({ talentVisible: next });
                          onAnnounce(
                            next
                              ? 'Visibilidade no Portal de Talentos ativada nesta prévia.'
                              : 'Visibilidade no Portal de Talentos desativada.'
                          );
                        }}
                      />
                    </>
                  }
                />

                <SettingRow
                  icon="book"
                  accent="cyan"
                  title="Perfil de aprendizagem"
                  description="Atualize objetivo, experiência e tempo semanal de estudo ou refaça o diagnóstico de nível."
                  control={
                    <div className="flex items-center gap-2">
                      <Link
                        href="/prototype/perfil-inicial"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3552] bg-[#141B2E] px-3.5 py-2 text-[13px] font-medium text-zinc-200 hover:border-[#8257E5]/60 hover:text-white transition-colors"
                      >
                        <ProtoIcon name="compass" size={14} />
                        <span>Perfil inicial</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => onNavigate('profile')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#8257E5]/40 bg-[#8257E5]/15 px-3.5 py-2 text-[13px] font-medium text-[#E9D5FF] hover:bg-[#8257E5]/25 transition-colors cursor-pointer"
                      >
                        <span>Ver perfil</span>
                        <ProtoIcon name="arrowRight" size={14} />
                      </button>
                    </div>
                  }
                />
              </div>
            </div>
          )}

          {settingsTab === 'lumi' && (
            <div>
              <SectionHeader
                icon="sparkles"
                accent="violet"
                title="Tutora Lumi"
                subtitle="Orientação socrática sem spoilers nem exposição de testes ocultos."
              />

              <div className="divide-y divide-[#1E2538]">
                <SettingRow
                  icon="sparkles"
                  accent="violet"
                  title="Nível inicial de pista"
                  description={activeHintDetail}
                  control={
                    <div
                      className="inline-flex rounded-lg border border-[#222B42] bg-[#090C14] p-0.5"
                      role="group"
                      aria-label="Nível inicial de pista da Lumi"
                    >
                      {HINT_LEVELS.map((item) => {
                        const active = sharedState.defaultHintLevel === item.level;
                        return (
                          <button
                            key={item.level}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              onUpdateSharedState({ defaultHintLevel: item.level });
                              onAnnounce(`Nível inicial da Lumi alterado para ${item.short}.`);
                            }}
                            className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                              active
                                ? ACCENT_STYLES.violet.segmentActive
                                : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {item.short}
                          </button>
                        );
                      })}
                    </div>
                  }
                />

                <SettingRow
                  icon="clock"
                  accent="cyan"
                  title="Meta diária de revisão espaçada"
                  description="Quantidade de cartões exibida na fila de retenção ativa."
                  control={
                    <div
                      className="inline-flex rounded-lg border border-[#222B42] bg-[#090C14] p-0.5"
                      role="group"
                      aria-label="Meta diária de revisão"
                    >
                      {[3, 5, 10].map((goal) => {
                        const active = sharedState.dailyReviewGoal === goal;
                        return (
                          <button
                            key={goal}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              onUpdateSharedState({ dailyReviewGoal: goal });
                              onAnnounce(`Meta diária de revisão alterada para ${goal} cartões por dia.`);
                            }}
                            className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                              active
                                ? ACCENT_STYLES.cyan.segmentActive
                                : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {goal}/dia
                          </button>
                        );
                      })}
                    </div>
                  }
                />

                <SettingRow
                  icon="check"
                  accent="green"
                  title="Proveniência das respostas"
                  description="Cada resposta identifica explicitamente se veio de modelo (llm) ou do guia local (heuristic), usado quando o modelo não está disponível."
                  control={<StatusTag tone="accent">llm · heuristic</StatusTag>}
                />

                <SettingRow
                  icon="play"
                  accent="purple"
                  title="Persistência de preferências no servidor"
                  description="Na API atual, parâmetros de rigidez e verbosidade ainda não têm endpoint persistido; nesta prévia o nível atua localmente na IDE e no painel."
                  control={
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenTutor(
                            'Tutora Lumi · Prévia do nível escolhido',
                            'Qual condição de entrada precisa falhar antes de calcular a taxa?',
                            'Verifique se valor <= 0 e percentual > 100 retornam null logo no início.',
                            'Escreva um if inicial cobrindo valor <= 0 || percentual < 0 || percentual > 100 antes do cálculo.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#A855F7]/45 bg-[#A855F7]/15 px-3.5 py-2 text-[13px] font-medium text-[#E9D5FF] hover:bg-[#A855F7]/25 transition-colors cursor-pointer"
                      >
                        <ProtoIcon name="sparkles" size={14} />
                        <span>Testar Lumi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('revisao')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#22293F] bg-[#111625] px-3.5 py-2 text-[13px] font-medium text-zinc-200 hover:border-[#374263] hover:text-white transition-colors cursor-pointer"
                      >
                        <span>Abrir revisão</span>
                        <ProtoIcon name="arrowRight" size={14} />
                      </button>
                    </div>
                  }
                />
              </div>
            </div>
          )}

          {settingsTab === 'editor' && (
            <div>
              <SectionHeader
                icon="code"
                accent="cyan"
                title="Editor e Sandbox"
                subtitle="Leitura de código na IDE e garantias do ambiente isolado Piston."
              />

              <div className="divide-y divide-[#1E2538]">
                <SettingRow
                  icon="code"
                  accent="cyan"
                  title="Tamanho da fonte"
                  description="Aplicado diretamente ao editor da IDE nesta sessão."
                  control={
                    <div
                      className="inline-flex rounded-lg border border-[#222B42] bg-[#090C14] p-0.5"
                      role="group"
                      aria-label="Tamanho da fonte do editor"
                    >
                      {[13, 14, 16].map((sz) => {
                        const active = sharedState.editorFontSize === sz;
                        return (
                          <button
                            key={sz}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              onUpdateSharedState({ editorFontSize: sz });
                              onAnnounce(`Fonte do editor alterada para ${sz} pixels.`);
                            }}
                            className={`rounded-md px-3 py-1.5 font-mono text-[13px] transition-colors cursor-pointer ${
                              active
                                ? ACCENT_STYLES.cyan.segmentActive
                                : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {sz}px
                          </button>
                        );
                      })}
                    </div>
                  }
                />

                <div className="py-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#7DD3FC]">
                      <ProtoIcon name="terminal" size={13} />
                      <span>aplicarTaxa.js · {sharedState.editorFontSize}px</span>
                    </span>
                    <StatusTag tone="success">Piston · sem rede</StatusTag>
                  </div>
                  <pre
                    className="rounded-lg border border-[#1E2A42] bg-[#070B14] px-3.5 py-3 font-mono text-zinc-200 overflow-x-auto m-0"
                    style={{ fontSize: sharedState.editorFontSize, lineHeight: 1.55 }}
                  >
                    <code>{EDITOR_PREVIEW_SNIPPET}</code>
                  </pre>
                </div>

                <SettingRow
                  icon="lock"
                  accent="green"
                  title="Política fail-closed do Sandbox"
                  description="Código de aluno nunca executa no processo da API. Em indisponibilidade (sandbox_unavailable), a execução falha fechado sem fallback local e sem conceder XP."
                  control={
                    <button
                      type="button"
                      onClick={() => onNavigate('desafios')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#38BDF8]/35 bg-[#38BDF8]/10 px-3.5 py-2 text-[13px] font-medium text-[#BAE6FD] hover:bg-[#38BDF8]/20 transition-colors cursor-pointer"
                    >
                      <span>Abrir desafios</span>
                      <ProtoIcon name="arrowRight" size={14} />
                    </button>
                  }
                />
              </div>
            </div>
          )}

          {settingsTab === 'a11y' && (
            <div>
              <SectionHeader
                icon="compass"
                accent="emerald"
                title="Acessibilidade"
                subtitle="Conforto visual e navegação completa por teclado."
              />

              <div className="divide-y divide-[#1E2538]">
                <SettingRow
                  icon="compass"
                  accent="emerald"
                  title="Reduzir animações"
                  description="Desativa transições de painel e reduz animações 3D/2D na Torre de Desafios. Também respeita prefers-reduced-motion do sistema."
                  control={
                    <>
                      <span className="font-mono text-xs text-zinc-400">
                        {reducedMotion ? 'Reduzido' : 'Padrão'}
                      </span>
                      <MinimalSwitch
                        checked={reducedMotion}
                        label="Alternar movimento reduzido"
                        onToggle={() => {
                          const next = !reducedMotion;
                          onToggleReducedMotion(next);
                          onAnnounce(
                            next
                              ? 'Movimento reduzido ativado em toda a prévia.'
                              : 'Movimento padrão restaurado.'
                          );
                        }}
                      />
                    </>
                  }
                />

                <div className="py-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="inline-flex items-center gap-2 text-[15px] font-medium text-zinc-100">
                      <span className="text-[#6EE7B7]">
                        <ProtoIcon name="terminal" size={15} />
                      </span>
                      <span>Atalhos de teclado</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('torre')}
                      className="inline-flex items-center gap-1 text-[13px] text-[#6EE7B7] hover:text-white underline underline-offset-4 cursor-pointer"
                    >
                      <span>Testar na Torre</span>
                      <ProtoIcon name="arrowRight" size={13} />
                    </button>
                  </div>
                  <div className="divide-y divide-[#161C2C] rounded-lg border border-[#1E293B] bg-[#080C15]">
                    {KEYBOARD_SHORTCUTS.map((item) => (
                      <div
                        key={item.keys}
                        className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                      >
                        <span className="text-zinc-300">{item.label}</span>
                        <kbd className="shrink-0 rounded border border-[#34D399]/30 bg-[#34D399]/10 px-2.5 py-0.5 font-mono text-xs text-[#A7F3D0]">
                          {item.keys}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {settingsTab === 'git' && (
            <div>
              <SectionHeader
                icon="terminal"
                accent="amber"
                title="Repositórios Git"
                subtitle="Sincronização via Gitea e estado real das credenciais de repositório."
              />

              <div className="divide-y divide-[#1E2538]">
                <SettingRow
                  icon="terminal"
                  accent="green"
                  title="Repositório ativo"
                  description="Push validado por assinatura HMAC SHA-256 sobre rawBody, anti-replay (x-gitea-delivery) e idempotência por commit."
                  control={<StatusTag tone="success">alexandre/cli-financeiro</StatusTag>}
                />
                <SettingRow
                  icon="lock"
                  accent="amber"
                  title="Chaves SSH"
                  description="Listagem, cadastro e remoção de chaves SSH ainda não possuem endpoint na API atual."
                  control={<StatusTag>Ainda não disponível</StatusTag>}
                />
                <SettingRow
                  icon="check"
                  accent="amber"
                  title="Chaves GPG"
                  description="Importação e vínculo de chaves GPG para commits verificados ainda não estão disponíveis na API."
                  control={<StatusTag>Ainda não disponível</StatusTag>}
                />
                <SettingRow
                  icon="code"
                  accent="amber"
                  title="Personal Access Tokens (PATs)"
                  description="Emissão e revogação de tokens pessoais não são simuladas nesta tela para evitar credenciais fictícias."
                  control={<StatusTag>Ainda não disponível</StatusTag>}
                />
              </div>
            </div>
          )}

          {settingsTab === 'plano' && (
            <div>
              <SectionHeader
                icon="trophy"
                accent="gold"
                title="Plano e faturamento"
                subtitle="Entitlements reais da matriz de planos. Alterne abaixo para inspecionar cada tier nesta prévia."
              />

              <div className="divide-y divide-[#1E2538]">
                <SettingRow
                  icon="trophy"
                  accent="gold"
                  title="Plano simulado nesta prévia"
                  description={`${activePlan.name} · ${activePlan.price} — ${activePlan.summary}`}
                  control={
                    <div
                      className="inline-flex rounded-lg border border-[#222B42] bg-[#090C14] p-0.5"
                      role="group"
                      aria-label="Selecionar plano na prévia"
                    >
                      {(['explorer', 'pro', 'career'] as const).map((tier) => {
                        const active = sharedState.planTier === tier;
                        return (
                          <button
                            key={tier}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              onUpdateSharedState({ planTier: tier });
                              onAnnounce(`Plano da prévia alterado para ${PLAN_DETAILS[tier].name}.`);
                            }}
                            className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                              active
                                ? ACCENT_STYLES.gold.segmentActive
                                : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {tier === 'explorer' ? 'Explorer' : tier === 'pro' ? 'Pro' : 'Carreira'}
                          </button>
                        );
                      })}
                    </div>
                  }
                />

                <div className="py-4">
                  <p className="text-[15px] font-medium text-zinc-100 mb-3">
                    Incluído em {activePlan.name}
                  </p>
                  <ul className="space-y-2.5 text-sm text-zinc-300">
                    {activePlan.includes.map((item) => (
                      <li key={item} className="flex items-center gap-2.5">
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#04D361]/15 text-[#04D361]">
                          <ProtoIcon name="check" size={12} />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <SettingRow
                  icon="lock"
                  accent="purple"
                  title="Cobranças, cartões e faturas"
                  description="Nenhum cartão ou fatura fictícia é exibido nesta prévia. Assinaturas reais seguem o fluxo autenticado de checkout."
                  control={<StatusTag>Sem cobrança na prévia</StatusTag>}
                />
              </div>
            </div>
          )}

          {settingsTab === 'seguranca' && (
            <div>
              <SectionHeader
                icon="lock"
                accent="green"
                title="Segurança"
                subtitle="Modelo de autenticação da plataforma e estado real dos controles de sessão."
              />

              <div className="divide-y divide-[#1E2538]">
                <SettingRow
                  icon="check"
                  accent="green"
                  title="Autenticação de sessão"
                  description="JWT exclusivamente via cookies HttpOnly, SameSite=Strict e Secure, sem header Authorization Bearer no navegador."
                  control={<StatusTag tone="success">Cookie-only ativo</StatusTag>}
                />
                <SettingRow
                  icon="lock"
                  accent="purple"
                  title="2FA e Passkeys"
                  description="A API atual não expõe cadastro ou gerenciamento de segundo fator ou passkeys."
                  control={<StatusTag>Ainda não disponível</StatusTag>}
                />
                <SettingRow
                  icon="layers"
                  accent="cyan"
                  title="Sessões e dispositivos ativos"
                  description="A listagem e revogação remota de outros dispositivos ainda não está disponível na API."
                  control={<StatusTag>Ainda não disponível</StatusTag>}
                />
                <SettingRow
                  icon="terminal"
                  accent="amber"
                  title="Alteração de senha"
                  description="Ainda não há endpoint de troca de senha nesta área; nenhum formulário simulado é exibido."
                  control={<StatusTag>Ainda não disponível</StatusTag>}
                />
              </div>
            </div>
          )}

          {settingsTab === 'lgpd' && (
            <div>
              <SectionHeader
                icon="book"
                accent="rose"
                title="Privacidade e LGPD"
                subtitle="Portabilidade dos dados em JSON (sem tokens de sessão) e exclusão com propagação ao Gitea."
              />

              <div className="divide-y divide-[#1E2538]">
                <SettingRow
                  icon="database"
                  accent="cyan"
                  title="Exportar meus dados (JSON)"
                  description="Inclui perfil, preferências, progresso e codeSnapshot das submissões. Cookies, refresh tokens e senhas nunca entram no pacote."
                  control={
                    <button
                      type="button"
                      onClick={() => {
                        setShowExportPreview(true);
                        const msg =
                          'Prévia do pacote JSON LGPD gerada (inclui código submetido; sem tokens de sessão ou segredos).';
                        setLgpdStatusMessage(msg);
                        onAnnounce(msg);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/12 px-3.5 py-2 text-[13px] font-medium text-[#BAE6FD] hover:bg-[#38BDF8]/20 transition-colors cursor-pointer"
                    >
                      <ProtoIcon name="database" size={14} />
                      <span>{showExportPreview ? 'Atualizar prévia JSON' : 'Gerar prévia JSON'}</span>
                    </button>
                  }
                />

                {showExportPreview && (
                  <div className="py-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-[#7DD3FC]">
                        lgpd-export-preview.json · sem tokens de sessão
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowExportPreview(false)}
                        className="text-[13px] text-zinc-400 hover:text-zinc-100 cursor-pointer"
                      >
                        Ocultar
                      </button>
                    </div>
                    <pre className="rounded-lg border border-[#1E2A42] bg-[#070B14] p-3.5 font-mono text-xs leading-relaxed text-zinc-200 max-h-60 overflow-auto m-0">
                      <code>{lgpdPreviewJson}</code>
                    </pre>
                  </div>
                )}

                <SettingRow
                  icon="lock"
                  accent="rose"
                  title="Excluir conta e repositórios"
                  description="Na plataforma real, remove os registros do banco e enfileira a limpeza no Gitea via GiteaDeletionJob (outbox)."
                  control={
                    !confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="rounded-lg border border-[#FB7185]/40 bg-[#FB7185]/12 px-3.5 py-2 text-[13px] font-medium text-[#FDA4AF] hover:bg-[#FB7185]/22 transition-colors cursor-pointer"
                      >
                        Solicitar exclusão
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDelete(false);
                            const msg =
                              'Exclusão simulada registrada: na plataforma real, a remoção da conta e dos repositórios Gitea é propagada via GiteaDeletionJob (outbox). Nenhuma conta real foi apagada.';
                            setLgpdStatusMessage(msg);
                            onAnnounce(msg);
                          }}
                          className="rounded-lg border border-[#FB7185]/55 bg-[#FB7185]/25 px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#FB7185]/35 transition-colors cursor-pointer"
                        >
                          Confirmar (prévia)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDelete(false);
                            onAnnounce('Solicitação de exclusão cancelada.');
                          }}
                          className="rounded-lg border border-[#22293F] bg-[#111625] px-3.5 py-2 text-[13px] font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    )
                  }
                />
              </div>

              {confirmDelete && (
                <div
                  role="alert"
                  className="mt-3 rounded-lg border border-[#FB7185]/40 bg-[#FB7185]/10 px-4 py-3 text-sm text-zinc-200 leading-relaxed"
                >
                  Confirmação em duas etapas (prévia): na plataforma real, a conta é removida e o{' '}
                  <code className="font-mono text-[#FDA4AF]">GiteaDeletionJob</code> propaga a exclusão
                  dos repositórios com retentativa segura. Nesta prévia, nada é apagado.
                </div>
              )}

              {lgpdStatusMessage && (
                <div className="mt-3 rounded-lg border border-[#222B42] bg-[#080C15] px-4 py-3 text-sm text-zinc-300 leading-relaxed">
                  {lgpdStatusMessage}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}


