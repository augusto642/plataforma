'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import styles from './AuthView.module.css';

interface PreviewConfig {
  filename: string;
  lang: string;
  heading: string;
  lead: string;
  code: string;
  tests: Array<{ label: string; meta: string }>;
  footerNote: string;
}

const PREVIEW_BY_MODE: Record<'login' | 'register', PreviewConfig> = {
  login: {
    filename: 'maioridade.js',
    lang: 'JS',
    heading: 'Retome sua trilha de prática.',
    lead: 'Seu código, histórico de envios e turnos da Torre ficam salvos na conta.',
    code: 'function maioridade(idade) {\n  return idade >= 18;\n}',
    tests: [
      { label: 'maioridade(18) → true', meta: 'Piston · 14ms' },
      { label: 'maioridade(17) → false', meta: 'Piston · 12ms' },
      { label: 'maioridade(25) → true', meta: 'Piston · 11ms' },
    ],
    footerNote: 'Último envio salvo no repositório da trilha',
  },
  register: {
    filename: 'dobro.js',
    lang: 'JS',
    heading: 'Pratique código com testes reais.',
    lead: 'Escreva no editor, execute no servidor isolado e receba pistas quando travar.',
    code: 'function dobro(valor) {\n  return valor * 2;\n}',
    tests: [
      { label: 'dobro(4) → 8', meta: 'Piston · 15ms' },
      { label: 'dobro(0) → 0', meta: 'Piston · 13ms' },
      { label: 'dobro(-3) → -6', meta: 'Piston · 12ms' },
    ],
    footerNote: 'Execução em container isolado após o cadastro',
  },
};

export function AuthWorkspacePreview({ mode }: { mode: 'login' | 'register' }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scanRef = useRef<HTMLDivElement>(null);
  const testListRef = useRef<HTMLDivElement>(null);
  const config = PREVIEW_BY_MODE[mode];

  const [animationsEnabled, setAnimationsEnabled] = useState(true);
  const [typedChars, setTypedChars] = useState(config.code.length);
  const [phase, setPhase] = useState<'typing' | 'running' | 'passed'>('passed');
  const [passedCount, setPassedCount] = useState(config.tests.length);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setAnimationsEnabled(!mq.matches && !document.hidden);
    sync();
    mq.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      mq.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  useGSAP(
    () => {
      if (!animationsEnabled) {
        setTypedChars(config.code.length);
        setPhase('passed');
        setPassedCount(config.tests.length);
        if (scanRef.current) gsap.set(scanRef.current, { scaleX: 1 });
        return;
      }

      const proxy = { chars: 0 };
      let lastChars = -1;
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.8 });

      tl.call(() => {
        setPhase('typing');
        setTypedChars(0);
        setPassedCount(0);
        if (scanRef.current) gsap.set(scanRef.current, { scaleX: 0 });
      })
        .to(proxy, {
          chars: config.code.length,
          duration: 1.85,
          ease: 'none',
          onUpdate: () => {
            const next = Math.floor(proxy.chars);
            if (next !== lastChars) {
              lastChars = next;
              setTypedChars(next);
            }
          },
        })
        .to({}, { duration: 0.35 })
        .call(() => setPhase('running'));

      if (scanRef.current) {
        tl.fromTo(scanRef.current, { scaleX: 0 }, { scaleX: 1, duration: 1.05, ease: 'sine.inOut' });
      } else {
        tl.to({}, { duration: 1.05 });
      }

      tl.call(() => {
        setPhase('passed');
        setPassedCount(1);
      });

      config.tests.slice(1).forEach((_, i) => {
        tl.to({}, { duration: 0.28 }).call(() => setPassedCount(i + 2));
      });

      tl.to({}, { duration: 3.8 });

      return () => {
        tl.kill();
      };
    },
    { dependencies: [mode, animationsEnabled], scope: containerRef },
  );

  useGSAP(
    () => {
      if (!animationsEnabled || passedCount <= 0 || !testListRef.current) return;
      const row = testListRef.current.children[passedCount - 1];
      if (!row) return;
      gsap.fromTo(
        row,
        { x: -4, opacity: 0.35 },
        { x: 0, opacity: 1, duration: 0.34, ease: 'power2.out', clearProps: 'transform,opacity' },
      );
    },
    { dependencies: [passedCount, animationsEnabled], scope: testListRef },
  );

  return (
    <aside ref={containerRef} className={styles.previewPane} aria-label="Prévia do ambiente de prática">
      <div className={styles.previewCopy} data-auth-enter>
        <h2>{config.heading}</h2>
        <p>{config.lead}</p>
      </div>

      <div className={styles.previewTerminal} data-auth-enter>
        <div className={styles.previewTopBar}>
          <span className={styles.previewFile}>
            <span>{config.filename}</span>
            <span className={styles.previewLang}>{config.lang}</span>
          </span>
          <span className={styles.previewStatus} data-phase={phase}>
            <span
              className={`${styles.previewDot} ${
                animationsEnabled && (phase === 'typing' || phase === 'running') ? styles.previewDotActive : ''
              }`}
              aria-hidden="true"
            />
            {phase === 'typing'
              ? 'Editando...'
              : phase === 'running'
                ? 'Validando...'
                : `${config.tests.length}/${config.tests.length} aprovados`}
          </span>
        </div>

        <div className={styles.previewCodeWrap}>
          <div className={styles.previewLineNums} aria-hidden="true">
            {config.code.split('\n').map((_, idx) => (
              <span key={idx}>{idx + 1}</span>
            ))}
          </div>
          <div className={styles.previewCodeStack}>
            <pre className={styles.previewCodeGhost} aria-hidden="true">
              {config.code}
            </pre>
            <pre className={styles.previewCodeLive}>
              {config.code.slice(0, typedChars)}
              {phase === 'typing' && <span className={styles.previewCursor} aria-hidden="true" />}
            </pre>
          </div>
        </div>

        <div className={styles.previewScanTrack} aria-hidden="true">
          <div ref={scanRef} className={styles.previewScanFill} />
        </div>

        <div ref={testListRef} className={styles.previewTests}>
          {config.tests.map((t, idx) => {
            const isPassed = phase === 'passed' && idx < passedCount;
            const isRunning = phase === 'running';
            return (
              <div
                key={t.label}
                className={styles.previewTestRow}
                data-pass={isPassed ? 'true' : isRunning ? 'running' : undefined}
              >
                <span>
                  {isPassed ? '✓ ' : isRunning ? '… ' : '○ '}
                  {t.label}
                </span>
                <small>{isPassed ? t.meta : isRunning ? 'executando' : 'aguardando'}</small>
              </div>
            );
          })}
        </div>

        <div className={styles.previewFoot}>{config.footerNote}</div>
      </div>
    </aside>
  );
}
