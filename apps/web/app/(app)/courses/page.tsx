'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import type { CatalogCourse } from '../../lib/catalog';
import { courseLanguage, languageLabel, mapCatalogCourse } from '../../lib/catalog';
import {
  extractCoursesProgress,
  matchesCatalogSearch,
  pickActiveProgress,
  progressByCourseSlug,
} from './utils';
import { MaterialIcon } from '../../components/MaterialIcon';
import { ActiveMissionBanner } from './components/ActiveMissionBanner';
import { CourseFilters } from './components/CourseFilters';
import { CourseCard } from './components/CourseCard';
import { usePublicCatalogQuery, useMyProgressQuery } from '../../hooks/useCoursesQuery';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../../context/SidebarContext';
import { StudentSidebar } from '../../components/StudentSidebar';
import { StudentHeader } from '../../components/StudentHeader';
import { AdultEligibilityGate } from '../../components/AdultEligibilityGate';

export default function CoursesPage() {
  const [adultConfirmed, setAdultConfirmed] = useState(false);

  if (!adultConfirmed) {
    return (
      <AdultEligibilityGate
        onConfirm={() => setAdultConfirmed(true)}
        requireServerToken
      />
    );
  }

  return (
    <CoursesCatalogPage
      onReconfirmEligibility={() => setAdultConfirmed(false)}
    />
  );
}

