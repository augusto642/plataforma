'use client';

import React, { useEffect, useRef, useState } from 'react';
import { readInteractiveLesson } from '@plataforma/contracts';
import { executePractice, type PracticeResult } from '../practice';

export function InteractiveLesson({ activityId, payload }: { activityId: string; payload: unknown }) {
  const lesson = payload && typeof payload === 'object' && 'interactiveLesson' in payload
    ? readInteractiveLesson(payload.interactiveLesson) : null;
  const [sectionIndex, setSectionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [code, setCode] = useState(lesson?.example.code ?? '');
  const [stdin, setStdin] = useState(lesson?.example.stdin ?? '');
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  if (!lesson) return payload && typeof payload === 'object' && 'interactiveLesson' in payload
    ? <p role="alert">Não foi possível carregar esta aula interativa. Informe a equipe responsável.</p> : null;
  const section = lesson.sections[sectionIndex];
  const answer = answers[sectionIndex];
  async function run() {
    if (running) return;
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
  return <section className="mt-7 space-y-4 rounded-xl border border-[#41534a] bg-[#1b2c22] p-4 text-sm" aria-label="Aula interativa">
    <h2 className="text-lg font-semibold text-[#edf5ef]">Explore a aula</h2>
    <p>Etapa {sectionIndex + 1} de {lesson.sections.length}</p>
    <h3 className="font-semibold text-[#c1e8ca]">{section.title}</h3>
    <p className="whitespace-pre-wrap">{section.content}</p>
    <fieldset className="space-y-2">
      <legend className="mb-2 font-semibold">{section.question.prompt}</legend>
      {section.question.options.map((option, index) => <label className="flex items-start gap-2" key={index}>
        <input type="radio" name={`lesson-question-${activityId}-${sectionIndex}`} checked={answer === index}
          onChange={() => setAnswers((previous) => ({ ...previous, [sectionIndex]: index }))} />
        <span>{option}</span>
      </label>)}
    </fieldset>
    {answer !== undefined && <p role="status">{answer === section.question.correctIndex ? 'Correto. ' : 'Ainda não. '}
      {section.question.explanation}</p>}
    <div className="flex gap-2">
      <button type="button" disabled={sectionIndex === 0} onClick={() => setSectionIndex(sectionIndex - 1)} className="rounded border border-[#779b7e] px-3 py-2 disabled:opacity-40">Anterior</button>
      <button type="button" disabled={sectionIndex === lesson.sections.length - 1} onClick={() => setSectionIndex(sectionIndex + 1)} className="rounded border border-[#779b7e] px-3 py-2 disabled:opacity-40">Próxima etapa</button>
    </div>
    <p>As perguntas e a execução são práticas formativas: não valem nota nem XP.</p>
    <label className="block font-semibold">Experimente o código
      <textarea className="mt-2 w-full rounded border border-[#779b7e] bg-[#121b1a] p-2 font-mono" rows={8} maxLength={12000} value={code} onChange={(event) => setCode(event.target.value)} />
    </label>
    <label className="block">Entrada do exemplo
      <textarea className="mt-2 w-full rounded border border-[#779b7e] bg-[#121b1a] p-2 font-mono" rows={2} maxLength={1000} value={stdin} onChange={(event) => setStdin(event.target.value)} />
    </label>
    <button type="button" disabled={running || !code.trim()} onClick={run} className="rounded border border-[#779b7e] px-3 py-2 disabled:opacity-40">{running ? 'Executando...' : 'Executar exemplo'}</button>
    {error && <p role="alert">{error}</p>}
    {result && <div role="status"><p>{result.status === 'passed' ? 'Execução concluída.' : `Falha na execução (${result.kind}).`}</p>
      {result.stdout && <pre className="whitespace-pre-wrap">{result.stdout}</pre>}
      {result.stderr && <pre className="whitespace-pre-wrap">{result.stderr}</pre>}
      {result.errorMessage && <p>{result.errorMessage}</p>}</div>}
  </section>;
}
