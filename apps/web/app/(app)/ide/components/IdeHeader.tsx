'use client';

import React from 'react';
import Link from 'next/link';
import Logo from '../../../components/Logo';

interface IdeHeaderProps {
  activityTitle?: string;
  courseTitle?: string;
  language?: string;
  onOpenHistory?: () => void;
  onOpenNewActivity?: () => void;
  isInstructor?: boolean;
}

export const IdeHeader: React.FC<IdeHeaderProps> = ({
  activityTitle,
  courseTitle,
  language = 'TypeScript',
  onOpenHistory,
  onOpenNewActivity,
  isInstructor,
}) => {
  return (
    <header className="min-h-14 px-4 py-2 bg-[#0D111C] border-b border-[#22293F] flex flex-wrap gap-3 items-center justify-between select-none">
      <div className="flex items-center gap-6">
        <Link href="/" className="hover:opacity-90 transition-opacity">
          <Logo />
        </Link>

        <div className="hidden md:flex items-center gap-2 text-xs text-[#94A3B8]">
          <Link href="/dashboard" className="hover:text-[#F4F4F5] transition-colors">
            Dashboard
          </Link>
          <span>/</span>
          <Link href="/courses" className="hover:text-[#F4F4F5] transition-colors">
            {courseTitle || 'Cursos'}
          </Link>
          <span>/</span>
          <span className="text-[#F4F4F5] font-semibold truncate max-w-[200px]">
            {activityTitle || 'Web IDE'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {onOpenHistory && (
          <button
            onClick={onOpenHistory}
            className="px-3 py-1.5 rounded-lg border border-[#22293F] bg-[#161B2E] text-xs font-semibold text-[#CBD5E1] hover:text-[#F4F4F5] hover:border-[#8257E5]/60 transition-colors flex items-center gap-2"
          >
            <span>Histórico de Envios</span>
          </button>
        )}

        {isInstructor && onOpenNewActivity && (
          <button
            onClick={onOpenNewActivity}
            className="px-3 py-1.5 rounded-lg border border-[#8257E5]/40 bg-[#8257E5]/15 text-xs font-semibold text-[#C4B5FD] hover:bg-[#8257E5]/25 transition-all"
          >
            + Nova Atividade
          </button>
        )}

        <div className="h-4 w-px bg-[#22293F]" />

        <span className="text-xs font-mono font-semibold text-[#C4B5FD] bg-[#8257E5]/15 px-2.5 py-1 rounded-md border border-[#8257E5]/35">
          {language.toUpperCase()}
        </span>
      </div>
    </header>
  );
};
