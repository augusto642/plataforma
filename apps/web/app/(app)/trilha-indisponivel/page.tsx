'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useRef, useState, type CSSProperties } from 'react';
import { resolveUnavailableTrack } from './trackUnavailable';
import styles from './trilha-indisponivel.module.css';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(useGSAP);
  gsap.ticker.lagSmoothing(0);
}

export default function TrilhaIndisponivelPage() {
  return (
    <Suspense fallback={<TrilhaIndisponivelFallback />}>
      <TrilhaIndisponivelContent />
    </Suspense>
  );
}

function TrilhaIndisponivelFallback() {
  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <Link href="/" aria-label="Nexus Code — início">
          <Image src="/nexus-home/logo.svg" alt="Nexus Code" width={142} height={34} priority />
        </Link>
      </header>
    </div>
  );
}

function TrilhaIndisponivelContent() {
  const searchParams = useSearchParams();
  const rootRef = useRef<HTMLDivElement>(null);
  const [notified, setNotified] = useState(false);

  const view = resolveUnavailableTrack(searchParams.get('nivel'), searchParams.get('area'));

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.from('[data-enter="top"]', {
          y: -8,
          opacity: 0,
          duration: 0.32,
          clearProps: 'transform,opacity',
        })
          .from(
            '[data-enter="left"]',
            {
              y: 12,
              opacity: 0,
              duration: 0.38,
              stagger: 0.06,
              clearProps: 'transform,opacity',
            },
            '-=0.18',
          )
          .from(
            '[data-enter="card"]',
            {
              x: 16,
              opacity: 0,
              duration: 0.44,
              clearProps: 'transform,opacity',
            },
            '-=0.32',
          )
          .from(
            '[data-enter="item"]',
            {
              x: -6,
              opacity: 0,
              duration: 0.28,
              stagger: 0.055,
              clearProps: 'transform,opacity',
            },
            '-=0.22',
          );
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <div
      ref={rootRef}
      className={styles.page}
      style={{ '--page-accent': view.accent } as CSSProperties}
    >
      <header className={styles.topbar} data-enter="top">
        <Link href="/" aria-label="Nexus Code — início">
          <Image src="/nexus-home/logo.svg" alt="Nexus Code" width={142} height={34} priority />
        </Link>
        <Link href="/perfil-inicial" className={styles.topLink}>
          ← Perfil inicial
        </Link>
      </header>

      <main className={styles.shell}>
        <div className={styles.grid}>
          <section className={styles.leftCol} aria-labelledby="notice-title">
            <span className={styles.kicker} data-enter="left">
              {view.areaTitle} · Nível {view.levelLabel}
            </span>
            <h1 id="notice-title" className={styles.title} data-enter="left">
              {view.headline}
            </h1>
            <p className={styles.lead} data-enter="left">
              {view.explanation}
            </p>

            <div className={styles.scopeList} data-enter="left">
              <div className={styles.scopeRow}>
                <span className={styles.scopeKey}>Disponível hoje</span>
                <span className={styles.scopeVal}>{view.availableNow}</span>
              </div>
              <div className={styles.scopeRow}>
                <span className={styles.scopeKey}>Ainda em construção</span>
                <span className={styles.scopeVal}>{view.missingNow}</span>
              </div>
            </div>

            <div className={styles.actionsRow} data-enter="left">
              <Link href="/desafios" className={styles.primaryBtn}>
                Ir para os desafios
              </Link>
              <Link href="/perfil-inicial" className={styles.secondaryBtn}>
                Voltar e escolher iniciante
              </Link>
            </div>

            <div className={styles.notifyWrap} data-enter="left">
              <button
                type="button"
                className={`${styles.notifyBtn} ${notified ? styles.notifyBtnSaved : ''}`}
                onClick={() => setNotified((prev) => !prev)}
                aria-pressed={notified}
              >
                {notified
                  ? `Interesse registrado para ${view.areaTitle} · ${view.levelLabel}`
                  : `Avisar quando abrir ${view.areaTitle} (${view.levelLabel})`}
              </button>
              {notified && (
                <span className={styles.notifyHint} role="status">
                  Sua escolha já ficou salva no perfil.
                </span>
              )}
            </div>
          </section>

          <aside className={styles.rightCard} aria-label="Alternativas disponíveis" data-enter="card">
            <div className={styles.accentBar} aria-hidden="true" />
            <div className={styles.cardBody}>
              <h2 className={styles.cardHeading}>O que você já pode usar agora</h2>
              <p className={styles.cardSub}>
                Recursos reais da plataforma que funcionam sem depender da trilha iniciante.
              </p>

              <div className={styles.altList}>
                <Link href="/desafios" className={styles.altRow} data-enter="item">
                  <div className={styles.altContent}>
                    <span className={styles.altTitle}>Desafios práticos no editor</span>
                    <span className={styles.altDesc}>
                      Resolva problemas direto no sandbox com casos de teste automáticos.
                    </span>
                  </div>
                  <span className={styles.altArrow} aria-hidden="true">
                    →
                  </span>
                </Link>

                <Link href="/torre" className={styles.altRow} data-enter="item">
                  <div className={styles.altContent}>
                    <span className={styles.altTitle}>Torre de Desafios</span>
                    <span className={styles.altDesc}>
                      Enfrente rodadas por turno baseadas em código e validação no sandbox.
                    </span>
                  </div>
                  <span className={styles.altArrow} aria-hidden="true">
                    →
                  </span>
                </Link>

                <Link href="/entrevista" className={styles.altRow} data-enter="item">
                  <div className={styles.altContent}>
                    <span className={styles.altTitle}>Simulador de entrevista técnica</span>
                    <span className={styles.altDesc}>
                      Pratique respostas técnicas e raciocínio para vagas de {view.areaTitle}.
                    </span>
                  </div>
                  <span className={styles.altArrow} aria-hidden="true">
                    →
                  </span>
                </Link>
              </div>
            </div>

            <div className={styles.cardFooter}>
              Suas preferências de perfil foram salvas · você pode ajustá-las a qualquer momento.
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
