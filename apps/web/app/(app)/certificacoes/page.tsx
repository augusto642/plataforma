'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../lib/apiClient';
import { makeDomainScores, type Tallies } from './scores';
import { MinhasCertificacoes } from './minhas-certificacoes';
import { MinhasMedalhas } from './minhas-medalhas';

type CertExam = { id: string; provider: string; name: string; domains: string[] };
type Attempt = {
  id: string;
  exam?: { provider: string; name: string };
  readiness: number;
  createdAt: string;
};
type Readiness = {
  readiness: number;
  readinessBand: 'ready' | 'almost-ready' | 'not-ready';
  weakestDomain: string | null;
  scores: Record<string, { correct: number; total: number; score: number }>;
};
type LoadState = 'loading' | 'ready' | 'error' | 'forbidden';

const panel = 'rounded-2xl border border-[#22293F] bg-[#0D111C]';
const secondary = 'rounded-xl border border-[#8257E5]/50 px-4 py-2 text-sm font-semibold text-[#E2D9FF] hover:bg-[#8257E5]/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD]';

export default function CertificacoesPage() {
  const [exams, setExams] = useState<CertExam[]>([]);
  const [selected, setSelected] = useState<CertExam | null>(null);
  const [tallies, setTallies] = useState<Tallies>({});
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [examState, setExamState] = useState<LoadState>('loading');
  const [historyState, setHistoryState] = useState<LoadState>('loading');
  const [result, setResult] = useState<Readiness | null>(null);
  const [resultId, setResultId] = useState<string | null>(null);
  const [resultError, setResultError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loadingResult, setLoadingResult] = useState(false);

  const select = useCallback((exam: CertExam) => {
    setSelected(exam);
    setTallies(Object.fromEntries(exam.domains.map((domain) => [domain, { correct: '', total: '' }])));
    setResult(null);
    setResultId(null);
    setResultError(false);
    setError(null);
  }, []);

  const loadExams = useCallback(async () => {
    setExamState('loading');
    try {
      const res = await apiFetch('/certprep/exams');
      if (!res.ok) throw new Error();
      const data: CertExam[] = await res.json();
      setExams(data);
      if (data.length) select(data[0]);
      else setSelected(null);
      setExamState('ready');
    } catch {
      setExamState('error');
    }
  }, [select]);

  const loadHistory = useCallback(async () => {
    setHistoryState('loading');
    try {
      const res = await apiFetch('/certprep/attempts/me');
      if (res.status === 403) {
        setHistoryState('forbidden');
        return;
      }
      if (!res.ok) throw new Error();
      setAttempts(await res.json());
      setHistoryState('ready');
    } catch {
      setHistoryState('error');
    }
  }, []);

  useEffect(() => {
    void loadExams();
    void loadHistory();
  }, [loadExams, loadHistory]);

  async function loadResult(id: string) {
    setLoadingResult(true);
    setResultError(false);
    try {
      const response = await apiFetch(`/certprep/attempts/${id}/readiness`);
      if (!response.ok) throw new Error();
      setResult(await response.json());
    } catch {
      setResultError(true);
    } finally {
      setLoadingResult(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || submitting || loadingResult) return;
    setError(null);
    const parsed = makeDomainScores(selected.domains, tallies);
    if ('error' in parsed) {
      setError(parsed.error);
      return;
    }
    setSubmitting(true);
    setResult(null);
    setResultId(null);
    setResultError(false);
    try {
      const res = await apiFetch(`/certprep/exams/${selected.id}/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domainScores: parsed.scores }),
      });
      if (res.status === 403) {
        setError('O registro de tentativas e o relatório de prontidão estão disponíveis nos planos Pro e Carreira.');
        return;
      }
      if (!res.ok) {
        setError(`Não foi possível registrar a tentativa (${res.status}). Tente novamente.`);
        return;
      }
      const attempt: { id: string } = await res.json();
      setResultId(attempt.id);
      await Promise.all([loadResult(attempt.id), loadHistory()]);
    } catch {
      setError('Não foi possível confirmar o registro. Confira suas tentativas antes de enviar novamente.');
      void loadHistory();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#070A12] font-sans text-[#F4F4F5]">
      <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 md:p-10">
        <header className="space-y-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#C4B5FD]">Carreira · Preparação</span>
          <h1 className="font-brand text-2xl font-semibold sm:text-3xl">Preparação para certificações</h1>
          <p className="max-w-3xl text-sm leading-6 text-[#CBD5E1]">
            Escolha um exame e registre seus acertos por domínio para consultar uma estimativa de prontidão.
            Esta página não aplica o simulado. A estimativa não garante aprovação nem reconhecimento pela certificadora.
          </p>
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-6">
            <section className={`${panel} overflow-hidden`} aria-labelledby="exam-heading">
              <div className="border-b border-[#22293F] bg-gradient-to-br from-[#161B2E] to-[#0D111C] p-5 sm:p-6">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#00E5FF]">Exames · Catálogo</span>
                <h2 id="exam-heading" className="mt-2 text-lg font-semibold">Escolha um exame</h2>
                <p className="mt-1 text-sm text-[#CBD5E1]">Consulte os domínios e informe os resultados que você já obteve.</p>
              </div>
              <div className="p-5 sm:p-6">
                {examState === 'loading' && <p role="status" className="text-sm text-[#CBD5E1]">Carregando exames…</p>}
                {examState === 'error' && (
                  <div className="space-y-3">
                    <p role="alert" className="text-sm text-[#FCA5A5]">Não foi possível carregar os exames.</p>
                    <button type="button" className={secondary} onClick={() => void loadExams()}>Tentar novamente</button>
                  </div>
                )}
                {examState === 'ready' && exams.length === 0 && (
                  <p className="text-sm text-[#CBD5E1]">Não há exames disponíveis no catálogo no momento.</p>
                )}
                {examState === 'ready' && exams.length > 0 && (
                  <label className="block text-sm font-medium text-[#E2E8F0]">
                    Exame
                    <select
                      value={selected?.id ?? ''}
                      disabled={submitting || loadingResult}
                      onChange={(event) => {
                        const exam = exams.find((item) => item.id === event.target.value);
                        if (exam) select(exam);
                      }}
                      className="mt-2 w-full rounded-xl border border-[#22293F] bg-[#070A12] px-3 py-3 text-sm text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C4B5FD] disabled:opacity-60"
                    >
                      {exams.map((exam) => <option key={exam.id} value={exam.id}>{exam.provider} · {exam.name}</option>)}
                    </select>
                  </label>
                )}
              </div>
            </section>

            {examState === 'ready' && selected && (
              <section className={`${panel} p-5 sm:p-6`} aria-labelledby="scores-heading">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#C4B5FD]">Resultado por domínio</span>
                <h2 id="scores-heading" className="mt-2 text-lg font-semibold">Registre sua tentativa</h2>
                <p className="mt-1 text-sm leading-6 text-[#CBD5E1]">
                  Informe os acertos e o total de questões em cada domínio. O registro e o relatório exigem Pro ou Carreira.
                </p>
                {selected.domains.length === 0 ? (
                  <p className="mt-4 text-sm text-[#CBD5E1]">Este exame ainda não tem domínios disponíveis para registro.</p>
                ) : (
                  <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
                    {selected.domains.map((domain) => (
                      <fieldset key={domain} className="min-w-0 rounded-xl border border-[#22293F] bg-[#070A12] p-4">
                        <legend className="px-1 text-sm font-semibold text-[#E2E8F0]">{domain}</legend>
                        <div className="grid grid-cols-2 gap-3">
                          {(['correct', 'total'] as const).map((field) => (
                            <label key={field} className="min-w-0 text-xs text-[#CBD5E1]">
                              {field === 'correct' ? 'Acertos' : 'Total de questões'}
                              <input
                                type="number" inputMode="numeric" min={field === 'correct' ? 0 : 1} step={1}
                                value={tallies[domain]?.[field] ?? ''}
                                onChange={(event) => setTallies((current) => ({
                                  ...current, [domain]: { ...current[domain], [field]: event.target.value },
                                }))}
                                disabled={submitting || loadingResult}
                                className="mt-1.5 w-full rounded-lg border border-[#22293F] bg-[#0D111C] px-3 py-2.5 font-mono text-sm text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C4B5FD]"
                              />
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    ))}
                    {error && <p role="alert" className="rounded-xl border border-[#F75A68]/35 bg-[#F75A68]/10 p-3 text-sm text-[#FCA5A5]">{error}</p>}
                    <button type="submit" disabled={submitting || loadingResult} className="w-full rounded-xl bg-[#8257E5] px-4 py-3 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD] disabled:opacity-60 sm:w-auto">
                      {submitting ? 'Registrando…' : 'Ver prontidão'}
                    </button>
                  </form>
                )}
              </section>
            )}

            {(loadingResult || resultError || result) && (
              <section className={`${panel} p-5 sm:p-6`} aria-labelledby="result-heading" aria-live="polite">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#04D361]">Relatório</span>
                <h2 id="result-heading" className="mt-2 text-lg font-semibold">Estimativa de prontidão</h2>
                {loadingResult && <p className="mt-3 text-sm text-[#CBD5E1]">Carregando relatório…</p>}
                {resultError && (
                  <div className="mt-3 space-y-3">
                    <p className="text-sm text-[#FCA5A5]">Tentativa registrada, mas não foi possível carregar o relatório.</p>
                    <button type="button" className={secondary} onClick={() => resultId && void loadResult(resultId)}>Tentar carregar relatório</button>
                  </div>
                )}
                {result && (
                  <div className="mt-4 space-y-3">
                    <p className="text-xl font-semibold">{Math.round(result.readiness * 100)}% · {result.readinessBand === 'ready' ? 'pronto' : result.readinessBand === 'almost-ready' ? 'quase lá' : 'não pronto'}</p>
                    <p className="text-sm text-[#CBD5E1]">Estimativa da última tentativa registrada, não uma garantia de aprovação.</p>
                    {result.weakestDomain && <p className="text-sm text-[#CBD5E1]">Domínio com menor resultado: <strong className="text-white">{result.weakestDomain}</strong></p>}
                    <ul className="space-y-2 text-sm text-[#CBD5E1]">
                      {Object.entries(result.scores).map(([domain, score]) => (
                        <li key={domain} className="rounded-lg border border-[#22293F] bg-[#070A12] p-3">{domain}: {score.correct}/{score.total} ({Math.round(score.score * 100)}%)</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}
          </div>

          <section className={`${panel} p-5 sm:p-6`} aria-labelledby="history-heading">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#C4B5FD]">Histórico</span>
            <h2 id="history-heading" className="mt-2 text-lg font-semibold">Minhas tentativas</h2>
            <p className="mt-1 text-sm text-[#CBD5E1]">Resultados registrados para seus exames.</p>
            {historyState === 'loading' && <p role="status" className="mt-4 text-sm text-[#CBD5E1]">Carregando tentativas…</p>}
            {historyState === 'forbidden' && <p className="mt-4 text-sm text-[#CBD5E1]">O histórico de tentativas está disponível nos planos Pro e Carreira.</p>}
            {historyState === 'error' && (
              <div className="mt-4 space-y-3">
                <p role="alert" className="text-sm text-[#FCA5A5]">Não foi possível carregar suas tentativas.</p>
                <button type="button" className={secondary} onClick={() => void loadHistory()}>Tentar novamente</button>
              </div>
            )}
            {historyState === 'ready' && attempts.length === 0 && <p className="mt-4 text-sm text-[#CBD5E1]">Você ainda não registrou tentativas.</p>}
            {historyState === 'ready' && attempts.length > 0 && (
              <ul className="mt-4 space-y-3">
                {attempts.map((attempt) => (
                  <li key={attempt.id} className="rounded-xl border border-[#22293F] bg-[#070A12] p-4">
                    <p className="break-words text-sm font-semibold">{attempt.exam?.name ?? 'Exame'}</p>
                    {attempt.exam?.provider && <p className="mt-1 text-xs text-[#CBD5E1]">{attempt.exam.provider}</p>}
                    <p className="mt-3 text-sm text-[#CBD5E1]">Prontidão: <strong className="text-[#04D361]">{Math.round(attempt.readiness * 100)}%</strong> · {new Date(attempt.createdAt).toLocaleDateString('pt-BR')}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <MinhasCertificacoes />
        <MinhasMedalhas />
      </main>
    </div>
  );
}
