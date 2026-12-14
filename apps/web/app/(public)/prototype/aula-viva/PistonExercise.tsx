'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import styles from './aula-viva.module.css';
import { judgeExecution, runInSandbox, type Exercise, type RunOutcome, type Verdict } from './piston';

const INDENT = '    ';

function verdictTone(verdict: Verdict): 'good' | 'warn' | 'bad' {
  if (verdict.kind === 'correct') return 'good';
  if (verdict.kind === 'needs_loop' || verdict.kind === 'wrong_output' || verdict.kind === 'no_output') return 'warn';
  return 'bad';
}

function VerdictMessage({ verdict, expected }: { verdict: Verdict; expected: string }) {
  switch (verdict.kind) {
    case 'correct':
      return <><strong>Saída correta, e com um laço.</strong><p>Seu programa foi executado no sandbox e mostrou exatamente o esperado.</p></>;
    case 'needs_loop':
      return <><strong>A saída confere, mas falta o laço.</strong><p>O desafio pede um for. Tente chegar ao resultado percorrendo a lista, sem escrever o número direto.</p></>;
    case 'wrong_output':
      return <><strong>A saída ainda não é a esperada.</strong><p>Seu programa mostrou <code>{verdict.received}</code>; o esperado era <code>{expected}</code>. {verdict.hint}</p></>;
    case 'no_output':
      return <><strong>O programa rodou, mas não mostrou nada.</strong><p>A linha com print(...) continua no código e fora de comentários?</p></>;
    case 'program_error':
      return verdict.error
        ? <><strong>{verdict.error.name}{verdict.error.line ? ` na linha ${verdict.error.line}` : ''}</strong><p>{verdict.error.explanation}</p></>
        : <><strong>O programa parou com um erro.</strong><p>Leia a mensagem abaixo: a última linha costuma dizer o tipo do erro e o motivo.</p></>;
    case 'timeout':
      return <><strong>A execução passou do tempo limite.</strong><p>O sandbox interrompeu o programa. Existe algum laço que nunca termina?</p></>;
    case 'output_limit':
      return <><strong>O programa gerou saída demais.</strong><p>O sandbox interrompeu a execução. Confira se algum print está repetindo sem parar.</p></>;
    case 'sandbox_unavailable':
      return <><strong>O sandbox está indisponível agora.</strong><p>Seu código não foi executado e nada foi avaliado. Tente de novo em instantes.{verdict.message ? ` Detalhe: ${verdict.message}` : ''}</p></>;
    default:
      return <><strong>O código não foi executado.</strong><p>{verdict.message}</p></>;
  }
}

function OutcomeMessage({ outcome }: { outcome: Exclude<RunOutcome, { state: 'executed' }> }) {
  switch (outcome.state) {
    case 'unauthenticated':
      return <><strong>Entre na sua conta para executar.</strong><p>O sandbox só aceita execuções de contas conectadas. Seu código não foi executado. <Link href="/login">Entrar na plataforma</Link></p></>;
    case 'rate_limited':
      return <><strong>Muitas execuções em pouco tempo.</strong><p>Seu código não foi executado. Aguarde um minuto e tente de novo.</p></>;
    case 'rejected':
      return <><strong>O servidor não aceitou esta execução.</strong><p>Seu código não foi executado e nada foi avaliado.</p></>;
    default:
      return <><strong>Não foi possível falar com a plataforma.</strong><p>Seu código não foi executado. Confira a conexão e tente de novo.</p></>;
  }
}

