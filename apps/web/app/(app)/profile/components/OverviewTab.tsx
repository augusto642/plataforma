'use client';

import React from 'react';
import Link from 'next/link';
import {
  TrackProgress,
  ActivityTimelineItem,
  GitRepository,
  DigitalCertificate,
  BadgeItem,
  ProfileTab,
} from '../types';
import { GIT_REPOSITORIES_DATA, CERTIFICATES_DATA, BADGES_DATA } from '../data';
import { ActivityHeatmap } from './ActivityHeatmap';
import { GameSkillRadar } from './GameSkillRadar';

interface OverviewTabProps {
  tracks: TrackProgress[];
  activities: ActivityTimelineItem[];
  onDayClick: (day: { formattedDate: string; count: number }) => void;
  repos?: GitRepository[];
  certificates?: DigitalCertificate[];
  badges?: BadgeItem[];
  handle?: string;
  specialty?: string;
  onNavigateTab?: (tab: ProfileTab) => void;
}

const STACK_GROUPS = [
  {
    label: 'Linguagens & Runtimes',
    items: [
      { name: 'Rust', dot: '#DEA584' },
      { name: 'TypeScript', dot: '#3178C6' },
      { name: 'Go', dot: '#00ADD8' },
      { name: 'WebAssembly', dot: '#654FF0' },
    ],
  },
  {
    label: 'Infra, Dados & IA',
    items: [
      { name: 'PostgreSQL', dot: '#38BDF8' },
      { name: 'Redis / BullMQ', dot: '#F43F5E' },
      { name: 'Kubernetes', dot: '#04D361' },
      { name: 'MCP & RAG', dot: '#8257E5' },
    ],
  },
];

const DEV_SETUP = [
  { key: 'Editor', value: 'Neovim + Cursor' },
  { key: 'Ambiente', value: 'Arch Linux / WSL2' },
  { key: 'Sandbox', value: 'Piston / Isolate' },
  { key: 'Foco Atual', value: 'Raft & Swarm AI' },
];

const LANGUAGE_TELEMETRY = [
  { name: 'Rust', percent: 42, color: '#DEA584' },
  { name: 'TypeScript', percent: 31, color: '#3178C6' },
  { name: 'Go', percent: 16, color: '#00ADD8' },
  { name: 'WebAssembly', percent: 11, color: '#654FF0' },
];

const ENGINEERING_METRICS = [
  { label: 'PRs Merged', value: '142', accent: 'text-[#8257E5]' },
  { label: 'Code Reviews', value: '89', accent: 'text-[#00E5FF]' },
  { label: '1ª Tentativa', value: '94.2%', accent: 'text-[#04D361]' },
];

const PROBLEM_BREAKDOWN = [
  { label: 'Fundamentos & Fácil', solved: 112, total: 120, color: '#04D361' },
  { label: 'Algoritmos & Médio', solved: 124, total: 140, color: '#00E5FF' },
  { label: 'Sistemas & Difícil', solved: 48, total: 65, color: '#FFA116' },
  { label: 'Bosses da Torre', solved: 18, total: 20, color: '#8257E5' },
];

const CAREER_MILESTONES = [
  {
    period: '2025 — Atual',
    title: 'Principal Software Architect • Open Source & Nexus Hub',
    summary:
      'Liderança técnica em consenso distribuído (nexus-hyper-raft) e orquestração de agentes autônomos com execução isolada.',
    tags: ['Rust', 'Distributed Systems', 'MCP'],
    highlight: true,
  },
  {
    period: '2026',
    title: '1º Lugar — Desafio Nacional de Sistemas de Baixa Latência',
    summary:
      'Implementação de fila lock-free em Rust com throughput de 1.2M ops/seg e zero alocação no hot-path.',
    tags: ['Rust', 'Concurrency', 'Benchmarks'],
    highlight: false,
  },
  {
    period: '2024 — 2025',
    title: 'Systems Engineer • WebAssembly & Compilers',
    summary:
      'Desenvolvimento de motor DSP em WebAssembly SIMD com latência sub-milissegundo e driver WebAudio.',
    tags: ['WASM', 'SIMD', 'TypeScript'],
    highlight: false,
  },
];

