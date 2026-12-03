'use client';

/* eslint-disable @next/next/no-img-element */
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { FaqItem } from '../../../components/landing/faq-data';
import { HeroSection } from './components/HeroSection';
import { LumiSection } from './components/LumiSection';
import { PlanosFaqCtaSection } from './components/PlanosFaqCtaSection';
import { PorDentroSection } from './components/PorDentroSection';
import { SandboxSection } from './components/SandboxSection';
import { TorreSection } from './components/TorreSection';
import styles from './hero-cta.module.css';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
  gsap.ticker.lagSmoothing(0);
}

export interface PrototypeProps {
  isPrototypePreview?: boolean;
  isFreeAlphaMode: boolean;
  proMonthlyLabel: string;
  proAnnualMonthlyLabel: string;
  proAnnualTotalLabel: string;
  faqItems: FaqItem[];
}

export default function PrototypeClient({
  isPrototypePreview = false,
  isFreeAlphaMode,
  proMonthlyLabel,
  proAnnualMonthlyLabel,
  proAnnualTotalLabel,
  faqItems,
}: PrototypeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const heroTlRef = useRef<gsap.core.Timeline | null>(null);
  const sandboxInputRef = useRef<HTMLInputElement>(null);

  const [motionPaused, setMotionPaused] = useState(false);
  const [osReducedMotion, setOsReducedMotion] = useState(false);
  const [motionPreviewOverride, setMotionPreviewOverride] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(true);

  const animationsEnabled = (!osReducedMotion || motionPreviewOverride) && !motionPaused;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMq = () => setOsReducedMotion(mq.matches);
    syncMq();
    mq.addEventListener('change', syncMq);
    return () => mq.removeEventListener('change', syncMq);
  }, []);

  useEffect(() => {
    const syncVisibility = () => {
      setIsPageVisible(!document.hidden);
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => document.removeEventListener('visibilitychange', syncVisibility);
  }, []);

  useGSAP(
    () => {
      if (!animationsEnabled) {
        gsap.set('[data-reveal]', { clearProps: 'transform,opacity,filter' });
        return;
      }

      if (progressBarRef.current && rootRef.current) {
        gsap.fromTo(
          progressBarRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: rootRef.current,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.15,
            },
          },
        );
      }

      const foldLimit = window.innerHeight * 0.94;
      const revealEls = gsap.utils.toArray<HTMLElement>('[data-reveal]');
      const revealed = new WeakSet<HTMLElement>();

      const belowFold = revealEls.filter((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top <= foldLimit) {
          revealed.add(el);
          return false;
        }
        return true;
      });

      belowFold.forEach((el) => {
        gsap.set(el, { opacity: 0.25, y: 16 });
      });

      const flushReveals = () => {
        const vh = window.innerHeight;
        let inViewOrder = 0;

        belowFold.forEach((el) => {
          if (revealed.has(el)) return;
          const rect = el.getBoundingClientRect();

          if (rect.bottom < 0) {
            revealed.add(el);
            gsap.set(el, { opacity: 1, y: 0, clearProps: 'transform,opacity' });
            return;
          }

          if (rect.top <= vh * 0.94) {
            revealed.add(el);
            const delay = Math.min(inViewOrder * 0.05, 0.2);
            inViewOrder += 1;
            gsap.to(el, {
              opacity: 1,
              y: 0,
              duration: 0.48,
              delay,
              ease: 'power3.out',
              overwrite: 'auto',
              clearProps: 'transform,opacity',
            });
          }
        });
      };

      const stReveals = ScrollTrigger.create({
        trigger: rootRef.current ?? undefined,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: flushReveals,
      });

      window.addEventListener('scroll', flushReveals, { passive: true });
      window.addEventListener('resize', flushReveals, { passive: true });
      window.addEventListener('hashchange', flushReveals);
      flushReveals();

      document.fonts?.ready.then(() => {
        ScrollTrigger.refresh();
        flushReveals();
      });

      return () => {
        stReveals.kill();
        window.removeEventListener('scroll', flushReveals);
        window.removeEventListener('resize', flushReveals);
        window.removeEventListener('hashchange', flushReveals);
      };
    },
    { dependencies: [animationsEnabled], scope: rootRef, revertOnUpdate: true },
  );

  return (
    <div ref={rootRef} className={styles.protoRoot} data-motion={animationsEnabled ? 'active' : 'reduced'}>
      <a className={styles.skipLink} href="#main-content">
        Pular para o conteúdo
      </a>

      <div className={styles.scrollProgressTrack} aria-hidden="true">
        <div ref={progressBarRef} className={styles.scrollProgressFill} />
      </div>

      {isPrototypePreview && (
        <div className={styles.approvalBanner} role="region" aria-label="Aviso de protótipo para aprovação">
          <div className={styles.approvalInner}>
            <span className={styles.approvalTag}>
              <span className={styles.approvalDot} aria-hidden="true" />
              Protótipo para revisão (não altera /)
            </span>
            <div className={styles.approvalLinks}>
              {osReducedMotion && !motionPreviewOverride && (
                <>
                  <span className={styles.approvalWarnNote}>Movimento reduzido detectado no sistema</span>
                  <button
                    type="button"
                    className={styles.approvalBtn}
                    onClick={() => {
                      setMotionPaused(false);
                      setMotionPreviewOverride(true);
                    }}
                  >
                    Ativar animações ▶
                  </button>
                </>
              )}
              {animationsEnabled ? (
                <>
                  <button
                    type="button"
                    className={styles.approvalBtn}
                    onClick={() => {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                      heroTlRef.current?.restart();
                    }}
                  >
                    Rever intro GSAP ↺
                  </button>
                  <button
                    type="button"
                    className={`${styles.approvalBtn} ${styles.approvalBtnSecondary}`}
                    onClick={() => setMotionPaused(true)}
                  >
                    Pausar animações
                  </button>
                </>
              ) : (
                motionPaused && (
                  <button
                    type="button"
                    className={styles.approvalBtn}
                    onClick={() => {
                      setMotionPaused(false);
                      if (osReducedMotion) setMotionPreviewOverride(true);
                    }}
                  >
                    Retomar animações ▶
                  </button>
                )
              )}
              <Link href="/">Ver página atual (/)</Link>
              <Link href="/register">Abrir cadastro</Link>
            </div>
          </div>
        </div>
      )}

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <a className={styles.logo} href="#topo" aria-label="Nexus Code — início">
            <img src="/nexus-home/logo.svg" alt="Nexus Code" width={150} height={36} />
          </a>
          <nav className={styles.nav} aria-label="Seções da página">
            <a href="#sandbox-preview">Desafio</a>
            <a href="#por-dentro">Plataforma</a>
            <a href="#tutoria-socratica">Tutoria</a>
            <a href="#torre-guia">Torre</a>
            <a href="#planos">Planos</a>
            <a href="#duvidas">Dúvidas</a>
          </nav>
          <div className={styles.headerActions}>
            <Link className={styles.loginLink} href="/login">
              Entrar
            </Link>
            <a className={styles.navCta} href="#sandbox-preview">
              Testar desafio <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </header>

      <nav className={styles.mobileNav} aria-label="Navegação rápida mobile">
        <a href="#sandbox-preview">Desafio</a>
        <a href="#por-dentro">Plataforma</a>
        <a href="#tutoria-socratica">Tutoria</a>
        <a href="#torre-guia">Torre</a>
        <a href="#planos">Planos</a>
        <a href="#duvidas">Dúvidas</a>
        <a href="#conta-gratuita">Conta grátis</a>
      </nav>

      <HeroSection
        animationsEnabled={animationsEnabled}
        osReducedMotion={osReducedMotion}
        isPageVisible={isPageVisible}
        heroTlRef={heroTlRef}
        onStartChallenge={() => setTimeout(() => sandboxInputRef.current?.focus(), 350)}
        onPauseMotion={() => setMotionPaused(true)}
        onResumeMotion={() => {
          setMotionPaused(false);
          if (osReducedMotion) setMotionPreviewOverride(true);
        }}
      />

      <main id="main-content" tabIndex={-1} className={styles.wrap}>
        <SandboxSection animationsEnabled={animationsEnabled} sandboxInputRef={sandboxInputRef} />
        <PorDentroSection animationsEnabled={animationsEnabled} isPageVisible={isPageVisible} />
        <LumiSection animationsEnabled={animationsEnabled} isPageVisible={isPageVisible} />
        <TorreSection animationsEnabled={animationsEnabled} isPageVisible={isPageVisible} />
        <PlanosFaqCtaSection
          isPrototypePreview={isPrototypePreview}
          isFreeAlphaMode={isFreeAlphaMode}
          proMonthlyLabel={proMonthlyLabel}
          proAnnualMonthlyLabel={proAnnualMonthlyLabel}
          proAnnualTotalLabel={proAnnualTotalLabel}
          faqItems={faqItems}
        />
      </main>
    </div>
  );
}
