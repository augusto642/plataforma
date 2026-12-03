'use client';

import React from 'react';
import Link from 'next/link';
import { MaterialIcon } from '../../../../components/MaterialIcon';

interface LeagueWidgetProps {
  tier?: 'Bronze' | 'Prata' | 'Ouro' | 'Platina' | 'Diamante' | 'Mestre';
  position?: number;
  totalParticipants?: number;
  points?: number;
  promotionZoneThreshold?: number;
}

export function LeagueWidget({
  tier = 'Diamante',
  position = 3,
  totalParticipants = 30,
  points = 1420,
  promotionZoneThreshold = 5,
}: LeagueWidgetProps) {
  const isPromoting = position <= promotionZoneThreshold;

  return (
    <div className="rounded-3xl border border-border-subtle bg-dark-surface-container p-5 lg:p-6 shadow-xl space-y-4">
      {/* Header do Widget */}
      <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
        <div className="flex items-center gap-2">
          <MaterialIcon name="military_tech" className="text-tertiary text-xl" />
          <h3 className="font-headline font-bold text-sm text-white">Liga {tier}</h3>
        </div>
        <span className="text-[11px] font-code text-brand-amber bg-brand-amber/10 px-2 py-0.5 rounded-md border border-brand-amber/30 font-bold">
          Rodada Semanal
        </span>
      </div>

      {/* Caixa de Posição & Status na Rodada */}
      <div className="p-4 rounded-2xl bg-dark-surface-container-low border border-border-subtle flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center font-code font-bold text-base shadow-[0_0_15px_rgba(130,87,229,0.4)]">
            #{position}
          </div>

          <div>
            <div className="text-xs font-bold text-white">
              {position}º Lugar na Divisão
            </div>
            <div className="text-[11px] font-code flex items-center gap-1.5 mt-0.5">
              <span className={`w-1.5 h-1.5 rounded-full ${isPromoting ? 'bg-secondary' : 'bg-brand-amber'}`} />
              <span className={isPromoting ? 'text-secondary' : 'text-brand-amber'}>
                {isPromoting ? 'Zona de Promoção para Mestre' : 'Permanência Segura'}
              </span>
            </div>
          </div>
        </div>

        <div className="text-right font-code">
          <div className="text-xs font-bold text-secondary">{points} pts</div>
          <div className="text-[10px] text-dark-on-surface-variant">de {totalParticipants} devs</div>
        </div>
      </div>

      {/* Mini Leaderboard Top 3 da Rodada */}
      <div className="space-y-1.5 text-xs font-code">
        <div className="flex items-center justify-between p-2 rounded-xl bg-dark-surface border border-border-subtle text-dark-on-surface-variant">
          <div className="flex items-center gap-2">
            <span className="text-brand-amber font-bold w-4">#1</span>
            <span className="text-white">Lucas S. (Dev)</span>
          </div>
          <span className="text-white font-semibold">1.680 pts</span>
        </div>

        <div className="flex items-center justify-between p-2 rounded-xl bg-dark-surface border border-border-subtle text-dark-on-surface-variant">
          <div className="flex items-center gap-2">
            <span className="text-dark-on-surface-variant font-bold w-4">#2</span>
            <span className="text-white">Marina V.</span>
          </div>
          <span className="text-white font-semibold">1.510 pts</span>
        </div>

        <div className="flex items-center justify-between p-2 rounded-xl bg-primary/20 border border-primary/50 text-white font-bold shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-secondary font-bold w-4">#3</span>
            <span>Você</span>
          </div>
          <span className="text-secondary">{points} pts</span>
        </div>
      </div>

      {/* Rodapé com link para o Leaderboard Geral */}
      <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs font-code">
        <span className="text-dark-on-surface-variant">Termina em 2 dias (Domingo)</span>
        <Link href="/leaderboard" className="text-secondary hover:underline flex items-center gap-1 font-semibold">
          <span>Ver liga completa</span>
          <MaterialIcon name="arrow_forward" className="text-xs" />
        </Link>
      </div>
    </div>
  );
}
