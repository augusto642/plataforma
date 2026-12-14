'use client';

import React from 'react';
import { AdminFeedback, AdminQueryState, adminButton, adminCard, adminRequest, useAdminAction, useAdminQuery } from './admin-api';
import { formatDateTime } from '../utils';

interface FlaggedPost { id: string; body: string; flaggedAt: string | null; author: { name: string }; thread: { title: string } }

export function AdminCommunityTab() {
  const query = useAdminQuery<FlaggedPost[]>('/admin/community/flags');
  const action = useAdminAction();
  return <section className="space-y-5">
    <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold text-white">Moderação da comunidade</h2>
      <button type="button" className={adminButton} onClick={() => query.refetch()}>Atualizar denúncias</button></div>
    <p className="text-sm text-zinc-400">Revise publicações sinalizadas. Ocultar preserva o registro, mas o remove da exibição pública.</p>
    <AdminFeedback action={action} /><AdminQueryState query={query} />
    {!query.isError && query.data?.length === 0 && <p className={adminCard}>Nenhuma publicação aguardando moderação.</p>}
    {!query.isError && query.data?.map((post) => <article key={post.id} className={`${adminCard} space-y-3`}>
      <h3 className="font-semibold">{post.thread.title}</h3>
      <p className="text-xs text-zinc-400">{post.author.name} · Sinalizado em {formatDateTime(post.flaggedAt)}</p>
      <p className="whitespace-pre-wrap break-words text-sm text-zinc-200">{post.body}</p>
      <div className="flex gap-2">{([{ endpoint: 'hide', label: 'Ocultar publicação' }, { endpoint: 'clear-flag', label: 'Dispensar denúncia' }]).map(({ endpoint, label }) => <button key={endpoint} type="button" className={adminButton} disabled={action.busy} onClick={() => {
        if (window.confirm(`${label} de ${post.author.name}?`)) void action.run(() => adminRequest(`/admin/community/posts/${post.id}/${endpoint}`, 'POST'), 'Moderação registrada.', query.refetch);
      }}>{label}</button>)}</div>
    </article>)}
  </section>;
}
