'use client';

import Image from 'next/image';
import { useState, type CSSProperties } from 'react';
import styles from '../../ecosystem.module.css';
import { ProtoIcon } from '../shared/ProtoIcon';
import type { ScreenComponentProps } from '../shared/ScreenProps';

interface LeaderboardEntry {
  name: string;
  initials: string;
  avatarBg: string;
  avatarSrc?: string;
  track: string;
  xp: number;
  streak: number;
  delta: number;
  zone: string;
  badgeImg: string;
  badgeAlt: string;
  isFriend: boolean;
  isSelf?: boolean;
  pos: number;
}

const LEAGUES = [
  { id: 'bronze', label: 'Bronze', img: '/badges/bronze.svg', active: false },
  { id: 'silver', label: 'Prata · Atual', img: '/badges/silver.svg', active: true },
  { id: 'gold', label: 'Ouro', img: '/badges/gold.svg', active: false },
  { id: 'platinum', label: 'Platina', img: '/badges/platinum.svg', active: false },
  { id: 'diamond', label: 'Diamante', img: '/badges/diamond.svg', active: false },
];

function CrownIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3 18h18v2H3v-2zm0-2l2-9 4.5 4L12 5l2.5 6L19 7l2 9H3z" />
    </svg>
  );
}

function AvatarVisual({
  entry,
  imgClass,
  fallbackClass,
}: {
  entry: LeaderboardEntry;
  imgClass: string;
  fallbackClass: string;
}) {
  if (entry.avatarSrc) {
    return (
      <Image
        src={entry.avatarSrc}
        alt={`Avatar de ${entry.name}`}
        width={80}
        height={80}
        unoptimized
        className={imgClass}
      />
    );
  }
  return (
    <span className={fallbackClass} style={{ background: entry.avatarBg }} aria-hidden="true">
      {entry.initials}
    </span>
  );
}

