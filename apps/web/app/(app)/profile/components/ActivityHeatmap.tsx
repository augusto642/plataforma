'use client';

import React, { useState, useMemo, useRef, type KeyboardEvent } from 'react';

interface DayData {
  date: string;
  formattedDate: string;
  count: number;
  level: number;
}

interface ActivityHeatmapProps {
  onDayClick: (day: DayData) => void;
}

const HEATMAP_ROWS = 7;

export function ActivityHeatmap({ onDayClick }: ActivityHeatmapProps) {
  const [hoveredDay, setHoveredDay] = useState<{
    day: DayData;
    x: number;
    y: number;
  } | null>(null);
  const [activeIdx, setActiveIdx] = useState(363);
  const cellRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const days: DayData[] = useMemo(() => {
    const list: DayData[] = [];
    const baseDate = new Date('2026-09-08');

    for (let i = 363; i >= 0; i--) {
      const d = new Date(baseDate);
      d.setDate(d.getDate() - i);

      let level = 0;
      let count = 0;
      const isStreakPeriod = i < 48;
      const seed = Math.sin(i * 997) * 10000;
      const rand = seed - Math.floor(seed);

      if (isStreakPeriod) {
        if (rand > 0.55) {
          level = 4;
          count = Math.floor(rand * 8) + 8;
        } else if (rand > 0.25) {
          level = 3;
          count = Math.floor(rand * 5) + 4;
        } else {
          level = 2;
          count = Math.floor(rand * 3) + 2;
        }
      } else {
        if (rand > 0.85) {
          level = 4;
          count = Math.floor(rand * 8) + 8;
        } else if (rand > 0.65) {
          level = 3;
          count = Math.floor(rand * 5) + 4;
        } else if (rand > 0.45) {
          level = 2;
          count = Math.floor(rand * 3) + 2;
        } else if (rand > 0.25) {
          level = 1;
          count = 1;
        } else {
          level = 0;
          count = 0;
        }
      }

      list.push({
        date: d.toISOString().split('T')[0],
        formattedDate: d.toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        count,
        level,
      });
    }

    return list;
  }, []);

  const getCellClass = (level: number) => {
    switch (level) {
      case 1:
        return 'bg-[#0E4429]';
      case 2:
        return 'bg-[#006D32]';
      case 3:
        return 'bg-[#04D361]/75';
      case 4:
        return 'bg-[#04D361]';
      default:
        return 'bg-[#121829]';
    }
  };

  const handleCellKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    let handled = false;
    if (e.key === 'ArrowDown') {
      nextIdx = Math.min(days.length - 1, idx + 1);
      handled = true;
    } else if (e.key === 'ArrowUp') {
      nextIdx = Math.max(0, idx - 1);
      handled = true;
    } else if (e.key === 'ArrowRight') {
      nextIdx = idx + HEATMAP_ROWS < days.length ? idx + HEATMAP_ROWS : null;
      handled = true;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = idx - HEATMAP_ROWS >= 0 ? idx - HEATMAP_ROWS : null;
      handled = true;
    } else if (e.key === 'Home') {
      nextIdx = 0;
      handled = true;
    } else if (e.key === 'End') {
      nextIdx = days.length - 1;
      handled = true;
    } else if (e.key === 'Escape') {
      setHoveredDay(null);
      return;
    }
    if (!handled) return;
    e.preventDefault();
    if (nextIdx !== null) {
      setActiveIdx(nextIdx);
      cellRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section className="relative rounded-2xl border border-[#16203A] bg-[#0B1021] p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-white">
            <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#04D361" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>Atividade Contínua de Código (365 Dias)</span>
          </h3>
          <p aria-live="polite" className="mt-0.5 font-mono text-xs text-[#94A3B8]">
            {hoveredDay
              ? `${hoveredDay.day.count} contribuições em ${hoveredDay.day.formattedDate}`
              : '1.482 commits e desafios resolvidos no último ano'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-[#94A3B8]">
          <div>
            <span>Streak atual: </span>
            <strong className="text-[#FFA116]">48 dias</strong>
          </div>
          <div>
            <span>Recorde: </span>
            <strong className="text-white">120 dias</strong>
          </div>
        </div>
      </div>

      {/* HEATMAP GRID */}
      <div className="overflow-x-auto pb-2">
        <div
          className="grid w-full min-w-[680px] grid-flow-col gap-1"
          style={{ gridTemplateRows: 'repeat(7, minmax(11px, 1fr))' }}
        >
          {days.map((day, idx) => (
            <button
              key={day.date}
              ref={(el) => {
                cellRefs.current[idx] = el;
              }}
              type="button"
              tabIndex={idx === activeIdx ? 0 : -1}
              aria-label={`${day.count} contribuições em ${day.formattedDate}`}
              onClick={() => {
                setActiveIdx(idx);
                onDayClick(day);
              }}
              onKeyDown={(e) => handleCellKeyDown(e, idx)}
              onFocus={(e) => {
                setActiveIdx(idx);
                const rect = e.currentTarget.getBoundingClientRect();
                setHoveredDay({
                  day,
                  x: rect.left + rect.width / 2,
                  y: rect.top - 8,
                });
              }}
              onBlur={() => setHoveredDay(null)}
              onMouseEnter={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setHoveredDay({
                  day,
                  x: rect.left + rect.width / 2,
                  y: rect.top - 8,
                });
              }}
              onMouseLeave={() => setHoveredDay(null)}
              className={`aspect-square w-full min-w-[10px] rounded-[3px] transition-transform hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] cursor-pointer motion-reduce:hover:scale-100 motion-reduce:transition-none ${getCellClass(
                day.level,
              )}`}
            />
          ))}
        </div>
      </div>

      {/* TOOLTIP FLUTUANTE */}
      {hoveredDay && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-[#16203A] bg-[#070A12] px-3 py-1.5 font-mono text-xs text-white shadow-xl"
          style={{ left: `${hoveredDay.x}px`, top: `${hoveredDay.y}px` }}
        >
          <strong className="text-[#04D361]">{hoveredDay.day.count} contribuições</strong> em{' '}
          {hoveredDay.day.formattedDate}
        </div>
      )}

      {/* HEATMAP LEGEND */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#16203A] pt-3 font-mono text-[11px] text-[#64748B]">
        <span>Clique em qualquer célula para inspecionar as entregas do dia</span>
        <div className="flex items-center gap-1.5">
          <span>Menos</span>
          <span className="h-2.5 w-2.5 rounded-[2px] bg-[#121829]" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-[#0E4429]" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-[#006D32]" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-[#04D361]/75" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-[#04D361]" />
          <span>Mais</span>
        </div>
      </div>
    </section>
  );
}
