'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../lib/apiClient';

/**
 * Fase 5 premium (desenho §6.2) — revisão offline-first.
 * Escopo EXPLÍCITO, repetido na tela: flashcards/quiz de revisão
 * funcionam offline; execução de código (Piston) fica SEMPRE online
 * e não existe nesta página. Funciona assim:
 * - online: busca o desafio diário (/activities/daily) e o guarda em
 *   localStorage para uso offline;
 * - offline: mostra a atividade guardada e aceita autoavaliação
 *   (Acertei/Errei), enfileirada em localStorage;
 * - ao voltar online: envia a fila para POST /activities/:id/review-sync
 *   (idempotente por clientId — reenvio não duplica) e limpa a fila.
 * A sincronização registra o resultado, sem mintar XP: revisar offline
 * não dá XP nem streak.
 */
const CACHE_KEY = 'nexus_review_cache';
const QUEUE_KEY = 'nexus_review_queue';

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

type QueuedReview = {
  clientId: string;
  activityId: string;
  title: string;
  score: number;
  passed: boolean;
  createdAt: string;
};

function loadQueue(): QueuedReview[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export default function RevisaoPage() {
  const [activity, setActivity] = useState<ReviewActivity | null>(null);
  const [offline, setOffline] = useState(false);
  const [queue, setQueue] = useState<QueuedReview[]>([]);
  const [status, setStatus] = useState<string | null>(null);

  const syncQueue = useCallback(async (items: QueuedReview[]) => {
    if (!items.length) return;
    let synced = 0;
    const remaining: QueuedReview[] = [];
    for (const item of items) {
      try {
        const res = await apiFetch(`/activities/${item.activityId}/review-sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId: item.clientId,
            score: item.score,
            passed: item.passed,
          }),
        });
        if (res.ok) synced += 1;
        else remaining.push(item);
      } catch {
        remaining.push(item);
      }
    }
    localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
    setQueue(remaining);
    setStatus(
      synced > 0
        ? `${synced} revisõe(s) sincronizada(s)${remaining.length ? `; ${remaining.length} pendente(s).` : '.'}`
        : 'Sem conexão — a fila continua guardada no aparelho.',
    );
  }, []);

  const load = useCallback(async () => {
    setQueue(loadQueue());
    try {
      const res = await apiFetch('/activities/daily');
      if (!res.ok) throw new Error('daily indisponível');
      const data = await res.json();
      if (data?.activity) {
        setActivity(data.activity);
        localStorage.setItem(CACHE_KEY, JSON.stringify(data.activity));
        setOffline(false);
      } else {
        setStatus('Nenhuma atividade de revisão disponível no momento.');
      }
    } catch {
      setOffline(true);
      try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) setActivity(JSON.parse(cached));
        else setStatus('Você está offline e ainda não há revisão guardada neste aparelho.');
      } catch {
        setStatus('Você está offline e ainda não há revisão guardada neste aparelho.');
      }
    }
  }, []);

  useEffect(() => {
    load();
    const onOnline = () => {
      setOffline(false);
      setStatus('Conexão de volta — sincronizando a fila…');
      syncQueue(loadQueue());
    };
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [load, syncQueue]);

  function grade(passed: boolean) {
    if (!activity) return;
    const item: QueuedReview = {
      clientId: `${activity.id}-${Date.now()}`,
      activityId: activity.id,
      title: activity.title,
      score: passed ? 100 : 0,
      passed,
      createdAt: new Date().toISOString(),
    };
    const next = [...loadQueue(), item];
    localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
    setQueue(next);
    setStatus(
      offline
        ? 'Resposta guardada offline — será sincronizada ao voltar a conexão.'
        : 'Resposta guardada — sincronizando…',
    );
    if (!offline) syncQueue(next);
  }

  return (
    <div className="min-h-screen bg-[#070A12] text-[#F4F4F5] font-sans">
      <main className="max-w-3xl mx-auto p-6 md:p-10 space-y-6">
        <div className="space-y-1">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#C4B5FD]">
            Retenção ativa · Offline-first
          </span>
          <h1 className="text-2xl font-semibold text-[#F4F4F5] font-brand">Revisão</h1>
          <p className="text-sm text-[#94A3B8]">
            Revisão offline-first: flashcards e quizzes funcionam sem internet.
            A execução de código continua sempre online — esta página não roda código.
          </p>
        </div>
        {offline && (
          <p role="status" className="rounded-xl border border-[#FFA116]/35 bg-[#FFA116]/10 px-4 py-3 text-sm text-[#FFA116]">
            Você está offline — mostrando a revisão guardada neste aparelho.
          </p>
        )}
        {status && <p role="status" className="text-sm text-[#CBD5E1]">{status}</p>}
        {activity ? (
          <section className="rounded-2xl border border-[#22293F] bg-[#0D111C] p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#F4F4F5] font-brand">{activity.title}</h2>
            <p className="text-sm text-[#CBD5E1] whitespace-pre-wrap leading-relaxed">{activity.description}</p>
            {activity.review && (
              <p className="text-xs font-mono text-[#C4B5FD]">
                Revisão programada por repetição espaçada · intervalo anterior:{' '}
                {activity.review.intervalDays} dia(s)
              </p>
            )}
            {activity.conceptTags?.length ? (
              <p className="text-xs font-mono text-[#94A3B8]">Temas: {activity.conceptTags.join(', ')}</p>
            ) : null}
            <p className="text-sm text-[#94A3B8]">
              Tente resolver de cabeça (sem rodar código aqui) e avalie-se:
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                className="px-4 py-2 rounded-xl bg-[#04D361]/15 border border-[#04D361]/40 text-[#04D361] hover:bg-[#04D361]/25 text-sm font-semibold transition-colors cursor-pointer"
                onClick={() => grade(true)}
              >
                Acertei
              </button>
              <button
                type="button"
                className="px-4 py-2 rounded-xl bg-[#F75A68]/15 border border-[#F75A68]/40 text-[#F75A68] hover:bg-[#F75A68]/25 text-sm font-semibold transition-colors cursor-pointer"
                onClick={() => grade(false)}
              >
                Errei — revisar
              </button>
            </div>
          </section>
        ) : (
          <div className="rounded-2xl border border-[#22293F] bg-[#0D111C] p-6">
            <p className="text-sm text-[#94A3B8]">Nenhuma revisão carregada.</p>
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
              className="px-4 py-2 rounded-xl bg-[#8257E5] hover:brightness-110 text-white text-sm font-semibold transition-all cursor-pointer"
              onClick={() => syncQueue(loadQueue())}
            >
              Sincronizar agora
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