export function LeaderboardScreen({ sharedState, onNavigate }: ScreenComponentProps) {
  const [leagueFilter, setLeagueFilter] = useState<'Todos' | 'Top 5' | 'Amigos'>('Todos');

  const rawEntries: Omit<LeaderboardEntry, 'pos'>[] = [
    {
      name: 'Marina S.',
      initials: 'MS',
      avatarBg: 'linear-gradient(135deg, #f59e0b, #b45309)',
      track: 'Full-Stack JS',
      xp: 1960,
      streak: 14,
      delta: 1,
      zone: 'Líder da semana',
      badgeImg: '/badges/achievement-perfect-score.svg',
      badgeAlt: 'Selo pontuação máxima',
      isFriend: true,
    },
    {
      name: 'João L.',
      initials: 'JL',
      avatarBg: 'linear-gradient(135deg, #64748b, #334155)',
      track: 'APIs & PostgreSQL',
      xp: 1910,
      streak: 9,
      delta: -1,
      zone: 'Zona de promoção',
      badgeImg: '/badges/achievement-socratic.svg',
      badgeAlt: 'Selo raciocínio socrático',
      isFriend: false,
    },
    {
      name: 'Alexandre (você)',
      initials: 'AL',
      avatarBg: 'linear-gradient(135deg, #8257e5, #4c1d95)',
      avatarSrc: '/images/student-avatar.jpg',
      track: 'Fundamentos JS',
      xp: sharedState.xpEarned,
      streak: 6,
      delta: 2,
      zone: 'Zona de promoção',
      badgeImg: '/badges/achievement-streak.svg',
      badgeAlt: 'Selo sequência ativa',
      isFriend: true,
      isSelf: true,
    },
    {
      name: 'Camila R.',
      initials: 'CR',
      avatarBg: 'linear-gradient(135deg, #0ea5e9, #0369a1)',
      track: 'Python & Dados',
      xp: 1760,
      streak: 8,
      delta: 0,
      zone: 'Zona de promoção',
      badgeImg: '/badges/achievement-first-step.svg',
      badgeAlt: 'Selo primeiro passo',
      isFriend: false,
    },
    {
      name: 'Rafael M.',
      initials: 'RM',
      avatarBg: 'linear-gradient(135deg, #10b981, #047857)',
      track: 'Backend Node',
      xp: 1690,
      streak: 5,
      delta: 1,
      zone: 'Limite de corte',
      badgeImg: '/badges/achievement-streak.svg',
      badgeAlt: 'Selo sequência ativa',
      isFriend: true,
    },
    {
      name: 'Beatriz K.',
      initials: 'BK',
      avatarBg: 'linear-gradient(135deg, #ec4899, #9d174d)',
      track: 'Algoritmos',
      xp: 1540,
      streak: 4,
      delta: -2,
      zone: 'Mantém Liga Prata',
      badgeImg: '/badges/achievement-first-step.svg',
      badgeAlt: 'Selo primeiro passo',
      isFriend: false,
    },
  ];

  const baseEntries: LeaderboardEntry[] = rawEntries
    .sort((a, b) => b.xp - a.xp)
    .map((row, idx) => ({ ...row, pos: idx + 1 }));

  const maxXp = baseEntries[0]?.xp ?? 2000;
  const selfEntry = baseEntries.find((e) => e.isSelf);
  const entryAboveSelf = selfEntry && selfEntry.pos > 1 ? baseEntries[selfEntry.pos - 2] : null;
  const xpGapToNext = entryAboveSelf && selfEntry ? Math.max(10, entryAboveSelf.xp - selfEntry.xp + 10) : 0;

  const entries = baseEntries.filter((row) => {
    if (leagueFilter === 'Top 5') return row.pos <= 5;
    if (leagueFilter === 'Amigos') return row.isFriend;
    return true;
  });

  const showPodium = leagueFilter === 'Todos' || leagueFilter === 'Top 5';
  const top3 = showPodium ? entries.slice(0, 3) : [];
  const podiumOrdered =
    top3.length === 3
      ? [
          { entry: top3[1], toneClass: styles.podiumSilver, order: 0 },
          { entry: top3[0], toneClass: styles.podiumGold, order: 2 },
          { entry: top3[2], toneClass: styles.podiumBronze, order: 1 },
        ]
      : [];
  const listEntries = showPodium && top3.length === 3 ? entries.slice(3) : entries;

  return (
    <div className={styles.stack}>
      <section className={styles.leaderboardHero}>
        <div className={styles.leaderboardHeroTop}>
          <div className={styles.leaderboardLeagueBadgeWrap}>
            <div className={styles.leaderboardEmblemFloat}>
              <Image src="/badges/silver.svg" alt="Emblema Liga Prata" width={40} height={40} unoptimized />
            </div>
            <div className={styles.stackSm} style={{ gap: 4 }}>
              <div className={styles.rowWrap}>
                <span className={styles.kicker}>Arena semanal · Temporada 04</span>
                <span className={styles.badgeSuccess}>
                  <ProtoIcon name="clock" size={11} /> Termina em 2d 14h
                </span>
              </div>
              <h2 className={styles.cardHeading}>Liga Prata · Top 4 sobem para Ouro</h2>
            </div>
          </div>

          <button type="button" className={styles.btnPrimary} onClick={() => onNavigate('desafios')}>
            <ProtoIcon name="sparkles" size={14} />
            <span>Praticar para ganhar XP</span>
          </button>
        </div>

        <div className={styles.leaderboardLeagueTrack} aria-label="Progressão de ligas">
          {LEAGUES.map((league) => (
            <span
              key={league.id}
              className={`${styles.leaderboardLeaguePill} ${
                league.active ? styles.leaderboardLeaguePillActive : ''
              }`}
            >
              <Image src={league.img} alt="" width={16} height={16} unoptimized />
              <span>{league.label}</span>
            </span>
          ))}
        </div>
      </section>

      <div className={styles.leaderboardFilterBar}>
        <div className={styles.chipRow} role="group" aria-label="Filtrar ranking">
          {(['Todos', 'Top 5', 'Amigos'] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={leagueFilter === f}
              className={`${styles.chip} ${leagueFilter === f ? styles.chipActive : ''}`}
              onClick={() => setLeagueFilter(f)}
            >
              <ProtoIcon name={f === 'Top 5' ? 'trophy' : f === 'Amigos' ? 'flame' : 'layers'} size={13} />
              <span>{f}</span>
            </button>
          ))}
        </div>
        <span className={styles.metaText}>Atualizado com envios validados no sandbox</span>
      </div>

      {podiumOrdered.length === 3 && (
        <section key={`podium-${leagueFilter}`} className={styles.leaderboardPodium} aria-label="Pódio dos 3 primeiros">
          {podiumOrdered.map(({ entry, toneClass, order }) => (
            <article
              key={entry.name}
              className={`${styles.podiumCard} ${toneClass}`}
              style={{ '--podium-order': order } as CSSProperties}
            >
              {entry.pos === 1 && (
                <span className={styles.podiumCrown} aria-hidden="true">
                  <CrownIcon />
                </span>
              )}

              <div className={styles.podiumAvatarWrap}>
                <AvatarVisual
                  entry={entry}
                  imgClass={styles.podiumAvatarImg}
                  fallbackClass={styles.podiumAvatarFallback}
                />
                <span className={styles.podiumRankCorner}>#{entry.pos}</span>
              </div>

              <div className={styles.stackSm} style={{ gap: 2, alignItems: 'center' }}>
                <strong style={{ fontSize: 15, color: 'var(--text)' }}>{entry.name}</strong>
                <span className={styles.metaText}>{entry.track}</span>
              </div>

              <div className={styles.rowWrap} style={{ justifyContent: 'center' }}>
                <span className={styles.badgeNeutral}>
                  <ProtoIcon name="flame" size={11} /> {entry.streak}d
                </span>
                <Image src={entry.badgeImg} alt={entry.badgeAlt} width={20} height={20} unoptimized />
              </div>

              <span className={styles.podiumXpPill}>
                <ProtoIcon name="trophy" size={12} />
                <span>{entry.xp.toLocaleString('pt-BR')} XP</span>
              </span>
            </article>
          ))}
        </section>
      )}

      <section key={`list-${leagueFilter}`} className={`${styles.surfaceCard} ${styles.stackSm}`}>
        {listEntries.map((row, idx) => {
          const xpPct = Math.max(12, Math.round((row.xp / maxXp) * 100));
          return (
            <div
              key={row.name}
              className={`${styles.leaderboardRow} ${row.isSelf ? styles.leaderboardRowSelf : ''} ${styles.staggerItem}`}
              style={{ '--stagger-index': idx } as CSSProperties}
            >
              <div className={styles.rowWrap} style={{ gap: 12 }}>
                <span className={row.pos <= 3 ? styles.badgeWarning : styles.badgeNeutral}>#{row.pos}</span>

                <span
                  className={
                    row.delta > 0
                      ? styles.leaderboardMoveUp
                      : row.delta < 0
                        ? styles.leaderboardMoveDown
                        : styles.leaderboardMoveFlat
                  }
                  aria-label={
                    row.delta > 0 ? `Subiu ${row.delta}` : row.delta < 0 ? `Caiu ${Math.abs(row.delta)}` : 'Estável'
                  }
                >
                  {row.delta > 0 ? `▲ +${row.delta}` : row.delta < 0 ? `▼ ${row.delta}` : '—'}
                </span>

                <AvatarVisual
                  entry={row}
                  imgClass={styles.leaderboardRowAvatar}
                  fallbackClass={styles.leaderboardRowAvatar}
                />

                <div className={styles.stackSm} style={{ gap: 1 }}>
                  <div className={styles.rowWrap}>
                    <strong style={{ fontSize: 14, color: 'var(--text)' }}>{row.name}</strong>
                    {row.isSelf && <span className={styles.badgePurple}>Você</span>}
                  </div>
                  <span className={styles.metaText}>{row.track}</span>
                </div>
              </div>

              <div className={styles.rowWrap} style={{ gap: 12 }}>
                <span className={styles.badgeNeutral}>
                  <ProtoIcon name="flame" size={11} /> {row.streak}d
                </span>
                <Image src={row.badgeImg} alt={row.badgeAlt} width={20} height={20} unoptimized />
                <span className={styles.badgeNeutral}>{row.zone}</span>
                <div className={styles.leaderboardXpTrack} aria-hidden="true">
                  <div className={styles.leaderboardXpFill} style={{ width: `${xpPct}%` }} />
                </div>
                <span className={styles.mono} style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text)' }}>
                  {row.xp.toLocaleString('pt-BR')} XP
                </span>
              </div>
            </div>
          );
        })}
      </section>

      {selfEntry && (
        <div className={styles.leaderboardSelfBar} role="status">
          <div className={styles.rowWrap} style={{ gap: 12 }}>
            <Image
              src="/images/student-avatar.jpg"
              alt="Seu avatar"
              width={40}
              height={40}
              unoptimized
              className={styles.leaderboardRowAvatar}
            />
            <div className={styles.stackSm} style={{ gap: 2 }}>
              <strong style={{ fontSize: 14, color: 'var(--text)' }}>
                Sua posição: #{selfEntry.pos} na Liga Prata ({selfEntry.xp.toLocaleString('pt-BR')} XP)
              </strong>
              <span className={styles.metaText}>
                {entryAboveSelf
                  ? `Faltam ${xpGapToNext} XP para ultrapassar ${entryAboveSelf.name} (#${entryAboveSelf.pos}).`
                  : 'Você está na liderança da Liga Prata nesta semana!'}
              </span>
            </div>
          </div>

          <button type="button" className={styles.btnPrimary} onClick={() => onNavigate('desafios')}>
            <span>Subir no ranking</span>
            <ProtoIcon name="arrowRight" size={13} />
          </button>
        </div>
      )}
    </div>
  );
}
