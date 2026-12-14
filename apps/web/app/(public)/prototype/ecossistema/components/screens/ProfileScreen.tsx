'use client';
import Image from 'next/image';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  PROJECTS_DATA,
  CERTIFICATES_DATA,
  PROFILE_STACK_ITEMS,
  PROFILE_LANGUAGE_SHARE,
  PROFILE_CHALLENGE_BREAKDOWN,
  PROFILE_HISTORY_ITEMS,
  PROFILE_ACHIEVEMENTS,
  HEATMAP_DAYS_COUNT,
  PROFILE_STREAK_DAYS,
  buildProfileHeatmapDays,
  getNextHeatmapCellIndex,
} from '../../ecosystem-data';
import { ProgressBar } from '../shared/ProgressBar';
import type { ScreenComponentProps } from '../shared/ScreenProps';
import './profile-motion.css';

type ProfileSubTab = 'overview' | 'projects' | 'history';

const HEATMAP_ROWS = 7;
const COPY_FEEDBACK_MS = 2000;
const PUBLIC_PROFILE_URL = 'https://nexuscode.dev.br/@alexandre';
const INITIAL_HISTORY_ID = PROFILE_HISTORY_ITEMS[0]?.id ?? '';
const APPROVAL_RATE = '94%';
const MODULE_SUBMISSIONS_BASE = 32;
const LOGIC_PROGRESS_BASE = 82;
const LOGIC_PROGRESS_SOLVED = 86;

function getStackDotColor(stackName: string): string {
  return PROFILE_STACK_ITEMS.find((item) => item.name === stackName)?.dot ?? '#94A3B8';
}

const TABS: ReadonlyArray<{ id: ProfileSubTab; label: string }> = [
  { id: 'overview', label: 'Visão geral' },
  { id: 'projects', label: `Projetos (${PROJECTS_DATA.length})` },
  { id: 'history', label: 'Histórico e conquistas' },
];