/** Exercício com execução real: o código é enviado ao sandbox Piston pela API. */
export function PistonExercise({ exercise, number }: { exercise: Exercise; number: number }) {
  const [code, setCode] = useState(exercise.starter);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ outcome: RunOutcome; code: string } | null>(null);
  const [hints, setHints] = useState(0);
  const request = useRef<AbortController | null>(null);
  const tabLeaves = useRef(false);
  const titleId = `exercise-${exercise.id}`;
  const lineCount = code.split('\n').length;

  useEffect(() => () => request.current?.abort(), []);

  async function run() {
    if (running || !code.trim()) return;
    const controller = new AbortController();
    request.current = controller;
    const submitted = code;
    setRunning(true);
    setResult(null);
    try {
      const outcome = await runInSandbox(submitted, controller.signal);
      if (!controller.signal.aborted) setResult({ outcome, code: submitted });
    } catch {
      if (!controller.signal.aborted) setResult({ outcome: { state: 'unreachable' }, code: submitted });
    } finally {
      if (!controller.signal.aborted) setRunning(false);
    }
  }

  function insert(target: HTMLTextAreaElement, text: string) {
    target.setRangeText(text, target.selectionStart, target.selectionEnd, 'end');
    setCode(target.value);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    const target = event.currentTarget;
    if (event.key === 'Escape') {
      tabLeaves.current = true;
      return;
    }
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void run();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Tab') {
      if (tabLeaves.current || event.shiftKey) return;
      event.preventDefault();
      insert(target, INDENT);
      return;
    }
    if (event.key === 'Shift') return;
    tabLeaves.current = false;
    if (event.key === 'Enter') {
      event.preventDefault();
      const before = target.value.slice(0, target.selectionStart);
      const line = before.slice(before.lastIndexOf('\n') + 1);
      const indent = (/^[ \t]*/.exec(line)?.[0] ?? '') + (line.trimEnd().endsWith(':') ? INDENT : '');
      insert(target, `\n${indent}`);
    }
  }

  const executed = result?.outcome.state === 'executed' ? result.outcome.execution : null;
  const verdict = executed && result ? judgeExecution(exercise, result.code, executed) : null;
  const tone = verdict ? verdictTone(verdict) : 'bad';

  return <section className={styles.exercise} aria-labelledby={titleId}>
    <header className={styles.exerciseHead}>
      <span className={styles.exerciseNumber}>{number}</span>
      <div>
        <span className={styles.kicker}>EXERCÍCIO COM EXECUÇÃO REAL</span>
        <h3 id={titleId}>{exercise.title}</h3>
      </div>
    </header>
    <p className={styles.exerciseStatement}>{exercise.statement}</p>
    <p className={styles.expected}>Saída esperada: <code>{exercise.expected}</code></p>

    <div className={styles.ide}>
      <div className={styles.codeBar}>
        <span><i aria-hidden="true" /> exercicio.py</span>
        <span>Python · sandbox Piston</span>
      </div>
      <div className={styles.ideBody}>
        <div className={styles.gutter} aria-hidden="true">
          {Array.from({ length: lineCount }, (_, index) => <span key={index}>{index + 1}</span>)}
        </div>
        <textarea
          aria-label={`Código do exercício ${number}`} aria-describedby={`${titleId}-keys`}
          spellCheck={false} autoCapitalize="off" autoCorrect="off" wrap="off" maxLength={12000}
          rows={Math.max(7, lineCount)} value={code}
          onChange={(event) => setCode(event.target.value)} onKeyDown={onKeyDown}
          onBlur={() => { tabLeaves.current = false; }} />
      </div>
    </div>
    <p className={styles.keys} id={`${titleId}-keys`}>Tab indenta · Esc e depois Tab sai do editor · Ctrl+Enter executa</p>

    <div className={styles.exerciseActions}>
      <button type="button" className={styles.primary} onClick={() => void run()} disabled={running || !code.trim()}>
        {running ? 'Executando no sandbox...' : 'Executar no sandbox'}
      </button>
      <button type="button" onClick={() => { setCode(exercise.starter); setResult(null); }} disabled={running}>Restaurar código inicial</button>
      <button type="button" onClick={() => setHints((value) => Math.min(value + 1, exercise.hints.length))} disabled={hints >= exercise.hints.length}>
        {hints === 0 ? 'Preciso de uma dica' : hints >= exercise.hints.length ? 'Todas as dicas abertas' : `Outra dica (${hints} de ${exercise.hints.length})`}
      </button>
    </div>

    {hints > 0 && <ol className={styles.hints} aria-live="polite">
      {exercise.hints.slice(0, hints).map((hint) => <li key={hint}>{hint}</li>)}
    </ol>}

    <div className={styles.result} role="status" aria-live="polite" data-tone={result ? tone : undefined}>
      {running && <p className={styles.runningNote}>Enviando seu código ao sandbox...</p>}
      {result && result.outcome.state !== 'executed' && <div className={styles.verdict}><OutcomeMessage outcome={result.outcome} /></div>}
      {verdict && executed && <>
        <div className={styles.verdict}><VerdictMessage verdict={verdict} expected={exercise.expected} /></div>
        {verdict.kind !== 'sandbox_unavailable' && verdict.kind !== 'not_executed' && <div className={styles.terminal}>
          <span className={styles.tag}>SAÍDA DO SEU PROGRAMA</span>
          <pre>{executed.stdout || '(nenhuma saída)'}</pre>
          {executed.stderr && <>
            <span className={styles.tag}>MENSAGEM DE ERRO DO PYTHON</span>
            <pre className={styles.stderr}>{executed.stderr}</pre>
          </>}
          <small>Executado no sandbox em {executed.durationMs} ms.</small>
        </div>}
      </>}
    </div>
    <small className={styles.disclaimer}>Retorno formativo: confere apenas a saída mostrada. Nada é salvo e não há nota nem XP nesta prévia.</small>
  </section>;
}
