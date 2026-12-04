'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '../../lib/apiClient';
import { useAuth } from '../../context/AuthContext';
import { readLegacyReviewBackup, readReviewQueue, reviewKeys } from './review-storage';
import { syncReviewQueue, type QueuedReview } from './review-client';

/**
 * Fase 5 premium (desenho §6.2) — revisão offline-first.
 * Escopo EXPLÍCITO, repetido na tela: flashcards/quiz de revisão
 * funcionam offline; execução de código (Piston) fica SEMPRE online
 * e não existe nesta página. Funciona assim:
 * - online: busca o desafio diário com vínculo à sessão e o guarda em
 *   localStorage para uso offline;
 * - offline, após verificar a sessão nesta aba: mostra a atividade guardada e aceita autoavaliação
 *   (Acertei/Errei), enfileirada em localStorage;
 * - ao voltar online: envia a fila para POST /activities/:id/review-sync
 *   (vinculado à conta e idempotente por clientId) e limpa os itens confirmados.
 * A sincronização registra o resultado, sem mintar XP: revisar offline
 * não dá XP nem streak.
 */
type ReviewActivity = {
  id: string;
  title: string;
  description: string;
  conceptTags?: string[];
  review?: {
    dueAt: string;
    intervalDays: number;
  } | null;
};

export default function RevisaoPage() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <p role="status">Consultando sua sessão…</p>;
  if (!user) return <p role="alert">Não foi possível verificar sua sessão. Conecte-se e entre na sua conta para acessar as revisões guardadas; sua fila continua neste navegador.</p>;
  return <AccountReview key={user.id} userId={user.id} />;
}

