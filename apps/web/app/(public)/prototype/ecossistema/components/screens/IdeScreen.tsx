'use client';

import { useEffect, useRef, useState } from 'react';
import { getIdeExercise } from '../../ecosystem-data';
import styles from '../../ecosystem.module.css';
import { CodeSnippet } from '../CodeSnippet';
import { ProtoIcon } from '../shared/ProtoIcon';
import type { ScreenComponentProps } from '../shared/ScreenProps';

export function IdeScreen({
  sharedState,
  onUpdateSharedState,
  onNavigate,
  onAnnounce,
}: ScreenComponentProps) {
  const exercise = getIdeExercise(sharedState.activeExerciseId);
  const [leftTab, setLeftTab] = useState<'enunciado' | 'conceito'>('enunciado');
  const [showAnalogy, setShowAnalogy] = useState(false);
  const [quizChoice, setQuizChoice] = useState<string | null>(null);
  const [code, setCode] = useState(exercise.starterCode);
  const [runState, setRunState] = useState<'idle' | 'running' | 'passed' | 'failed' | 'unavailable'>(
    sharedState.ideSolved && exercise.id === 'aplicar-taxa' ? 'passed' : 'idle'
  );
  const [commitDone, setCommitDone] = useState(false);
  const [hintLevel, setHintLevel] = useState<1 | 2 | 3>(sharedState.defaultHintLevel);
  const [provenanceMode, setProvenanceMode] = useState<'llm' | 'heuristic'>('heuristic');
  const runTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCode(exercise.starterCode);
    setRunState('idle');
    setCommitDone(false);
  }, [exercise.id, exercise.starterCode]);

  useEffect(() => {
    setHintLevel(sharedState.defaultHintLevel);
  }, [sharedState.defaultHintLevel]);

  useEffect(() => {
    return () => {
      if (runTimerRef.current !== null) {
        window.clearTimeout(runTimerRef.current);
      }
    };
  }, []);

  const runTests = () => {
    if (runTimerRef.current !== null) {
      window.clearTimeout(runTimerRef.current);
    }
    setRunState('running');
    onAnnounce('Executando código no sandbox isolado...');
    runTimerRef.current = window.setTimeout(() => {
      const passed = exercise.requiredTokens.every((token) => code.includes(token));
      setRunState(passed ? 'passed' : 'failed');
      if (passed && !sharedState.ideSolved) {
        onUpdateSharedState({
          ideSolved: true,
          xpEarned: sharedState.xpEarned + 80,
        });
      }
      onAnnounce(
        passed
          ? 'Todos os testes visíveis e ocultos passaram. Atividade #9 liberada na trilha.'
          : exercise.failureHint
      );
    }, 350);
  };

  const simulateUnavailable = () => {
    if (runTimerRef.current !== null) {
      window.clearTimeout(runTimerRef.current);
    }
    setRunState('unavailable');
    onAnnounce('Sandbox indisponível: falha fechada sem execução local e sem XP.');
  };

  return (
    <div className={styles.grid2} style={{ alignItems: 'start' }}>
      <section className={`${styles.surfaceCard} ${styles.stack}`}>
        <div className={styles.rowBetween}>
          <div className={styles.chipRow} role="tablist" aria-label="Painel de apoio ao exercício">
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === 'enunciado'}
              className={`${styles.chip} ${leftTab === 'enunciado' ? styles.chipActive : ''}`}
              onClick={() => setLeftTab('enunciado')}
            >
              <ProtoIcon name="terminal" size={12} />
              <span>Enunciado</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === 'conceito'}
              className={`${styles.chip} ${leftTab === 'conceito' ? styles.chipActive : ''}`}
              onClick={() => setLeftTab('conceito')}
            >
              <ProtoIcon name="book" size={12} />
              <span>Conceito</span>
            </button>
          </div>
          <span className={styles.badgeNeutral}>{exercise.visibleTests.length} visíveis · 3 ocultos</span>
        </div>

        {leftTab === 'enunciado' ? (
          <>
            <h2 className={styles.cardHeading}>Enunciado: {sharedState.activeIdeTitle}</h2>
            <p className={styles.bodyText}>{exercise.prompt}</p>

            <div className={styles.wellBox}>
              <strong style={{ fontSize: 13 }}>Casos de teste visíveis</strong>
              <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 12, color: 'var(--body)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                {exercise.visibleTests.map((t) => (
                  <li key={t.input}>
                    <code className={styles.mono}>{t.input}</code> → <code className={styles.mono}>{t.expected}</code>
                  </li>
                ))}
              </ul>
              <p className={styles.metaText} style={{ marginTop: 10 }}>
                + 3 casos ocultos avaliados apenas no servidor (entradas e saídas não são expostas).
              </p>
            </div>

            <div className={`${styles.wellBox} ${styles.stackSm}`}>
              <div className={styles.rowBetween}>
                <strong style={{ fontSize: 13 }}>Tutora Lumi · Socrática</strong>
                <button
                  type="button"
                  className={styles.chip}
                  onClick={() => setProvenanceMode((m) => (m === 'heuristic' ? 'llm' : 'heuristic'))}
                  title="Alternar prévia de proveniência"
                >
                  Proveniência: {provenanceMode === 'llm' ? 'LLM' : 'Heurística'}
                </button>
              </div>
              <div className={styles.chipRow} role="group" aria-label="Nível de dica da Tutora Lumi">
                {([1, 2, 3] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    aria-pressed={hintLevel === lvl}
                    className={`${styles.chip} ${hintLevel === lvl ? styles.chipActive : ''}`}
                    onClick={() => setHintLevel(lvl)}
                  >
                    Nível {lvl}
                  </button>
                ))}
              </div>
              <p className={styles.bodyText}>{exercise.hints[hintLevel - 1]}</p>
            </div>
          </>
        ) : (
          <div className={styles.stackSm}>
            <h2 className={styles.cardHeading}>Retorno e cláusulas de guarda</h2>
            <p className={styles.bodyText}>
              Funções que apenas imprimem no console não podem ser testadas automaticamente. Com{' '}
              <code className={styles.mono}>return</code>, você devolve um valor verificável e interrompe entradas inválidas logo no topo.
            </p>

            <CodeSnippet
              code={`function aplicarTaxa(valor, percentual) {
  if (valor <= 0 || percentual < 0) return null;
  return Number((valor * (1 + percentual / 100)).toFixed(2));
}`}
            />

            <div className={styles.rowWrap}>
              <button
                type="button"
                className={styles.btnSecondary}
                aria-expanded={showAnalogy}
                onClick={() => setShowAnalogy((v) => !v)}
              >
                {showAnalogy ? 'Ocultar analogia' : 'Ver analogia'}
              </button>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => setLeftTab('enunciado')}
              >
                Ir para o Enunciado →
              </button>
            </div>

            {showAnalogy && (
              <div className={`${styles.wellBox} ${styles.fadeInPanel}`}>
                <strong style={{ fontSize: 13 }}>Analogia de balcão:</strong>
                <p className={styles.metaText} style={{ marginTop: 4 }}>
                  Antes de calcular a taxa na maquininha, você confere se o valor é positivo; se não for, para ali mesmo sem gerar cobrança.
                </p>
              </div>
            )}

            <div className={styles.wellBox}>
              <strong style={{ fontSize: 13 }}>
                Checagem rápida: o que <code className={styles.mono}>aplicarTaxa(100, -5)</code> retorna?
              </strong>
              <div className={styles.chipRow} style={{ marginTop: 8 }} role="group" aria-label="Verificação rápida">
                {['95', 'null', 'Exceção'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={quizChoice === opt}
                    className={`${styles.chip} ${quizChoice === opt ? styles.chipActive : ''}`}
                    onClick={() => setQuizChoice(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {quizChoice && (
                <p style={{ margin: '8px 0 0', fontSize: 12, color: quizChoice === 'null' ? 'var(--green)' : 'var(--amber)' }}>
                  {quizChoice === 'null'
                    ? 'Correto! A cláusula de guarda intercepta percentual < 0 antes do cálculo.'
                    : 'Quase: releia a linha 2 — percentual < 0 interrompe a execução e retorna null.'}
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      <section className={`${styles.surfaceCard} ${styles.stackSm}`}>
        <div className={styles.rowBetween}>
          <span className={styles.mono} style={{ fontSize: 12, color: 'var(--muted)' }}>
            solucao.js · fonte {sharedState.editorFontSize}px
          </span>
          <div className={styles.rowWrap}>
            <button type="button" className={styles.btnSecondary} onClick={() => setCode(exercise.starterCode)}>
              Restaurar código inicial
            </button>
            <button type="button" className={styles.btnSecondary} onClick={simulateUnavailable}>
              Simular indisponível
            </button>
            <button
              type="button"
              className={commitDone ? styles.btnSuccessActive : styles.btnSecondary}
              onClick={() => {
                setCommitDone(true);
                onAnnounce('Commit ilustrativo registrado no repositório.');
              }}
            >
              {commitDone ? 'Commit salvo ✓' : 'Commit Git'}
            </button>
            <button type="button" className={styles.btnPrimary} onClick={runTests}>
              {runState === 'running' ? 'Executando...' : 'Executar testes'}
            </button>
          </div>
        </div>

        <label htmlFor="proto-ide-editor" className="sr-only">
          Editor de código do protótipo
        </label>
        <textarea
          id="proto-ide-editor"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          rows={9}
          spellCheck={false}
          className={styles.codeEditor}
          style={{ fontSize: sharedState.editorFontSize }}
        />

        <div className={styles.wellBox} aria-live="polite">
          <div className={styles.rowBetween}>
            <strong style={{ fontSize: 12 }}>Saída da execução isolada</strong>
            {runState === 'passed' && <span className={styles.badgeSuccess}>6/6 aprovados · 14ms · 3.8MB</span>}
            {runState === 'failed' && <span className={styles.badgeDanger}>Falha em casos de limite</span>}
            {runState === 'unavailable' && <span className={styles.badgeWarning}>sandbox_unavailable</span>}
            {runState === 'idle' && <span className={styles.badgeNeutral}>Pronto para testar</span>}
            {runState === 'running' && <span className={styles.badgeWarning}>Executando no sandbox...</span>}
          </div>
          <p className={styles.metaText} style={{ marginTop: 8 }}>
            {runState === 'passed' &&
              'Casos visíveis (3/3) e casos ocultos (3/3) aprovados em ambiente isolado sem acesso à rede. Atividade #9 liberada na trilha!'}
            {runState === 'failed' && exercise.failureHint}
            {runState === 'unavailable' &&
              'Sandbox temporariamente indisponível: falha fechada sem execução local e sem concessão de XP.'}
            {runState === 'idle' && 'O código inicial possui uma lacuna proposital. Clique em "Executar testes" para diagnosticar.'}
            {runState === 'running' && 'Aguardando resposta do sandbox isolado...'}
          </p>
          {runState === 'passed' && (
            <div className={styles.rowWrap} style={{ marginTop: 10 }}>
              <button type="button" className={styles.btnPrimary} onClick={() => onNavigate('torre')}>
                Avançar para a Torre →
              </button>
              <button type="button" className={styles.btnSecondary} onClick={() => onNavigate('revisao')}>
                Agendar revisão
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
