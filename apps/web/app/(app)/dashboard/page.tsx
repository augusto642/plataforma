'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import './dashboard.css';
import { MaterialIcon } from '../../components/MaterialIcon';
import { DynamicTrackCard } from './components/DynamicTrackCard';
import { DailyMissions } from './components/DailyMissions';
import { LeagueCard } from './components/LeagueCard';
import { AiReviewsCard } from './components/AiReviewsCard';
import { deriveHeroEyebrow } from './utils/hero';
import PwaInstallBanner from './components/PwaInstallBanner';
import { fetchDashboardBundle } from './utils/api';
import { type DynamicTrackView } from '../../lib/dynamic-track';
import { StudentDashboardData } from './types';
import { StudentSidebar } from '../../components/StudentSidebar';
import { StudentHeader } from '../../components/StudentHeader';
import { useSidebar } from '../../context/SidebarContext';
import { useAuth } from '../../context/AuthContext';

const NexusCore3D = dynamic(
  () => import('./components/NexusCore3D').then((m) => m.NexusCore3D),
  { ssr: false },
);

interface CourseActivity {
  id: string;
  title: string;
}

interface CourseSummary {
  id: string;
  slug?: string;
  title: string;
  activities?: CourseActivity[];
}

export default function StudentDashboardPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const needsProfile = user?.role === 'student' && user.learningProfilePending === true;

  useEffect(() => {
    if (!isLoading && needsProfile) router.replace('/perfil-inicial');
  }, [isLoading, needsProfile, router]);

  if (isLoading || needsProfile) {
    return (
      <p role="status" className="min-h-screen bg-[#070A12] text-[#94A3B8] p-6 font-mono text-sm">
        Preparando seu acesso…
      </p>
    );
  }
  return <DashboardContent />;
}

