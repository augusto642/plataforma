'use client';

import React, { useEffect, useRef, useState } from 'react';
import { IdeEditorPane } from '../ide/components/IdeEditorPane';
import { executePlayground, type PracticeResult } from '../ide/practice';

const STARTER = `// Prática independente: implemente debounce(fn, delay).
function debounce(fn, delay = 300) {
  // Cancele o temporizador anterior e agende fn com os argumentos recebidos.
}
`;

const SUCCESS_MARKER = 'NEXUS_DEBOUNCE_TESTS_PASSED';

export function debounceTestProgram(code: string): string {
  return `${code}
;(async () => {
  if (typeof debounce !== 'function') throw new Error('debounce não foi definida.');
  let calls = 0;
  let lastArgs = [];
  const debounced = debounce((...args) => { calls++; lastArgs = args; }, 50);
  if (typeof debounced !== 'function') throw new Error('debounce não retornou uma função.');
  debounced('a');
  debounced('b');
  debounced('c');
  await new Promise((resolve) => setTimeout(resolve, 120));
  if (calls !== 1) throw new Error(\`Esperado 1 disparo após 3 chamadas rápidas; houve \${calls}.\`);
  console.log('✓ Chamadas repetidas disparam uma vez.');
  if (lastArgs.length !== 1 || lastArgs[0] !== 'c') {
    throw new Error('A última chamada deve repassar o argumento c.');
  }
  console.log('✓ Argumento da última chamada repassado.');
  console.log('${SUCCESS_MARKER}');
})().catch((error) => { console.error(error.message); process.exitCode = 1; });
`;
}

export function debounceTestsPassed(result: PracticeResult): boolean {
  return result.status === 'passed' && result.stdout.trimEnd().endsWith(SUCCESS_MARKER);
}

export function DebouncePractice() {
  const [code, setCode] = useState(STARTER);
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  function changeCode(value: string) {
    abortRef.current?.abort();
    abortRef.current = null;
    setRunning(false);
    setCode(value);
    setResult(null);
    setError(null);
  }

  async function run() {
    if (abortRef.current) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);
    setResult(null);
    setError(null);
    try {
      const response = await executePlayground('javascript', debounceTestProgram(code), '', controller.signal);
      if (!controller.signal.aborted) setResult(response);
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Não foi possível executar os testes.');
    } finally {
      if (!controller.signal.aborted) {
        abortRef.current = null;
        setRunning(false);
      }
    }
  }

  return (
    <section aria-labelledby="practice-title" className="rounded-2xl border border-[#22293F] bg-[#111420] p-5 sm:p-6 space-y-4">
      <div>
        <h2 id="practice-title" className="text-xl font-bold">Live coding · prática independente</h2>
        <p className="mt-2 text-sm text-[#CBD5E1]">Implemente debounce e teste chamadas repetidas e o repasse dos últimos argumentos. Esta prática não está vinculada à pergunta nem à avaliação da entrevista.</p>
      </div>
      <div aria-label="Editor de prática JavaScript" className="h-[380px] overflow-hidden rounded-xl border border-[#30364A]">
        <IdeEditorPane language="javascript" fileName="debounce.js" code={code} onChange={changeCode} onRun={() => void run()} isSubmitting={false} isRunning={running} hideChromeBar />
      </div>
      <button type="button" onClick={() => void run()} disabled={running} className="rounded-xl bg-[#8257E5] px-5 py-3 text-sm font-semibold text-white hover:bg-[#996DFF] disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
        {running ? 'Testando...' : 'Testar implementação'}
      </button>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {result && (
        <div role="status" className="rounded-xl border border-[#30364A] bg-[#070A12] p-4 text-sm">
          <p className="font-semibold">{debounceTestsPassed(result) ? 'Testes aprovados' : result.status === 'error' ? 'Não foi possível executar os testes' : 'Testes não aprovados'}</p>
          {(result.errorMessage || result.stderr || result.stdout) && <pre className="mt-2 whitespace-pre-wrap break-words text-[#CBD5E1]">{[result.errorMessage, result.stderr, result.stdout.replace(SUCCESS_MARKER, '').trim()].filter(Boolean).join('\n')}</pre>}
        </div>
      )}
    </section>
  );
}
