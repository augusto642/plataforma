import Image from 'next/image';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react';
import { getContextualTutorReply, type TutorContext } from '../dashboard-data';
import styles from '../dashboard-stitch.module.css';
import { Icon } from './Icon';

export function TutorDrawer({
  open,
  context,
  onClose,
  inputRef,
}: {
  open: boolean;
  context: TutorContext;
  onClose: () => void;
  inputRef: RefObject<HTMLInputElement>;
}) {
  const [hintLevel, setHintLevel] = useState<1 | 2 | 3>(1);
  const [question, setQuestion] = useState(context.prefill);
  const [submittedQuestion, setSubmittedQuestion] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    setHintLevel(1);
    setQuestion(context.prefill);
    setSubmittedQuestion('');
    setErrorMsg('');
  }, [open, context]);

  if (!open) return null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) {
      setErrorMsg('Digite uma dúvida ou escolha uma sugestão acima.');
      inputRef.current?.focus();
      return;
    }
    setErrorMsg('');
    setSubmittedQuestion(trimmed);
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key !== 'Tab' || !panelRef.current) return;
    const focusables = panelRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const replyText = submittedQuestion ? getContextualTutorReply(context, submittedQuestion) : '';

  return (
    <div className={styles.tutorOverlay}>
      <button
        type="button"
        className={styles.tutorBackdrop}
        aria-label="Fechar tutora"
        onClick={onClose}
      />
      <aside
        ref={panelRef}
        className={styles.tutorPanel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutor-title"
        onKeyDown={handleKeyDown}
      >
        <div className={styles.tutorHeader}>
          <div className={styles.tutorHeaderIdentity}>
            <Image src="/badges/achievement-socratic.svg" alt="" width={36} height={36} />
            <div>
              <span>Pista socrática · Nível {hintLevel} de 3</span>
              <h2 id="tutor-title">Tutora Lumi</h2>
            </div>
          </div>
          <button type="button" className={styles.closeButton} aria-label="Fechar" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>

        <div className={styles.tutorMetaRow}>
          <div className={styles.tutorContextChip}>
            <Icon name="sparkles" />
            <span>Contexto: {context.contextLabel}</span>
          </div>
          <span className={styles.tutorProvenance}>Simulação heurística</span>
        </div>

        <div className={styles.tutorInitialPrompt}>
          <strong>Orientação socrática</strong>
          <p>{context.hints[hintLevel - 1]}</p>
          <div className={styles.tutorLevelBar}>
            <button
              type="button"
              className={styles.tutorLevelBtn}
              disabled={hintLevel >= 3}
              onClick={() => setHintLevel((lvl) => (lvl < 3 ? ((lvl + 1) as 1 | 2 | 3) : 3))}
            >
              {hintLevel < 3
                ? `Próxima pista (Nível ${hintLevel + 1}/3)`
                : 'Nível máximo atingido (sem spoiler)'}
            </button>
          </div>
        </div>

        <div className={styles.tutorQuickChips}>
          {context.chips.map((chip) => (
            <button
              key={chip}
              type="button"
              className={styles.tutorChipBtn}
              onClick={() => {
                setQuestion(chip);
                setErrorMsg('');
              }}
            >
              {chip}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="tutor-question">O que você quer revisar?</label>
          <div className={styles.tutorInputRow}>
            <input
              ref={inputRef}
              id="tutor-question"
              value={question}
              aria-invalid={Boolean(errorMsg)}
              aria-describedby={errorMsg ? 'tutor-input-error' : undefined}
              onChange={(event) => {
                setQuestion(event.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Ex.: como usar return?"
            />
            <button type="submit" className={styles.primaryAction}>
              Enviar
            </button>
          </div>
          {errorMsg && (
            <p id="tutor-input-error" className={styles.tutorErrorMsg} role="alert">
              {errorMsg}
            </p>
          )}
        </form>

        {submittedQuestion && (
          <div className={styles.tutorAnswer} role="status" aria-live="polite">
            <strong>Resposta heurística nesta prévia</strong>
            <p>{replyText}</p>
          </div>
        )}

        <p className={styles.tutorDisclaimer}>
          Simulação heurística local — no ambiente logado, a Lumi lê seus testes do sandbox sem entregar a resposta pronta.
        </p>
      </aside>
    </div>
  );
}
