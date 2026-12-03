'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { ProtoIcon } from '../shared/ProtoIcon';
import type { ScreenComponentProps } from '../shared/ScreenProps';

export type XpBandId =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond'
  | 'master'
  | 'challenger';

interface XpBandMeta {
  id: XpBandId;
  label: string;
  rangeLabel: string;
  minXp: number;
  color: string;
  badgeImg?: string;
  description: string;
}

export const LEADERBOARD_BANDS: readonly XpBandMeta[] = [
  {
    id: 'bronze',
    label: 'Bronze',
    rangeLabel: '0–1.499 XP',
    minXp: 0,
    color: '#CD7F32',
    badgeImg: '/badges/bronze.svg',
    description: 'Início da jornada: primeiros desafios e fundamentos.',
  },
  {
    id: 'silver',
    label: 'Prata',
    rangeLabel: '1.500–3.499 XP',
    minXp: 1500,
    color: '#CBD5E1',
    badgeImg: '/badges/silver.svg',
    description: 'Fundamentos consolidados e prática constante.',
  },
  {
    id: 'gold',
    label: 'Ouro',
    rangeLabel: '3.500–5.999 XP',
    minXp: 3500,
    color: '#FBBF24',
    badgeImg: '/badges/gold.svg',
    description: 'Boa cadência de desafios concluídos e projetos.',
  },
  {
    id: 'platinum',
    label: 'Platina',
    rangeLabel: '6.000–9.499 XP',
    minXp: 6000,
    color: '#38BDF8',
    badgeImg: '/badges/platinum.svg',
    description: 'Ritmo avançado de prática e consistência.',
  },
  {
    id: 'diamond',
    label: 'Diamante',
    rangeLabel: '9.500–13.999 XP',
    minXp: 9500,
    color: '#A855F7',
    badgeImg: '/badges/diamond.svg',
    description: 'Pontuação alta acumulada em desafios e projetos.',
  },
  {
    id: 'master',
    label: 'Mestre',
    rangeLabel: '14.000–19.999 XP',
    minXp: 14000,
    color: '#EC4899',
    description: 'Entre as maiores pontuações acumuladas da comunidade.',
  },
  {
    id: 'challenger',
    label: 'Challenger',
    rangeLabel: '20.000+ XP',
    minXp: 20000,
    color: '#04D361',
    description: 'Topo do ranking de XP acumulado da plataforma.',
  },
];

export function getBandForXp(xp: number): XpBandMeta {
  let current = LEADERBOARD_BANDS[0];
  for (const band of LEADERBOARD_BANDS) {
    if (xp >= band.minXp) current = band;
  }
  return current;
}

const COURSE_OPTIONS = [
  'Todos os cursos',
  'Fundamentos JS',
  'Full-Stack JS',
  'APIs & PostgreSQL',
  'Python & Dados',
] as const;

type CourseFilter = (typeof COURSE_OPTIONS)[number];
type QuickFilter = 'Todos' | 'Top 5' | 'Amigos';

interface LeaderboardEntry {
  name: string;
  initials: string;
  avatarBg: string;
  avatarSrc?: string;
  course: Exclude<CourseFilter, 'Todos os cursos'>;
  xp: number;
  completedActivities: number;
  streak: number;
  delta: number;
  badgeImg: string;
  badgeAlt: string;
  isFriend: boolean;
  isSelf?: boolean;
  pos: number;
}

function CrownIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3 18h18v2H3v-2zm0-2l2-9 4.5 4L12 5l2.5 6L19 7l2 9H3z" />
    </svg>
  );
}

function AvatarVisual({
  entry,
  sizeClass,
}: {
  entry: LeaderboardEntry;
  sizeClass: string;
}) {
  if (entry.avatarSrc) {
    return (
      <Image
        src={entry.avatarSrc}
        alt={`Avatar de ${entry.name}`}
        width={64}
        height={64}
        unoptimized
        className={`${sizeClass} rounded-full object-cover border-2 border-white/15 shrink-0`}
      />
    );
  }
  return (
    <span
      className={`${sizeClass} inline-flex items-center justify-center rounded-full font-semibold text-white border-2 border-white/15 shrink-0`}
      style={{ background: entry.avatarBg }}
      aria-hidden="true"
    >
      {entry.initials}
    </span>
  );
}

