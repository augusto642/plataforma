'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef, useState } from 'react';
import { TrackedLink } from '../../../../components/landing/TrackedLink';
import styles from '../hero-cta.module.css';
import { CHALLENGES, type ChallengeId, describeGuidedMeaning, handleTabKeyNav } from '../prototype-data';
import {
  advanceHintStep,
  createInitialTestRun,
  getNextPendingChallenge,
  resolveModeSwitch,
  runChallengeAttempt,
  type RunOutcome,
  type TestRunState,
} from '../sandbox-state';
import { useSlidingPill } from './useSlidingPill';

export interface SandboxSectionProps {
  animationsEnabled: boolean;
  sandboxInputRef: React.RefObject<HTMLInputElement>;
}

export function SandboxSection({ animationsEnabled, sandboxInputRef }: SandboxSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const modeTabsRef = useRef<HTMLDivElement>(null);
  const modeIndicatorRef = useRef<HTMLSpanElement>(null);
  const sandboxCardRef = useRef<HTMLFormElement>(null);
  const sandboxInputRowRef = useRef<HTMLDivElement>(null);
  const sandboxTestsRef = useRef<HTMLDivElement>(null);
  const signupRevealRef = useRef<HTMLDivElement>(null);
  const successCheckPathRef = useRef<SVGPathElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const completedDigitRef = useRef<HTMLSpanElement>(null);
  const challengeMounted = useRef(false);
  const prevCompletedCount = useRef(0);

  const [activeChallengeId, setActiveChallengeId] = useState<ChallengeId>('dobro');
  const [mode, setMode] = useState<'code' | 'guided'>('code');
  const [expr, setExpr] = useState<string>(CHALLENGES.dobro.initial);
  const [guidedOp, setGuidedOp] = useState<string>(CHALLENGES.dobro.defaultOp);
  const [guidedNum, setGuidedNum] = useState<string>(CHALLENGES.dobro.defaultNum);
  const [completed, setCompleted] = useState<Record<ChallengeId, boolean>>({
    dobro: false,
    conversao: false,
    maioridade: false,
  });
  const [hintStep, setHintStep] = useState<number>(0);
  const [testRun, setTestRun] = useState<TestRunState>(() => createInitialTestRun('dobro'));
  const [explainText, setExplainText] = useState('');
  const [explainChecks, setExplainChecks] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [runTick, setRunTick] = useState(0);
  const [lastRunOutcome, setLastRunOutcome] = useState<RunOutcome>('idle');

  const challenge = CHALLENGES[activeChallengeId];
  const completedCount = Object.values(completed).filter(Boolean).length;
  const nextChallenge = getNextPendingChallenge(activeChallengeId, completed);

  useSlidingPill(modeTabsRef, modeIndicatorRef, mode, '[aria-selected="true"]', true, animationsEnabled);

  useGSAP(
    () => {
      gsap.registerPlugin(ScrollTrigger);
      if (runTick === 0 || !animationsEnabled) return;

      if (sandboxTestsRef.current) {
        gsap.fromTo(
          sandboxTestsRef.current.children,
          { opacity: 0.35, y: 6 },
          {
            opacity: 1,
            y: 0,
            duration: 0.26,
            stagger: 0.045,
            ease: 'power3.out',
            overwrite: 'auto',
            clearProps: 'transform,opacity',
          },
        );
      }

      if ((lastRunOutcome === 'invalid' || lastRunOutcome === 'fail') && sandboxInputRowRef.current) {
        const target = sandboxInputRowRef.current;
        gsap
          .timeline({ overwrite: 'auto' })
          .to(target, { x: -6, duration: 0.06, ease: 'power2.out' })
          .to(target, { x: 6, duration: 0.06, ease: 'power2.out' })
          .to(target, { x: -4, duration: 0.05, ease: 'power2.out' })
          .to(target, { x: 4, duration: 0.05, ease: 'power2.out' })
          .to(target, { x: 0, duration: 0.06, ease: 'power3.out', clearProps: 'transform' });
      }

      if (lastRunOutcome === 'pass') {
        if (signupRevealRef.current) {
          gsap.fromTo(
            signupRevealRef.current,
            { opacity: 0.2, y: 12 },
            {
              opacity: 1,
              y: 0,
              duration: 0.35,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
          );
        }
        if (successCheckPathRef.current) {
          const path = successCheckPathRef.current;
          const len = Math.ceil(path.getTotalLength());
          gsap.fromTo(
            path,
            { strokeDasharray: len, strokeDashoffset: len },
            { strokeDashoffset: 0, duration: 0.45, delay: 0.08, ease: 'power3.out' },
          );
        }
        requestAnimationFrame(() => ScrollTrigger.refresh());
      }
    },
    { dependencies: [runTick, lastRunOutcome, animationsEnabled], scope: sandboxCardRef },
  );

  useGSAP(
    () => {
      const ratio = completedCount / 3;
      if (progressFillRef.current) {
        if (!animationsEnabled) {
          gsap.set(progressFillRef.current, { scaleX: ratio });
        } else {
          gsap.to(progressFillRef.current, { scaleX: ratio, duration: 0.4, ease: 'power3.out' });
        }
      }
      if (completedCount !== prevCompletedCount.current && completedDigitRef.current && animationsEnabled) {
        gsap.fromTo(
          completedDigitRef.current,
          { y: 8, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.3, ease: 'power3.out', clearProps: 'transform,opacity' },
        );
      }
      prevCompletedCount.current = completedCount;
    },
    { dependencies: [completedCount, animationsEnabled], scope: sectionRef },
  );

  useGSAP(
    () => {
      if (!challengeMounted.current) {
        challengeMounted.current = true;
        return;
      }
      if (!animationsEnabled) return;
      gsap.fromTo(
        '[data-sandbox-body]',
        { opacity: 0.25, y: 8 },
        { opacity: 1, y: 0, duration: 0.26, ease: 'power3.out', clearProps: 'transform,opacity' },
      );
    },
    { dependencies: [activeChallengeId, mode, animationsEnabled], scope: sandboxCardRef },
  );

  function selectChallenge(id: ChallengeId) {
    const next = CHALLENGES[id];
    setActiveChallengeId(id);
    setExpr(next.initial);
    setGuidedOp(next.defaultOp);
    setGuidedNum(next.defaultNum);
    setHintStep(0);
    setLastRunOutcome('idle');
    setTestRun(createInitialTestRun(id));
  }

  function switchMode(nextMode: 'code' | 'guided') {
    if (nextMode === mode) return;
    const synced = resolveModeSwitch(activeChallengeId, nextMode, expr, guidedOp, guidedNum);
    setExpr(synced.expr);
    setGuidedOp(synced.guidedOp);
    setGuidedNum(synced.guidedNum);
    setMode(nextMode);
    setLastRunOutcome('idle');
    setTestRun(createInitialTestRun(activeChallengeId));
  }

  function syncFromGuided(nextOp: string, nextNum: string) {
    setGuidedOp(nextOp);
    setGuidedNum(nextNum);
    setExpr(nextNum.trim() ? `valor ${nextOp} ${nextNum.trim()}` : '');
    setLastRunOutcome('idle');
    setTestRun(createInitialTestRun(activeChallengeId));
  }

  function handleRunSandbox(e: React.FormEvent) {
    e.preventDefault();
    const result = runChallengeAttempt(activeChallengeId, mode, expr, guidedOp, guidedNum);
    setLastRunOutcome(result.outcome);
    setRunTick((t) => t + 1);
    setTestRun(result.testRun);
    if (result.passedAll) {
      setCompleted((prev) => ({ ...prev, [activeChallengeId]: true }));
    }
  }

  return (
    <section ref={sectionRef} className={styles.section} id="sandbox-preview" aria-labelledby="sandbox-title">
      <div className={styles.sectionHead} data-reveal="head">
        <span className={styles.sectionLabel}>Prática imediata</span>
        <h2 id="sandbox-title">Escolha um desafio e teste sua lógica</h2>
        <p>
          Edite a expressão ou monte a operação com ajuda. Ao aprovar os 3 testes, você confere como a trilha salva seu
          avanço.
        </p>
      </div>

      <div className={styles.sandboxShell} data-reveal="item">
        <div className={styles.challengeRail}>
          {(['dobro', 'conversao', 'maioridade'] as ChallengeId[]).map((id) => {
            const item = CHALLENGES[id];
            const isActive = activeChallengeId === id;
            return (
              <button
                key={id}
                type="button"
                className={styles.challengeOption}
                aria-pressed={isActive}
                aria-controls="sandbox-editor-form"
                aria-label={`${item.topic}: ${item.name}${completed[id] ? ', concluído 3 de 3' : ''}`}
                data-done={completed[id] ? 'true' : undefined}
                onClick={() => selectChallenge(id)}
              >
                <span className={styles.challengeOptionMeta} aria-hidden="true">
                  <span>{item.topic}</span>
                  {completed[id] && <span className={styles.challengeDoneBadge}>✓ 3/3</span>}
                </span>
                <strong aria-hidden="true">{item.name}</strong>
                <span className={styles.challengeOptionHint} aria-hidden="true">
                  {isActive ? 'Aberto no editor →' : 'Abrir desafio'}
                </span>
              </button>
            );
          })}

          <div className={styles.progressPill}>
            <div
              className={styles.progressTrack}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={3}
              aria-valuenow={completedCount}
              aria-valuetext={`${completedCount} de 3 desafios aprovados`}
            >
              <div ref={progressFillRef} className={styles.progressFill} />
            </div>
            <span>
              <strong ref={completedDigitRef} className={styles.digitPop}>
                {completedCount}
              </strong>{' '}
              de 3 desafios concluídos nesta aba. Crie conta grátis para salvar o histórico.
            </span>
          </div>
        </div>

        <form
          id="sandbox-editor-form"
          ref={sandboxCardRef}
          className={`${styles.sandboxCard} ${lastRunOutcome === 'pass' ? styles.sandboxCardPassPulse : ''}`}
          onSubmit={handleRunSandbox}
        >
          <div>
            <strong>{challenge.name}</strong>
            <p className={styles.sandboxPromptLead}>{challenge.prompt}</p>
          </div>

          <div ref={modeTabsRef} className={styles.modeTabs} role="tablist" aria-label="Modo de resolução">
            <span ref={modeIndicatorRef} className={styles.modeTabIndicator} aria-hidden="true" />
            {(['code', 'guided'] as const).map((mKey) => {
              const isSelected = mode === mKey;
              return (
                <button
                  key={mKey}
                  id={`mode-tab-${mKey}`}
                  role="tab"
                  type="button"
                  className={styles.modeTabBtn}
                  aria-selected={isSelected}
                  aria-controls="mode-panel"
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => switchMode(mKey)}
                  onKeyDown={(e) => handleTabKeyNav(e, ['code', 'guided'], mode, (k) => switchMode(k as 'code' | 'guided'))}
                >
                  {mKey === 'code' ? 'Editar código' : 'Montar com ajuda'}
                </button>
              );
            })}
          </div>

          <div id="mode-panel" role="tabpanel" aria-labelledby={`mode-tab-${mode}`} data-sandbox-body>
            {mode === 'code' ? (
              <div
                ref={sandboxInputRowRef}
                className={styles.sandboxInputRow}
                data-error={lastRunOutcome === 'fail' || lastRunOutcome === 'invalid' ? lastRunOutcome : undefined}
              >
                <span>
                  <span className={styles.codeKw}>function</span> <span className={styles.codeFn}>{challenge.fn}</span>(valor){' '}
                  {'{ '}
                  <span className={styles.codeKw}>return</span>
                </span>
                <input
                  ref={sandboxInputRef}
                  aria-label="Expressão devolvida pela função"
                  aria-invalid={Boolean(testRun.errorMsg)}
                  aria-describedby={testRun.errorMsg ? 'sandbox-input-error' : undefined}
                  className={styles.sandboxInput}
                  value={expr}
                  onChange={(e) => {
                    setExpr(e.target.value);
                    setLastRunOutcome('idle');
                    setTestRun(createInitialTestRun(activeChallengeId));
                  }}
                  spellCheck={false}
                />
                <span>{'; }'}</span>
              </div>
            ) : (
              <div
                ref={sandboxInputRowRef}
                className={styles.guidedBox}
                data-error={lastRunOutcome === 'fail' || lastRunOutcome === 'invalid' ? lastRunOutcome : undefined}
              >
                <div className={styles.guidedFields}>
                  <label>
                    Operação
                    <select value={guidedOp} onChange={(e) => syncFromGuided(e.target.value, guidedNum)}>
                      {challenge.ops.map(([opVal, opLabel]) => (
                        <option key={opVal} value={opVal}>
                          {opLabel} ({opVal})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Número
                    <input
                      type="number"
                      step="any"
                      aria-invalid={Boolean(testRun.errorMsg)}
                      aria-describedby={testRun.errorMsg ? 'sandbox-input-error' : undefined}
                      value={guidedNum}
                      onChange={(e) => syncFromGuided(guidedOp, e.target.value)}
                    />
                  </label>
                </div>
                <p className={styles.guidedMeaning}>
                  Vai {describeGuidedMeaning(guidedOp, guidedNum)} →{' '}
                  <code>{`return valor ${guidedOp} ${guidedNum.trim() || '?'};`}</code>
                </p>
              </div>
            )}
          </div>

          {testRun.errorMsg && (
            <p id="sandbox-input-error" className={styles.sandboxError} role="alert">
              {testRun.errorMsg}
            </p>
          )}

          <div className={styles.sandboxControls}>
            <button type="submit" className={styles.runBtn}>
              ▶ Executar testes
            </button>
            <button
              type="button"
              className={styles.ghostBtn}
              aria-expanded={hintStep > 0}
              aria-controls="sandbox-local-hint"
              onClick={() => setHintStep((prev) => advanceHintStep(prev))}
            >
              {hintStep === 0 ? 'Pedir pista (1/3)' : hintStep < 3 ? `Próxima pista (${hintStep}/3)` : 'Ocultar pistas'}
            </button>
            <button type="button" className={styles.ghostBtn} onClick={() => selectChallenge(activeChallengeId)}>
              Restaurar
            </button>
          </div>

          <div className={styles.srOnly} role="status" aria-live="polite" aria-atomic="true">
            {testRun.ran
              ? testRun.errorMsg
                ? testRun.errorMsg
                : `${testRun.passedCount} de ${challenge.cases.length} testes aprovados.`
              : 'Aguardando execução dos testes.'}
          </div>

          <div ref={sandboxTestsRef} className={styles.testGrid}>
            {testRun.cases.map((item) => {
              const statusClass = !testRun.ran
                ? ''
                : testRun.errorMsg
                  ? styles.testCellWarn
                  : item.ok
                    ? styles.testCellPass
                    : styles.testCellFail;
              return (
                <div key={item.input} className={`${styles.testCell} ${statusClass}`}>
                  <strong>
                    {item.input} → {item.actual}
                  </strong>
                  <small>
                    Esperado: {item.expected}{' '}
                    {!testRun.ran
                      ? '· aguardando'
                      : testRun.errorMsg
                        ? '· erro de sintaxe'
                        : item.ok
                          ? '· correto'
                          : '· revisar'}
                  </small>
                </div>
              );
            })}
          </div>

          {hintStep > 0 && (
            <div id="sandbox-local-hint" className={styles.socraticBox}>
              <span className={styles.socraticLabel}>Pista local {hintStep}/3</span>
              <p>{challenge.hints[hintStep - 1]}</p>
            </div>
          )}

          <details className={styles.grammarDetails}>
            <summary>O que este editor aceita?</summary>
            <p>
              {challenge.isComparison
                ? 'Apenas comparações simples: valor, números (use ponto para decimais) e operadores >, >=, <, <=, ===, !==. Não executa JavaScript completo.'
                : 'Apenas expressões simples: valor, números (use ponto para decimais) e operadores +, -, *, /. Não executa JavaScript completo.'}
            </p>
          </details>

          {testRun.ran && !testRun.errorMsg && testRun.passedCount === challenge.cases.length && (
            <div ref={signupRevealRef} className={styles.signupReveal} role="status">
              <div className={styles.signupRevealHead}>
                <div className={styles.signupRevealTitle}>
                  <span className={styles.successBadgeIcon} aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                      <path
                        ref={successCheckPathRef}
                        d="M3.5 8.5L6.5 11.5L12.5 4.5"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <div>
                    <strong>3/3 em &ldquo;{challenge.name}&rdquo;.</strong>
                    <span>
                      Estas respostas somem ao recarregar. Na conta grátis você salva o histórico e usa o sandbox completo.
                    </span>
                  </div>
                </div>

                <div className={styles.signupRevealActions}>
                  {nextChallenge && (
                    <button
                      type="button"
                      className={styles.toggleAction}
                      onClick={() => selectChallenge(nextChallenge)}
                    >
                      Próximo: {CHALLENGES[nextChallenge].name} →
                    </button>
                  )}
                  <TrackedLink className={styles.primaryBtn} href="/register" ctaId="proto_sandbox_signup" event="sandbox_cta">
                    Salvar histórico grátis <span className={styles.ctaArrow} aria-hidden="true">↗</span>
                  </TrackedLink>
                </div>
              </div>

              <div className={styles.explainBox}>
                <span className={styles.socraticLabel}>Registro de raciocínio (local, sem IA)</span>
                <textarea
                  className={styles.explainTextarea}
                  aria-label="Explique com suas palavras por que sua regra funciona"
                  placeholder="Escreva por que sua expressão passa também no caso limite (ex.: 0 ou 18)..."
                  value={explainText}
                  onChange={(e) => setExplainText(e.target.value)}
                />
                <div className={styles.explainChecks}>
                  {(['Expliquei a regra que usei', 'Citei um caso comum e um limite', 'Apontei uma alternativa ou restrição'] as const).map(
                    (label, i) => (
                      <label key={label}>
                        <input
                          type="checkbox"
                          checked={explainChecks[i]}
                          onChange={(e) => {
                            const next: [boolean, boolean, boolean] = [...explainChecks] as [boolean, boolean, boolean];
                            next[i] = e.target.checked;
                            setExplainChecks(next);
                          }}
                        />
                        {label}
                      </label>
                    ),
                  )}
                </div>
              </div>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