function AccountReview({ userId }: { userId: string }) {
  const [activity, setActivity] = useState<ReviewActivity | null>(null);
  const [offline, setOffline] = useState(false);
  const [unavailableReason, setUnavailableReason] = useState<'network' | 'server' | null>(null);
  const [queue, setQueue] = useState<QueuedReview[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [sessionMismatch, setSessionMismatch] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);
  const { cache: cacheKey, queue: queueKey } = reviewKeys(userId);

  const readQueue = useCallback((): QueuedReview[] | null => {
    try {
      return readReviewQueue<QueuedReview>(userId);
    } catch {
      setStatus('Não foi possível ler a fila local. Seus dados não foram alterados.');
      return null;
    }
  }, [userId]);

  const syncQueue = useCallback(async (items: QueuedReview[], signal: AbortSignal) => {
    if (!items.length) return;
    try {
      const result = await syncReviewQueue(userId, items, signal);
      if (!result) return;
      setQueue(result.remaining);
      if (result.error === 'session') setSessionMismatch(true);
      setStatus(result.error === 'session'
        ? 'A conta da sessão mudou ou expirou. A fila não sincronizada continua guardada; entre novamente na conta correta.'
        : result.error === 'request'
          ? 'Não foi possível sincronizar toda a fila. As revisões pendentes continuam guardadas.'
          : `${result.synced} revisõe(s) sincronizada(s).`);
    } catch {
      if (!signal.aborted) setStatus('Não foi possível atualizar a fila local. Seus dados foram preservados neste navegador.');
    }
  }, [userId]);

  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setLoadError(false);
    setStatus(null);
    const savedQueue = readQueue();
    if (!savedQueue) {
      setLoading(false);
      setLoadError(true);
      return;
    }
    setQueue(savedQueue);
    try {
      const loadCachedActivity = (reason: 'network' | 'server') => {
        setOffline(true);
        setUnavailableReason(reason);
        setActivity(null);
        try {
          const cached = localStorage.getItem(cacheKey);
          if (!cached) {
            setStatus('Não há revisão guardada neste aparelho.');
            return;
          }
          const parsed = JSON.parse(cached);
          if (!parsed || typeof parsed.id !== 'string' || typeof parsed.title !== 'string' || typeof parsed.description !== 'string') {
            throw new Error('Cache inválido');
          }
          setActivity(parsed);
        } catch {
          setLoadError(true);
          setStatus('Não foi possível ler a revisão guardada: o cache está inválido ou indisponível neste aparelho.');
        }
      };

      let res: Response;
      try {
        res = await apiFetch(`/activities/review-daily?expectedUserId=${encodeURIComponent(userId)}`, { signal });
      } catch {
        if (!signal.aborted) loadCachedActivity('network');
        return;
      }
      if (signal.aborted) return;
      if (res.status === 401 || res.status === 409) {
        setActivity(null);
        setSessionMismatch(true);
        setLoadError(true);
        setStatus('A conta da sessão mudou ou expirou. Entre novamente na conta correta para acessar suas revisões.');
        return;
      }
      if (res.status >= 500) {
        loadCachedActivity('server');
        return;
      }
      if (!res.ok) {
        setActivity(null);
        setOffline(false);
        setUnavailableReason(null);
        setLoadError(true);
        setStatus('Não foi possível carregar sua revisão. Verifique sua sessão e tente novamente.');
        return;
      }
      let data;
      try {
        data = await res.json();
      } catch {
        if (signal.aborted) return;
        setActivity(null);
        setOffline(false);
        setUnavailableReason(null);
        setLoadError(true);
        setStatus('Não foi possível ler a resposta da revisão. Tente novamente.');
        return;
      }
      if (signal.aborted) return;
      setSessionMismatch(false);
      setOffline(false);
      setUnavailableReason(null);
      if (data?.activity) {
        setActivity(data.activity);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(data.activity));
        } catch {
          setStatus('Não foi possível guardar a revisão neste aparelho para uso offline.');
        }
      } else {
        setActivity(null);
        setStatus('Nenhuma atividade de revisão disponível no momento.');
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [cacheKey, readQueue, userId]);

  useEffect(() => {
    const controller = new AbortController();
    controllerRef.current = controller;
    load(controller.signal);
    const onOnline = () => {
      setOffline(false);
      setUnavailableReason(null);
      setStatus('Conexão de volta — sincronizando a fila…');
      const savedQueue = readQueue();
      if (savedQueue) syncQueue(savedQueue, controller.signal);
    };
    const onOffline = () => {
      setOffline(true);
      setUnavailableReason('network');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      controller.abort();
      controllerRef.current = null;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [load, readQueue, syncQueue]);

  function grade(passed: boolean) {
    if (!activity || sessionMismatch) return;
    const item: QueuedReview = {
      clientId: `${activity.id}-${Date.now()}`,
      activityId: activity.id,
      title: activity.title,
      score: passed ? 100 : 0,
      passed,
      createdAt: new Date().toISOString(),
    };
    const savedQueue = readQueue();
    if (!savedQueue) return;
    const next = [...savedQueue, item];
    try {
      localStorage.setItem(queueKey, JSON.stringify(next));
    } catch {
      setStatus('Não foi possível guardar a resposta neste navegador.');
      return;
    }
    setQueue(next);
    setStatus(
      unavailableReason === 'server'
        ? 'Resposta guardada — sincronize quando o serviço estiver disponível.'
        : offline
        ? 'Resposta guardada offline — será sincronizada ao voltar a conexão.'
        : 'Resposta guardada — sincronizando…',
    );
    if (!offline && controllerRef.current) syncQueue(next, controllerRef.current.signal);
  }

  function downloadLegacyBackup() {
    try {
      const data = readLegacyReviewBackup();
      if (data.cache === null && data.queue === null) {
        setStatus('Não há dados de revisão antigos neste navegador.');
        return;
      }
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      try {
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = 'revisoes-antigas-sem-titular.json';
        anchor.click();
      } finally {
        URL.revokeObjectURL(url);
      }
      setStatus('Cópia dos dados antigos iniciada. Ela não foi vinculada à sua conta.');
    } catch {
      setStatus('Não foi possível copiar os dados antigos deste navegador.');
    }
  }

  return (
    <div className="min-h-screen bg-[#070A12] font-sans text-[#F4F4F5]">
      <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 md:p-10">
        <section className="space-y-6 rounded-2xl border border-[#22293F] bg-[#0D111C] p-5 sm:p-6">
          <div className="max-w-2xl space-y-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#C4B5FD]">
              Retenção ativa · Revisão espaçada
            </span>
            <h1 className="font-brand text-2xl font-semibold">Fixe o que você já aprendeu antes de esquecer</h1>
            <p className="text-sm leading-relaxed text-[#94A3B8]">
              Pratique lembrar antes de avaliar sua resposta. A atividade carregada pode ser revisada offline;
              a execução de código continua sempre online e não acontece nesta página.
            </p>
            <p className="text-sm text-[#94A3B8]">Revisões antigas sem identificação de conta não são carregadas nem sincronizadas automaticamente.</p>
            <p className="text-sm text-[#94A3B8]">
              Se você reconhecer os dados antigos deste navegador como seus, pode baixar uma cópia para recuperação manual.
              Eles podem pertencer a outra pessoa; a cópia não vincula nem envia os dados para esta conta.
            </p>
            <button
              type="button"
              onClick={downloadLegacyBackup}
              className="min-h-11 text-sm text-[#C4B5FD] underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5]"
            >
              Baixar cópia dos dados antigos
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-3" aria-label="Como funciona a revisão espaçada">
            <div className="rounded-xl border border-[#22293F] bg-[#070A12] p-4">
              <h2 className="text-sm font-semibold">1. Lembre primeiro</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">Tente resolver a atividade de memória.</p>
            </div>
            <div className="rounded-xl border border-[#22293F] bg-[#070A12] p-4">
              <h2 className="text-sm font-semibold">2. Avalie sua resposta</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">Registre se você acertou ou precisa revisar.</p>
            </div>
            <div className="rounded-xl border border-[#22293F] bg-[#070A12] p-4">
              <h2 className="text-sm font-semibold">3. Espace o retorno</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">Sua avaliação ajuda a programar a próxima revisão após a sincronização.</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-8 gap-y-3 border-t border-[#22293F] pt-4 text-sm">
            <div>
              <strong className="block text-lg text-[#F4F4F5]">{queue.length}</strong>
              <span className="text-[#94A3B8]">Pendente(s) de sincronização</span>
            </div>
            {activity?.review && (
              <div>
                <strong className="block text-lg text-[#F4F4F5]">{activity.review.intervalDays} dia(s)</strong>
                <span className="text-[#94A3B8]">Intervalo anterior</span>
              </div>
            )}
          </div>
        </section>
        {offline && (
          <p role="status" className="rounded-xl border border-[#FFA116]/35 bg-[#FFA116]/10 px-4 py-3 text-sm text-[#FFA116]">
            {unavailableReason === 'server' ? 'O serviço de revisão está indisponível.' : 'Sem conexão com a revisão.'}{' '}
            {activity ? 'Mostrando a atividade guardada neste aparelho.' : 'Não foi possível carregar uma atividade guardada.'}
          </p>
        )}
        {status && <p role="status" className="text-sm text-[#CBD5E1]">{status}</p>}
        {loading ? (
          <p role="status" className="rounded-2xl border border-[#22293F] bg-[#0D111C] p-6 text-sm text-[#94A3B8]">Carregando revisão…</p>
        ) : activity ? (
          <article className="space-y-5 rounded-2xl border border-[#22293F] bg-[#0D111C] p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#FFA116]/35 bg-[#FFA116]/10 px-3 py-1 text-xs text-[#FFA116]">
                {activity.review ? 'Revisão programada' : 'Atividade diária'}
              </span>
              {activity.conceptTags?.map((tag) => (
                <span key={tag} className="rounded-full border border-[#8257E5]/35 bg-[#8257E5]/10 px-3 py-1 text-xs text-[#C4B5FD]">{tag}</span>
              ))}
            </div>
            <h2 className="font-brand text-lg font-semibold text-[#F4F4F5]">{activity.title}</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#CBD5E1]">{activity.description}</p>
            <div className="rounded-xl border border-[#22293F] bg-[#070A12] p-4 text-sm text-[#94A3B8]">
              Tente resolver de cabeça, sem rodar código aqui. Depois, avalie sua resposta:
            </div>
            <div className="flex flex-wrap gap-2.5" role="group" aria-label="Avaliar resposta">
              <button
                type="button"
                className="cursor-pointer rounded-xl border border-[#04D361]/40 bg-[#04D361]/15 px-4 py-2 text-sm font-semibold text-[#04D361] transition-colors hover:bg-[#04D361]/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD]"
                onClick={() => grade(true)}
                disabled={sessionMismatch}
              >
                Acertei
              </button>
              <button
                type="button"
                className="cursor-pointer rounded-xl border border-[#F75A68]/40 bg-[#F75A68]/15 px-4 py-2 text-sm font-semibold text-[#F75A68] transition-colors hover:bg-[#F75A68]/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD]"
                onClick={() => grade(false)}
                disabled={sessionMismatch}
              >
                Errei — revisar
              </button>
            </div>
          </article>
        ) : (
          <div className="space-y-3 rounded-2xl border border-[#22293F] bg-[#0D111C] p-6">
            <p className="text-sm text-[#94A3B8]">{loadError ? 'Não foi possível carregar a revisão.' : 'Nenhuma revisão carregada.'}</p>
            <button type="button" className="rounded-xl border border-[#8257E5]/50 px-4 py-2 text-sm font-semibold text-[#C4B5FD] hover:bg-[#8257E5]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD]" onClick={() => { if (controllerRef.current) void load(controllerRef.current.signal); }}>
              Tentar novamente
            </button>
          </div>
        )}
        {queue.length > 0 && (
          <section className="rounded-2xl border border-[#22293F] bg-[#0D111C] p-6 space-y-3">
            <h2 className="font-semibold text-[#F4F4F5]">Fila para sincronizar ({queue.length})</h2>
            <ul className="space-y-1.5">
              {queue.map((item) => (
                <li key={item.clientId} className="text-sm text-[#CBD5E1]">
                  {item.title} — <span className="font-mono text-xs">{item.passed ? 'acerto' : 'erro'}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="cursor-pointer rounded-xl bg-[#8257E5] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#7046d1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD]"
              onClick={() => {
                const savedQueue = readQueue();
                if (savedQueue && controllerRef.current) syncQueue(savedQueue, controllerRef.current.signal);
              }}
              disabled={sessionMismatch}
            >
              Sincronizar agora
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
