import React from 'react';
import Link from 'next/link';
import type { CourseProgressEntry } from '../types';
import { courseProgressStatus } from '../utils';
import { CourseGlyph } from './CourseGlyph';

interface ActiveMissionBannerProps {
  progress: CourseProgressEntry;
}

// B41 (Sprint 14) — o banner era uma "trilha ativa" fixa no código
// (curso, próximo desafio e 68% fabricados para qualquer visitante).
// Agora ele só é renderizado quando GET /users/me/progress devolve
// uma matrícula real em andamento, e todos os números vêm dela.
export function ActiveMissionBanner({ progress }: ActiveMissionBannerProps) {
  // Q2 (Sprint 15) — mesma regra de rótulo do CourseCard
  // (courseProgressStatus): um curso em 0% é "Não iniciado" também
  // aqui — o selo não o chama de trilha ativa nem o CTA de
  // "Continuar". Os números exibidos são os mesmos de sempre.
  const status = courseProgressStatus(progress);
  const notStarted = status.kind === 'not-started';
  return (
    <div className="bg-[#0D111C] border border-[#22293F] rounded-2xl p-6 sm:p-7 my-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-[#161B2E] border border-[#22293F] flex items-center justify-center p-2 flex-shrink-0">
          <CourseGlyph className="w-8 h-8" />
        </div>
        <div>
          <span className="inline-block text-[10px] font-mono font-semibold uppercase bg-[#8257E5]/15 text-[#C4B5FD] border border-[#8257E5]/35 px-2 py-0.5 rounded-full mb-1">
            {notStarted ? 'Não iniciado' : 'Sua Trilha Ativa'}
          </span>
          <h2 className="text-lg font-semibold text-[#F4F4F5] tracking-tight font-heading">
            {progress.courseTitle}
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            {progress.completedActivities} de {progress.totalActivities} atividades
            concluídas
          </p>
        </div>
      </div>

      <div className="min-w-[240px] flex flex-col gap-1.5">
        <div className="flex justify-between items-center text-xs font-mono">
          <span className="text-[#94A3B8]">Progresso Geral</span>
          <span className="text-[#04D361] font-semibold tabular-nums">{progress.progressPercent}% Concluído</span>
        </div>
        <div className="w-full h-2 bg-[#090C14] border border-[#22293F] rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              progress.progressPercent >= 100 ? 'bg-[#04D361]' : 'bg-[#8257E5]'
            }`}
            style={{ width: `${progress.progressPercent}%` }}
          />
        </div>
        <div className="flex justify-end items-center mt-1">
          <Link
            href={`/courses/${progress.slug}`}
            className="bg-[#8257E5] hover:brightness-110 text-white font-semibold text-xs px-4 py-2 rounded-xl transition-all duration-200 inline-flex items-center gap-1.5 active:scale-95 cursor-pointer"
          >
            <span>{notStarted ? 'Começar' : 'Continuar'}</span>
            <span>→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
