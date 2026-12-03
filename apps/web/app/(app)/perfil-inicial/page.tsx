'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import type { CareerGoal, WeeklyTimeCommitment } from '@plataforma/contracts';
import { useAuth } from '../../context/AuthContext';
import {
  CAREER_GOALS,
  CAREER_GOAL_GROUPS,
  CAREER_GOAL_MAP,
  type CareerGoalGroupId,
} from '../register/data/registrationOptions';
import { sendLearningProfile, type LearningProfileRequest } from './learning-profile';
import {
  AREA_GUIDES,
  CADENCE_OPTIONS,
  EXPERIENCE_OPTIONS,
  FEATURED_GOAL_IDS,
  GROUP_ACCENT_COLORS,
  type AreaGuide,
  type ExperienceSelection,
} from './profileOptions';
import styles from './profile.module.css';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(useGSAP);
  gsap.ticker.lagSmoothing(0);
}

function useSlidingIndicator<T extends string>(
  trackRef: React.RefObject<HTMLDivElement | null>,
  pillRef: React.RefObject<HTMLSpanElement | null>,
  activeKey: T,
  activeSelector: string,
  enabled = true,
) {
  const mountedRef = useRef(false);

  const sync = (animate: boolean) => {
    const track = trackRef.current;
    const pill = pillRef.current;
    if (!track || !pill) return;
    const target = track.querySelector<HTMLElement>(activeSelector);
    if (!target) return;

    const vars: gsap.TweenVars = {
      x: target.offsetLeft,
      y: target.offsetTop,
      width: target.offsetWidth,
      height: target.offsetHeight,
    };

    if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(pill, vars);
      return;
    }

    gsap.to(pill, {
      ...vars,
      duration: 0.26,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };

  useGSAP(
    () => {
      if (!enabled) {
        mountedRef.current = false;
        return;
      }
      sync(mountedRef.current);
      mountedRef.current = true;
    },
    { dependencies: [activeKey, enabled], scope: trackRef },
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!enabled || !track || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => sync(false));
    ro.observe(track);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey, enabled]);
}

export default function InitialProfilePage() {
  const { user, isLoading, refreshSession } = useAuth();

  if (isLoading) {
    return (
      <div className={styles.page}>
        <header className={styles.topbar}>
          <Link href="/" aria-label="Nexus Code — início">
            <Image src="/nexus-home/logo.svg" alt="Nexus Code" width={142} height={34} priority />
          </Link>
        </header>
        <main className={styles.sessionWrap}>
          <section className={styles.sessionCard} aria-labelledby="profile-title">
            <h1 id="profile-title" className={styles.sessionTitle}>
              Seu perfil de aprendizagem
            </h1>
            <p className={styles.sessionText} role="status">
              Verificando sua sessão…
            </p>
          </section>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={styles.page}>
        <header className={styles.topbar}>
          <Link href="/" aria-label="Nexus Code — início">
            <Image src="/nexus-home/logo.svg" alt="Nexus Code" width={142} height={34} priority />
          </Link>
        </header>
        <main className={styles.sessionWrap}>
          <section className={styles.sessionCard} aria-labelledby="profile-title">
            <h1 id="profile-title" className={styles.sessionTitle}>
              Seu perfil de aprendizagem
            </h1>
            <p className={styles.sessionText}>
              Não foi possível identificar sua conta. Entre para preencher seu perfil.
            </p>
            <Link className={`${styles.primaryBtn} ${styles.sessionLink}`} href="/login">
              Entrar na conta
            </Link>
          </section>
        </main>
      </div>
    );
  }

  return <ProfileForm key={user.id} refreshSession={refreshSession} />;
}