export function ProfileScreen({
  sharedState,
  onUpdateSharedState,
  reducedMotion = false,
  onNavigate,
  onAnnounce,
}: ScreenComponentProps) {
  const [subTab, setSubTab] = useState<ProfileSubTab>('overview');
  const publicProfile = sharedState.publicProfile;
  const [copiedField, setCopiedField] = useState<'handle' | 'url' | null>(null);
  const [avatarError, setAvatarError] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<{ label: string; count: number } | null>(null);
  const [activeCellIdx, setActiveCellIdx] = useState(HEATMAP_DAYS_COUNT - 1);
  const [expandedHistory, setExpandedHistory] = useState<string>(INITIAL_HISTORY_ID);

  const copyTimerRef = useRef<number | null>(null);
  const heatmapRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabRefs = useRef<Record<ProfileSubTab, HTMLButtonElement | null>>({
    overview: null,
    projects: null,
    history: null,
  });

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const challengeBreakdown = useMemo(
    () =>
      PROFILE_CHALLENGE_BREAKDOWN.map((item, idx) =>
        idx === 0 && sharedState.ideSolved ? { ...item, solved: item.solved + 1 } : item,
      ),
    [sharedState.ideSolved],
  );

  const solvedCount = useMemo(
    () => challengeBreakdown.reduce((sum, item) => sum + item.solved, 0),
    [challengeBreakdown],
  );
  const totalChallenges = useMemo(
    () => challengeBreakdown.reduce((sum, item) => sum + item.total, 0),
    [challengeBreakdown],
  );
  const moduleSubmissions = MODULE_SUBMISSIONS_BASE + (sharedState.ideSolved ? 1 : 0);
  const logicProgressPct = sharedState.ideSolved ? LOGIC_PROGRESS_SOLVED : LOGIC_PROGRESS_BASE;
  const issuedCertificatesCount = CERTIFICATES_DATA.filter((c) => c.status === 'issued').length;
  const heatmapDays = useMemo(() => buildProfileHeatmapDays(sharedState.ideSolved), [sharedState.ideSolved]);

  const copyText = async (text: string, field: 'handle' | 'url', successMsg: string) => {
    if (typeof window === 'undefined' || !navigator.clipboard?.writeText) {
      onAnnounce('Área de transferência indisponível neste navegador.');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      onAnnounce(successMsg);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedField((cur) => (cur === field ? null : cur));
      }, COPY_FEEDBACK_MS);
    } catch {
      onAnnounce('Não foi possível copiar para a área de transferência.');
    }
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = TABS.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      const nextTab = TABS[nextIndex].id;
      setSubTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    }
  };

  const handleHeatmapKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const { nextIdx, handled } = getNextHeatmapCellIndex(
      idx,
      e.key,
      heatmapDays.length,
      HEATMAP_ROWS,
    );
    if (!handled) return;
    e.preventDefault();
    if (nextIdx !== null) {
      setActiveCellIdx(nextIdx);
      const day = heatmapDays[nextIdx];
      setHoveredCell({ label: day.label, count: day.count });
      heatmapRefs.current[nextIdx]?.focus();
    }
  };

  const cellColor = (level: number) => {
    switch (level) {
      case 1:
        return 'bg-[#064E3B]';
      case 2:
        return 'bg-[#059669]';
      case 3:
        return 'bg-[#10B981]';
      case 4:
        return 'bg-[#04D361]';
      default:
        return 'bg-[#161B2E]';
    }
  };

  const projectStatusLabel = (status: 'in_progress' | 'not_started', done: number, total: number) =>
    status === 'in_progress' ? `Em andamento · ${done}/${total} marcos` : `Não iniciado · 0/${total} marcos`;

  return (
    <div className="space-y-6">
      {/* CABEÇALHO DO PERFIL */}
      <section
        className={`${
          reducedMotion ? '' : 'profile-enter'
        } overflow-hidden rounded-xl border border-[#22293F] bg-gradient-to-br from-[#131A29] via-[#0D111C] to-[#0B1519] p-6`}
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative h-20 w-20 shrink-0 rounded-full border-2 border-[#8257E5]/50 bg-[#131A29] p-0.5">
              <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#131A29] font-mono text-lg font-semibold text-zinc-200">
                {!avatarError ? (
                  <Image
                    src="/images/student-avatar.jpg"
                    alt="Alexandre"
                    width={80}
                    height={80}
                    onError={() => setAvatarError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  'AL'
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xl font-semibold tracking-tight text-zinc-100">Alexandre</span>
                <button
                  type="button"
                  onClick={() => copyText('@alexandre', 'handle', 'Handle @alexandre copiado.')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#22293F] bg-[#131A29] px-2 py-0.5 font-mono text-xs text-[#00E5FF] transition-colors hover:border-[#00E5FF]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer"
                >
                  <span>@alexandre</span>
                  {copiedField === 'handle' ? (
                    <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#04D361" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : (
                    <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  )}
                </button>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#04D361]/30 bg-[#04D361]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#04D361]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#04D361]" />
                  {publicProfile ? 'Perfil público' : 'Perfil privado (LGPD)'}
                </span>
                <span className="rounded border border-[#22293F] bg-[#0D111C] px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                  Prévia ilustrativa · Dados simulados
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-400">
                <span className="font-medium text-zinc-200">Estudante Full-Stack · Trilha Júnior</span>
                <span aria-hidden="true">·</span>
                <span>São Paulo, Brasil</span>
                <span aria-hidden="true">·</span>
                <span className="rounded bg-[#8257E5]/15 px-1.5 py-0.5 font-mono text-[11px] text-[#C4B5FD]">
                  Nível 18
                </span>
              </div>

              <p className="max-w-2xl pt-1 text-sm leading-relaxed text-zinc-300">
                Estudando TypeScript, APIs REST e bancos relacionais. Construindo projetos práticos e testes automatizados no dia a dia.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
            <button
              type="button"
              aria-pressed={publicProfile}
              onClick={() => {
                const next = !publicProfile;
                onUpdateSharedState({ publicProfile: next });
                onAnnounce(next ? 'Link público ilustrativo habilitado.' : 'Perfil definido como privado.');
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#2A334D] bg-[#161B2E] px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#8257E5] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer"
            >
              {publicProfile ? 'Tornar privado' : 'Habilitar link público'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('certificacoes')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#04D361] px-4 text-xs font-bold text-[#071B0E] transition-colors hover:bg-[#19E673] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#04D361] cursor-pointer"
            >
              Ver certificados ({issuedCertificatesCount})
            </button>
          </div>
        </div>

        {/* LINK PÚBLICO ILUSTRATIVO + CONTROLE LGPD */}
        {publicProfile && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#04D361]/30 bg-[#0D111C]/90 px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2 font-mono">
              <span className="text-[#04D361]">URL ilustrativa:</span>
              <span className="text-zinc-200">{PUBLIC_PROFILE_URL}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  copyText(
                    PUBLIC_PROFILE_URL,
                    'url',
                    'Link público ilustrativo copiado.',
                  )
                }
                className="rounded border border-[#22293F] bg-[#131A29] px-2.5 py-1 font-mono text-[11px] text-zinc-200 hover:border-[#00E5FF]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer"
              >
                {copiedField === 'url' ? 'Copiado' : 'Copiar link'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="rounded border border-[#22293F] bg-[#131A29] px-2.5 py-1 font-mono text-[11px] text-zinc-300 hover:border-[#8257E5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer"
              >
                Configurações LGPD
              </button>
            </div>
          </div>
        )}

        {/* MÉTRICAS COMPACTAS */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#22293F] pt-5 sm:grid-cols-4">
          <div className="rounded-lg border border-[#22293F] bg-[#0D111C]/80 p-3">
            <span className="block font-mono text-[11px] text-zinc-400">Desafios</span>
            <span className="mt-1 block font-mono text-lg font-semibold text-zinc-100">{solvedCount}</span>
          </div>
          <div className="rounded-lg border border-[#22293F] bg-[#0D111C]/80 p-3">
            <span className="block font-mono text-[11px] text-zinc-400">Envios no módulo</span>
            <span className="mt-1 block font-mono text-lg font-semibold text-zinc-100">{moduleSubmissions}</span>
          </div>
          <div className="rounded-lg border border-[#22293F] bg-[#0D111C]/80 p-3">
            <span className="block font-mono text-[11px] text-zinc-400">Sequência</span>
            <span className="mt-1 block font-mono text-lg font-semibold text-zinc-100">{PROFILE_STREAK_DAYS} dias</span>
          </div>
          <div className="rounded-lg border border-[#22293F] bg-[#0D111C]/80 p-3">
            <span className="block font-mono text-[11px] text-zinc-400">Aprovação</span>
            <span className="mt-1 block font-mono text-lg font-semibold text-[#04D361]">{APPROVAL_RATE}</span>
          </div>
        </div>
      </section>

      {/* ABAS WAI-ARIA */}
      <div
        role="tablist"
        aria-label="Seções do perfil"
        className="flex flex-wrap items-center gap-1.5 border-b border-[#22293F] pb-2 text-xs font-medium"
      >
        {TABS.map((tab, idx) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              id={`profile-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`profile-panel-${tab.id}`}
              tabIndex={active ? 0 : -1}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              onClick={() => setSubTab(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer ${
                active
                  ? 'border border-[#8257E5]/45 bg-[#8257E5]/15 text-[#C4B5FD]'
                  : 'text-zinc-400 hover:bg-[#131A29] hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {subTab === 'overview' && (
        <div
          key="overview"
          id="profile-panel-overview"
          role="tabpanel"
          tabIndex={0}
          aria-labelledby="profile-tab-overview"
          className={`${reducedMotion ? '' : 'profile-tab-panel'} space-y-6 focus-visible:outline-none`}
        >
          {/* LINHA 1: STACK (4 cols) | PROJETOS FIXADOS & LINGUAGENS (8 cols) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="lg:col-span-4 space-y-4 rounded-xl border border-[#22293F] bg-[#0D111C] p-5">
              <div className="flex items-center justify-between border-b border-[#22293F] pb-3">
                <h2 className="text-sm font-semibold text-zinc-100">Stack</h2>
                <span className="font-mono text-[11px] text-[#04D361]">Em uso nos projetos</span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PROFILE_STACK_ITEMS.map((item) => (
                  <span
                    key={item.name}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#22293F] bg-[#131A29] px-2.5 py-1 font-mono text-xs text-zinc-200"
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: item.dot }} />
                    {item.name}
                  </span>
                ))}
              </div>

              <div className="space-y-2 border-t border-[#22293F] pt-4 text-xs text-zinc-400">
                <div className="flex justify-between">
                  <span>Editor</span>
                  <span className="font-mono text-zinc-200">VS Code / Cursor</span>
                </div>
                <div className="flex justify-between">
                  <span>Ambiente</span>
                  <span className="font-mono text-zinc-200">Linux</span>
                </div>
                <div className="flex justify-between">
                  <span>Foco atual</span>
                  <span className="font-mono text-[#00E5FF]">APIs e Testes</span>
                </div>
              </div>
            </section>

            <section className="lg:col-span-8 flex flex-col justify-between gap-5 rounded-xl border border-[#22293F] bg-[#0D111C] p-5">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-zinc-100">Projetos fixados</h2>
                  <button
                    type="button"
                    onClick={() => setSubTab('projects')}
                    className="text-xs text-[#00E5FF] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer"
                  >
                    Ver todos
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {PROJECTS_DATA.map((project) => (
                    <div
                      key={project.id}
                      className="flex flex-col justify-between rounded-lg border border-[#22293F] bg-[#131A29] p-4 transition-colors hover:border-[#8257E5]/60"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <strong className="font-mono text-sm text-zinc-100">{project.title}</strong>
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                              project.status === 'in_progress'
                                ? 'border-[#04D361]/30 bg-[#04D361]/10 text-[#04D361]'
                                : 'border-[#22293F] bg-[#0D111C] text-zinc-400'
                            }`}
                          >
                            {projectStatusLabel(
                              project.status,
                              project.completedMilestones,
                              project.totalMilestones,
                            )}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                          {project.summary}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-[#22293F] pt-3">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-300">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{
                              backgroundColor: getStackDotColor(project.stack.split(' · ')[0]),
                            }}
                          />
                          {project.stack.split(' · ')[0]}
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigate('desafios')}
                          className="text-xs font-medium text-[#C4B5FD] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer"
                        >
                          Ver projeto em Desafios →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-[#22293F] pt-4">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>Linguagens usadas</span>
                  <span className="font-mono text-[11px] text-zinc-400">6 meses</span>
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#161B2E]">
                  {PROFILE_LANGUAGE_SHARE.map((lang) => (
                    <div
                      key={lang.name}
                      style={{ width: `${lang.pct}%`, backgroundColor: lang.color }}
                      title={`${lang.name}: ${lang.pct}%`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-zinc-400">
                  {PROFILE_LANGUAGE_SHARE.map((lang) => (
                    <span key={lang.name} className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: lang.color }} />
                      <span className="text-zinc-200">{lang.name}</span> {lang.pct}%
                    </span>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* LINHA 2: DESAFIOS (4 cols) | HEATMAP DE CONTRIBUIÇÕES (8 cols) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="lg:col-span-4 space-y-4 rounded-xl border border-[#22293F] bg-[#0D111C] p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-100">Desafios</h2>
                <span className="rounded border border-[#04D361]/30 bg-[#04D361]/10 px-2 py-0.5 font-mono text-xs text-[#04D361]">
                  {solvedCount} / {totalChallenges}
                </span>
              </div>

              <div className="space-y-3">
                {challengeBreakdown.map((item) => {
                  const pct = Math.round((item.solved / item.total) * 100);
                  return (
                    <div key={item.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-zinc-300">{item.label}</span>
                        <span className="font-mono text-zinc-400">
                          {item.solved}/{item.total}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#161B2E]">
                        <div
                          className={`h-full origin-left rounded-full ${
                            reducedMotion ? 'transition-none' : 'transition-transform duration-300 motion-reduce:transition-none'
                          }`}
                          style={{
                            transform: `scaleX(${pct / 100})`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-[#22293F] pt-3">
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="text-zinc-400">Lógica e funções</span>
                  <span className="font-mono text-[#00E5FF]">{logicProgressPct}%</span>
                </div>
                <ProgressBar
                  label="Progresso em lógica e funções"
                  value={logicProgressPct}
                />
              </div>
            </section>

            <section className="lg:col-span-8 flex flex-col justify-between rounded-xl border border-[#22293F] bg-[#0D111C] p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-100">Contribuições (6 meses)</h2>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                    {hoveredCell
                      ? `${hoveredCell.count} envios em ${hoveredCell.label}`
                      : 'Passe o mouse ou use as setas do teclado para inspecionar'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-zinc-400">
                  <span>Menos</span>
                  <span className="h-2.5 w-2.5 rounded-[2px] bg-[#161B2E]" />
                  <span className="h-2.5 w-2.5 rounded-[2px] bg-[#064E3B]" />
                  <span className="h-2.5 w-2.5 rounded-[2px] bg-[#059669]" />
                  <span className="h-2.5 w-2.5 rounded-[2px] bg-[#10B981]" />
                  <span className="h-2.5 w-2.5 rounded-[2px] bg-[#04D361]" />
                  <span>Mais</span>
                </div>
              </div>

              <div className="overflow-x-auto pb-1">
                <div
                  className="grid w-full min-w-[440px] grid-flow-col gap-1"
                  style={{ gridTemplateRows: `repeat(${HEATMAP_ROWS}, minmax(10px, 1fr))` }}
                >
                  {heatmapDays.map((day, idx) => (
                    <button
                      key={day.key}
                      ref={(el) => {
                        heatmapRefs.current[idx] = el;
                      }}
                      type="button"
                      tabIndex={idx === activeCellIdx ? 0 : -1}
                      aria-label={`${day.count} envios em ${day.label}`}
                      onMouseEnter={() => setHoveredCell({ label: day.label, count: day.count })}
                      onMouseLeave={() => setHoveredCell(null)}
                      onKeyDown={(e) => handleHeatmapKeyDown(e, idx)}
                      onFocus={() => {
                        setActiveCellIdx(idx);
                        setHoveredCell({ label: day.label, count: day.count });
                      }}
                      onClick={() => {
                        setActiveCellIdx(idx);
                        setHoveredCell({ label: day.label, count: day.count });
                        onAnnounce(`${day.label}: ${day.count} envios.`);
                      }}
                      className={`aspect-square w-full min-w-[9px] rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer ${cellColor(
                        day.level,
                      )}`}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#22293F] pt-3 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                  {PROFILE_STREAK_DAYS} dias de prática seguida
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('torre')}
                  className="font-medium text-[#C4B5FD] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer"
                >
                  Manter sequência de {PROFILE_STREAK_DAYS} dias na Torre →
                </button>
              </div>
            </section>
          </div>

          {/* LINHA 3: HISTÓRICO */}
          <section className="rounded-xl border border-[#22293F] bg-[#0D111C] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-zinc-100">Histórico</h2>

            <div className="divide-y divide-[#22293F]">
              {PROFILE_HISTORY_ITEMS.map((item) => {
                const isOpen = expandedHistory === item.id;
                const panelId = `history-panel-${item.id}`;
                return (
                  <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setExpandedHistory(isOpen ? '' : item.id)}
                      className="grid w-full grid-cols-1 gap-2 text-left sm:grid-cols-12 sm:items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] rounded cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2 font-mono text-xs text-zinc-400 sm:col-span-2">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.dotColor }} />
                        {item.period}
                      </span>
                      <span className="flex items-center justify-between gap-2 text-sm font-medium text-zinc-100 sm:col-span-10">
                        <span>
                          {item.title} <span className="text-zinc-400">· {item.place}</span>
                        </span>
                        <svg
                          aria-hidden="true"
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          className={`shrink-0 text-zinc-400 ${
                            reducedMotion ? 'transition-none' : 'transition-transform duration-200 motion-reduce:transition-none'
                          } ${isOpen ? 'rotate-180' : ''}`}
                        >
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </span>
                    </button>

                    <div className="mt-1 sm:grid sm:grid-cols-12">
                      <div className="sm:col-span-10 sm:col-start-3">
                        <p className="text-xs text-zinc-400">{item.summary}</p>
                        <div id={panelId} hidden={!isOpen} className="mt-2">
                          <p className="text-xs text-zinc-300">{item.details}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {subTab === 'projects' && (
        <div
          key="projects"
          id="profile-panel-projects"
          role="tabpanel"
          tabIndex={0}
          aria-labelledby="profile-tab-projects"
          className={`${reducedMotion ? '' : 'profile-tab-panel'} grid grid-cols-1 gap-4 md:grid-cols-2 focus-visible:outline-none`}
        >
          {PROJECTS_DATA.map((project) => (
            <div
              key={project.id}
              className="flex flex-col justify-between rounded-xl border border-[#22293F] bg-[#0D111C] p-5 space-y-4 transition-colors hover:border-[#8257E5]/60"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="font-mono text-sm text-zinc-100">{project.title}</strong>
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                      project.status === 'in_progress'
                        ? 'border-[#04D361]/30 bg-[#04D361]/10 text-[#04D361]'
                        : 'border-[#22293F] bg-[#131A29] text-zinc-400'
                    }`}
                  >
                    {project.repoName}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-400">
                  <span>{project.level}</span>
                  <span aria-hidden="true">·</span>
                  <span>{project.estimatedHours}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#C4B5FD]">+{project.xp} XP</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {project.completedMilestones}/{project.totalMilestones} marcos
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-zinc-400">{project.summary}</p>

                <div className="flex flex-wrap gap-1.5">
                  {project.stack.split(' · ').map((tech) => (
                    <span
                      key={tech}
                      className="rounded border border-[#22293F] bg-[#131A29] px-2 py-0.5 font-mono text-[11px] text-zinc-300"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <ul className="space-y-1.5 border-t border-[#22293F] pt-3 text-xs">
                  {project.milestones.map((m, mIdx) => {
                    const done = mIdx < project.completedMilestones;
                    return (
                      <li
                        key={m}
                        className={`flex items-center gap-2 ${done ? 'text-zinc-200' : 'text-zinc-400'}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            done ? 'bg-[#04D361]' : 'bg-zinc-600'
                          }`}
                        />
                        <span>{m}</span>
                        <span className="ml-auto font-mono text-[10px] text-zinc-400">
                          {done ? 'Concluído' : 'Pendente'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('desafios')}
                className="w-fit rounded-lg border border-[#2A334D] bg-[#161B2E] px-3.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#8257E5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer"
              >
                Ver projeto em Desafios →
              </button>
            </div>
          ))}
        </div>
      )}

      {subTab === 'history' && (
        <div
          key="history"
          id="profile-panel-history"
          role="tabpanel"
          tabIndex={0}
          aria-labelledby="profile-tab-history"
          className={`${reducedMotion ? '' : 'profile-tab-panel'} space-y-6 focus-visible:outline-none`}
        >
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-zinc-100">Conquistas recentes</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {PROFILE_ACHIEVEMENTS.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-xl border border-[#22293F] bg-[#0D111C] p-4 transition-colors hover:border-[#2E3856]"
                >
                  <span
                    className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.accent }}
                  />
                  <div>
                    <h3 className="text-sm font-medium text-zinc-100">{item.title}</h3>
                    <p className="mt-1 text-xs text-zinc-400">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#22293F] bg-[#0D111C] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-zinc-100">Histórico completo</h2>
            <div className="divide-y divide-[#22293F]">
              {PROFILE_HISTORY_ITEMS.map((item) => (
                <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-zinc-100">
                      {item.title} <span className="text-zinc-400">· {item.place}</span>
                    </span>
                    <span className="font-mono text-xs text-zinc-400">{item.period}</span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">{item.summary}</p>
                  <p className="mt-1 text-xs text-zinc-300">{item.details}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
