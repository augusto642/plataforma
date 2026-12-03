'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { evaluateDiagnosticSession } from '../../ecosystem-data';
import styles from '../../ecosystem.module.css';
import { CodeSnippet } from '../CodeSnippet';
import { ProtoIcon } from '../shared/ProtoIcon';
import type { ScreenComponentProps } from '../shared/ScreenProps';

const DIAG_OPTIONS = ['6', '10', '12', 'undefined'] as const;
const DIAG_STEP_2_OPTIONS = ['null', '100', 'NaN', 'undefined'] as const;

export function DiagnosticoScreen({ onUpdateSharedState, onNavigate, onAnnounce }: ScreenComponentProps) {
  const [diagStep, setDiagStep] = useState<1 | 2>(1);
  const [diagChoice, setDiagChoice] = useState<string | null>(null);
  const [diagStep1Correct, setDiagStep1Correct] = useState<boolean | null>(null);
  const [diagResult, setDiagResult] = useState<ReturnType<typeof evaluateDiagnosticSession> | null>(null);
  const diagRadioRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeOptions = diagStep === 1 ? DIAG_OPTIONS : DIAG_STEP_2_OPTIONS;

  const handleDiagKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const nextIdx =
      e.key === 'ArrowRight'
        ? (idx + 1) % activeOptions.length
        : (idx - 1 + activeOptions.length) % activeOptions.length;
    setDiagChoice(activeOptions[nextIdx]);
    diagRadioRefs.current[nextIdx]?.focus();
  };

  const submitDiagStep = () => {
    if (!diagChoice) {
      onAnnounce('Selecione uma alternativa antes de avançar.');
      return;
    }
    if (diagStep === 1) {
      setDiagStep1Correct(diagChoice === '12');
      setDiagStep(2);
      setDiagChoice(null);
      onAnnounce('Etapa 1 registrada. Avançando para etapa 2 de 2.');
      return;
    }
    const res = evaluateDiagnosticSession(Boolean(diagStep1Correct), diagChoice === 'null');
    setDiagResult(res);
    onUpdateSharedState({ diagnosticCompleted: true });
    onAnnounce(res.explanation);
  };

  return (
    <div className={styles.stack}>
      <section className={`${styles.surfaceCard} ${styles.rowBetween}`}>
        <div className={styles.stackSm} style={{ gap: 2 }}>
          <span className={styles.kicker}>Calibração inicial · Sem alterar XP</span>
          <h2 className={styles.cardHeading}>Descubra o ponto ideal da sua trilha</h2>
          <p className={styles.metaText}>
            Duas leituras rápidas de código para recomendar o nível exato de partida (Inicial, Iniciante ou Intermediário).
          </p>
        </div>

        <div className={styles.moduleStepper} aria-label="Progresso do diagnóstico">
          <span className={`${styles.moduleStepPill} ${diagStep === 1 ? styles.moduleStepActive : styles.moduleStepDone}`}>
            <ProtoIcon name={diagStep === 1 ? 'code' : 'check'} size={11} />
            <span>1. Laços e soma</span>
          </span>
          <span className={`${styles.moduleStepPill} ${diagStep === 2 ? styles.moduleStepActive : ''}`}>
            <ProtoIcon name={diagResult ? 'check' : 'compass'} size={11} />
            <span>2. Cláusula de guarda</span>
          </span>
        </div>
      </section>

      <div className={`${styles.surfaceCard} ${styles.stack}`}>
        <div className={styles.rowBetween}>
          <span className={styles.badgePurple}>
            <ProtoIcon name="compass" size={11} /> Etapa {diagStep} de 2 · Leitura de código
          </span>
          <span className={styles.badgeNeutral}>Sem penalidade</span>
        </div>

        {diagStep === 1 ? (
          <>
            <h2 className={styles.cardHeading}>O que este trecho retorna para soma([2, 4, 6])?</h2>
            <CodeSnippet
              code={`function soma(lista) {
  let total = 0;
  for (const n of lista) {
    total += n;
  }
  return total;
}`}
            />
          </>
        ) : (
          <>
            <h2 className={styles.cardHeading}>O que aplicarTaxa(0, 10) deve retornar com cláusula de guarda?</h2>
            <CodeSnippet
              code={`function aplicarTaxa(valor, percentual) {
  if (valor <= 0 || percentual < 0) return null;
  return valor * (1 + percentual / 100);
}`}
            />
          </>
        )}

        <div className={styles.chipRow} role="radiogroup" aria-label="Alternativas do diagnóstico">
          {activeOptions.map((opt, idx) => {
            const isSelected = diagChoice === opt;
            const rovingTabIndex = isSelected || (diagChoice === null && idx === 0) ? 0 : -1;
            return (
              <button
                key={opt}
                ref={(el) => {
                  diagRadioRefs.current[idx] = el;
                }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={rovingTabIndex}
                className={`${styles.chip} ${isSelected ? styles.chipActive : ''}`}
                onClick={() => setDiagChoice(opt)}
                onKeyDown={(e) => handleDiagKeyDown(e, idx)}
              >
                {opt}
              </button>
            );
          })}
        </div>

        <div className={styles.rowBetween}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => {
              if (diagStep === 2 && !diagResult) {
                setDiagStep(1);
                setDiagChoice(null);
              } else {
                onNavigate('courses');
              }
            }}
          >
            {diagStep === 2 && !diagResult ? '← Etapa anterior' : 'Voltar ao catálogo'}
          </button>
          <button type="button" className={styles.btnPrimary} onClick={submitDiagStep}>
            <span>{diagStep === 1 ? 'Próxima etapa' : 'Gerar recomendação inicial'}</span>
            <ProtoIcon name="arrowRight" size={13} />
          </button>
        </div>

        {!diagChoice && !diagResult && (
          <p className={styles.metaText}>
            Selecione uma alternativa (ou navegue com ←/→ no teclado) para calibrar sua trilha.
          </p>
        )}

        {diagResult && (
          <div className={`${styles.wellBox} ${styles.stackSm} ${styles.fadeInPanel}`} role="status">
            <div className={styles.rowWrap}>
              <span className={diagResult.correct ? styles.badgeSuccess : styles.badgeWarning}>
                <ProtoIcon name={diagResult.correct ? 'check' : 'compass'} size={11} />
                {diagResult.correct ? 'Leitura precisa' : 'Revisão recomendada'}
              </span>
            </div>
            <p className={styles.bodyText}>{diagResult.explanation}</p>
            <div>
              <button type="button" className={styles.btnPrimary} onClick={() => onNavigate('trilha')}>
                <span>Ir para a trilha recomendada</span>
                <ProtoIcon name="arrowRight" size={13} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
