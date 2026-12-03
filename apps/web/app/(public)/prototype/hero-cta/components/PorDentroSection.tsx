'use client';

/* eslint-disable @next/next/no-img-element */
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef, useState } from 'react';
import styles from '../hero-cta.module.css';
import { IDE_DEMOS } from '../prototype-data';

export interface PorDentroSectionProps {
  animationsEnabled: boolean;
  isPageVisible: boolean;
}

export function PorDentroSection({ animationsEnabled, isPageVisible }: PorDentroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const ideImgRef = useRef<HTMLImageElement>(null);
  const ideSimBtnRef = useRef<HTMLSpanElement>(null);
  const ideScanBarRef = useRef<HTMLDivElement>(null);
  const ideTestListRef = useRef<HTMLDivElement>(null);

  const [sectionVisible, setSectionVisible] = useState(false);
  const [ideDemoIdx, setIdeDemoIdx] = useState<0 | 1>(0);
  const [ideUserSelected, setIdeUserSelected] = useState(false);
  const [ideTypedChars, setIdeTypedChars] = useState<number>(IDE_DEMOS[0].code.length);
  const [idePhase, setIdePhase] = useState<'typing' | 'running' | 'passed'>('passed');
  const [idePassedCount, setIdePassedCount] = useState<number>(IDE_DEMOS[0].tests.length);

  const activeIdeDemo = IDE_DEMOS[ideDemoIdx];
  const ideCycleLive = animationsEnabled && !ideUserSelected;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setSectionVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => setSectionVisible(entry.isIntersecting));
      },
      { rootMargin: '140px 0px', threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useGSAP(
    () => {
      gsap.registerPlugin(ScrollTrigger);
      if (!animationsEnabled || !ideImgRef.current) return;
      gsap.fromTo(
        ideImgRef.current,
        { scale: 1.04, y: 10 },
        {
          scale: 1,
          y: -10,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.65,
          },
        },
      );
    },
    { dependencies: [animationsEnabled], scope: sectionRef, revertOnUpdate: true },
  );

  useGSAP(
    () => {
      const demo = IDE_DEMOS[ideDemoIdx];
      if (!animationsEnabled || !sectionVisible || !isPageVisible) {
        setIdePhase('passed');
        setIdeTypedChars(demo.code.length);
        setIdePassedCount(demo.tests.length);
        if (ideScanBarRef.current) gsap.set(ideScanBarRef.current, { scaleX: 1 });
        return;
      }

      let lastChars = -1;
      const proxy = { chars: 0 };
      const tl = gsap.timeline();

      setIdePhase('typing');
      setIdeTypedChars(0);
      setIdePassedCount(0);
      if (ideScanBarRef.current) gsap.set(ideScanBarRef.current, { scaleX: 0 });

      tl.to(proxy, {
        chars: demo.code.length,
        duration: 1.45,
        ease: 'none',
        onUpdate: () => {
          const next = Math.floor(proxy.chars);
          if (next !== lastChars) {
            lastChars = next;
            setIdeTypedChars(next);
          }
        },
      })
        .to({}, { duration: 0.3 })
        .call(() => setIdePhase('running'));

      if (ideSimBtnRef.current) {
        tl.to(ideSimBtnRef.current, { scale: 0.95, duration: 0.1, ease: 'power2.out' }).to(ideSimBtnRef.current, {
          scale: 1,
          duration: 0.16,
          ease: 'power3.out',
        });
      }

      if (ideScanBarRef.current) {
        tl.fromTo(
          ideScanBarRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.85, ease: 'power2.inOut' },
          '<',
        );
      } else {
        tl.to({}, { duration: 0.85 });
      }

      tl.call(() => {
        setIdePhase('passed');
        setIdePassedCount(1);
      });

      demo.tests.slice(1).forEach((_, i) => {
        tl.to({}, { duration: 0.24 }).call(() => {
          setIdePassedCount(i + 2);
        });
      });

      if (!ideUserSelected) {
        tl.to({}, { duration: 4.0 }).call(() => {
          setIdeDemoIdx((prev) => (prev === 0 ? 1 : 0));
        });
      }

      return () => {
        tl.kill();
      };
    },
    { dependencies: [ideDemoIdx, animationsEnabled, sectionVisible, ideUserSelected, isPageVisible], scope: sectionRef },
  );

  useGSAP(
    () => {
      if (!animationsEnabled || idePassedCount <= 0 || !ideTestListRef.current) return;
      const row = ideTestListRef.current.children[idePassedCount - 1];
      if (!row) return;
      gsap.fromTo(
        row,
        { x: -6, opacity: 0.45 },
        { x: 0, opacity: 1, duration: 0.24, ease: 'power3.out', clearProps: 'transform,opacity' },
      );
    },
    { dependencies: [idePassedCount, animationsEnabled], scope: ideTestListRef },
  );

  return (
    <section ref={sectionRef} className={styles.section} id="por-dentro" aria-labelledby="por-dentro-title">
      <div className={styles.sectionHead} data-reveal="head">
        <span className={styles.sectionLabel}>Editor e sandbox</span>
        <h2 id="por-dentro-title">Como a plataforma funciona após o cadastro</h2>
        <p>
          Na conta gratuita, o editor Monaco roda seu código em containers isolados do Piston e exibe o resultado de cada
          teste público e oculto.
        </p>
      </div>

      <div className={styles.proofTopGrid}>
        <div className={styles.ideLiveCard} data-reveal="item" aria-label="Animação do fluxo de código e testes na IDE">
          <div className={styles.ideLiveTop}>
            <div className={styles.ideLangTabs} role="group" aria-label="Linguagem da demonstração da IDE">
              {IDE_DEMOS.map((demo, idx) => (
                <button
                  key={demo.id}
                  type="button"
                  className={styles.ideLangTab}
                  aria-pressed={ideDemoIdx === idx}
                  onClick={() => {
                    setIdeUserSelected(true);
                    setIdeDemoIdx(idx as 0 | 1);
                  }}
                >
                  {demo.label}
                </button>
              ))}
            </div>
            <span className={styles.ideStatusPill} data-phase={idePhase}>
              <span
                className={`${styles.modeLiveDot} ${
                  animationsEnabled && (idePhase === 'typing' || idePhase === 'running') ? styles.modeLiveDotActive : ''
                }`}
                aria-hidden="true"
              />
              {idePhase === 'typing'
                ? 'Escrevendo código...'
                : idePhase === 'running'
                  ? 'Testando no sandbox...'
                  : ideCycleLive
                    ? '3/3 testes aprovados'
                    : '3/3 testes concluídos'}
            </span>
          </div>

          <div className={styles.ideLiveBody}>
            <div className={styles.ideCodePane}>
              <div className={styles.ideLineNums} aria-hidden="true">
                {activeIdeDemo.code.split('\n').map((_, lineIdx) => (
                  <span key={lineIdx}>{String(lineIdx + 1).padStart(2, '0')}</span>
                ))}
              </div>
              <div className={styles.ideCodeStack}>
                <pre className={styles.ideCodeGhost} aria-hidden="true">
                  {activeIdeDemo.code}
                </pre>
                <pre className={styles.ideCodeText}>
                  {activeIdeDemo.code.slice(0, ideTypedChars)}
                  {idePhase === 'typing' && <span className={styles.codeCursor} aria-hidden="true" />}
                </pre>
              </div>
            </div>

            <div className={styles.ideRunBarRow}>
              <span ref={ideSimBtnRef} className={styles.ideSimBtn}>
                ▶ {idePhase === 'running' ? 'Executando...' : 'Executar testes'}
              </span>
              <div className={styles.ideScanTrack} aria-hidden="true">
                <div ref={ideScanBarRef} className={styles.ideScanFill} />
              </div>
            </div>

            <div ref={ideTestListRef} className={styles.ideTestStack} aria-live="polite">
              {activeIdeDemo.tests.map((testItem, testIdx) => {
                const isPassed = idePhase === 'passed' && testIdx < idePassedCount;
                const isRunning = idePhase === 'running';
                return (
                  <div
                    key={testItem.call}
                    className={styles.ideTestRow}
                    data-pass={isPassed ? 'true' : isRunning ? 'running' : undefined}
                  >
                    <span>
                      {isPassed ? '✓ ' : isRunning ? '… ' : '○ '}
                      {testItem.call} → {testItem.out}
                    </span>
                    <small>{isPassed ? testItem.time : isRunning ? 'Piston...' : 'aguardando'}</small>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <figure className={`${styles.ideFrame} ${styles.marginReset}`} data-reveal="item">
          <div className={styles.ideImgViewport}>
            <img
              ref={ideImgRef}
              src="/nexus-home/ide-produto.png"
              alt="Captura real da IDE da Nexus Code com editor Monaco, painel de testes e tutora Lumi"
              width={1160}
              height={560}
            />
          </div>
          <figcaption className={styles.ideCaption}>
            <strong>IDE real com editor Monaco e Piston</strong>
            <p>
              Execução isolada no servidor para JavaScript, TypeScript, Python, Java e Portugol, com preview visual para
              web.
            </p>
          </figcaption>
        </figure>
      </div>

      <div className={styles.pillarStack}>
        <article className={`${styles.pillarMiniCard} ${styles.pillarMiniCardAccent}`} data-reveal="card">
          <span className={styles.sectionLabel}>Sandbox</span>
          <h3>Testes públicos e ocultos</h3>
          <p>Casos de borda validados no servidor com histórico salvo automaticamente na conta.</p>
        </article>
        <article className={styles.pillarMiniCard} data-reveal="card">
          <span className={styles.sectionLabel}>Ritmo</span>
          <h3>Trilha por perfil inicial</h3>
          <p>Se quiser, você informa sua base no cadastro para organizar a ordem e a revisão espaçada.</p>
        </article>
        <article className={styles.pillarMiniCard} data-reveal="card">
          <span className={styles.sectionLabel}>Portfólio</span>
          <h3>Repositórios Git e SHA-256</h3>
          <p>Soluções versionadas no Gitea e certificados verificáveis por código público.</p>
        </article>
        <article className={styles.pillarMiniCard} data-reveal="card">
          <span className={styles.sectionLabel}>LGPD</span>
          <h3>Controle dos seus dados</h3>
          <p>Exporte código e progresso ou peça exclusão da conta propagada aos repositórios.</p>
        </article>
      </div>
    </section>
  );
}
