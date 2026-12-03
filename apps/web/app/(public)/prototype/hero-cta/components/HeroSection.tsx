'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef, useState } from 'react';
import { TrackedLink } from '../../../../components/landing/TrackedLink';
import styles from '../hero-cta.module.css';
import { handleTabKeyNav, HERO_STAGES, type StageKey } from '../prototype-data';
import { useSlidingPill } from './useSlidingPill';

export interface HeroSectionProps {
  animationsEnabled: boolean;
  osReducedMotion: boolean;
  isPageVisible: boolean;
  heroTlRef: React.MutableRefObject<gsap.core.Timeline | null>;
  onStartChallenge: () => void;
  onPauseMotion: () => void;
  onResumeMotion: () => void;
}

export function HeroSection({
  animationsEnabled,
  osReducedMotion,
  isPageVisible,
  heroTlRef,
  onStartChallenge,
  onPauseMotion,
  onResumeMotion,
}: HeroSectionProps) {
  const heroStageRef = useRef<HTMLDivElement>(null);
  const ambientLayerRef = useRef<HTMLDivElement>(null);
  const ambientTlRef = useRef<gsap.core.Timeline | null>(null);
  const showcaseWrapRef = useRef<HTMLDivElement>(null);
  const showcaseCardRef = useRef<HTMLDivElement>(null);
  const stageTabsRef = useRef<HTMLDivElement>(null);
  const stagePillRef = useRef<HTMLSpanElement>(null);
  const stageBodyRef = useRef<HTMLDivElement>(null);
  const stageMounted = useRef(false);

  const [stage, setStage] = useState<StageKey>('write');
  const [showcaseUserInteracted, setShowcaseUserInteracted] = useState(false);
  const [heroVisible, setHeroVisible] = useState(true);

  const activeStage = HERO_STAGES[stage];

  useEffect(() => {
    const el = heroStageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => setHeroVisible(entry.isIntersecting));
      },
      { rootMargin: '140px 0px', threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    ambientTlRef.current?.paused(!animationsEnabled || !heroVisible || !isPageVisible);
  }, [animationsEnabled, heroVisible, isPageVisible]);

  useEffect(() => {
    if (!animationsEnabled || showcaseUserInteracted || !heroVisible || !isPageVisible) return;
    const order: StageKey[] = ['write', 'test', 'clue'];
    const timer = window.setInterval(() => {
      setStage((prev) => order[(order.indexOf(prev) + 1) % order.length]);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [animationsEnabled, showcaseUserInteracted, heroVisible, isPageVisible]);

  useGSAP(
    () => {
      gsap.registerPlugin(ScrollTrigger);
      if (!animationsEnabled) {
        heroTlRef.current = null;
        ambientTlRef.current = null;
        gsap.set('[data-hero]', { clearProps: 'transform,opacity,filter' });
        return;
      }

      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      heroTl
        .fromTo(
          '[data-hero="eyebrow"]',
          { y: -8, opacity: 0.45 },
          { y: 0, opacity: 1, duration: 0.32, clearProps: 'transform,opacity' },
        )
        .fromTo(
          '[data-hero="headline-line"]',
          { y: 16, opacity: 0.45 },
          { y: 0, opacity: 1, duration: 0.42, stagger: 0.07, clearProps: 'transform,opacity' },
          '-=0.2',
        )
        .fromTo(
          '[data-hero="lead"]',
          { y: 12, opacity: 0.45 },
          { y: 0, opacity: 1, duration: 0.36, clearProps: 'transform,opacity' },
          '-=0.26',
        )
        .fromTo(
          '[data-hero="cta"]',
          { y: 10, opacity: 0.45 },
          { y: 0, opacity: 1, duration: 0.34, clearProps: 'transform,opacity' },
          '-=0.24',
        )
        .fromTo(
          '[data-hero="pill"]',
          { y: 8, opacity: 0.45 },
          { y: 0, opacity: 1, duration: 0.3, stagger: 0.04, clearProps: 'transform,opacity' },
          '-=0.22',
        )
        .fromTo(
          '[data-hero="showcase"]',
          { y: 16, opacity: 0.45, scale: 0.985 },
          { y: 0, opacity: 1, scale: 1, duration: 0.44, clearProps: 'transform,opacity' },
          0.08,
        );
      heroTlRef.current = heroTl;

      const ambientTl = gsap.timeline({ repeat: -1, yoyo: true, ease: 'sine.inOut' });
      ambientTl
        .to('[data-aura="violet"]', { x: 48, y: 26, scale: 1.08, duration: 10 }, 0)
        .to('[data-aura="green"]', { x: -42, y: 30, scale: 1.06, duration: 12 }, 0);
      ambientTlRef.current = ambientTl;

      if (heroStageRef.current && ambientLayerRef.current) {
        gsap.to(ambientLayerRef.current, {
          yPercent: 10,
          ease: 'none',
          scrollTrigger: {
            trigger: heroStageRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.55,
          },
        });
      }

      const mm = gsap.matchMedia();
      mm.add('(hover: hover) and (pointer: fine)', () => {
        const wrap = showcaseWrapRef.current;
        const card = showcaseCardRef.current;
        if (!wrap || !card) return;

        const rotX = gsap.quickTo(card, 'rotationX', { duration: 0.35, ease: 'power3.out' });
        const rotY = gsap.quickTo(card, 'rotationY', { duration: 0.35, ease: 'power3.out' });
        const MAX_TILT = 2.2;

        const onPointerMove = (e: PointerEvent) => {
          const r = wrap.getBoundingClientRect();
          const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
          const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
          wrap.setAttribute('data-hover', 'true');
          rotY((px - 0.5) * MAX_TILT);
          rotX((0.5 - py) * MAX_TILT);
          card.style.setProperty('--tilt-gx', `${(px * 100).toFixed(1)}%`);
          card.style.setProperty('--tilt-gy', `${(py * 100).toFixed(1)}%`);
        };

        const onPointerLeave = () => {
          wrap.removeAttribute('data-hover');
          rotX(0);
          rotY(0);
        };

        wrap.addEventListener('pointermove', onPointerMove);
        wrap.addEventListener('pointerleave', onPointerLeave);
        wrap.addEventListener('pointercancel', onPointerLeave);
        return () => {
          wrap.removeEventListener('pointermove', onPointerMove);
          wrap.removeEventListener('pointerleave', onPointerLeave);
          wrap.removeEventListener('pointercancel', onPointerLeave);
        };
      });

      return () => {
        mm.revert();
      };
    },
    { dependencies: [animationsEnabled], scope: heroStageRef, revertOnUpdate: true },
  );

  useSlidingPill(stageTabsRef, stagePillRef, stage, '[aria-selected="true"]', false, animationsEnabled);

  useGSAP(
    () => {
      if (!stageMounted.current) {
        stageMounted.current = true;
        return;
      }
      if (!animationsEnabled) return;
      gsap.fromTo(
        '[data-stage-panel]',
        { opacity: 0.25, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: 0.28,
          stagger: 0.04,
          ease: 'power3.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        },
      );
      gsap.fromTo(
        '[data-stage-test]',
        { opacity: 0.25, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: 0.26,
          stagger: 0.04,
          ease: 'power3.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        },
      );
    },
    { dependencies: [stage, animationsEnabled], scope: stageBodyRef },
  );

  return (
    <div ref={heroStageRef} className={styles.heroStage} id="topo">
      <div ref={ambientLayerRef} className={styles.ambientLayer} aria-hidden="true">
        <div className={`${styles.auraOrb} ${styles.auraOrbViolet}`} data-aura="violet" />
        <div className={`${styles.auraOrb} ${styles.auraOrbGreen}`} data-aura="green" />
      </div>

      <div className={styles.wrap}>
        <section className={styles.hero} aria-labelledby="proto-hero-title">
          <div>
            <span className={styles.eyebrow} data-hero="eyebrow">
              Plataforma de programação prática
            </span>
            <h1 className={styles.heroTitle} id="proto-hero-title">
              <span className={styles.heroLine} data-hero="headline-line">
                Aprenda lógica escrevendo código,
              </span>
              <span className={styles.heroAccent} data-hero="headline-line">
                não copiando tutorial.
              </span>
            </h1>
            <p className={styles.heroLead} data-hero="lead">
              Edite uma função direto no navegador, rode 3 casos de teste na hora e receba pistas do que ajustar antes
              de ver a solução.
            </p>

            <div className={styles.heroCtaGroup} data-hero="cta">
              <a className={styles.primaryBtn} href="#sandbox-preview" onClick={onStartChallenge}>
                Testar desafio agora <span className={styles.ctaArrow} aria-hidden="true">↓</span>
              </a>
              <TrackedLink className={styles.quietLink} href="/register" ctaId="proto_hero_register" event="hero_cta">
                Criar conta grátis <span className={styles.ctaArrow} aria-hidden="true">→</span>
              </TrackedLink>
            </div>

            <ul className={styles.pills} aria-label="Como funciona esta prévia">
              <li data-hero="pill">
                <span className={styles.pillCheck} aria-hidden="true">✓</span> Sem cadastro agora
              </li>
              <li data-hero="pill">
                <span className={styles.pillCheck} aria-hidden="true">✓</span> Execução no navegador
              </li>
              <li data-hero="pill">
                <span className={styles.pillCheck} aria-hidden="true">✓</span> 3 casos de teste
              </li>
              <li data-hero="pill">
                <span className={styles.pillCheck} aria-hidden="true">✓</span> Pistas por nível
              </li>
            </ul>
          </div>

          <div ref={showcaseWrapRef} className={styles.showcaseWrap} data-hero="showcase">
            <div ref={showcaseCardRef} className={styles.showcaseCard} aria-label="Prévia do ciclo Escreva, Teste e Pista">
              <div className={styles.showcaseGlare} aria-hidden="true" />
              <div className={styles.showcaseTop}>
                <span className={styles.editorTabLabel}>
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M5.5 5L2.5 8L5.5 11M10.5 5L13.5 8L10.5 11"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  ciclo-de-pratica.js
                  <span className={styles.editorFileLang}>JS</span>
                </span>
                <span className={styles.modeBadge}>
                  <span
                    className={`${styles.modeLiveDot} ${
                      animationsEnabled && !showcaseUserInteracted ? styles.modeLiveDotActive : ''
                    }`}
                    aria-hidden="true"
                  />
                  {animationsEnabled && !showcaseUserInteracted ? 'Ciclo ao vivo' : 'Prévia interativa'}
                </span>
              </div>

              <div ref={stageTabsRef} className={styles.stageTabs} role="tablist" aria-label="Etapas do ciclo de prática">
                <span ref={stagePillRef} className={styles.stageTabPill} aria-hidden="true" />
                {(['write', 'test', 'clue'] as StageKey[]).map((key) => {
                  const isSelected = stage === key;
                  return (
                    <button
                      key={key}
                      id={`stage-tab-${key}`}
                      role="tab"
                      type="button"
                      className={styles.stageTab}
                      aria-selected={isSelected}
                      aria-controls="stage-panel"
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => {
                        setShowcaseUserInteracted(true);
                        setStage(key);
                      }}
                      onKeyDown={(e) =>
                        handleTabKeyNav(e, ['write', 'test', 'clue'], stage, (k) => {
                          setShowcaseUserInteracted(true);
                          setStage(k as StageKey);
                        })
                      }
                    >
                      {HERO_STAGES[key].label}
                    </button>
                  );
                })}
              </div>

              <div
                ref={stageBodyRef}
                id="stage-panel"
                role="tabpanel"
                aria-labelledby={`stage-tab-${stage}`}
                className={styles.showcaseBody}
              >
                <div className={styles.codeBox} data-stage-panel>
                  <div>
                    <span className={styles.codeKw}>function</span> <span className={styles.codeFn}>triplo</span>(valor) {'{'}
                  </div>
                  <div>
                    {'  '}
                    <span className={styles.codeKw}>return</span>{' '}
                    <span className={activeStage.fixed ? styles.codeHighlightGood : styles.codeHighlightBad}>
                      {activeStage.codeExpr}
                    </span>
                    ;
                  </div>
                  <div>{'}'}</div>
                </div>

                <div className={styles.testGrid} aria-live="polite">
                  {activeStage.tests.map((item) => (
                    <div
                      key={item.input}
                      data-stage-test
                      className={`${styles.testCell} ${item.pass ? styles.testCellPass : styles.testCellFail}`}
                    >
                      <strong>
                        {item.input} → {item.output}
                      </strong>
                      <small>{item.expected}</small>
                    </div>
                  ))}
                </div>

                <div className={styles.socraticBox} data-stage-panel>
                  <span className={styles.socraticLabel}>Pista da tutora</span>
                  <p>{activeStage.clue}</p>
                </div>

                <div className={styles.showcaseFooter}>
                  <button
                    type="button"
                    className={styles.toggleAction}
                    onClick={() => {
                      setShowcaseUserInteracted(true);
                      setStage(stage === 'write' ? 'test' : 'write');
                    }}
                  >
                    {stage === 'write' ? 'Testar correção →' : 'Voltar ao código com erro ↺'}
                  </button>
                  <button
                    type="button"
                    className={styles.motionBtn}
                    aria-pressed={!animationsEnabled}
                    onClick={() => {
                      if (!animationsEnabled) {
                        onResumeMotion();
                      } else if (!osReducedMotion || animationsEnabled) {
                        onPauseMotion();
                      }
                    }}
                  >
                    {!animationsEnabled ? 'Ativar animações ▶' : 'Pausar animações'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
