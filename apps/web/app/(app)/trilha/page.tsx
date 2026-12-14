'use client';

import React from 'react';
import Link from 'next/link';
import { StudentHeader } from '../../components/StudentHeader';
import { StudentSidebar } from '../../components/StudentSidebar';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../../context/SidebarContext';
import { useKnowledgeMapQuery, useMyProgressQuery } from '../../hooks/useCoursesQuery';
import { courseProgressStatus } from '../courses/utils';
import { parseMyProgress, summarizeCourseProgress } from './progress';
import { KnowledgeContext } from '../ide/components/KnowledgeContext';
import { PersonalizedPlan } from './PersonalizedPlan';

const panelClass = 'rounded-2xl border border-[#22293F] bg-[#0D111C] p-6';
const buttonClass = 'inline-flex items-center justify-center rounded-xl border border-[#303750] bg-[#161B2E] px-4 py-2.5 text-xs font-semibold text-white hover:border-[#8257E5]';

export default function MinhaTrilhaPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { isCollapsed } = useSidebar();
  const progressQuery = useMyProgressQuery(user?.id);
  const knowledgeMapQuery = useKnowledgeMapQuery(user?.id);
  const progress = parseMyProgress(progressQuery.data);

  return (
    <div className="flex min-h-screen bg-[#070A12] font-sans text-[#F4F4F5] antialiased">
      <StudentSidebar />
      <div className={`flex min-h-screen flex-1 flex-col transition-all duration-300 ${isCollapsed ? 'md:ml-20' : 'md:ml-64'}`}>
        <StudentHeader title="Minha jornada" subtitle="Progresso nos cursos" />
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-5 py-8 lg:px-10">
          <header className="flex flex-col justify-between gap-5 border-b border-[#22293F] pb-6 md:flex-row md:items-end">
            <div>
              <p className="mb-1 font-mono text-xs font-semibold uppercase tracking-wider text-[#C4B5FD]">Aprender · Minha jornada</p>
              <h1 className="font-brand text-3xl font-semibold">Minha jornada</h1>
              <p className="mt-2 max-w-2xl text-sm text-[#94A3B8]">Acompanhe o progresso real dos cursos em que você está matriculado.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/trilhas" className={buttonClass}>Explorar trilhas</Link>
              <Link href="/trilha/sugerida" className={buttonClass}>Trilha sugerida</Link>
            </div>
          </header>

          {authLoading || (user && progressQuery.isLoading) ? (
            <p role="status" className={`${panelClass} text-sm text-[#94A3B8]`}>Carregando seu progresso...</p>
          ) : !user ? (
            <section className={panelClass}>
              <h2 className="font-brand text-lg font-semibold">Entre para acompanhar sua jornada</h2>
              <p className="mt-2 text-sm text-[#94A3B8]">Seu progresso fica disponível após entrar na sua conta.</p>
              <Link className={`${buttonClass} mt-4`} href="/login">Entrar</Link>
            </section>
          ) : progressQuery.isError || !progress ? (
            <section role="alert" className={panelClass}>
              <h2 className="font-brand text-lg font-semibold">Não foi possível carregar seu progresso</h2>
              <p className="mt-2 text-sm text-[#94A3B8]">Verifique a conexão e tente novamente.</p>
              <button type="button" className={`${buttonClass} mt-4`} onClick={() => void progressQuery.refetch()}>Tentar novamente</button>
            </section>
          ) : (
            <ProgressContent progress={progress} knowledgeMap={knowledgeMapQuery.data} knowledgeMapError={knowledgeMapQuery.isError} onRetryKnowledgeMap={() => void knowledgeMapQuery.refetch()} />
          )}
        </main>
      </div>
    </div>
  );
}

