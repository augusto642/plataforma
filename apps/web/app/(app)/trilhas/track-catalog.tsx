'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { StudentHeader } from '../../components/StudentHeader';
import { StudentSidebar } from '../../components/StudentSidebar';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../../context/SidebarContext';
import { useMyProgressQuery, usePublicCatalogQuery, usePublicTracksQuery } from '../../hooks/useCoursesQuery';
import { parseCatalogTracks } from '../../lib/catalogTracks';
import { courseLanguage, languageLabel, mapCatalogCourse, type CatalogCourse } from '../../lib/catalog';
import { CourseCard } from '../courses/components/CourseCard';
import { CourseFilters } from '../courses/components/CourseFilters';
import { matchesCatalogSearch, progressByCourseSlug } from '../courses/utils';
import { parseMyProgress } from '../trilha/progress';

const buttonClass = 'inline-flex items-center justify-center rounded-xl border border-[#303750] bg-[#161B2E] px-4 py-2.5 text-xs font-semibold text-white hover:border-[#8257E5]';
const panelClass = 'rounded-2xl border border-[#22293F] bg-[#0D111C] p-6';

export function TrackCatalog({ onReconfirmEligibility }: { onReconfirmEligibility: () => void }) {
  const { user } = useAuth();
  const { isCollapsed } = useSidebar();
  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState('Todos');
  const catalog = usePublicCatalogQuery();
  const trackQuery = usePublicTracksQuery();
  const tracks = parseCatalogTracks(trackQuery.data);
  const progress = useMyProgressQuery(user?.id);
  const courses = useMemo(
    () => Array.isArray(catalog.data)
      ? catalog.data.map(mapCatalogCourse).filter((course): course is CatalogCourse => course !== null && Boolean(course.slug.trim()) && Boolean(course.title.trim()))
      : [],
    [catalog.data],
  );
  const invalidCatalog = !catalog.isLoading
    && (!Array.isArray(catalog.data) || courses.length !== catalog.data.length);
  const chips = useMemo(
    () => ['Todos', ...new Set(courses.map((course) => languageLabel(courseLanguage(course))))],
    [courses],
  );
  const filtered = courses.filter((course) =>
    (language === 'Todos' || languageLabel(courseLanguage(course)) === language)
    && matchesCatalogSearch(course, search),
  );
  const parsedProgress = parseMyProgress(progress.data);
  const progressUnavailable = progress.isError || (progress.data !== undefined && !parsedProgress);
  const progressMap = progressByCourseSlug(parsedProgress?.coursesProgress ?? []);
  const eligibilityExpired = [catalog.error, trackQuery.error].some((error) => error instanceof Error && error.message === 'AGE_ELIGIBILITY_REQUIRED');

  return (
    <div className="flex min-h-screen bg-[#070A12] font-sans text-[#F4F4F5] antialiased">
      <StudentSidebar />
      <div className={`flex min-h-screen flex-1 flex-col transition-all duration-300 ${isCollapsed ? 'md:ml-20' : 'md:ml-64'}`}>
        <StudentHeader title="Explorar trilhas" subtitle="Sua jornada de aprendizado" />
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-5 py-8 lg:px-10">
          <header className="flex flex-col justify-between gap-5 border-b border-[#22293F] pb-6 md:flex-row md:items-end">
            <div>
              <p className="mb-1 font-mono text-xs font-semibold uppercase tracking-wider text-[#C4B5FD]">Aprender · Jornada</p>
              <h1 className="font-brand text-3xl font-semibold">Explore sua jornada</h1>
              <p className="mt-2 max-w-2xl text-sm text-[#94A3B8]">Encontre cursos para praticar e consulte sua sugestão personalizada.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link className={buttonClass} href="/trilha">Minha jornada</Link>
              <Link className={buttonClass} href="/trilha/sugerida">Ver trilha sugerida</Link>
              <Link className={buttonClass} href="/diagnostico-nivel">Descobrir meu nível</Link>
            </div>
          </header>

          <section className={panelClass} aria-labelledby="trilhas-status">
            <h2 id="trilhas-status" className="font-brand text-lg font-semibold">Catálogo de trilhas</h2>
            {trackQuery.isLoading ? <p role="status" className="mt-2 text-sm text-[#94A3B8]">Carregando trilhas...</p>
              : trackQuery.isError || !tracks ? (
                <div role="alert" className="mt-2 text-sm">
                  <p>{eligibilityExpired ? 'Confirme novamente sua elegibilidade para acessar as trilhas.' : 'Não foi possível carregar as trilhas.'}</p>
                  <button type="button" className={`${buttonClass} mt-3`} onClick={() => eligibilityExpired ? onReconfirmEligibility() : void trackQuery.refetch()}>
                    {eligibilityExpired ? 'Confirmar novamente' : 'Tentar novamente'}
                  </button>
                </div>
              ) : tracks.length === 0 ? <p className="mt-2 text-sm text-[#94A3B8]">Nenhuma trilha publicada no momento.</p>
                : <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {tracks.map((track) => (
                    <article key={track.id} className="rounded-xl border border-[#303750] p-4">
                      <h3 className="font-semibold">{track.title}</h3>
                      {track.description && <p className="mt-2 text-sm text-[#94A3B8]">{track.description}</p>}
                      <p className="mt-2 text-xs text-[#94A3B8]">{track.courses.length} cursos em sequência</p>
                      <Link className={`${buttonClass} mt-4`} href={`/trilhas/${encodeURIComponent(track.slug)}`}>Abrir trilha</Link>
                    </article>
                  ))}
                </div>}
          </section>

          <section aria-labelledby="cursos-disponiveis">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="cursos-disponiveis" className="font-brand text-xl font-semibold">Cursos disponíveis</h2>
                <p className="mt-1 text-sm text-[#94A3B8]">Cursos avulsos do catálogo da plataforma.</p>
              </div>
              <Link className={buttonClass} href="/courses">Ver catálogo de cursos</Link>
            </div>

            <CourseFilters searchQuery={search} onSearchChange={setSearch} chips={chips} selectedChip={language} onChipChange={setLanguage} />
            {user && progressUnavailable && (
              <p role="status" className="mb-4 text-sm text-[#FFA116]">
                Não foi possível carregar seu progresso nos cursos.{' '}
                <button type="button" className="underline" onClick={() => void progress.refetch()}>Tentar novamente</button>
              </p>
            )}
            {catalog.isLoading ? (
              <p role="status" className={`${panelClass} text-sm text-[#94A3B8]`}>Carregando cursos...</p>
            ) : catalog.isError || invalidCatalog ? (
              <div role="alert" className={`${panelClass} text-sm`}>
                <p>{eligibilityExpired ? 'Confirme novamente sua elegibilidade para acessar o catálogo.' : 'Não foi possível carregar os cursos.'}</p>
                <button type="button" className={`${buttonClass} mt-4`} onClick={() => eligibilityExpired ? onReconfirmEligibility() : void catalog.refetch()}>
                  {eligibilityExpired ? 'Confirmar novamente' : 'Tentar novamente'}
                </button>
              </div>
            ) : courses.length === 0 ? (
              <p className={`${panelClass} text-sm text-[#94A3B8]`}>Nenhum curso publicado no momento.</p>
            ) : filtered.length === 0 ? (
              <div className={`${panelClass} text-sm text-[#94A3B8]`}>
                <p>Nenhum curso encontrado para os filtros selecionados.</p>
                <button type="button" className={`${buttonClass} mt-4`} onClick={() => { setSearch(''); setLanguage('Todos'); }}>Limpar filtros</button>
              </div>
            ) : (
              <>
                <p role="status" className="mb-4 text-sm text-[#94A3B8]">{filtered.length} de {courses.length} cursos</p>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.map((course) => (
                    <CourseCard key={course.slug} course={course} progress={progressUnavailable ? undefined : progressMap.get(course.slug)} />
                  ))}
                </div>
              </>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
