import React, { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../lib/apiClient';

export type StudentBadge = {
  id: string;
  badgeCode: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt: string;
};

export type BadgesState = 'loading' | 'ready' | 'error';

const panel = 'rounded-2xl border border-[#22293F] bg-[#0D111C]';
const secondary = 'rounded-xl border border-[#22293F] bg-[#070A12] px-4 py-2.5 text-sm font-semibold text-white hover:border-[#C4B5FD] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD]';

function formatUnlockedAt(unlockedAt: string): string {
  return new Date(unlockedAt).toLocaleDateString('pt-BR');
}

type ViewProps = {
  state: BadgesState;
  badges: StudentBadge[];
  onRetry: () => void;
};

export function MinhasMedalhasView({ state, badges, onRetry }: ViewProps) {
  return (
    <section className={`${panel} p-5 sm:p-6`} aria-labelledby="badges-heading">
      <span className="font-mono text-[11px] uppercase tracking-wider text-[#04D361]">Conquistas</span>
      <h2 id="badges-heading" className="mt-2 text-lg font-semibold">Minhas medalhas</h2>
      <p className="mt-1 text-sm leading-6 text-[#CBD5E1]">
        Medalhas desbloqueadas pelo seu progresso na plataforma.
      </p>
      {state === 'loading' && <p role="status" className="mt-4 text-sm text-[#CBD5E1]">Carregando medalhas…</p>}
      {state === 'error' && (
        <div className="mt-4 space-y-3">
          <p role="alert" className="text-sm text-[#FCA5A5]">Não foi possível carregar suas medalhas.</p>
          <button type="button" className={secondary} onClick={onRetry}>Tentar novamente</button>
        </div>
      )}
      {state === 'ready' && badges.length === 0 && (
        <p className="mt-4 text-sm text-[#CBD5E1]">Você ainda não desbloqueou medalhas.</p>
      )}
      {state === 'ready' && badges.length > 0 && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {badges.map((badge) => (
            <li key={badge.id} className="flex min-w-0 gap-3 rounded-xl border border-[#22293F] bg-[#070A12] p-4">
              <span aria-hidden="true" className="text-2xl leading-none">{badge.icon}</span>
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold">{badge.title}</p>
                <p className="mt-1 break-words text-xs leading-5 text-[#CBD5E1]">{badge.description}</p>
                <p className="mt-1 text-xs text-[#94A3B8]">Desbloqueada em {formatUnlockedAt(badge.unlockedAt)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function MinhasMedalhas() {
  const [state, setState] = useState<BadgesState>('loading');
  const [badges, setBadges] = useState<StudentBadge[]>([]);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const res = await apiFetch('/gamification/badges');
      if (!res.ok) throw new Error();
      const data: unknown = await res.json();
      if (!Array.isArray(data)) throw new Error();
      setBadges(data as StudentBadge[]);
      setState('ready');
    } catch {
      setState('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return <MinhasMedalhasView state={state} badges={badges} onRetry={() => void load()} />;
}