function CoursesCatalogPage({
  onReconfirmEligibility,
}: {
  onReconfirmEligibility: () => void;
}) {
  const { user } = useAuth();
  const { isCollapsed } = useSidebar();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChip, setSelectedChip] = useState('Todos');

  const {
    data: catalogRaw,
    isLoading: catalogLoading,
    isError: catalogError,
    error: catalogQueryError,
    refetch: refetchCatalog,
  } = usePublicCatalogQuery();
  const { data: progressRaw } = useMyProgressQuery(Boolean(user));

  const allCourses = useMemo(() => {
    if (!Array.isArray(catalogRaw)) return [];
    return catalogRaw
      .map((item) => mapCatalogCourse(item))
      .filter((course): course is CatalogCourse => course !== null);
  }, [catalogRaw]);

  const progressEntries = useMemo(
    () => extractCoursesProgress(progressRaw),
    [progressRaw],
  );
  const progressMap = useMemo(
    () => progressByCourseSlug(progressEntries),
    [progressEntries],
  );
  const activeProgress = useMemo(
    () => pickActiveProgress(progressEntries),
    [progressEntries],
  );

  const chips = useMemo(() => {
    const seen = new Set<string>();
    for (const course of allCourses) {
      seen.add(languageLabel(courseLanguage(course)));
    }
    return ['Todos', ...seen];
  }, [allCourses]);

  const filteredCourses = useMemo(() => {
    return allCourses.filter((course) => {
      if (selectedChip !== 'Todos' && languageLabel(courseLanguage(course)) !== selectedChip) {
        return false;
      }
      return matchesCatalogSearch(course, searchQuery);
    });
  }, [allCourses, searchQuery, selectedChip]);

  const isLoading = catalogLoading;
  const eligibilityExpired =
    catalogQueryError instanceof Error &&
    catalogQueryError.message === 'AGE_ELIGIBILITY_REQUIRED';

  return (
    <div className="min-h-screen bg-[#070A12] text-[#F4F4F5] font-sans antialiased flex selection:bg-[#8257E5] selection:text-white">
      {/* Sidebar Lateral Oficial com Suporte a Retrair */}
      <StudentSidebar />

      {/* Área de Conteúdo à Direita com Largura Dinâmica */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ease-in-out ${
          isCollapsed ? 'md:ml-20' : 'md:ml-64'
        }`}
      >
        {/* Header Superior */}
        <StudentHeader
          title="Catálogo de Cursos"
          subtitle="Módulos & Trilhas"
        />

        {/* Conteúdo Principal */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-5 lg:px-10 py-8 space-y-8">
          {/* Header & Apresentação */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#22293F]">
            <div>
              <span className="font-mono text-[11px] text-[#C4B5FD] font-semibold uppercase tracking-wider block mb-1">
                APRENDER · CURSOS POR TECNOLOGIA
              </span>
              <h1 className="font-brand text-2xl md:text-3xl text-[#F4F4F5] font-semibold tracking-tight">
                Catálogo de cursos
              </h1>
              <p className="text-sm text-[#94A3B8] mt-2 max-w-2xl leading-relaxed">
                Explore os cursos disponíveis e encontre seu próximo passo.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/trilha/sugerida"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#161B2E] hover:border-[#8257E5]/60 border border-[#22293F] text-[#F4F4F5] text-xs font-semibold transition-colors"
              >
                <MaterialIcon name="auto_awesome" className="text-[16px] text-[#C4B5FD]" />
                <span>Ver trilha sugerida</span>
              </Link>
            </div>
          </div>

          {/* ACTIVE MISSION BANNER — se tiver curso ativo */}
          {activeProgress ? <ActiveMissionBanner progress={activeProgress} /> : null}

          {/* FILTERS & SEARCH */}
          <CourseFilters
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            chips={chips}
            selectedChip={selectedChip}
            onChipChange={setSelectedChip}
          />

          {/* COURSES GRID */}
          {isLoading ? (
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div
                  key={idx}
                  className="bg-[#0D111C] border border-[#22293F] rounded-2xl h-[280px]"
                />
              ))}
            </section>
          ) : catalogError ? (
            <div className="bg-[#0D111C] border border-[#22293F] rounded-2xl p-12 text-center my-8">
              <div className="w-12 h-12 rounded-xl bg-[#F75A68]/15 text-[#F75A68] flex items-center justify-center mx-auto mb-3">
                <MaterialIcon name="error_outline" className="text-2xl" />
              </div>
              <h3 className="text-lg font-semibold text-[#F4F4F5] font-brand mb-1">
                {eligibilityExpired
                  ? 'Confirme novamente sua elegibilidade'
                  : 'Não foi possível carregar os cursos'}
              </h3>
              <p className="text-sm text-[#94A3B8] max-w-md mx-auto mb-5 leading-relaxed">
                {eligibilityExpired
                  ? 'A confirmação expirou. Confirme novamente que tem 18 anos ou mais para acessar o catálogo.'
                  : 'A plataforma não respondeu com o catálogo agora. Verifique a conexão com a API e tente novamente.'}
              </p>
              <button
                type="button"
                onClick={() =>
                  eligibilityExpired
                    ? onReconfirmEligibility()
                    : void refetchCatalog()
                }
                className="bg-[#8257E5] hover:brightness-110 text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-all cursor-pointer"
              >
                {eligibilityExpired ? 'Confirmar novamente' : 'Tentar novamente'}
              </button>
            </div>
          ) : filteredCourses.length > 0 ? (
            <>
              <p className="text-sm text-[#94A3B8]" role="status">
                <strong className="text-[#F4F4F5]">{filteredCourses.length}</strong> de {allCourses.length} cursos
              </p>
              <section aria-label="Cursos disponíveis" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCourses.map((course) => (
                  <CourseCard
                    key={course.slug}
                    course={course}
                    progress={progressMap.get(course.slug)}
                  />
                ))}
              </section>
            </>
          ) : allCourses.length === 0 ? (
            <div className="bg-[#0D111C] border border-[#22293F] rounded-2xl p-12 text-center my-8">
              <div className="w-12 h-12 rounded-xl bg-[#161B2E] border border-[#22293F] text-[#C4B5FD] flex items-center justify-center mx-auto mb-3">
                <MaterialIcon name="inventory_2" className="text-2xl" />
              </div>
              <h3 className="text-lg font-semibold text-[#F4F4F5] font-brand mb-1">
                Nenhum curso publicado no momento
              </h3>
              <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
                O catálogo real da plataforma não retornou nenhum curso no momento.
              </p>
            </div>
          ) : (
            <div className="bg-[#0D111C] border border-[#22293F] rounded-2xl p-12 text-center my-8">
              <div className="w-12 h-12 rounded-xl bg-[#161B2E] border border-[#FFA116]/30 text-[#FFA116] flex items-center justify-center mx-auto mb-3">
                <MaterialIcon name="search_off" className="text-2xl" />
              </div>
              <h3 className="text-lg font-semibold text-[#F4F4F5] font-brand mb-1">
                Nenhum curso encontrado
              </h3>
              <p className="text-sm text-[#94A3B8] max-w-md mx-auto mb-5">
                Não encontramos nenhum curso para &quot;{searchQuery}
                {selectedChip !== 'Todos' ? `&quot; em ${selectedChip}` : '&quot;'}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedChip('Todos');
                }}
                className="bg-[#8257E5] hover:brightness-110 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all cursor-pointer"
              >
                Limpar busca
              </button>
            </div>
          )}
        </main>

        {/* Rodapé Minimalista */}
        <footer className="h-16 border-t border-[#22293F] bg-[#070A12] px-8 flex items-center justify-between text-xs font-mono text-[#94A3B8]">
          <span>© 2026 Nexus Code • Plataforma de Aprendizado Prático</span>
          <span>Aprenda programando de verdade</span>
        </footer>
      </div>
    </div>
  );
}
