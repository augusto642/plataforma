'use client';

import React, { useState } from 'react';
import { BadgeItem } from '../types';

interface AchievementsTabProps {
  badges: BadgeItem[];
}

export function AchievementsTab({ badges }: AchievementsTabProps) {
  const [tierFilter, setTierFilter] = useState<'all' | 'legendary' | 'epic' | 'rare'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlocked' | 'locked'>('all');

  const filteredBadges = badges.filter((b) => {
    const matchesTier = tierFilter === 'all' || b.tier === tierFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'unlocked' && b.isUnlocked) ||
      (statusFilter === 'locked' && !b.isUnlocked);
    return matchesTier && matchesStatus;
  });

  const unlockedCount = badges.filter((b) => b.isUnlocked).length;
  const pct = badges.length > 0 ? Math.round((unlockedCount / badges.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* HEADER DA ABA DE CONQUISTAS */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2.5">
            <span className="rounded-md border border-[#FFA116]/40 bg-[#FFA116]/10 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#FFA116]">
              CONQUISTAS VERIFICADAS
            </span>
            <span className="font-mono text-xs text-[#94A3B8]">
              {unlockedCount} de {badges.length} desbloqueadas ({pct}%)
            </span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white">
            Insígnias &amp; Marcos de Engenharia
          </h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Cada badge registra um marco de consistência, superação de desafios Hard e domínio técnico.
          </p>
        </div>

        {/* FILTROS */}
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'legendary', 'epic', 'rare'] as const).map((tier) => {
            const isActive = tierFilter === tier;
            const label =
              tier === 'all'
                ? 'Todas'
                : tier === 'legendary'
                  ? 'Lendárias'
                  : tier === 'epic'
                    ? 'Épicas'
                    : 'Raras';

            return (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#8257E5] bg-[#8257E5]/20 text-white'
                    : 'border-[#16203A] bg-[#0B1021] text-[#94A3B8] hover:border-[#334155] hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}

          <div className="h-4 w-px bg-[#16203A] mx-1 hidden sm:block" />

          {(['all', 'unlocked', 'locked'] as const).map((st) => {
            const isActive = statusFilter === st;
            const label = st === 'all' ? 'Todos Status' : st === 'unlocked' ? 'Desbloqueadas' : 'Em Progresso';
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#00E5FF]/60 bg-[#00E5FF]/15 text-[#00E5FF]'
                    : 'border-[#16203A] bg-[#0B1021] text-[#94A3B8] hover:border-[#334155] hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* GRID DE BADGES */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredBadges.map((badge) => {
          const isLegendary = badge.tier === 'legendary';
          const isEpic = badge.tier === 'epic';

          const borderClass = !badge.isUnlocked
            ? 'border-[#16203A] opacity-60 grayscale'
            : isLegendary
              ? 'border-[#FFA116]/40 hover:border-[#FFA116]/70'
              : isEpic
                ? 'border-[#8257E5]/40 hover:border-[#8257E5]/70'
                : 'border-[#00E5FF]/40 hover:border-[#00E5FF]/70';

          const iconWrapClass = !badge.isUnlocked
            ? 'border-[#16203A] bg-[#070A12]'
            : isLegendary
              ? 'border-[#FFA116]/40 bg-[#FFA116]/10'
              : isEpic
                ? 'border-[#8257E5]/40 bg-[#8257E5]/15'
                : 'border-[#00E5FF]/40 bg-[#00E5FF]/10';

          const tierTextClass = !badge.isUnlocked
            ? 'text-[#64748B]'
            : isLegendary
              ? 'text-[#FFA116]'
              : isEpic
                ? 'text-[#C4B5FD]'
                : 'text-[#00E5FF]';

          return (
            <div
              key={badge.id}
              className={`flex items-center gap-4 rounded-2xl border bg-[#0B1021] p-5 transition-all ${borderClass}`}
            >
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border text-2xl ${iconWrapClass}`}
              >
                {badge.icon}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="truncate text-sm font-bold text-white">{badge.name}</h4>
                  {badge.isUnlocked && (
                    <span
                      title="Desbloqueada"
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#04D361]/15 text-[#04D361]"
                    >
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                </div>

                <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">{badge.description}</p>

                <span className={`mt-2 inline-block font-mono text-[10px] font-bold uppercase tracking-wider ${tierTextClass}`}>
                  {badge.isUnlocked
                    ? isLegendary
                      ? 'Tier Lendário'
                      : isEpic
                        ? 'Tier Épico'
                        : 'Tier Raro'
                    : `Em progresso (${badge.progressText || '0%'})`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
