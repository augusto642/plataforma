'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext';
import { appendTranscript } from '../../../hooks/voice-support';
import {
  answerInterview,
  finishInterview,
  getInterviewSession,
  type InterviewReport,
  type InterviewSession,
} from '../../../lib/interview';
import { InterviewVoiceControls } from '../InterviewVoiceControls';
import { DebouncePractice } from '../DebouncePractice';
import { criterionLabel, INTERVIEW_TURN_CAP, orderedEvaluationEntries } from '../session-view';

export default function EntrevistaSessaoPage() {
  const params = useParams();
  const id = (params?.id as string | undefined) ?? '';
  const { user, isLoading } = useAuth();
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [report, setReport] = useState<InterviewReport | null>(null);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (isLoading) return;
    if (!user || !id) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    getInterviewSession(id)
      .then((result) => {
        if (cancelled) return;
        setSession(result);
        setReport(result.report);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [user, isLoading, id, reload]);

  async function send() {
    if (!answer.trim() || sending || finishing) return;
    setError(null);
    setSending(true);
    try {
      setSession(await answerInterview(id, answer.trim()));
      setAnswer('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar a resposta.');
    } finally {
      setSending(false);
    }
  }

  async function finish() {
    setError(null);
    setFinishing(true);
    try {
      const result = await finishInterview(id);
      setReport(result);
      setSession((previous) => previous ? { ...previous, status: 'completed', report: result } : previous);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível gerar o relatório.');
    } finally {
      setFinishing(false);
    }
  }

  const buttonClass = 'inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold bg-[#8257E5] text-white hover:bg-[#996DFF] disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
  if (isLoading || (user && loading)) return <main className="min-h-screen bg-[#070A12] p-8 text-white" role="status">Carregando entrevista...</main>;
  if (!user) return <main className="min-h-screen bg-[#070A12] p-8 text-white"><h1 className="text-xl font-bold">Faça login para treinar</h1><p className="my-4">A sessão de entrevista fica na sua conta.</p><Link className={buttonClass} href="/login">Entrar</Link></main>;
  if (!session) return <main className="min-h-screen bg-[#070A12] p-8 text-white"><p role="alert">{error || 'Sessão não encontrada.'}</p><button className={`${buttonClass} mt-4`} onClick={() => setReload((value) => value + 1)}>Tentar novamente</button> <Link href="/entrevista" className="underline">Voltar</Link></main>;

  const isActive = session.status === 'active';
  const candidateCount = session.turns.filter((turn) => turn.role === 'candidate').length;
  const canSend = isActive && !sending && !finishing && !!answer.trim() && candidateCount < INTERVIEW_TURN_CAP;
  const lastQuestion = [...session.turns].reverse().find((turn) => turn.role === 'interviewer');

  return (
    <div className="min-h-screen bg-[#070A12] text-[#F4F4F5]">
      <header className="border-b border-[#22293F] px-5 py-4">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link href="/entrevista" className="text-sm text-[#C4B5FD] hover:text-white">← Voltar às entrevistas</Link>
          <span className="text-xs text-[#94A3B8]">{isActive ? 'Sessão em andamento' : 'Sessão finalizada'}</span>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-5 py-8 space-y-6">
        <div>
          <p className="text-xs uppercase tracking-wider text-[#A379FF]">Carreira · Simulador de entrevista</p>
          <h1 className="text-2xl font-bold mt-2">Entrevista {session.mode === 'technical' ? 'técnica' : 'comportamental'}{session.track ? ` · ${session.track}` : ''}</h1>
          <p className="text-sm text-[#94A3B8] mt-2">Treine suas respostas por texto ou voz. A transcrição pode ser revisada antes do envio.</p>
        </div>
        {error && <p role="alert" className="rounded-xl border border-red-900 bg-red-950/30 p-4 text-sm text-red-300">{error}</p>}

        <section aria-label="Conversa da entrevista" className="overflow-hidden rounded-3xl border border-[#22293F] bg-[#111420]">
          <div className="relative h-48 sm:h-64 bg-[#161B2E]">
            <Image src="/entrevista/recrutador.jpg" alt="" fill sizes="(max-width: 896px) 100vw, 896px" className="object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#111420] to-transparent" />
            <p className="absolute bottom-4 left-5 text-sm font-semibold">Simulação de entrevista</p>
          </div>
          <div className="p-5 sm:p-6 space-y-4">
            {session.turns.map((turn) => (
              <div key={turn.id} className={`rounded-2xl p-4 ${turn.role === 'interviewer' ? 'bg-[#1A1E2D]' : 'bg-[#8257E5]/15 border border-[#8257E5]/30'}`}>
                <p className="text-xs font-bold text-[#C4B5FD] mb-2">{turn.role === 'interviewer' ? 'Entrevistador' : 'Sua resposta'}</p>
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{turn.content}</p>
                {turn.evaluation && <ul className="mt-3 space-y-1 text-xs text-[#CBD5E1]">{orderedEvaluationEntries(turn.evaluation, session.mode).map(([key, value]) => <li key={key}><strong>{criterionLabel(key)}</strong> — {value.evidence}</li>)}</ul>}
              </div>
            ))}
            {session.turns.length === 0 && <p className="text-sm text-[#94A3B8]">Nenhuma pergunta disponível nesta sessão.</p>}
          </div>
          {isActive && (
            <div className="border-t border-[#22293F] p-5 sm:p-6 space-y-4">
              <InterviewVoiceControls questionText={lastQuestion?.content ?? null} onTranscript={(text) => setAnswer((previous) => appendTranscript(previous, text))} disabled={sending || finishing} />
              <label htmlFor="interview-answer" className="block text-sm font-semibold">Sua resposta</label>
              <textarea id="interview-answer" value={answer} onChange={(event) => setAnswer(event.target.value)} onKeyDown={(event) => {
                if (event.key === 'Enter' && event.shiftKey) {
                  event.preventDefault();
                  if (canSend) void send();
                }
              }} rows={4} maxLength={8000} placeholder="Digite ou transcreva sua resposta..." className="w-full rounded-xl border border-[#30364A] bg-[#070A12] p-3 text-sm text-white focus:outline focus:outline-2 focus:outline-[#A379FF]" />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#94A3B8]">{candidateCount}/{INTERVIEW_TURN_CAP} respostas · Shift+Enter para enviar</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => void finish()} disabled={finishing || sending || candidateCount === 0} className="rounded-xl border border-[#565D73] px-4 py-3 text-sm font-semibold disabled:opacity-50">{finishing ? 'Gerando relatório...' : 'Finalizar entrevista'}</button>
                  <button type="button" onClick={() => void send()} disabled={!canSend} className={buttonClass}>{sending ? 'Enviando...' : 'Enviar resposta'}</button>
                </div>
              </div>
            </div>
          )}
        </section>
        <DebouncePractice />
        {report && (
          <section aria-labelledby="report-title" className="rounded-2xl border border-[#22293F] bg-[#111420] p-6 space-y-4">
            <h2 id="report-title" className="text-xl font-bold">Relatório</h2>
            <div><h3 className="font-semibold">Avaliação por critério</h3><ul className="mt-2 space-y-1 text-sm text-[#CBD5E1]">{orderedEvaluationEntries(report.scores, session.mode).map(([key, value]) => <li key={key}><strong>{criterionLabel(key)}</strong> — {value.evidence}</li>)}</ul></div>
            {([['Pontos fortes', report.strengths], ['Pontos fracos', report.gaps], ['O que estudar em seguida', report.nextSteps]] as const).map(([title, items]) => <div key={title}><h3 className="font-semibold">{title}</h3><ul className="mt-2 list-disc list-inside text-sm text-[#CBD5E1]">{items.map((item, index) => <li key={index}>{item}</li>)}</ul></div>)}
          </section>
        )}
        <p className="text-xs text-[#94A3B8]">Treino simulado: não substitui uma entrevista humana.</p>
      </main>
    </div>
  );
}