function ProfileForm({ refreshSession }: { refreshSession: () => Promise<void> }) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const goalsGridRef = useRef<HTMLDivElement>(null);
  const groupTabsRef = useRef<HTMLDivElement>(null);
  const groupPillRef = useRef<HTMLSpanElement>(null);
  const expTrackRef = useRef<HTMLDivElement>(null);
  const expPillRef = useRef<HTMLSpanElement>(null);
  const cadenceRowRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const goalAreaMounted = useRef(false);
  const prevShowAllRef = useRef(false);
  const selectionMounted = useRef(false);
  const cadenceMounted = useRef(false);
  const previewMounted = useRef(false);
  const helperMounted = useRef(false);
  const inFlight = useRef(false);

  const [selectedGoal, setSelectedGoal] = useState<CareerGoal>('fullstack');
  const [showAllGoals, setShowAllGoals] = useState(false);
  const [activeGroup, setActiveGroup] = useState<CareerGoalGroupId>('dev_web');
  const [experience, setExperience] = useState<ExperienceSelection>('junior');
  const [cadence, setCadence] = useState<WeeklyTimeCommitment>('10h');
  const [pending, setPending] = useState<'save' | 'skip' | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const visibleGoals = showAllGoals
    ? CAREER_GOALS.filter((item) => item.group === activeGroup)
    : FEATURED_GOAL_IDS.map((id) => CAREER_GOAL_MAP[id]).filter(Boolean);

  const selectedGoalOption = CAREER_GOAL_MAP[selectedGoal] ?? null;
  const cardAccent = selectedGoalOption
    ? GROUP_ACCENT_COLORS[selectedGoalOption.group]
    : GROUP_ACCENT_COLORS.dev_web;
  const selectedExpOption =
    EXPERIENCE_OPTIONS.find((item) => item.id === experience) ?? EXPERIENCE_OPTIONS[0];
  const areaGuide: AreaGuide = AREA_GUIDES[selectedGoal] || {
    whatDoes:
      selectedGoalOption?.desc ??
      'Desenvolve soluções digitais aplicando lógica, colaboração em equipe e boas práticas de engenharia.',
    realApps: [
      'Produtos digitais em fintechs, e-commerces e plataformas de educação.',
      'Sistemas internos usados por equipes de operação, atendimento e vendas.',
      'Aplicações web e móveis desenvolvidas em startups e empresas de tecnologia.',
    ],
    roles: 'Engenheiro(a) de Software · Desenvolvedor(a) · Especialista Técnico',
  };

  useSlidingIndicator(expTrackRef, expPillRef, experience, '[aria-checked="true"]', true);
  useSlidingIndicator(groupTabsRef, groupPillRef, activeGroup, '[aria-selected="true"]', showAllGoals);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

        tl.from('[data-enter="top"]', {
          y: -8,
          opacity: 0,
          duration: 0.34,
          clearProps: 'transform,opacity',
        })
          .from(
            '[data-enter="head"]',
            {
              y: 12,
              opacity: 0,
              duration: 0.4,
              stagger: 0.06,
              clearProps: 'transform,opacity',
            },
            '-=0.2',
          )
          .from(
            '[data-enter="section"]',
            {
              y: 14,
              opacity: 0,
              duration: 0.42,
              stagger: 0.07,
              clearProps: 'transform,opacity',
            },
            '-=0.24',
          )
          .from(
            '[data-enter="control"]',
            {
              y: 8,
              opacity: 0,
              duration: 0.3,
              stagger: { amount: 0.22, from: 'start' },
              clearProps: 'transform,opacity',
            },
            '-=0.3',
          )
          .from(
            '[data-enter="card"]',
            {
              x: 16,
              opacity: 0,
              duration: 0.48,
              clearProps: 'transform,opacity',
            },
            '-=0.45',
          );
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  useGSAP(
    () => {
      if (!goalAreaMounted.current) {
        goalAreaMounted.current = true;
        prevShowAllRef.current = showAllGoals;
        return;
      }
      const toggledOpen = showAllGoals && !prevShowAllRef.current;
      prevShowAllRef.current = showAllGoals;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      if (toggledOpen) {
        gsap.from('[data-group-tabs]', {
          y: -6,
          opacity: 0,
          duration: 0.22,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }

      gsap.fromTo(
        '[data-goal-pill]',
        { y: 6, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.24,
          stagger: { amount: 0.14, from: 'start' },
          ease: 'power3.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        },
      );
    },
    { dependencies: [showAllGoals, activeGroup], scope: rootRef },
  );

  useGSAP(
    () => {
      if (!selectionMounted.current) {
        selectionMounted.current = true;
        return;
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const selectedPill = goalsGridRef.current?.querySelector<HTMLElement>('[aria-checked="true"]');
      if (!selectedPill) return;

      gsap.fromTo(
        selectedPill,
        { scale: 0.97 },
        { scale: 1, duration: 0.24, ease: 'power3.out', clearProps: 'transform' },
      );

      const checkPoly = selectedPill.querySelector<SVGPolylineElement>('polyline');
      if (checkPoly) {
        const len = Math.ceil(checkPoly.getTotalLength());
        gsap.fromTo(
          checkPoly,
          { strokeDasharray: len, strokeDashoffset: len },
          {
            strokeDashoffset: 0,
            duration: 0.24,
            ease: 'power2.out',
            clearProps: 'strokeDasharray,strokeDashoffset',
          },
        );
      }
    },
    { dependencies: [selectedGoal, showAllGoals, activeGroup], scope: goalsGridRef },
  );

  useGSAP(
    () => {
      if (!cadenceMounted.current) {
        cadenceMounted.current = true;
        return;
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const activeCard = cadenceRowRef.current?.querySelector<HTMLElement>('[aria-checked="true"]');
      if (activeCard) {
        gsap.fromTo(
          activeCard,
          { scale: 0.98 },
          { scale: 1, duration: 0.24, ease: 'power3.out', clearProps: 'transform' },
        );
      }
    },
    { dependencies: [cadence], scope: cadenceRowRef },
  );

  useGSAP(
    () => {
      if (!previewMounted.current) {
        previewMounted.current = true;
        return;
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      gsap.fromTo(
        '[data-card-bar]',
        { scaleX: 0 },
        { scaleX: 1, duration: 0.38, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' },
      );
      gsap.fromTo(
        '[data-preview-card]',
        { scale: 0.99 },
        { scale: 1, duration: 0.28, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' },
      );
      gsap.fromTo(
        '[data-preview-val]',
        { y: 8, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.28,
          stagger: 0.045,
          ease: 'power3.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        },
      );
      gsap.fromTo(
        '[data-real-item]',
        { x: -8, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.28,
          stagger: 0.055,
          delay: 0.06,
          ease: 'power3.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        },
      );
    },
    { dependencies: [selectedGoal], scope: previewRef },
  );

  useGSAP(
    () => {
      if (!helperMounted.current) {
        helperMounted.current = true;
        return;
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.fromTo(
        '[data-helper]',
        { y: 3, opacity: 0.45 },
        { y: 0, opacity: 1, duration: 0.18, ease: 'power2.out', clearProps: 'transform,opacity' },
      );
    },
    { dependencies: [selectedGoal, experience], scope: rootRef },
  );

  function clearStatus() {
    setMessage('');
    setError('');
  }

  async function complete(body: LearningProfileRequest, action: 'save' | 'skip') {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(action);
    clearStatus();
    try {
      await sendLearningProfile(body);
    } catch {
      setError(
        action === 'save'
          ? 'Não foi possível salvar seu perfil. Confira sua conexão e tente novamente ou pule esta etapa.'
          : 'Não foi possível pular esta etapa. Confira sua conexão e tente novamente.',
      );
      inFlight.current = false;
      setPending(null);
      return;
    }
    setMessage(
      action === 'save' ? 'Perfil salvo. Atualizando sua sessão…' : 'Etapa dispensada. Atualizando sua sessão…',
    );
    try {
      await refreshSession();
      if (action === 'skip') {
        router.replace('/desafios');
      } else if (experience === 'junior' || experience === 'mid') {
        router.replace(`/trilha-indisponivel?nivel=${experience}&area=${selectedGoal}`);
      } else {
        router.replace('/dashboard');
      }
    } catch {
      setError(
        'Sua escolha foi registrada, mas não foi possível atualizar a sessão. Entre novamente para continuar.',
      );
      inFlight.current = false;
      setPending(null);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (experience === 'unknown') {
      router.push(`/diagnostico-nivel?area=${selectedGoal}&ritmo=${cadence}`);
      return;
    }
    void complete(
      { careerGoal: selectedGoal, experienceLevel: experience, weeklyTimeCommitment: cadence },
      'save',
    );
  }

  return (
    <div
      ref={rootRef}
      className={styles.page}
      style={{ '--page-accent': cardAccent } as CSSProperties}
    >
      <header className={styles.topbar} data-enter="top">
        <Link href="/" aria-label="Nexus Code — início">
          <Image src="/nexus-home/logo.svg" alt="Nexus Code" width={142} height={34} priority />
        </Link>
      </header>

      <main className={styles.main}>
        <form className={styles.formColumn} onSubmit={submit} aria-busy={Boolean(pending)}>
          <header className={styles.headerBlock}>
            <h1 id="profile-title" className={styles.title} data-enter="head">
              Configure seu ponto de partida
            </h1>
            <p className={styles.subtitle} data-enter="head">
              Opcional · suas escolhas serão registradas na sua conta para ajustar sua trilha inicial.
            </p>
          </header>

          <section className={styles.section} data-enter="section">
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionNum}>01 ·</span>
                <span>Área prioritária</span>
              </h2>
              <button
                type="button"
                className={styles.expandBtn}
                disabled={Boolean(pending)}
                onClick={() => setShowAllGoals((prev) => !prev)}
                aria-expanded={showAllGoals}
              >
                {showAllGoals ? 'Principais' : `Todas (${CAREER_GOALS.length})`}
              </button>
            </div>

            {showAllGoals && (
              <div
                ref={groupTabsRef}
                className={styles.groupTabs}
                data-group-tabs
                role="tablist"
                aria-label="Categorias"
              >
                <span ref={groupPillRef} className={styles.groupTabIndicator} aria-hidden="true" />
                {CAREER_GOAL_GROUPS.map((group) => {
                  const isActive = group.id === activeGroup;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      disabled={Boolean(pending)}
                      onClick={() => setActiveGroup(group.id)}
                      className={`${styles.groupTab} ${isActive ? styles.groupTabActive : ''}`}
                    >
                      {group.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div
              id="learning-goal"
              ref={goalsGridRef}
              className={`${styles.goalsGrid} ${showAllGoals ? styles.goalsGridExpanded : ''}`}
              role="radiogroup"
              aria-label="Objetivo de carreira"
            >
              {visibleGoals.map((goal) => {
                const isSelected = selectedGoal === goal.id;
                return (
                  <button
                    key={goal.id}
                    type="button"
                    role="radio"
                    value={goal.id}
                    aria-checked={isSelected}
                    disabled={Boolean(pending)}
                    data-enter="control"
                    data-goal-pill
                    onClick={() => {
                      setSelectedGoal(goal.id);
                      clearStatus();
                    }}
                    className={`${styles.goalPill} ${isSelected ? styles.goalPillSelected : ''}`}
                  >
                    <span>{goal.title}</span>
                    <span className={styles.checkSlot} aria-hidden="true">
                      {isSelected && (
                        <svg
                          className={styles.checkIcon}
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className={styles.helperLine} data-helper="goal">
              {selectedGoalOption ? selectedGoalOption.desc : 'Selecione uma área para começar.'}
            </p>
          </section>

          <section className={styles.section} data-enter="section">
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionNum}>02 ·</span>
                <span>Experiência</span>
              </h2>
            </div>

            <div
              id="learning-experience"
              ref={expTrackRef}
              className={styles.segmentedTrack}
              role="radiogroup"
              aria-label="Nível de experiência"
            >
              <span ref={expPillRef} className={styles.segmentIndicator} aria-hidden="true" />
              {EXPERIENCE_OPTIONS.map((opt) => {
                const active = experience === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    value={opt.id}
                    aria-checked={active}
                    disabled={Boolean(pending)}
                    data-enter="control"
                    onClick={() => {
                      setExperience(opt.id);
                      clearStatus();
                    }}
                    className={`${styles.segmentBtn} ${active ? styles.segmentBtnActive : ''}`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className={styles.helperLine} data-helper="exp">
              {selectedExpOption.detail}
            </p>
          </section>

          <section className={styles.section} data-enter="section">
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionNum}>03 ·</span>
                <span>Ritmo semanal</span>
              </h2>
            </div>

            <div
              id="learning-time"
              ref={cadenceRowRef}
              className={styles.cadenceRow}
              role="radiogroup"
              aria-label="Tempo semanal"
            >
              {CADENCE_OPTIONS.map((opt) => {
                const active = cadence === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    value={opt.id}
                    aria-checked={active}
                    disabled={Boolean(pending)}
                    data-enter="control"
                    onClick={() => {
                      setCadence(opt.id);
                      clearStatus();
                    }}
                    className={`${styles.cadenceBtn} ${active ? styles.cadenceBtnSelected : ''}`}
                  >
                    <span className={styles.cadenceValue}>{opt.label}</span>
                    <span className={styles.cadenceMeta}>{opt.dailyPace}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className={styles.confirmZone} data-enter="section">
            {error && (
              <p className={styles.errorMsg} role="alert">
                {error}
              </p>
            )}
            <p className={styles.statusMsg} role="status" aria-live="polite">
              {message ||
                (pending === 'save'
                  ? 'Salvando seu perfil…'
                  : pending === 'skip'
                    ? 'Registrando sua escolha…'
                    : '')}
            </p>
            <div className={styles.actionsRow}>
              <button type="submit" className={styles.primaryBtn} disabled={Boolean(pending)}>
                {experience === 'unknown'
                  ? 'Descobrir meu nível'
                  : pending === 'save'
                    ? 'Salvando…'
                    : 'Aplicar na trilha'}
              </button>
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={Boolean(pending)}
                onClick={() => void complete({ skipped: true }, 'skip')}
              >
                Pular e ir praticar <span aria-hidden="true">↗</span>
              </button>
            </div>
          </div>
        </form>

        <aside ref={previewRef} className={styles.previewColumn} aria-label="Detalhes da área" data-enter="card">
          <div
            className={styles.previewCard}
            data-preview-card
            style={{ '--card-accent': cardAccent } as CSSProperties}
          >
            <div className={styles.cardAccentBar} data-card-bar aria-hidden="true" />
            <div className={styles.previewBody}>
              <div className={styles.previewTrackHead}>
                <span className={styles.previewKicker} data-preview-val>
                  {selectedGoalOption ? selectedGoalOption.category : 'Área de atuação'}
                </span>
                <h2 className={styles.previewTrackName} data-preview-val>
                  {selectedGoalOption ? selectedGoalOption.title : 'Escolha uma área'}
                </h2>
                <p className={styles.previewRoleDesc} data-preview-val>
                  {areaGuide.whatDoes}
                </p>
              </div>

              <div className={styles.previewSection} data-preview-val>
                <h3 className={styles.previewSectionTitle}>Onde você pode trabalhar</h3>
                <ul className={styles.realAppsList}>
                  {areaGuide.realApps.map((app) => (
                    <li key={app} className={styles.realAppsItem} data-real-item>
                      {app}
                    </li>
                  ))}
                </ul>
              </div>

              <div className={styles.previewSection} data-preview-val>
                <h3 className={styles.previewSectionTitle}>Cargos comuns na área</h3>
                <p className={styles.rolesText}>{areaGuide.roles}</p>
              </div>
            </div>

            <div className={styles.previewFooter}>
              Você pode ajustar essas preferências a qualquer momento nas configurações.
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