export function LeaderboardScreen({ sharedState, onNavigate }: ScreenComponentProps) {
  const [courseFilter, setCourseFilter] = useState<CourseFilter>('Todos os cursos');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectedBandId, setInspectedBandId] = useState<XpBandId | null>(null);

  const rawEntries = useMemo<Omit<LeaderboardEntry, 'pos'>[]>(
    () => [
      {
        name: 'Marina S.',
        initials: 'MS',
        avatarBg: 'linear-gradient(135deg, #f59e0b, #b45309)',
        course: 'Full-Stack JS',
        xp: 3720,
        completedActivities: 48,
        streak: 14,
        delta: 1,
        badgeImg: '/badges/achievement-perfect-score.svg',
        badgeAlt: 'Selo pontuação máxima',
        isFriend: true,
      },
      {
        name: 'João L.',
        initials: 'JL',
        avatarBg: 'linear-gradient(135deg, #64748b, #334155)',
        course: 'APIs & PostgreSQL',
        xp: 2340,
        completedActivities: 34,
        streak: 9,
        delta: -1,
        badgeImg: '/badges/achievement-socratic.svg',
        badgeAlt: 'Selo raciocínio socrático',
        isFriend: false,
      },
      {
        name: 'Alexandre (você)',
        initials: 'AL',
        avatarBg: 'linear-gradient(135deg, #8257e5, #4c1d95)',
        avatarSrc: '/images/student-avatar.jpg',
        course: 'Fundamentos JS',
        xp: sharedState.xpEarned,
        completedActivities: 29,
        streak: 6,
        delta: 2,
        badgeImg: '/badges/achievement-streak.svg',
        badgeAlt: 'Selo sequência ativa',
        isFriend: true,
        isSelf: true,
      },
      {
        name: 'Camila R.',
        initials: 'CR',
        avatarBg: 'linear-gradient(135deg, #0ea5e9, #0369a1)',
        course: 'Python & Dados',
        xp: 1790,
        completedActivities: 26,
        streak: 8,
        delta: 0,
        badgeImg: '/badges/achievement-first-step.svg',
        badgeAlt: 'Selo primeiro passo',
        isFriend: false,
      },
      {
        name: 'Rafael M.',
        initials: 'RM',
        avatarBg: 'linear-gradient(135deg, #10b981, #047857)',
        course: 'Fundamentos JS',
        xp: 1690,
        completedActivities: 24,
        streak: 5,
        delta: 1,
        badgeImg: '/badges/achievement-streak.svg',
        badgeAlt: 'Selo sequência ativa',
        isFriend: true,
      },
      {
        name: 'Beatriz K.',
        initials: 'BK',
        avatarBg: 'linear-gradient(135deg, #ec4899, #9d174d)',
        course: 'Full-Stack JS',
        xp: 1540,
        completedActivities: 21,
        streak: 4,
        delta: -2,
        badgeImg: '/badges/achievement-first-step.svg',
        badgeAlt: 'Selo primeiro passo',
        isFriend: false,
      },
      {
        name: 'Lucas V.',
        initials: 'LV',
        avatarBg: 'linear-gradient(135deg, #6366f1, #3730a3)',
        course: 'Fundamentos JS',
        xp: 1380,
        completedActivities: 19,
        streak: 3,
        delta: 1,
        badgeImg: '/badges/achievement-first-step.svg',
        badgeAlt: 'Selo primeiro passo',
        isFriend: true,
      },
    ],
    [sharedState.xpEarned]
  );

  // Ordenação idêntica à API real (GET /courses/:id/leaderboard):
  // XP acumulado desc, desempate por atividades concluídas distintas desc.
  const rankedInScope = useMemo<LeaderboardEntry[]>(() => {
    const scoped =
      courseFilter === 'Todos os cursos'
        ? rawEntries
        : rawEntries.filter((row) => row.course === courseFilter);

    return [...scoped]
      .sort((a, b) => b.xp - a.xp || b.completedActivities - a.completedActivities)
      .map((row, idx) => ({ ...row, pos: idx + 1 }));
  }, [rawEntries, courseFilter]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rankedInScope.filter((row) => {
      if (quickFilter === 'Top 5' && row.pos > 5) return false;
      if (quickFilter === 'Amigos' && !row.isFriend) return false;
      if (q && !row.name.toLowerCase().includes(q) && !row.course.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [rankedInScope, quickFilter, searchQuery]);

  const selfEntry = rankedInScope.find((e) => e.isSelf) ?? null;
  const selfBand = getBandForXp(sharedState.xpEarned);
  const selfBandIndex = LEADERBOARD_BANDS.findIndex((b) => b.id === selfBand.id);
  const nextBand = LEADERBOARD_BANDS[selfBandIndex + 1] ?? null;
  const xpToNextBand = nextBand ? Math.max(0, nextBand.minXp - sharedState.xpEarned) : 0;
  const bandProgressPct = nextBand
    ? Math.min(
        100,
        Math.max(
          4,
          Math.round(
            ((sharedState.xpEarned - selfBand.minXp) / (nextBand.minXp - selfBand.minXp)) * 100
          )
        )
      )
    : 100;

  const inspectedBand =
    LEADERBOARD_BANDS.find((b) => b.id === inspectedBandId) ?? selfBand;

  const entryAboveSelf =
    selfEntry && selfEntry.pos > 1 ? rankedInScope[selfEntry.pos - 2] : null;
  const xpGapToNext =
    entryAboveSelf && selfEntry ? Math.max(10, entryAboveSelf.xp - selfEntry.xp + 10) : 0;

  const maxXp = rankedInScope[0]?.xp ?? 2000;
  const showPodium =
    quickFilter !== 'Amigos' && searchQuery.trim() === '' && filteredEntries.length >= 3;
  const podiumEntries = showPodium ? filteredEntries.slice(0, 3) : [];
  const listEntries = showPodium ? filteredEntries.slice(3) : filteredEntries;

  return (
    <div className="space-y-5">
      {/* Hero + Faixas de XP */}
      <section className="relative overflow-hidden rounded-2xl border border-[#222B42]/90 bg-[#0D111C]/85 backdrop-blur-md p-5 sm:p-6 shadow-[0_14px_40px_-20px_rgba(0,0,0,0.85)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#8257E5] via-[#38BDF8] to-[#04D361]"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border bg-[#121728]"
              style={{
                borderColor: `${selfBand.color}55`,
                boxShadow: `0 0 28px -8px ${selfBand.color}88`,
              }}
            >
              {selfBand.badgeImg ? (
                <Image
                  src={selfBand.badgeImg}
                  alt={`Emblema Faixa ${selfBand.label}`}
                  width={38}
                  height={38}
                  unoptimized
                />
              ) : (
                <ProtoIcon name="trophy" size={26} />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs uppercase tracking-wider text-[#C4B5FD]">
                  Ranking por XP acumulado
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#04D361]/30 bg-[#04D361]/10 px-2.5 py-0.5 font-mono text-xs font-medium text-[#4ADE80]">
                  <ProtoIcon name="trophy" size={12} />
                  <span>Faixa {selfBand.label}</span>
                </span>
              </div>
              <h2 className="mt-1 text-xl font-semibold text-white">
                {selfEntry
                  ? `#${selfEntry.pos} em ${courseFilter} · ${sharedState.xpEarned.toLocaleString('pt-BR')} XP`
                  : `${sharedState.xpEarned.toLocaleString('pt-BR')} XP acumulados`}
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                {nextBand
                  ? `Faltam ${xpToNextBand.toLocaleString('pt-BR')} XP para alcançar a Faixa ${nextBand.label} (${nextBand.minXp.toLocaleString('pt-BR')} XP).`
                  : 'Você atingiu a faixa máxima de maestria da plataforma.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('desafios')}
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start sm:self-center whitespace-nowrap rounded-xl bg-[#8257E5] hover:bg-[#996DFF] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_-8px_rgba(130,87,229,0.85)] transition-all cursor-pointer"
          >
            <ProtoIcon name="sparkles" size={15} />
            <span>Praticar para ganhar XP</span>
          </button>
        </div>

        {/* Barra de progresso para a próxima faixa */}
        {nextBand && (
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs font-mono text-zinc-400 mb-1.5">
              <span>
                Faixa {selfBand.label} ({selfBand.minXp.toLocaleString('pt-BR')} XP)
              </span>
              <span className="text-[#4ADE80] font-semibold">{bandProgressPct}%</span>
              <span>
                Faixa {nextBand.label} ({nextBand.minXp.toLocaleString('pt-BR')} XP)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#161C2E] border border-[#222B42]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8257E5] via-[#38BDF8] to-[#04D361] transition-all duration-300"
                style={{ width: `${bandProgressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Trilha das 7 faixas reais de XP */}
        <div className="mt-5 pt-4 border-t border-[#1E2538]">
          <div
            className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2"
            role="group"
            aria-label="Faixas de maestria por XP"
          >
            {LEADERBOARD_BANDS.map((band) => {
              const isCurrent = band.id === selfBand.id;
              const isInspected = inspectedBand.id === band.id;
              return (
                <button
                  key={band.id}
                  type="button"
                  aria-pressed={isInspected}
                  onClick={() => setInspectedBandId(band.id)}
                  className={`relative flex flex-col items-center rounded-xl border px-2.5 py-2.5 text-center transition-all cursor-pointer ${
                    isInspected
                      ? 'bg-[#141B2E] border-[#8257E5]/70 shadow-[0_0_18px_-6px_rgba(130,87,229,0.65)]'
                      : isCurrent
                        ? 'bg-[#121A2B] border-[#04D361]/50'
                        : 'bg-[#0A0E19]/70 border-[#1E2538] hover:border-[#2E3A59]'
                  }`}
                >
                  {isCurrent && (
                    <span className="absolute -top-2 rounded-full bg-[#04D361] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#05140B]">
                      Atual
                    </span>
                  )}
                  <div className="h-6 w-6 flex items-center justify-center mb-1">
                    {band.badgeImg ? (
                      <Image src={band.badgeImg} alt="" width={22} height={22} unoptimized />
                    ) : (
                      <span style={{ color: band.color }}>
                        <ProtoIcon name={band.id === 'challenger' ? 'trophy' : 'sparkles'} size={18} />
                      </span>
                    )}
                  </div>
                  <span className="text-[13px] font-semibold text-zinc-100">{band.label}</span>
                  <span className="font-mono text-[11px] text-zinc-400 mt-0.5">
                    {band.rangeLabel}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-zinc-400">
            <strong className="text-zinc-200">Faixa {inspectedBand.label}:</strong>{' '}
            {inspectedBand.description} Desempate por atividades concluídas distintas no curso — sem
            rebaixamento semanal.
          </p>
        </div>
      </section>

      {/* Controles: Curso + Filtros + Busca */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-[#1E2538] bg-[#0D111C]/75 backdrop-blur-md p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#222B42] bg-[#080C15] p-0.5" role="group" aria-label="Filtrar grupo do ranking">
            {(['Todos', 'Top 5', 'Amigos'] as const).map((tab) => {
              const active = quickFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setQuickFilter(tab)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#8257E5]/25 text-white border border-[#8257E5]/45'
                      : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  <ProtoIcon
                    name={tab === 'Top 5' ? 'trophy' : tab === 'Amigos' ? 'flame' : 'layers'}
                    size={13}
                  />
                  <span>{tab}</span>
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-zinc-400">
            <span className="sr-only">Filtrar por curso</span>
            <select
              aria-label="Filtrar ranking por curso"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value as CourseFilter)}
              className="rounded-lg border border-[#222B42] bg-[#080C15] px-3 py-1.5 text-[13px] text-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#8257E5]"
            >
              {COURSE_OPTIONS.map((course) => (
                <option key={course} value={course}>
                  {course}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="relative w-full lg:w-64">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar aluno ou curso..."
            aria-label="Buscar aluno ou curso no ranking"
            className="w-full rounded-lg border border-[#222B42] bg-[#080C15] px-3.5 py-1.5 text-[13px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#8257E5]"
          />
        </div>
      </div>

      {/* Pódio Top 3 — #1 primeiro no mobile, clássico #2 - #1 - #3 no desktop */}
      {showPodium && (
        <section
          aria-label="Pódio dos 3 primeiros"
          className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-end"
        >
          {podiumEntries.map((entry) => {
            const isFirst = entry.pos === 1;
            const isSecond = entry.pos === 2;
            const band = getBandForXp(entry.xp);
            const desktopOrder = isFirst
              ? 'md:order-2'
              : isSecond
                ? 'md:order-1'
                : 'md:order-3';
            const accentBorder = isFirst
              ? 'border-[#FBBF24]/55 shadow-[0_0_32px_-12px_rgba(251,191,36,0.5)]'
              : isSecond
                ? 'border-[#CBD5E1]/35'
                : 'border-[#CD7F32]/40';
            const rankBadgeBg = isFirst
              ? 'bg-[#FBBF24] text-[#1A1202]'
              : isSecond
                ? 'bg-[#CBD5E1] text-[#0F172A]'
                : 'bg-[#CD7F32] text-[#1A0D02]';

            return (
              <article
                key={entry.name}
                className={`relative flex flex-col items-center rounded-2xl border bg-[#0D111C]/88 backdrop-blur-md px-5 text-center transition-transform hover:-translate-y-0.5 ${desktopOrder} ${accentBorder} ${
                  isFirst ? 'py-6 md:py-7' : 'py-5'
                }`}
              >
                {isFirst && (
                  <span
                    className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#FBBF24]/20 text-[#FBBF24]"
                    aria-hidden="true"
                  >
                    <CrownIcon />
                  </span>
                )}

                <div className="relative">
                  <AvatarVisual entry={entry} sizeClass={isFirst ? 'h-16 w-16 text-lg' : 'h-14 w-14 text-base'} />
                  <span
                    className={`absolute -bottom-1 -right-1 inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 font-mono text-xs font-bold ${rankBadgeBg}`}
                  >
                    #{entry.pos}
                  </span>
                </div>

                <strong className="mt-3 text-[15px] font-semibold text-white">{entry.name}</strong>
                <span className="text-xs text-zinc-400 mt-0.5">{entry.course}</span>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#222B42] bg-[#121728] px-2 py-0.5 font-mono text-xs text-zinc-300">
                    <ProtoIcon name="flame" size={12} />
                    <span>{entry.streak}d</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#222B42] bg-[#121728] px-2 py-0.5 font-mono text-xs text-zinc-300">
                    <ProtoIcon name="check" size={12} />
                    <span>{entry.completedActivities} ativ.</span>
                  </span>
                  <Image src={entry.badgeImg} alt={entry.badgeAlt} width={20} height={20} unoptimized />
                </div>

                <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-[#2A3552] bg-[#13192B] px-3.5 py-1 font-mono text-sm font-semibold text-white">
                  <span style={{ color: band.color }}>
                    <ProtoIcon name="trophy" size={13} />
                  </span>
                  <span>{entry.xp.toLocaleString('pt-BR')} XP</span>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Tabela / Lista de classificação */}
      <section className="rounded-2xl border border-[#222B42]/90 bg-[#0D111C]/85 backdrop-blur-md overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-[#1E2538]">
          <span className="text-sm font-semibold text-zinc-100">
            Classificação · {courseFilter}
          </span>
          <span className="font-mono text-xs text-zinc-400">
            {filteredEntries.length} {filteredEntries.length === 1 ? 'aluno' : 'alunos'} · envios validados no Piston
          </span>
        </div>

        {listEntries.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-zinc-400">
            {filteredEntries.length === 0
              ? 'Nenhum aluno encontrado com os filtros atuais.'
              : 'Todos os alunos filtrados já aparecem no pódio acima.'}
          </div>
        ) : (
          <div className="divide-y divide-[#1E2538]">
            {listEntries.map((row) => {
              const xpPct = Math.max(12, Math.round((row.xp / maxXp) * 100));
              const band = getBandForXp(row.xp);
              return (
                <div
                  key={row.name}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 transition-colors ${
                    row.isSelf
                      ? 'bg-[#8257E5]/12 border-l-2 border-l-[#8257E5]'
                      : 'hover:bg-[#13192B]/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 text-center font-mono text-sm font-semibold text-zinc-300">
                      #{row.pos}
                    </span>

                    <span
                      className={`w-10 text-center font-mono text-xs font-medium ${
                        row.delta > 0
                          ? 'text-[#4ADE80]'
                          : row.delta < 0
                            ? 'text-[#FB7185]'
                            : 'text-zinc-500'
                      }`}
                      aria-label={
                        row.delta > 0
                          ? `Subiu ${row.delta}`
                          : row.delta < 0
                            ? `Caiu ${Math.abs(row.delta)}`
                            : 'Estável'
                      }
                    >
                      {row.delta > 0 ? `▲+${row.delta}` : row.delta < 0 ? `▼${row.delta}` : '—'}
                    </span>

                    <AvatarVisual entry={row} sizeClass="h-10 w-10 text-xs" />

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <strong className="truncate text-[15px] font-medium text-zinc-100">
                          {row.name}
                        </strong>
                        {row.isSelf && (
                          <span className="rounded-md border border-[#8257E5]/45 bg-[#8257E5]/20 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#E9D5FF]">
                            Você
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-zinc-400">
                        {row.course} · Faixa {band.label}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#222B42] bg-[#111625] px-2 py-0.5 font-mono text-xs text-zinc-300">
                      <ProtoIcon name="flame" size={12} />
                      <span>{row.streak}d</span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#222B42] bg-[#111625] px-2 py-0.5 font-mono text-xs text-zinc-300">
                      <ProtoIcon name="check" size={12} />
                      <span>{row.completedActivities}</span>
                    </span>
                    <Image src={row.badgeImg} alt={row.badgeAlt} width={20} height={20} unoptimized />

                    <div
                      className="hidden md:block h-1.5 w-24 overflow-hidden rounded-full bg-[#161C2E]"
                      aria-hidden="true"
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#8257E5] to-[#04D361]"
                        style={{ width: `${xpPct}%` }}
                      />
                    </div>

                    <span className="min-w-[82px] text-right font-mono text-sm font-bold text-white">
                      {row.xp.toLocaleString('pt-BR')} XP
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Barra fixa de resumo da posição do aluno */}
      {selfEntry && (
        <div
          role="status"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#8257E5]/40 bg-gradient-to-r from-[#8257E5]/15 via-[#0D111C]/90 to-[#04D361]/10 backdrop-blur-md px-5 py-4"
        >
          <div className="flex items-center gap-3.5">
            <AvatarVisual entry={selfEntry} sizeClass="h-11 w-11 text-sm" />
            <div>
              <strong className="block text-[15px] font-semibold text-white">
                Sua posição: #{selfEntry.pos} em {courseFilter} · Faixa {selfBand.label}
              </strong>
              <span className="text-sm text-zinc-300">
                {entryAboveSelf
                  ? `Faltam ${xpGapToNext.toLocaleString('pt-BR')} XP para ultrapassar ${entryAboveSelf.name} (#${entryAboveSelf.pos}).`
                  : `Você lidera o recorte ${courseFilter} com ${selfEntry.xp.toLocaleString('pt-BR')} XP!`}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('desafios')}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#8257E5]/50 bg-[#8257E5]/20 hover:bg-[#8257E5]/30 px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer"
          >
            <span>Subir no ranking</span>
            <ProtoIcon name="arrowRight" size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
