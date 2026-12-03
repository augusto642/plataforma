'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import styles from './student-dashboard.module.css';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(useGSAP);
  gsap.ticker.lagSmoothing(0);
}

type ViewState = 'active' | 'first_visit';

const WEEK_DAYS = [
  { day: 'Seg', done: true },
  { day: 'Ter', done: true },
  { day: 'Qua', done: false },
  { day: 'Qui', done: true },
  { day: 'Sex', done: true },
  { day: 'Sáb', done: false },
  { day: 'Dom', done: false },
];

const INITIAL_MISSIONS = [
  { id: 'm1', title: 'Concluir 1 desafio no editor', xp: 30, done: true },
  { id: 'm2', title: 'Revisar código com a Lumi', xp: 20, done: false },
  { id: 'm3', title: 'Completar 1 rodada na Torre', xp: 40, done: false },
];

const LESSONS = [
  { id: 'l1', title: 'Variáveis e tipos básicos', status: 'done' as const },
  { id: 'l2', title: 'Operações e expressões', status: 'done' as const },
  { id: 'l3', title: 'Condições com if e else', status: 'current' as const },
  { id: 'l4', title: 'Laços de repetição com for', status: 'next' as const },
];

export default function StudentDashboard() {
  const rootRef = useRef<HTMLDivElement>(null);
  const stateTrackRef = useRef<HTMLDivElement>(null);
  const statePillRef = useRef<HTMLSpanElement>(null);
  const stateMounted = useRef(false);

  const [viewState, setViewState] = useState<ViewState>('active');
  const [missions, setMissions] = useState(INITIAL_MISSIONS);

  const completedMissions = missions.filter((m) => m.done).length;
  const bonusXp = missions.reduce((sum, m) => (m.done ? sum + m.xp : sum), 0);
  const totalXp = (viewState === 'active' ? 290 : 0) + (viewState === 'active' ? bonusXp : 0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.from('[data-enter="side"]', {
          x: -12,
          opacity: 0,
          duration: 0.36,
          clearProps: 'transform,opacity',
        })
          .from(
            '[data-enter="head"]',
            {
              y: -8,
              opacity: 0,
              duration: 0.34,
              clearProps: 'transform,opacity',
            },
            '-=0.22',
          )
          .from(
            '[data-enter="block"]',
            {
              y: 12,
              opacity: 0,
              duration: 0.38,
              stagger: 0.06,
              clearProps: 'transform,opacity',
            },
            '-=0.2',
          );
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  useGSAP(
    () => {
      const track = stateTrackRef.current;
      const pill = statePillRef.current;
      if (!track || !pill) return;
      const target = track.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!target) return;

      const vars: gsap.TweenVars = {
        x: target.offsetLeft,
        y: target.offsetTop,
        width: target.offsetWidth,
        height: target.offsetHeight,
      };

      if (!stateMounted.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.set(pill, vars);
        stateMounted.current = true;
        return;
      }

      gsap.to(pill, {
        ...vars,
        duration: 0.24,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    },
    { dependencies: [viewState], scope: stateTrackRef },
  );

  function toggleMission(id: string) {
    setMissions((prev) => prev.map((m) => (m.id === id ? { ...m, done: !m.done } : m)));
  }

  return (
    <div ref={rootRef} className={styles.shell}>
      <a className={styles.skip} href="#painel">
        Pular para o painel
      </a>

      <aside className={styles.sidebar} data-enter="side">
        <div className={styles.sidebarTop}>
          <Link href="/" className={styles.logoWrap} aria-label="Nexus Code — início">
            <Image src="/nexus-home/logo.svg" alt="Nexus Code" width={142} height={34} priority />
          </Link>

          <nav className={styles.nav} aria-label="Navegação do aluno">
            <Link href="/prototype/dashboard" className={`${styles.navItem} ${styles.navItemActive}`}>
              <span>Visão geral</span>
              <span className={styles.navDot} aria-hidden="true" />
            </Link>
            <Link href="/courses" className={styles.navItem}>
              <span>Cursos</span>
            </Link>
            <Link href="/desafios" className={styles.navItem}>
              <span>Desafios</span>
            </Link>
            <Link href="/torre" className={styles.navItem}>
              <span>Torre de Desafios</span>
            </Link>
            <Link href="/entrevista" className={styles.navItem}>
              <span>Entrevista</span>
            </Link>
            <Link href="/perfil-inicial" className={styles.navItem}>
              <span>Perfil inicial</span>
            </Link>
          </nav>
        </div>

        <div className={styles.sidebarFooter}>
          <div className={styles.accountRow}>
            <span className={styles.avatar} aria-hidden="true">
              M
            </span>
            <div className={styles.accountInfo}>
              <span className={styles.accountName}>Marina</span>
              <span className={styles.accountMeta}>Trilha Iniciante</span>
            </div>
          </div>
        </div>
      </aside>

      <main id="painel" tabIndex={-1} className={styles.main}>
        <header className={styles.headerBar} data-enter="head">
          <div className={styles.headerTitles}>
            <span className={styles.kicker}>Painel do aluno · Protótipo</span>
            <h1 className={styles.title}>
              {viewState === 'active' ? 'Bom ritmo de prática, Marina' : 'Bem-vinda, Marina'}
            </h1>
          </div>

          <div className={styles.stateBar}>
            <div ref={stateTrackRef} className={styles.stateTrack} role="group" aria-label="Simular estado">
              <span ref={statePillRef} className={styles.stateIndicator} aria-hidden="true" />
              <button
                type="button"
                aria-pressed={viewState === 'active'}
                onClick={() => setViewState('active')}
                className={`${styles.stateBtn} ${viewState === 'active' ? styles.stateBtnActive : ''}`}
              >
                Em andamento
              </button>
              <button
                type="button"
                aria-pressed={viewState === 'first_visit'}
                onClick={() => setViewState('first_visit')}
                className={`${styles.stateBtn} ${viewState === 'first_visit' ? styles.stateBtnActive : ''}`}
              >
                Primeira visita
              </button>
            </div>
          </div>
        </header>

        {viewState === 'first_visit' ? (
          <section className={styles.heroCard} data-enter="block" aria-labelledby="first-visit-title">
            <div className={styles.accentBar} aria-hidden="true" />
            <div className={styles.heroBody}>
              <div className={styles.heroInfo}>
                <span className={styles.heroEyebrow}>PONTO DE PARTIDA</span>
                <h2 id="first-visit-title" className={styles.heroTitle}>
                  Configure sua trilha ou comece pelos fundamentos
                </h2>
                <p className={styles.heroDesc}>
                  Você ainda não concluiu nenhuma aula. Defina seu objetivo e ritmo no perfil inicial ou abra direto o primeiro desafio no editor.
                </p>
              </div>
              <div className={styles.heroActions}>
                <Link href="/perfil-inicial" className={styles.primaryBtn}>
                  Configurar perfil inicial
                </Link>
                <Link href="/desafios" className={styles.secondaryBtn}>
                  Explorar desafios
                </Link>
              </div>
            </div>
          </section>
        ) : (
          <section className={styles.heroCard} data-enter="block" aria-labelledby="next-lesson-title">
            <div className={styles.accentBar} aria-hidden="true" />
            <div className={styles.heroBody}>
              <div className={styles.heroInfo}>
                <span className={styles.heroEyebrow}>FASE ATUAL · 03</span>
                <h2 id="next-lesson-title" className={styles.heroTitle}>
                  Condições com if e else
                </h2>
                <p className={styles.heroDesc}>
                  Trilha Desenvolvimento Front-end · Fundamentos de JavaScript. Resolva os casos de teste no editor isolado.
                </p>

                <div className={styles.progressWrap}>
                  <div className={styles.progressMeta}>
                    <span>Progresso do módulo</span>
                    <span>2 de 4 aulas · 50%</span>
                  </div>
                  <div className={styles.progressTrack}>
                    <div className={styles.progressFill} style={{ width: '50%' }} />
                  </div>
                </div>
              </div>

              <div className={styles.heroActions}>
                <Link href="/ide" className={styles.primaryBtn}>
                  Continuar prática →
                </Link>
                <Link href="/courses" className={styles.secondaryBtn}>
                  Ver trilha completa
                </Link>
              </div>
            </div>
          </section>
        )}

        <section className={styles.metricsRow} data-enter="block" aria-label="Indicadores de estudo">
          <div className={styles.metricCard}>
            <span className={styles.metricLabel}>Sequência semanal</span>
            <span className={styles.metricValue}>
              {viewState === 'active' ? '4 dias' : '0 dias'}
            </span>
            <div className={styles.weekStrip}>
              {WEEK_DAYS.map((d) => {
                const active = viewState === 'active' && d.done;
                return (
                  <span
                    key={d.day}
                    className={`${styles.dayChip} ${active ? styles.dayChipActive : ''}`}
                  >
                    {d.day}
                  </span>
                );
              })}
            </div>
          </div>

          <div className={styles.metricCard}>
            <span className={styles.metricLabel}>XP acumulado</span>
            <span className={styles.metricValue}>{totalXp} XP</span>
            <span className={styles.metricSub}>
              {viewState === 'active'
                ? 'Conquistas registradas por execuções validadas'
                : 'Complete seu primeiro desafio para pontuar'}
            </span>
          </div>

          <div className={styles.metricCard}>
            <span className={styles.metricLabel}>Meta da semana</span>
            <span className={styles.metricValue}>
              {viewState === 'active' ? '3h 30m / 10h' : '0h / 10h'}
            </span>
            <span className={styles.metricSub}>Ritmo configurado · ~1h30 por dia</span>
          </div>
        </section>

        <div className={styles.contentGrid} data-enter="block">
          <section className={styles.panel} aria-label="Missões e aulas">
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>Missões de hoje</h2>
              <span className={styles.panelMeta}>
                {viewState === 'active' ? `${completedMissions}/${missions.length}` : `0/${missions.length}`}
              </span>
            </div>
            <div className={styles.missionList}>
              {missions.map((m) => {
                const isDone = viewState === 'active' && m.done;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleMission(m.id)}
                    className={`${styles.missionBtn} ${isDone ? styles.missionBtnDone : ''}`}
                    aria-pressed={isDone}
                  >
                    <span>
                      {isDone ? '✓ ' : ''}
                      {m.title}
                    </span>
                    <span className={styles.missionXp}>+{m.xp} XP</span>
                  </button>
                );
              })}
            </div>

            <div className={styles.panelHeader} style={{ marginTop: 6 }}>
              <h2 className={styles.panelTitle}>Sequência do módulo</h2>
              <span className={styles.panelMeta}>JavaScript</span>
            </div>
            <div className={styles.lessonList}>
              {LESSONS.map((lesson) => {
                const status = viewState === 'first_visit' ? 'next' : lesson.status;
                return (
                  <div
                    key={lesson.id}
                    className={`${styles.lessonRow} ${status === 'current' ? styles.lessonRowCurrent : ''}`}
                  >
                    <span className={styles.lessonTitle}>{lesson.title}</span>
                    <span
                      className={`${styles.lessonStatus} ${
                        status === 'done'
                          ? styles.lessonStatusDone
                          : status === 'current'
                            ? styles.lessonStatusCurrent
                            : ''
                      }`}
                    >
                      {status === 'done' ? 'concluída' : status === 'current' ? 'atual' : 'próxima'}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <div className={styles.rightStack}>
            <section className={styles.panel} aria-label="Liga e revisões">
              <div className={styles.panelHeader}>
                <h2 className={styles.panelTitle}>Acompanhamento</h2>
                <span className={styles.panelMeta}>prévia</span>
              </div>
              <div className={styles.statusRow}>
                <span className={styles.statusKey}>Liga semanal</span>
                <span className={styles.statusVal}>
                  {viewState === 'active' ? 'Bronze · #4' : 'Sem classificação'}
                </span>
              </div>
              <div className={styles.statusRow}>
                <span className={styles.statusKey}>Revisões com Lumi</span>
                <span className={`${styles.statusVal} ${styles.statusValViolet}`}>
                  {viewState === 'active' ? '1 revisão pendente' : 'Nenhuma pendência'}
                </span>
              </div>
            </section>

            <section className={styles.panel} aria-label="Atalhos da plataforma">
              <div className={styles.panelHeader}>
                <h2 className={styles.panelTitle}>Praticar agora</h2>
              </div>
              <div className={styles.shortcutList}>
                <Link href="/torre" className={styles.shortcutRow}>
                  <span>Torre de Desafios</span>
                  <span className={styles.shortcutArrow} aria-hidden="true">
                    →
                  </span>
                </Link>
                <Link href="/entrevista" className={styles.shortcutRow}>
                  <span>Simulador de Entrevista</span>
                  <span className={styles.shortcutArrow} aria-hidden="true">
                    →
                  </span>
                </Link>
                <Link href="/courses" className={styles.shortcutRow}>
                  <span>Catálogo de Cursos</span>
                  <span className={styles.shortcutArrow} aria-hidden="true">
                    →
                  </span>
                </Link>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
