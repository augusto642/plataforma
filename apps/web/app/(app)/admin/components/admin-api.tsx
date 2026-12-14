'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../../../lib/apiClient';
import { useAuth } from '../../../context/AuthContext';

export const adminField = 'mt-1 w-full rounded-xl border border-[#353645] bg-[#10111a] px-3 py-2.5 text-sm text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#bdaaff]';
export const adminButton = 'rounded-xl border border-[#45455F] px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-[#996DFF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#bdaaff] disabled:opacity-50';
export const adminCard = 'rounded-2xl border border-[#303140] bg-[#14151f] p-5';

export interface AdminPage<T> {
  data: T[];
  pagination: { page: number; total: number; totalPages: number; limit: number };
}

export async function adminRequest<T>(path: string, method = 'GET', body?: object, signal?: AbortSignal): Promise<T> {
  const response = await apiFetch(path, {
    method, signal, cache: 'no-store',
    ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) {
    const data: unknown = await response.json().catch(() => null);
    const message = data && typeof data === 'object' && 'message' in data ? data.message : null;
    throw new Error(typeof message === 'string' ? message
      : Array.isArray(message) && message.every((item) => typeof item === 'string') ? message.join(' ')
        : `Não foi possível concluir a operação (HTTP ${response.status}).`);
  }
  return response.status === 204 ? undefined as T : response.json();
}

export function useAdminQuery<T>(path: string | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['admin-resource', user?.id, path],
    queryFn: ({ signal }) => {
      if (!path) throw new Error('Selecione um recurso.');
      return adminRequest<T>(path, 'GET', undefined, signal);
    },
    enabled: user?.role === 'admin' && Boolean(path),
    retry: false,
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
}

export function useAdminAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const run = async (operation: () => Promise<unknown>, message: string, refresh?: () => Promise<{ isError: boolean }>) => {
    setBusy(true); setError(null); setNotice(null);
    try {
      await operation();
      const result = await refresh?.();
      setNotice(result?.isError ? `${message} Não foi possível atualizar a lista; recarregue para conferir.` : message);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir a operação.');
      return false;
    } finally { setBusy(false); }
  };
  return { busy, error, notice, run };
}

export function AdminFeedback({ action }: { action: ReturnType<typeof useAdminAction> }) {
  return <>{action.error && <p role="alert" className="text-sm text-rose-300">{action.error}</p>}
    {action.notice && <p role="status" className="text-sm text-emerald-300">{action.notice}</p>}</>;
}

export function AdminQueryState({ query }: { query: { isPending: boolean; isError: boolean; error: Error | null; refetch: () => unknown } }) {
  if (query.isPending) return <p role="status" className="text-sm text-zinc-400">Carregando dados...</p>;
  if (query.isError) return <div role="alert" className="space-y-2 text-sm text-rose-300">
    <p>{query.error?.message ?? 'Não foi possível carregar os dados.'}</p>
    <button type="button" className={adminButton} onClick={() => query.refetch()}>Tentar novamente</button>
  </div>;
  return null;
}

export function AdminPagination({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  return <nav aria-label="Paginação" className="flex items-center gap-3 text-xs text-zinc-300">
    <button type="button" className={adminButton} disabled={page <= 1} onClick={() => onPage(page - 1)}>Anterior</button>
    <span>Página {page}{pages > 0 ? ` de ${pages}` : ''}</span>
    <button type="button" className={adminButton} disabled={pages === 0 || page >= pages} onClick={() => onPage(page + 1)}>Próxima</button>
  </nav>;
}
