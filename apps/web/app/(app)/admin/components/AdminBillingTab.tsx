'use client';

import React, { useState } from 'react';
import { formatDateTime } from '../utils';
import { AdminQueryState, adminButton, adminCard, adminField, useAdminQuery } from './admin-api';

interface Subscription {
  id: string; userId: string; plan: string; billingCycle: string; status: string; provider: string;
  testMode: boolean; currentPeriodEnd: string | null; user: { name: string; email: string };
}
interface Readiness {
  mode: string; provider: string; livePaymentsEnabled: boolean;
  checks: { key: string; label: string; status: string }[];
}
const statusLabels: Record<string, string> = { trialing: 'Em teste', active: 'Ativa', past_due: 'Em atraso', canceled: 'Cancelada', expired: 'Expirada' };

export function AdminBillingTab() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const query = useAdminQuery<Subscription[]>(`/billing/admin/subscriptions?${new URLSearchParams({ page: String(page), limit: '25', ...(status ? { status } : {}) })}`);
  const readiness = useAdminQuery<Readiness>('/billing/admin/readiness');
  return <section className="space-y-5">
    <h2 className="text-xl font-bold text-white">Cobrança e assinaturas</h2>
    <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">Cobranças reais permanecem bloqueadas. Esta área consulta assinaturas e configuração; não simula cancelamentos, estornos ou conciliação.</p>
    <AdminQueryState query={readiness} />
    {!readiness.isError && readiness.data && <div className={`${adminCard} space-y-3`}>
      <h3 className="font-semibold">Configuração · {readiness.data.provider} · {readiness.data.mode}</h3>
      <ul className="space-y-2 text-sm text-zinc-300">{readiness.data.checks.map((check) => <li key={check.key}>{check.label}: <strong>{check.status === 'ready' ? 'Configurado' : check.status === 'manual' ? 'Verificação externa necessária' : 'Bloqueado'}</strong></li>)}</ul>
    </div>}
    <label className="block text-xs text-zinc-300">Status da assinatura<select className={adminField} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
      <option value="">Todos</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select></label>
    <AdminQueryState query={query} />
    {!query.isError && query.data && <>
      {query.data.length === 0 && <p className={adminCard}>Nenhuma assinatura nesta página.</p>}
      {query.data.map((subscription) => <article key={subscription.id} className={`${adminCard} space-y-2`}>
        <h3 className="font-semibold">{subscription.user.name}</h3>
        <p className="text-sm text-zinc-300">{subscription.user.email}</p>
        <p className="text-sm">{subscription.plan} · {subscription.billingCycle === 'annual' ? 'Anual' : 'Mensal'} · {statusLabels[subscription.status] ?? subscription.status}</p>
        <p className="text-xs text-zinc-400">{subscription.provider} · {subscription.testMode ? 'Ambiente de testes' : 'Registro não marcado como teste'} · Fim do período: {formatDateTime(subscription.currentPeriodEnd)}</p>
      </article>)}
      <nav aria-label="Paginação de assinaturas" className="flex items-center gap-3 text-xs">
        <button type="button" className={adminButton} disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</button>
        <span>Página {page}</span>
        <button type="button" className={adminButton} disabled={query.data.length < 25} onClick={() => setPage(page + 1)}>Próxima</button>
      </nav>
    </>}
    <p className="text-xs text-zinc-400">Concessões manuais de plano são feitas em Gestão de Usuários e não equivalem a pagamento recebido.</p>
  </section>;
}