function ActivityIcon({ type }: { type: ActivityTimelineItem['type'] }) {
  switch (type) {
    case 'challenge':
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#04D361]/30 bg-[#04D361]/10 text-[#04D361]">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
      );
    case 'pr':
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#8257E5]/30 bg-[#8257E5]/10 text-[#A379FF]">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="18" cy="18" r="3" />
            <circle cx="6" cy="6" r="3" />
            <path d="M13 6h3a2 2 0 0 1 2 2v7" />
            <line x1="6" y1="9" x2="6" y2="21" />
          </svg>
        </span>
      );
    case 'badge':
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#FFA116]/30 bg-[#FFA116]/10 text-[#FFA116]">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        </span>
      );
    case 'cert':
    default:
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#00E5FF]/30 bg-[#00E5FF]/10 text-[#00E5FF]">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        </span>
      );
  }
}

export function OverviewTab({
  tracks,
  activities,
  onDayClick,
  repos = GIT_REPOSITORIES_DATA,
  certificates = CERTIFICATES_DATA,
  badges = BADGES_DATA,
  handle = 'gabriellima-arch',
  specialty = 'Distributed Systems & Autonomous Agents',
  onNavigateTab,
}: OverviewTabProps) {
  const pinnedRepos = repos.filter((r) => r.isPinned);
  const featuredRepos = (pinnedRepos.length > 0 ? pinnedRepos : repos).slice(0, 2);
  const unlockedBadges = badges.filter((b) => b.isUnlocked).slice(0, 6);
  const cleanHandle = handle.replace(/^@/, '');

  return (
    <div className="space-y-6">
      {/* ROW 1: README + SETUP (5 cols) | PINNED REPOS + LANGUAGE TELEMETRY (7 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT (5 cols): README.md & DEVELOPER ENVIRONMENT */}
        <section className="lg:col-span-5 flex flex-col justify-between gap-5 rounded-2xl border border-[#16203A] bg-[#0B1021] p-5 sm:p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#16203A] pb-3.5">
              <div className="flex items-center gap-2 font-mono text-xs text-[#94A3B8]">
                <span className="h-2 w-2 rounded-full bg-[#04D361]" />
                <span>
                  ~/{cleanHandle}/<strong className="text-white">README.md</strong>
                </span>
              </div>
              <span className="rounded border border-[#16203A] bg-[#070A12] px-2 py-0.5 font-mono text-[10px] text-[#00E5FF]">
                DEV SPEC
              </span>
            </div>

            {STACK_GROUPS.map((group) => (
              <div key={group.label}>
                <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[#64748B]">
                  {group.label}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((tech) => (
                    <span
                      key={tech.name}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#16203A] bg-[#070A12] px-2.5 py-1 font-mono text-[11px] text-[#E2E8F0]"
                    >
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tech.dot }} />
                      {tech.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* DEVELOPER SETUP HUD */}
          <div className="rounded-xl border border-[#16203A] bg-[#070A12]/80 p-3.5">
            <p className="mb-2.5 font-mono text-[10px] uppercase tracking-wider text-[#64748B]">
              Ambiente &amp; Setup
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {DEV_SETUP.map((item) => (
                <div key={item.key} className="min-w-0">
                  <span className="block font-mono text-[10px] text-[#64748B]">{item.key}</span>
                  <span className="block truncate font-mono text-xs font-medium text-[#E2E8F0]">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT (7 cols): PINNED REPOS + ENGINEERING TELEMETRY */}
        <section className="lg:col-span-7 flex flex-col justify-between gap-5 rounded-2xl border border-[#16203A] bg-[#0B1021] p-5 sm:p-6">
          <div>
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">Repositórios em Destaque</h3>
                <span className="rounded border border-[#16203A] bg-[#070A12] px-2 py-0.5 font-mono text-[10px] text-[#94A3B8]">
                  {specialty}
                </span>
              </div>
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('repos')}
                  className="font-mono text-xs text-[#00E5FF] hover:underline cursor-pointer"
                >
                  Ver todos ({repos.length}) →
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {featuredRepos.map((repo) => (
                <a
                  key={repo.id}
                  href={repo.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between rounded-xl border border-[#16203A] bg-[#070A12]/85 p-4 transition-all hover:-translate-y-0.5 hover:border-[#8257E5]/60 motion-reduce:hover:translate-y-0"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-sm font-bold text-white group-hover:text-[#C4B5FD]">
                        {repo.name}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded border border-[#04D361]/30 bg-[#04D361]/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#04D361]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#04D361]" />
                        CI PASS
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">
                      {repo.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#16203A] pt-3 font-mono text-[11px] text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1.5 text-[#E2E8F0]">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: repo.langColor }} />
                      {repo.language}
                    </span>
                    <div className="flex items-center gap-3">
                      <span>★ {repo.stars}</span>
                      <span>⑂ {repo.forks}</span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* LANGUAGE TELEMETRY + ENGINEERING STATS */}
          <div className="grid grid-cols-1 gap-4 border-t border-[#16203A] pt-4 sm:grid-cols-12 sm:items-center">
            <div className="sm:col-span-7 space-y-2.5">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-[#94A3B8]">TELEMETRIA DE LINGUAGENS</span>
                <span className="text-[#64748B]">12 meses</span>
              </div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#16203A]">
                {LANGUAGE_TELEMETRY.map((lang) => (
                  <div
                    key={lang.name}
                    style={{ width: `${lang.percent}%`, backgroundColor: lang.color }}
                    title={`${lang.name}: ${lang.percent}%`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px]">
                {LANGUAGE_TELEMETRY.map((lang) => (
                  <span key={lang.name} className="inline-flex items-center gap-1.5 text-[#CBD5E1]">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: lang.color }} />
                    {lang.name} <span className="text-[#64748B]">{lang.percent}%</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="sm:col-span-5 grid grid-cols-3 gap-2">
              {ENGINEERING_METRICS.map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl border border-[#16203A] bg-[#070A12]/80 p-2.5 text-center"
                >
                  <div className={`font-mono text-base font-bold ${m.accent}`}>{m.value}</div>
                  <div className="mt-0.5 text-[10px] text-[#94A3B8]">{m.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* ROW 2: PROBLEM SOLVING BREAKDOWN (5 cols) | CAREER & MILESTONES TIMELINE (7 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEETCODE / TOWER PROBLEM SOLVING */}
        <section className="lg:col-span-5 rounded-2xl border border-[#16203A] bg-[#0B1021] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Resolução de Desafios &amp; Torre</h3>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Desempenho verificado em sandbox isolado
              </p>
            </div>
            <span className="rounded-lg border border-[#04D361]/30 bg-[#04D361]/10 px-2.5 py-1 font-mono text-xs font-bold text-[#04D361]">
              302 / 345
            </span>
          </div>

          <div className="space-y-3.5">
            {PROBLEM_BREAKDOWN.map((item) => {
              const pct = Math.round((item.solved / item.total) * 100);
              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-[#E2E8F0]">{item.label}</span>
                    <span className="text-[#94A3B8]">
                      <strong className="text-white">{item.solved}</strong> / {item.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#16203A]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* READ.CV STYLE CAREER & MILESTONES TIMELINE */}
        <section className="lg:col-span-7 rounded-2xl border border-[#16203A] bg-[#0B1021] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Experiência &amp; Marcos Técnicos</h3>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Histórico de arquitetura, competições e entregas
              </p>
            </div>
            <span className="font-mono text-[11px] text-[#64748B]">PORTFÓLIO VERIFICADO</span>
          </div>

          <div className="relative space-y-4 border-l border-[#16203A] pl-5">
            {CAREER_MILESTONES.map((milestone) => (
              <div key={milestone.title} className="relative">
                <span
                  className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#0B1021] ${
                    milestone.highlight ? 'bg-[#04D361]' : 'bg-[#8257E5]'
                  }`}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-white">{milestone.title}</h4>
                  <span className="font-mono text-[11px] text-[#94A3B8]">{milestone.period}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">{milestone.summary}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {milestone.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-[#16203A] bg-[#070A12] px-2 py-0.5 font-mono text-[10px] text-[#CBD5E1]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* ROW 3: HOLOPIN BADGE SHELF (7 cols) + VERIFIED OPEN BADGES 3.0 (5 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* HOLOPIN-STYLE BADGE SHELF */}
        <section className="lg:col-span-7 rounded-2xl border border-[#16203A] bg-[#0B1021] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Prateleira de Insígnias</h3>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Conquistas desbloqueadas por mérito técnico
              </p>
            </div>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('achievements')}
                className="font-mono text-xs text-[#00E5FF] hover:underline cursor-pointer"
              >
                Ver todas ({badges.length}) →
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
            {unlockedBadges.map((badge) => {
              const tierColor =
                badge.tier === 'legendary'
                  ? 'border-[#FFA116]/40 text-[#FFA116]'
                  : badge.tier === 'epic'
                    ? 'border-[#8257E5]/40 text-[#C4B5FD]'
                    : 'border-[#00E5FF]/40 text-[#00E5FF]';

              return (
                <div
                  key={badge.id}
                  title={badge.description}
                  className="flex items-center gap-3 rounded-xl border border-[#16203A] bg-[#070A12]/80 p-3 transition-colors hover:border-[#334155]"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-[#0B1021] text-lg ${tierColor}`}
                  >
                    {badge.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">{badge.name}</p>
                    <p className="font-mono text-[10px] uppercase text-[#64748B]">{badge.tier}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* VERIFIED CERTIFICATES PREVIEW */}
        <section className="lg:col-span-5 rounded-2xl border border-[#16203A] bg-[#0B1021] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Credenciais Open Badges 3.0</h3>
                <p className="mt-0.5 text-xs text-[#94A3B8]">Assinatura SHA-256 auditável</p>
              </div>
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('certificates')}
                  className="font-mono text-xs text-[#00E5FF] hover:underline cursor-pointer"
                >
                  Ver ({certificates.length}) →
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {certificates.slice(0, 3).map((cert) => (
                <div
                  key={cert.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#16203A] bg-[#070A12]/80 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">{cert.title}</p>
                    <p className="truncate font-mono text-[10px] text-[#64748B]">
                      {cert.issueDate} • SHA-256: {cert.hashSha256.slice(0, 14)}...
                    </p>
                  </div>
                  <span className="shrink-0 rounded border border-[#04D361]/30 bg-[#04D361]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#04D361]">
                    VERIFICADO
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* ROW 4: GAME SKILL RADAR & 365-DAY CONTRIBUTION HEATMAP */}
      <GameSkillRadar />
      <ActivityHeatmap onDayClick={onDayClick} />

      {/* ROW 5: TRACKS & VERIFIED TIMELINE */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#16203A] bg-[#0B1021] p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#8257E5" strokeWidth="2">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
              <span>Trilhas em Andamento</span>
            </h3>
            <Link
              href="/courses"
              className="rounded-lg border border-[#16203A] bg-[#070A12] px-3 py-1.5 font-mono text-xs text-[#CBD5E1] transition-colors hover:border-[#8257E5] hover:text-white"
            >
              Explorar Trilhas
            </Link>
          </div>

          <div className="space-y-3.5">
            {tracks.map((track) => (
              <div
                key={track.id}
                className="rounded-xl border border-[#16203A] bg-[#070A12]/80 p-4 transition-colors hover:border-[#334155]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="truncate text-sm font-semibold text-white">{track.title}</h4>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">{track.moduleInfo}</p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold" style={{ color: track.color }}>
                    {track.progressPercent}%
                  </span>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#16203A]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${track.progressPercent}%`, backgroundColor: track.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[#16203A] bg-[#0B1021] p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#00E5FF" strokeWidth="2">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
              <span>Atividade Verificada Recente</span>
            </h3>
            <span className="font-mono text-[11px] text-[#64748B]">Feed Auditável</span>
          </div>

          <div className="space-y-3.5">
            {activities.map((act) => (
              <div
                key={act.id}
                className="flex items-start gap-3.5 rounded-xl border border-[#16203A] bg-[#070A12]/80 p-3.5"
              >
                <ActivityIcon type={act.type} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-white">{act.title}</h4>
                    {act.xpBonus && (
                      <span className="rounded border border-[#04D361]/30 bg-[#04D361]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#04D361]">
                        +{act.xpBonus} XP
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">{act.desc}</p>
                  <p className="mt-1.5 font-mono text-[11px] text-[#64748B]">{act.timeAgo}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
