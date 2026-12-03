import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { CatalogCourse } from '../../../lib/catalog';
import { courseLanguage, languageLabel } from '../../../lib/catalog';
import { courseCover } from '../../../lib/course-covers';
import type { CourseProgressEntry } from '../types';
import { courseProgressStatus } from '../utils';
import { MaterialIcon } from '../../../components/MaterialIcon';

interface CourseCardProps {
  course: CatalogCourse;
  progress?: CourseProgressEntry;
}

// Central 216 (F2/F4) — card no visual do protótipo Stitch v2
// (catalogo-cursos-mobile.html): capa local (nunca lh3), selo da
// linguagem, selo "No browser", título, descrição e "Acessar curso"
// → rota real /courses/[slug]. Sem instrutor/matriculados: o
// catálogo público não entrega esses campos (B41 — nada inventado).
// O progresso só aparece com matrícula real do usuário logado.
const LANGUAGE_BADGE: Record<string, string> = {
  javascript: 'bg-yellow-400/90 text-black',
  typescript: 'bg-[#3178C6]/90 text-white',
  python: 'bg-[#3776AB]/90 text-white',
  java: 'bg-[#F89820]/90 text-black',
  node: 'bg-[#3C873A]/90 text-white',
  nodejs: 'bg-[#3C873A]/90 text-white',
  portugol: 'bg-[#8257E5]/90 text-white',
};

export function CourseCard({ course, progress }: CourseCardProps) {
  const language = courseLanguage(course);
  const label = languageLabel(language);
  const cover = courseCover(language);
  const statusInfo = courseProgressStatus(progress);
  const statusClassName =
    statusInfo.kind === 'completed'
      ? 'text-[#04D361] font-semibold'
      : statusInfo.kind === 'in-progress'
        ? 'text-[#00E5FF] font-semibold'
        : 'text-zinc-500';

  return (
    <article className="bg-[#0D111C] border border-[#22293F] rounded-2xl overflow-hidden flex flex-col transition-colors duration-200 hover:border-[#8257E5]/60 group">
      <div className="relative h-36 w-full bg-[#090C14] overflow-hidden">
        {cover ? (
          <Image
            src={cover}
            alt={course.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D111C] via-transparent to-transparent" />
        <span
          className={`absolute top-3 left-3 px-2.5 py-1 rounded-lg font-mono text-[10px] font-bold shadow-md ${
            (language && LANGUAGE_BADGE[language.toLowerCase()]) ??
            'bg-[#161B2E] text-[#F4F4F5] border border-[#22293F]'
          }`}
        >
          {label}
        </span>
      </div>

      <div className="p-5 space-y-3 flex flex-col flex-1">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono text-[#CBD5E1] flex items-center gap-1.5 bg-[#161B2E] px-2 py-0.5 rounded border border-[#22293F]">
            <MaterialIcon name="terminal" className="text-[13px] text-[#94A3B8]" />
            No browser • Sandbox
          </span>
          {progress ? (
            <span className={`text-[11px] font-mono ${statusClassName}`}>
              {statusInfo.label}
            </span>
          ) : null}
        </div>

        <div>
          <h3 className="font-brand font-semibold text-base text-[#F4F4F5] group-hover:text-[#C4B5FD] transition-colors">
            {course.title}
          </h3>
          {course.description ? (
            <p className="text-xs text-[#94A3B8] leading-relaxed mt-1 line-clamp-2">
              {course.description}
            </p>
          ) : null}
        </div>

        {progress ? (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[#94A3B8]">
              <span>Progresso no curso</span>
              <span>{progress.progressPercent}%</span>
            </div>
            <div
              role="progressbar"
              aria-label={`Progresso em ${course.title}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.min(100, Math.max(0, progress.progressPercent))}
              className="h-2 overflow-hidden rounded-full bg-[#090C14]"
            >
              <div className="h-full rounded-full bg-[#8257E5]" style={{ width: `${Math.min(100, Math.max(0, progress.progressPercent))}%` }} />
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-between pt-2 mt-auto border-t border-[#22293F]">
          <span className="text-[11px] font-mono text-[#94A3B8]">
            {course.activityCount}{' '}
            {course.activityCount === 1 ? 'atividade' : 'atividades'}
          </span>
          <Link
            href={`/courses/${course.slug}`}
            className="bg-[#161B2E] group-hover:bg-[#8257E5] text-[#F4F4F5] group-hover:text-white text-xs font-mono font-semibold px-3.5 py-2 rounded-xl border border-[#22293F] group-hover:border-[#8257E5] transition-colors duration-200 inline-flex items-center gap-1.5 active:scale-95"
          >
            <span>Acessar curso</span>
            <span>→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
