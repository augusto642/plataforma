'use client';

import { useEffect, useRef, useState } from 'react';
import type { InteractiveLesson } from '@plataforma/contracts';
import { executePractice, type PracticeResult } from '../ide/practice';
import styles from './lesson.module.css';

export function LessonExample({ activityId, example }: { activityId: string; example: InteractiveLesson['example'] }) {
  const [code, setCode] = useState(example.code);
  const [stdin, setStdin] = useState(example.stdin);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function run() {
    if (running || !code.trim()) return;
    const controller = new AbortController();
    request.current = controller;
    setRunning(true);
    setResult(null);
    setError('');
    try {
      const response = await executePractice(activityId, code, stdin, controller.signal);
      if (!controller.signal.aborted) setResult(response);
    } catch {
      if (!controller.signal.aborted) setError('Não foi possível executar o exemplo. Tente novamente.');
    } finally {
      if (!controller.signal.aborted) setRunning(false);
    }
  }

  return <>
    <label className={styles.exampleLabel}>Experimente o exemplo
      <textarea rows={8} maxLength={12000} value={code} onChange={(event) => setCode(event.target.value)} />
    </label>
    <label className={styles.exampleLabel}>Entrada do exemplo
      <textarea rows={2} maxLength={1000} value={stdin} onChange={(event) => setStdin(event.target.value)} />
    </label>
    <span className={styles.kicker}>SAÍDA ESPERADA</span>
    <pre>{example.expectedOutput || '(sem saída)'}</pre>
    <div className={styles.controls}>
      <button type="button" disabled={running || !code.trim()} onClick={() => void run()}>{running ? 'Executando...' : 'Executar exemplo'}</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {result && <div role="status">
      <p>{result.status === 'passed' ? 'Execução concluída.' : `Falha na execução (${result.kind}).`}</p>
      {result.stdout && <pre>{result.stdout}</pre>}
      {result.stderr && <pre>{result.stderr}</pre>}
      {result.errorMessage && <p>{result.errorMessage}</p>}
    </div>}
    <p>A execução é uma exploração formativa; não vale nota nem XP.</p>
  </>;
}
