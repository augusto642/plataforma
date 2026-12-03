'use client';

import React from 'react';
import { MaterialIcon } from '../../../../components/MaterialIcon';

interface ActivityHeatmapWidgetProps {
  streakDays?: number;
  totalSubmissions?: number;
  accuracyRate?: number;
}

export function ActivityHeatmapWidget({
  streakDays = 14,
  totalSubmissions = 286,
  accuracyRate = 92,
}: ActivityHeatmapWidgetProps) {
  // Gera grid representativo de 12 semanas x 7 dias
  const weeks = 12;
  const daysPerWeek = 7;

  // Matriz de intensidades simuladas com consistência recente alta
  const getIntensity = (w: number, d: number) => {
    if (w >= 9) return (w + d) % 4 + 1; // semanas recentes mais ativas
    if ((w * 3 + d) % 5 === 0) return 0;
    return (w + d) % 3 + 1;
  };

  const getColorClass = (intensity: number) => {
    switch (intensity) {
      case 1:
        return 'bg-primary/25 border-primary/30';
      case 2:
        return 'bg-primary/55 border-primary/65';
      case 3:
        return 'bg-primary border-primary';
      case 4:
        return 'bg-secondary border-secondary shadow-[0_0_8px_rgba(4,211,97,0.4)]';
      default:
        return 'bg-white/[0.04] border-white/[0.04]';
    }
  };

  return (
    <div className="rounded-3xl border border-border-subtle bg-dark-surface-container p-5 lg:p-6 shadow-xl space-y-4">
      {/* Header do Heatmap */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border-subtle">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <MaterialIcon name="grid_view" className="text-secondary text-base" />
            <h3 className="font-headline font-bold text-sm text-white">Consistência de Código</h3>
          </div>
          <p className="text-[11px] font-code text-dark-on-surface-variant">
            {totalSubmissions} execuções no sandbox Piston nos últimos 90 dias
          </p>
        </div>

        {/* Métricas Rápidas */}
        <div className="flex items-center gap-3 text-xs font-code">
          <div className="px-2.5 py-1 rounded-lg bg-brand-amber/10 border border-brand-amber/30 text-brand-amber font-bold flex items-center gap-1.5">
            <span>🔥</span>
            <span>{streakDays} dias seguidos</span>
          </div>
          <div className="px-2.5 py-1 rounded-lg bg-secondary/10 border border-secondary/30 text-secondary font-bold">
            {accuracyRate}% aprovação
          </div>
        </div>
      </div>

      {/* Grid de Contribuições Compacto */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-grid grid-rows-7 grid-flow-col gap-1.5 p-1">
          {Array.from({ length: weeks }).map((_, w) =>
            Array.from({ length: daysPerWeek }).map((_, d) => {
              const intensity = getIntensity(w, d);
              return (
                <div
                  key={`${w}-${d}`}
                  className={`w-3.5 h-3.5 rounded-sm border transition-all duration-150 hover:scale-125 cursor-pointer ${getColorClass(
                    intensity,
                  )}`}
                  title={`Semana ${w + 1}, Dia ${d + 1}: ${intensity > 0 ? intensity * 3 : 0} submissões`}
                />
              );
            }),
          )}
        </div>
      </div>

      {/* Legenda de Intensidade */}
      <div className="flex items-center justify-between text-[11px] font-code text-dark-on-surface-variant pt-1">
        <span>Menos ativo</span>
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-white/[0.04] border border-white/[0.04]" />
          <span className="w-2.5 h-2.5 rounded-sm bg-primary/25 border border-primary/30" />
          <span className="w-2.5 h-2.5 rounded-sm bg-primary/55 border border-primary/65" />
          <span className="w-2.5 h-2.5 rounded-sm bg-primary border border-primary" />
          <span className="w-2.5 h-2.5 rounded-sm bg-secondary border border-secondary shadow-[0_0_6px_rgba(4,211,97,0.4)]" />
        </div>
        <span>Mais ativo</span>
      </div>
    </div>
  );
}
