'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState, type CSSProperties } from 'react';
import styles from './trilha-indisponivel-prototype.module.css';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(useGSAP);
  gsap.ticker.lagSmoothing(0);
}

type UnsupportedLevel = 'junior' | 'mid';
type SampleArea = 'Back-end' | 'Front-end' | 'IA & Dados' | 'DevOps';

const SAMPLE_AREAS: SampleArea[] = ['Back-end', 'Front-end', 'IA & Dados', 'DevOps'];

const LEVEL_CONTENT: Record<
  UnsupportedLevel,
  {
    label: string;
    accent: string;
    availableNow: string;
    missingNow: string;
    buildHeadline: (area: SampleArea) => string;
    buildExplanation: (area: SampleArea) => string;
  }
> = {
  junior: {
    label: 'Júnior',
    accent: '#22d3ee',
    availableNow: 'Fundamentos práticos e lógica em sandbox',
    missingNow: 'Trilha guiada intermediária (Júnior)',
    buildHeadline: (area) => `Ainda não temos uma trilha de ${area} para nível Júnior`,
    buildExplanation: (area) =>
      `As trilhas guiadas atuais do Nexus Code vão do zero aos fundamentos práticos. Um percurso estruturado de ${area} para quem já programa no nível Júnior ainda está em construção.`,
  },
  mid: {
    label: 'Pleno',
    accent: '#f59e0b',
    availableNow: 'Fundamentos práticos e desafios avulsos',
    missingNow: 'Trilha avançada de arquitetura e escala (Pleno)',
    buildHeadline: (area) => `Ainda não temos uma trilha avançada de ${area} para Pleno`,
    buildExplanation: (area) =>
      `Nosso catálogo guiado hoje foca na construção da base prática. Módulos avançados de ${area} com arquitetura, escala e cenários de produção para nível Pleno ainda não estão disponíveis.`,
  },
};

export default function TrilhaIndisponivelPrototypePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const simTrackRef = useRef<HTMLDivElement>(null);
  const simPillRef = useRef<HTMLSpanElement>(null);
  const simMounted = useRef(false);
  const switchMounted = useRef(false);

  const [level, setLevel] = useState<UnsupportedLevel>('mid');
  const [area, setArea] = useState<SampleArea>('Back-end');
  const [notified, setNotified] = useState(false);

  const content = LEVEL_CONTENT[level];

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
            '[data-enter="sim"]',
            {
              y: 8,
              opacity: 0,
              duration: 0.3,
              clearProps: 'transform,opacity',
            },
            '-=0.18',
          )
          .from(
            '[data-enter="left"]',
            {
              y: 12,
              opacity: 0,
              duration: 0.38,
              stagger: 0.06,
              clearProps: 'transform,opacity',
            },
            '-=0.2',
          )
          .from(
            '[data-enter="card"]',
            {
              x: 16,
              opacity: 0,
              duration: 0.44,
              clearProps: 'transform,opacity',
            },
            '-=0.34',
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
            '-=0.24',
          );
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  useGSAP(
    () => {
      const track = simTrackRef.current;
      const pill = simPillRef.current;
      if (!track || !pill) return;
      const target = track.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!target) return;

      const vars: gsap.TweenVars = {
        x: target.offsetLeft,
        y: target.offsetTop,
        width: target.offsetWidth,
        height: target.offsetHeight,
      };

      if (!simMounted.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.set(pill, vars);
        simMounted.current = true;
        return;
      }

      gsap.to(pill, {
        ...vars,
        duration: 0.24,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    },
    { dependencies: [level], scope: simTrackRef },
  );

  useGSAP(
    () => {
      if (!switchMounted.current) {
        switchMounted.current = true;
        return;
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      gsap.fromTo(
        '[data-accent-bar]',
        { scaleX: 0 },
        { scaleX: 1, duration: 0.36, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' },
      );
      gsap.fromTo(
        '[data-level-copy]',
        { y: 6, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.24,
          stagger: 0.04,
          ease: 'power3.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        },
      );
    },
    { dependencies: [level, area], scope: rootRef },
  );

  return (
    <div
      ref={rootRef}
      className={styles.page}
      style={{ '--page-accent': content.accent } as CSSProperties}
    >
      <header className={styles.topbar} data-enter="top">
        <Link href="/" aria-label="Nexus Code — início">
          <Image src="/nexus-home/logo.svg" alt="Nexus Code" width={142} height={34} priority />
        </Link>
        <div className={styles.topMeta}>
          <span className={styles.protoLabel}>Protótipo</span>
          <Link href="/prototype/perfil-inicial" className={styles.topLink}>
            ← Perfil inicial
          </Link>
        </div>
      </header>

      <main className={styles.shell}>
        <div className={styles.simBar} data-enter="sim">
          <div className={styles.simGroup}>
            <span className={styles.simLabel}>Nível:</span>
            <div ref={simTrackRef} className={styles.simTrack} role="group" aria-label="Simular nível">
              <span ref={simPillRef} className={styles.simIndicator} aria-hidden="true" />
              {(['junior', 'mid'] as UnsupportedLevel[]).map((item) => {
                const active = level === item;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setLevel(item);
                      setNotified(false);
                    }}
                    className={`${styles.simBtn} ${active ? styles.simBtnActive : ''}`}
                  >
                    {LEVEL_CONTENT[item].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={styles.simGroup}>
            <span className={styles.simLabel}>Área:</span>
            <div className={styles.areaRow} role="group" aria-label="Simular área">
              {SAMPLE_AREAS.map((item) => {
                const active = area === item;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setArea(item);
                      setNotified(false);
                    }}
                    className={`${styles.areaBtn} ${active ? styles.areaBtnActive : ''}`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className={styles.grid}>
          <section className={styles.leftCol} aria-labelledby="notice-title">
            <span className={styles.kicker} data-enter="left" data-level-copy>
              {area} · Nível {content.label}
            </span>
            <h1 id="notice-title" className={styles.title} data-enter="left" data-level-copy>
              {content.buildHeadline(area)}
            </h1>
            <p className={styles.lead} data-enter="left" data-level-copy>
              {content.buildExplanation(area)}
            </p>

            <div className={styles.scopeList} data-enter="left">
              <div className={styles.scopeRow}>
                <span className={styles.scopeKey}>Disponível hoje</span>
                <span className={styles.scopeVal}>{content.availableNow}</span>
              </div>
              <div className={styles.scopeRow}>
                <span className={styles.scopeKey}>Ainda em construção</span>
                <span className={styles.scopeVal} data-level-copy>
                  {content.missingNow}
                </span>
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
                  ? `Aviso ativado para ${area} · ${content.label}`
                  : `Avisar quando abrir ${area} (${content.label})`}
              </button>
              {notified && (
                <span className={styles.notifyHint} role="status">
                  Prévia local · sem gravação em conta.
                </span>
              )}
            </div>
          </section>

          <aside className={styles.rightCard} aria-label="Alternativas disponíveis" data-enter="card">
            <div className={styles.accentBar} data-accent-bar aria-hidden="true" />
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
                      Pratique respostas técnicas e raciocínio para vagas de {area}.
                    </span>
                  </div>
                  <span className={styles.altArrow} aria-hidden="true">
                    →
                  </span>
                </Link>
              </div>
            </div>

            <div className={styles.cardFooter}>
              Protótipo visual isolado · sem gravação em conta.
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