function ProgressContent({
  progress,
  knowledgeMap,
  knowledgeMapError,
  onRetryKnowledgeMap,
}: {
  progress: NonNullable<ReturnType<typeof parseMyProgress>>;
  knowledgeMap: unknown;
  knowledgeMapError: boolean;
  onRetryKnowledgeMap: () => void;
}) {
  const summary = summarizeCourseProgress(progress.coursesProgress);
  const metrics = [
    { label: 'XP total', value: progress.xp.toLocaleString('pt-BR') },
    { label: 'Nível', value: progress.level.toLocaleString('pt-BR') },
    { label: 'Sequência', value: `${progress.streakDays} ${progress.streakDays === 1 ? 'dia' : 'dias'}` },
    { label: 'Nota média das submissões', value: !progress.totalSubmissionsCount ? 'Sem envios' : progress.averageScore === 0 ? '0% ou sem notas' : `${progress.averageScore}%` },
  ];

  return (
    <>
      <PersonalizedPlan />
      <section className={panelClass} aria-labelledby="progresso-cursos">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C4B5FD]">Seus cursos</p>
        <h2 id="progresso-cursos" className="mt-2 font-brand text-xl font-semibold">Progresso nas atividades</h2>
        <p className="mt-2 text-sm text-[#94A3B8]">Atividades concluídas nos cursos em que você está matriculado; não representa o progresso de uma trilha específica.</p>
        <div className="mt-5 flex items-center justify-between text-sm">
          <span>{summary.completed} de {summary.total} atividades</span>
          <strong>{summary.percent === null ? '—' : `${summary.percent}%`}</strong>
        </div>
        {summary.percent !== null && (
          <div role="progressbar" aria-label="Progresso nas atividades dos cursos" aria-valuemin={0} aria-valuemax={100} aria-valuenow={summary.percent} className="mt-2 h-2 overflow-hidden rounded-full bg-[#161B2E]">
            <div className="h-full rounded-full bg-[#8257E5]" style={{ width: `${summary.percent}%` }} />
          </div>
        )}
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {metrics.map((metric) => (
            <div key={metric.label} className="rounded-xl border border-[#22293F] bg-[#090C14] p-4">
              <p className="font-brand text-lg font-semibold">{metric.value}</p>
              <p className="mt-1 text-xs text-[#94A3B8]">{metric.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="meus-cursos">
        <h2 id="meus-cursos" className="mb-4 font-brand text-xl font-semibold">Meus cursos</h2>
        {progress.coursesProgress.length === 0 ? (
          <div className={panelClass}>
            <p className="text-sm text-[#94A3B8]">Você ainda não está matriculado em nenhum curso.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/courses" className={buttonClass}>Explorar cursos</Link>
              <Link href="/trilha/sugerida" className={buttonClass}>Ver trilha sugerida</Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {progress.coursesProgress.map((course) => (
              <article key={course.courseId} className={`${panelClass} flex flex-col gap-4`}>
                <div>
                  <p className="text-xs font-mono text-[#C4B5FD]">{courseProgressStatus(course).label}</p>
                  <h3 className="mt-2 font-brand text-lg font-semibold">{course.courseTitle}</h3>
                </div>
                <div>
                  <p className="mb-2 flex justify-between text-xs text-[#94A3B8]">
                    <span>{course.completedActivities} de {course.totalActivities} atividades</span><span>{course.totalActivities > 0 ? `${course.progressPercent}%` : '—'}</span>
                  </p>
                  {course.totalActivities > 0 && (
                    <div role="progressbar" aria-label={`Progresso em ${course.courseTitle}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={course.progressPercent} className="h-2 overflow-hidden rounded-full bg-[#161B2E]">
                      <div className="h-full rounded-full bg-[#8257E5]" style={{ width: `${course.progressPercent}%` }} />
                    </div>
                  )}
                </div>
                <Link href={`/courses/${encodeURIComponent(course.slug)}`} className={`${buttonClass} mt-auto`}>Acessar curso</Link>
              </article>
            ))}
          </div>
        )}
      </section>
      <KnowledgeMapSection data={knowledgeMap} error={knowledgeMapError} onRetry={onRetryKnowledgeMap} />
    </>
  );
}

function KnowledgeMapSection({ data, error, onRetry }: { data: unknown; error: boolean; onRetry: () => void }) {
  if (error) {
    return (
      <section className={panelClass} aria-labelledby="mapa-conhecimento">
        <h2 id="mapa-conhecimento" className="font-brand text-xl font-semibold">Mapa de conhecimento</h2>
        <p role="alert" className="mt-2 text-sm text-[#94A3B8]">Não foi possível carregar o mapa e as revisões.</p>
        <button type="button" className={`${buttonClass} mt-3`} onClick={onRetry}>Tentar novamente</button>
      </section>
    );
  }
  if (!data || typeof data !== 'object' || !('skills' in data) || !Array.isArray(data.skills) || !('reviews' in data)) {
    return (
      <section className={panelClass} aria-labelledby="mapa-conhecimento">
        <h2 id="mapa-conhecimento" className="font-brand text-xl font-semibold">Mapa de conhecimento</h2>
        <p role="status" className="mt-2 text-sm text-[#94A3B8]">Carregando seu mapa de conceitos...</p>
      </section>
    );
  }

  const skills = data.skills.filter((skill): skill is {
    skillTag: string; title: string; mastery: number | null; attempts: number; weakSpot: boolean;
  } => Boolean(skill && typeof skill === 'object' && 'skillTag' in skill && typeof skill.skillTag === 'string'
    && 'title' in skill && typeof skill.title === 'string'));
  const reviewsData = data.reviews as { total?: number; items?: unknown[] };
  const reviews = Array.isArray(reviewsData.items) ? reviewsData.items.filter((item): item is {
    activityId: string; activityTitle: string; courseId: string; courseTitle: string; dueAt: string; intervalDays: number;
  } => Boolean(item && typeof item === 'object' && 'activityId' in item && typeof item.activityId === 'string'
    && 'activityTitle' in item && typeof item.activityTitle === 'string' && 'courseId' in item && typeof item.courseId === 'string'
    && 'courseTitle' in item && typeof item.courseTitle === 'string' && 'dueAt' in item && typeof item.dueAt === 'string'
    && 'intervalDays' in item && typeof item.intervalDays === 'number')) : [];
  const totalReviews = typeof reviewsData.total === 'number' && Number.isSafeInteger(reviewsData.total)
    ? reviewsData.total : reviews.length;
  const weakTopics = skills.filter((skill) => skill.weakSpot === true && skill.attempts > 0).map((skill) => skill.skillTag);

  return (
    <section className={panelClass} aria-labelledby="mapa-conhecimento">
      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C4B5FD]">Aprendizagem</p>
      <h2 id="mapa-conhecimento" className="mt-2 font-brand text-xl font-semibold">Mapa de conhecimento</h2>
      <p className="mt-2 text-sm text-[#94A3B8]">Estimativas baseadas em tentativas registradas; conceitos sem evidência não recebem uma nota.</p>
      {skills.length ? (
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((skill) => {
            const percent = typeof skill.mastery === 'number' && Number.isFinite(skill.mastery)
              ? Math.round(Math.max(0, Math.min(1, skill.mastery)) * 100) : null;
            const status = percent === null ? 'Sem tentativas avaliadas' : skill.weakSpot ? 'Precisa de reforço' : percent >= 75 ? 'Consolidado' : 'Em desenvolvimento';
            return (
              <li key={skill.skillTag} className="rounded-xl border border-[#22293F] bg-[#090C14] p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold">{skill.title}</h3>
                  <span className="shrink-0 text-xs text-[#C4B5FD]">{percent === null ? '—' : `${percent}%`}</span>
                </div>
                <p className="mt-1 text-xs text-[#94A3B8]">{status} · {skill.attempts} {skill.attempts === 1 ? 'tentativa' : 'tentativas'}</p>
                {percent !== null && <div role="progressbar" aria-label={`Estimativa de domínio em ${skill.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="mt-3 h-2 overflow-hidden rounded-full bg-[#161B2E]"><div className="h-full rounded-full bg-[#8257E5]" style={{ width: `${percent}%` }} /></div>}
              </li>
            );
          })}
        </ol>
      ) : <p className="mt-4 text-sm text-[#94A3B8]">Ainda não há conceitos registrados.</p>}

      {weakTopics.length > 0 && (
        <div className="mt-6 border-t border-[#22293F] pt-5">
          <p className="mb-3 text-xs text-[#94A3B8]">Resumos aprovados relacionados aos conceitos que precisam de reforço nas suas tentativas.</p>
          <KnowledgeContext topics={weakTopics} title="Conhecimento para reforçar" />
        </div>
      )}

      <div className="mt-6 border-t border-[#22293F] pt-5">
        <h3 className="font-semibold">Revisões recomendadas</h3>
        <p className="mt-1 text-xs text-[#94A3B8]">A fila usa os intervalos de revisão já registrados para suas atividades.</p>
        {reviews.length ? (
          <ul className="mt-3 space-y-2">
            {reviews.map((review) => (
              <li key={review.activityId} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#22293F] bg-[#090C14] px-4 py-3">
                <div>
                  <p className="text-sm font-semibold">{review.activityTitle}</p>
                  <p className="text-xs text-[#94A3B8]">{review.courseTitle} · intervalo de {review.intervalDays} dias · vencida em {new Date(review.dueAt).toLocaleDateString('pt-BR')}</p>
                </div>
                <Link className={buttonClass} href={`/ide?course=${encodeURIComponent(review.courseId)}&activity=${encodeURIComponent(review.activityId)}`}>Revisar</Link>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-sm text-[#94A3B8]">{totalReviews ? `${totalReviews} revisões vencidas ainda não puderam ser exibidas.` : 'Nenhuma revisão vencida agora.'}</p>}
      </div>
    </section>
  );
}