function DashboardContent() {
  const { isCollapsed } = useSidebar();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [trackInvestigation, setTrackInvestigation] = useState<DynamicTrackView | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let isMounted = true;
    fetchDashboardBundle().then((bundle) => {
      if (!isMounted) return;
      if (bundle) {
        setData(bundle.data);
        setCourses(bundle.courses);
      } else {
        setLoadFailed(true);
      }
      setIsLoading(false);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleRetryLoad = () => {
    setIsLoading(true);
    setLoadFailed(false);
    fetchDashboardBundle().then((bundle) => {
      if (bundle) {
        setData(bundle.data);
        setCourses(bundle.courses);
      } else {
        setLoadFailed(true);
      }
      setIsLoading(false);
    });
  };

  if (isLoading) {
    return (
      <div className="dashboard-root min-h-screen flex flex-col items-center justify-center antialiased bg-[#070A12] text-[#F4F4F5] p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#8257E5] border-t-transparent rounded-full animate-spin" />
          <p role="status" className="text-sm font-mono text-[#94A3B8]">
            Carregando seu painel…
          </p>
        </div>
      </div>
    );
  }

  if (loadFailed || !data) {
    return (
      <div className="dashboard-root min-h-screen flex flex-col items-center justify-center antialiased bg-[#070A12] text-[#F4F4F5] p-6">
        <div className="max-w-md w-full rounded-xl border border-[#22293F] bg-[#0D111C] p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#F43F5E]/15 text-[#F43F5E] flex items-center justify-center mx-auto">
            <MaterialIcon name="error_outline" className="text-2xl" />
          </div>
          <h1 className="text-lg font-brand font-semibold text-[#F4F4F5]">
            Não foi possível carregar seu painel
          </h1>
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            A API não respondeu com seus dados. Verifique sua conexão e tente novamente.
          </p>
          <button
            type="button"
            onClick={handleRetryLoad}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#8257E5] hover:bg-[#9067EB] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  const mission = data.activeMission;
  const suggestedCourseSlug =
    trackInvestigation?.status === 'ready'
      ? trackInvestigation.startCourse?.slug ?? null
      : null;
  const primaryCourse =
    courses.find((c) => c.id === mission?.courseId) ??
    (suggestedCourseSlug
      ? courses.find((c) => c.slug === suggestedCourseSlug)
      : undefined) ??
    courses[0] ??
    null;

  // Fases: 4 primeiras atividades reais do curso primário, derivadas do progresso real
  const completed = mission?.completedLabs ?? 0;
  const phases = (primaryCourse?.activities ?? []).slice(0, 4).map((act, idx) => ({
    id: act.id,
    title: act.title,
    status: (idx < completed ? 'concluída' : idx === completed ? 'ativa' : 'bloqueada') as
      | 'concluída'
      | 'ativa'
      | 'bloqueada',
  }));

  const activePhaseIdx = phases.findIndex((p) => p.status === 'ativa');
  const heroEyebrow = deriveHeroEyebrow({
    trackTitle: mission ? mission.trackTitle : null,
    activePhaseNumber: activePhaseIdx >= 0 ? activePhaseIdx + 1 : null,
  });

  return (
    <div className="min-h-screen bg-[#070A12] text-[#CBD5E1] font-sans antialiased flex selection:bg-[#8257E5] selection:text-white overflow-x-hidden relative">
      <StudentSidebar />

      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ease-in-out ${
          isCollapsed ? 'md:ml-20' : 'md:ml-64'
        }`}
      >
        <StudentHeader title="Visão Geral" subtitle="Dashboard" />

        <main className="p-6 md:p-8 space-y-8 flex-1 max-w-[1240px] w-full mx-auto">
          <PwaInstallBanner />

          <DynamicTrackCard onLoaded={setTrackInvestigation} />

          {/* HERO — CONTINUE DE ONDE PAROU (60-30-10) */}
          <section className="rounded-xl bg-[#0D111C] border border-[#22293F] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-6 md:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-xl flex-1 min-w-0">
              <div className="flex items-center flex-wrap gap-2">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#C4B5FD]">
                  {heroEyebrow}
                </span>
                {primaryCourse && (
                  <>
                    <span className="text-[#22293F]">•</span>
                    <span className="text-xs font-mono text-[#94A3B8] truncate max-w-xs">
                      {primaryCourse.title}
                    </span>
                  </>
                )}
              </div>

              <h2 className="font-brand font-semibold text-2xl md:text-3xl text-[#F4F4F5] tracking-tight">
                {mission
                  ? mission.title
                  : trackInvestigation?.status === 'ready' && trackInvestigation.trackName
                    ? `Trilha recomendada: ${trackInvestigation.trackName}`
                    : 'Comece sua jornada'}
              </h2>

              {mission ? (
                <>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    {mission.description ??
                      'Avance resolvendo desafios no sandbox isolado e valide seus testes.'}
                  </p>
                  <div className="space-y-1.5 pt-1 max-w-md">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-[#94A3B8]">Progresso dos laboratórios</span>
                      <span className="text-[#F4F4F5] font-semibold tabular-nums">
                        {mission.completedLabs} / {mission.totalLabs}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#090C14] border border-[#22293F] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#8257E5] transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(0, mission.progressPercent))}%` }}
                      />
                    </div>
                  </div>
                  {mission.gitCloneUrl && (
                    <div className="rounded-lg bg-[#090C14] border border-[#22293F] px-3 py-2 text-xs font-mono text-[#CBD5E1] truncate max-w-md">
                      {mission.gitCloneUrl}
                    </div>
                  )}
                </>
              ) : trackInvestigation?.status === 'ready' && trackInvestigation.startCourse ? (
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Seu ponto de partida sugerido é{' '}
                  <strong className="text-[#F4F4F5]">{trackInvestigation.startCourse.title}</strong>.
                </p>
              ) : (
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Você ainda não iniciou uma trilha. Gere uma recomendação personalizada ou explore o catálogo de cursos.
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5 w-full md:w-auto shrink-0">
              <div className="hidden lg:block shrink-0">
                <NexusCore3D level={data?.user?.level ?? 1} streakDays={data?.user?.streakDays ?? 0} />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                {mission ? (
                  <Link
                    href="/ide"
                    aria-label={`Continuar atividade em ${mission.title}`}
                    className="h-[42px] px-5 rounded-lg bg-[#8257E5] hover:bg-[#9067EB] border border-[#9E7BEA] text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.985]"
                  >
                    <span>Continuar</span>
                    <MaterialIcon name="arrow_forward" className="text-[16px]" />
                  </Link>
                ) : (
                  <>
                    <Link
                      href={
                        trackInvestigation?.status === 'ready' && trackInvestigation.startCourse
                          ? `/courses/${trackInvestigation.startCourse.slug}`
                          : '/trilha/sugerida'
                      }
                      className="h-[42px] px-5 rounded-lg bg-[#8257E5] hover:bg-[#9067EB] border border-[#9E7BEA] text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.985]"
                    >
                      <span>
                        {trackInvestigation?.status === 'ready'
                          ? 'Continuar'
                          : 'Gerar Trilha com IA'}
                      </span>
                      <MaterialIcon name="arrow_forward" className="text-[16px]" />
                    </Link>
                    <Link
                      href="/courses"
                      className="h-[42px] px-4 rounded-lg bg-[#161B2E] hover:bg-[#1E2540] border border-[#22293F] text-[#CBD5E1] hover:text-white text-sm font-medium transition-colors flex items-center justify-center whitespace-nowrap"
                    >
                      Explorar Catálogo
                    </Link>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* GRID PRINCIPAL (8 ESQUERDA / 4 DIREITA) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* COLUNA ESQUERDA */}
            <div className="lg:col-span-8 space-y-6">
              {/* MINHA TRILHA — 4 FASES */}
              <section className="rounded-xl bg-[#0D111C] border border-[#22293F] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-6 space-y-5">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#22293F]">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#C4B5FD] font-semibold block mb-1">
                      Minha Trilha
                    </span>
                    <h3 className="font-brand font-semibold text-lg text-[#F4F4F5]">
                      {primaryCourse ? primaryCourse.title : 'Nenhum curso ativo no momento'}
                    </h3>
                  </div>

                  {primaryCourse?.slug && (
                    <Link
                      href={`/courses/${primaryCourse.slug}`}
                      className="px-3.5 py-2 rounded-lg bg-[#161B2E] hover:bg-[#1E2540] border border-[#22293F] text-xs font-mono text-[#CBD5E1] hover:text-white transition-colors shrink-0"
                    >
                      Abrir curso →
                    </Link>
                  )}
                </div>

                {phases.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {phases.map((phase, idx) => {
                      if (phase.status === 'concluída') {
                        return (
                          <div
                            key={phase.id}
                            className="p-3.5 rounded-lg bg-[#090C14] border border-[#22293F] flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-[#04D361]/10 border border-[#04D361]/30 text-[#04D361] flex items-center justify-center font-mono text-xs shrink-0">
                                ✓
                              </div>
                              <div className="min-w-0">
                                <span className="text-[11px] font-mono text-[#04D361] block">
                                  Fase 0{idx + 1}
                                </span>
                                <h4 className="text-sm font-medium text-[#F4F4F5] truncate">
                                  {phase.title}
                                </h4>
                              </div>
                            </div>
                            <span className="text-[11px] font-mono text-[#04D361] shrink-0">
                              Concluída
                            </span>
                          </div>
                        );
                      }

                      if (phase.status === 'ativa') {
                        return (
                          <div
                            key={phase.id}
                            className="p-3.5 rounded-lg bg-[#8257E5]/10 border border-[#8257E5]/40 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-[#8257E5] text-white flex items-center justify-center font-mono text-xs font-semibold shrink-0">
                                0{idx + 1}
                              </div>
                              <div className="min-w-0">
                                <span className="text-[11px] font-mono text-[#C4B5FD] block">
                                  Em andamento
                                </span>
                                <h4 className="text-sm font-semibold text-[#F4F4F5] truncate">
                                  {phase.title}
                                </h4>
                              </div>
                            </div>
                            <Link
                              href={!mission && primaryCourse?.slug ? `/courses/${primaryCourse.slug}` : '/ide'}
                              className="px-3 py-1.5 rounded-lg bg-[#8257E5] hover:bg-[#9067EB] text-white font-semibold text-xs shrink-0 transition-colors"
                            >
                              Continuar
                            </Link>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={phase.id}
                          className="p-3.5 rounded-lg bg-[#090C14] border border-[#22293F] flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-[#161B2E] border border-[#22293F] text-[#94A3B8] flex items-center justify-center font-mono text-xs shrink-0">
                              0{idx + 1}
                            </div>
                            <div className="min-w-0">
                              <span className="text-[11px] font-mono text-[#94A3B8] block">
                                Próxima fase
                              </span>
                              <h4 className="text-sm font-medium text-[#CBD5E1] truncate">
                                {phase.title}
                              </h4>
                            </div>
                          </div>
                          <span className="text-[11px] font-mono text-[#94A3B8] shrink-0">
                            Bloqueada
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    {primaryCourse
                      ? 'Este curso ainda não tem fases listadas.'
                      : 'Nenhuma trilha ativa no momento — comece pela trilha sugerida acima ou explore o catálogo.'}
                  </p>
                )}
              </section>

              {/* TORRE DE DESAFIOS MINIMALISTA (STITCH + TORRE-STITCH.JPG) */}
              <section className="rounded-xl bg-[#0D111C] border border-[#22293F] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] overflow-hidden grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-7 p-6 flex items-center gap-4 border-b md:border-b-0 md:border-r border-[#22293F]">
                  <div className="w-[72px] h-[72px] rounded-xl border border-[#22293F] bg-[#070A12] overflow-hidden shrink-0">
                    <Image
                      src="/images/torre-stitch.jpg"
                      alt="Torre de Desafios Nexus Code"
                      width={72}
                      height={72}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#C4B5FD] font-semibold block">
                      Modo Desafio · Dado Diário
                    </span>
                    <h3 className="font-brand font-semibold text-lg text-[#F4F4F5]">
                      Torre de Desafios
                    </h3>
                    <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                      Role o dado diário, supere desafios no sandbox isolado e enfrente o guardião do andar.
                    </p>
                  </div>
                </div>

                <div className="md:col-span-5 p-6 bg-[#090C14] flex flex-col justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-mono text-[#94A3B8] block mb-1">
                      Divisões: Iniciante · Júnior · Pleno
                    </span>
                    <strong className="text-sm text-[#F4F4F5] font-medium">
                      Continue sua subida na Torre
                    </strong>
                  </div>
                  <Link
                    href="/torre"
                    aria-label="Continuar na Torre de Desafios"
                    className="h-[40px] px-5 rounded-lg bg-[#8257E5] hover:bg-[#9067EB] border border-[#9E7BEA] text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 w-full sm:w-fit active:scale-[0.985]"
                  >
                    <span>Continuar</span>
                    <MaterialIcon name="arrow_forward" className="text-[16px]" />
                  </Link>
                </div>
              </section>

              {/* REVISÕES IA & SIMULADOR DE ENTREVISTA */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <AiReviewsCard />

                <div className="rounded-xl bg-[#0D111C] border border-[#22293F] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-brand font-semibold text-sm text-[#F4F4F5]">
                        Simulador de Entrevista
                      </h4>
                      <span className="text-[11px] font-mono text-[#94A3B8] bg-[#161B2E] px-2.5 py-0.5 rounded-full border border-[#22293F]">
                        Voz &amp; IDE
                      </span>
                    </div>

                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      Treine live coding sob pressão e responda perguntas técnicas com avaliação em tempo real.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="p-3 rounded-lg bg-[#090C14] border border-[#22293F] text-xs font-mono text-[#94A3B8] flex items-center justify-between">
                      <span>Preparação técnica</span>
                      <span className="text-[#04D361]">Disponível</span>
                    </div>

                    <Link
                      href="/entrevista"
                      className="w-full h-[38px] rounded-lg bg-[#161B2E] hover:bg-[#1E2540] border border-[#22293F] text-[#F4F4F5] font-medium text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Nova simulação</span>
                      <span>→</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* COLUNA DIREITA */}
            <aside className="lg:col-span-4 space-y-6">
              {/* TUTORA LUMI */}
              <div className="rounded-xl bg-[#0D111C] border border-[#22293F] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-5 space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="relative shrink-0">
                    <Image
                      src="/images/stitch/tutor-cat.png"
                      alt="Tutora Lumi"
                      width={44}
                      height={44}
                      className="w-11 h-11 rounded-xl object-cover border border-[#22293F]"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#04D361] border-2 border-[#0D111C]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-brand font-semibold text-[#F4F4F5] text-sm">Tutora Lumi</h4>
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#04D361]/10 text-[#04D361] font-mono border border-[#04D361]/30">
                        Socrática
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-[#94A3B8]">
                      Pistas sem entregar a resposta
                    </p>
                  </div>
                </div>

                {data.socraticAi?.tip ? (
                  <div className="p-3 rounded-lg bg-[#090C14] border border-[#22293F] text-xs font-mono text-[#CBD5E1] leading-relaxed">
                    &ldquo;{data.socraticAi.tip}&rdquo;
                  </div>
                ) : (
                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    Trave em qualquer exercício no editor e peça pistas graduais baseadas nos seus testes.
                  </p>
                )}

                <Link
                  href="/ide"
                  className="w-full h-[40px] rounded-lg bg-[#8257E5] hover:bg-[#9067EB] border border-[#9E7BEA] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Abrir mentor no sandbox</span>
                  <MaterialIcon name="terminal" className="text-[15px]" />
                </Link>
              </div>

              <LeagueCard />

              <DailyMissions />

              {data.leaderboard.length > 0 && (
                <div className="rounded-xl bg-[#0D111C] border border-[#22293F] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-5 space-y-3">
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#22293F]">
                    <h4 className="font-brand font-semibold text-[#F4F4F5] text-sm">
                      Ranking do curso
                    </h4>
                    <span className="text-[11px] font-mono text-[#94A3B8] truncate max-w-[140px]">
                      {primaryCourse ? primaryCourse.title : 'Geral'}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs font-mono">
                    {data.leaderboard.slice(0, 5).map((entry) => (
                      <div
                        key={entry.rank}
                        className={`flex items-center justify-between px-2.5 py-2 rounded-lg border ${
                          entry.isCurrentUser
                            ? 'bg-[#8257E5]/10 border-[#8257E5]/35 text-[#F4F4F5]'
                            : 'bg-[#090C14] border-[#22293F] text-[#94A3B8]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`font-semibold w-5 shrink-0 tabular-nums ${
                              entry.rank === 1
                                ? 'text-[#FFA116]'
                                : entry.isCurrentUser
                                  ? 'text-[#C4B5FD]'
                                  : 'text-[#94A3B8]'
                            }`}
                          >
                            #{entry.rank}
                          </span>
                          <div className="w-6 h-6 rounded-full bg-[#161B2E] border border-[#22293F] flex items-center justify-center text-[10px] font-bold text-[#F4F4F5] shrink-0">
                            {entry.initials}
                          </div>
                          <span className="truncate font-medium text-[#F4F4F5]">
                            {entry.name}
                            {entry.isCurrentUser ? ' (Você)' : ''}
                          </span>
                        </div>
                        <span
                          className={`font-semibold shrink-0 tabular-nums ${
                            entry.rank === 1
                              ? 'text-[#FFA116]'
                              : entry.isCurrentUser
                                ? 'text-[#C4B5FD]'
                                : 'text-[#94A3B8]'
                          }`}
                        >
                          {entry.xp} XP
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </main>

        <footer className="border-t border-[#22293F] py-4 bg-[#070A12] px-6 text-center text-xs font-mono text-[#94A3B8] mt-auto">
          Nexus Code © 2026 • Plataforma de Ensino com Execução Isolada e Tutoria por IA
        </footer>
      </div>
    </div>
  );
}
