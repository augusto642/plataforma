'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AdultEligibilityGate } from '../../../components/AdultEligibilityGate';
import { StudentHeader } from '../../../components/StudentHeader';
import { StudentSidebar } from '../../../components/StudentSidebar';
import { useAuth } from '../../../context/AuthContext';
import { useSidebar } from '../../../context/SidebarContext';
import { useMyProgressQuery, usePublicTracksQuery } from '../../../hooks/useCoursesQuery';
import { courseLevelLabels, parseCatalogTracks } from '../../../lib/catalogTracks';
import { parseMyProgress } from '../../trilha/progress';

const panelClass = 'rounded-2xl border border-[#22293F] bg-[#0D111C] p-6';
const buttonClass = 'inline-flex items-center rounded-xl border border-[#303750] px-4 py-2.5 text-xs font-semibold text-white hover:border-[#8257E5]';

export default function CatalogTrackPage() {
  const [confirmed, setConfirmed] = useState(false);
  if (!confirmed) return <AdultEligibilityGate requireServerToken onConfirm={() => setConfirmed(true)} />;
  return <TrackDetail onReconfirm={() => setConfirmed(false)} />;
}

function TrackDetail({ onReconfirm }: { onReconfirm: () => void }) {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { isCollapsed } = useSidebar();
  const query = usePublicTracksQuery();
  const progressQuery = useMyProgressQuery(user?.id);
  const progress = parseMyProgress(progressQuery.data);
  const tracks = parseCatalogTracks(query.data);
  const track = tracks?.find((item) => item.slug === slug);
  const expired = query.error instanceof Error && query.error.message === 'AGE_ELIGIBILITY_REQUIRED';
  const progressUnavailable = progressQuery.isError || (progressQuery.data !== undefined && !progress);

  return (
    <div className="flex min-h-screen bg-[#070A12] text-[#F4F4F5]">
      <StudentSidebar />
      <div className={`flex min-h-screen flex-1 flex-col ${isCollapsed ? 'md:ml-20' : 'md:ml-64'}`}>
        <StudentHeader title="Trilha" subtitle="Cursos em sequência" />
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-5 py-8 lg:px-10">
          <Link className={buttonClass} href="/trilhas">Voltar às trilhas</Link>
          {query.isLoading ? <p role="status" className={panelClass}>Carregando trilha...</p>
            : query.isError || !tracks ? (
              <div role="alert" className={panelClass}>
                <p>{expired ? 'Confirme novamente sua elegibilidade.' : 'Não foi possível carregar a trilha.'}</p>
                <button className={`${buttonClass} mt-4`} type="button" onClick={() => expired ? onReconfirm() : void query.refetch()}>{expired ? 'Confirmar novamente' : 'Tentar novamente'}</button>
              </div>
            ) : !track ? <p className={panelClass}>Trilha não encontrada ou não publicada.</p> : (
              <>
                <header className={panelClass}>
                  <p className="text-xs text-[#C4B5FD]">Trilha · {track.courses.length} cursos</p>
                  <h1 className="mt-2 font-brand text-3xl font-semibold">{track.title}</h1>
                  {track.description && <p className="mt-2 text-sm text-[#94A3B8]">{track.description}</p>}
                  <p className="mt-2 text-sm text-[#94A3B8]">A sequência por níveis é orientativa e não bloqueia o acesso aos cursos.</p>
                  <Link className={`${buttonClass} mt-4`} href={`/trilha?plano=${encodeURIComponent(track.slug)}`}>Acompanhar minha jornada nesta trilha</Link>
                </header>
                {user && progressUnavailable && <p role="status" className="text-sm text-[#FFA116]">Não foi possível carregar seu progresso. <button className="underline" type="button" onClick={() => void progressQuery.refetch()}>Tentar novamente</button></p>}
                <section aria-labelledby="track-courses">
                  <h2 id="track-courses" className="mb-4 font-brand text-xl font-semibold">Cursos da trilha</h2>
                  <ol className="space-y-4">
                    {track.courses.map((course, index) => {
                      const courseProgress = progress?.coursesProgress.find((entry) => entry.courseId === course.id);
                      return <li key={course.id} className={panelClass}>
                        <p className="text-xs text-[#C4B5FD]">Curso {index + 1} · {course.level ? courseLevelLabels[course.level] : 'Nível não classificado'}</p>
                        <h3 className="mt-2 font-semibold">{course.title}</h3>
                        {course.description && <p className="mt-2 text-sm text-[#94A3B8]">{course.description}</p>}
                        <p className="mt-2 text-sm text-[#94A3B8]">{course.activityCount} {course.activityCount === 1 ? 'atividade' : 'atividades'}</p>
                        {courseProgress && courseProgress.totalActivities > 0 && <p className="mt-2 text-sm">Progresso no curso: {courseProgress.progressPercent}%</p>}
                        <Link className={`${buttonClass} mt-4`} href={`/courses/${encodeURIComponent(course.slug)}`}>Acessar curso</Link>
                      </li>;
                    })}
                  </ol>
                </section>
              </>
            )}
        </main>
      </div>
    </div>
  );
}
