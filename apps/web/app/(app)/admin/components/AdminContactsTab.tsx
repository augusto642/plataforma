'use client';

import React, { useState } from 'react';
import { formatDateTime } from '../utils';
import { AdminPagination, AdminQueryState, adminCard, adminField, useAdminQuery, type AdminPage } from './admin-api';

interface Contact { id: string; name: string; email: string; message: string; createdAt: string }

export function AdminContactsTab() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const query = useAdminQuery<AdminPage<Contact>>(`/admin/contact-messages?${new URLSearchParams({ page: String(page), search })}`);
  return <section className="space-y-5">
    <h2 className="text-xl font-bold text-white">Mensagens de contato</h2>
    <p className="text-sm text-zinc-400">Mensagens recebidas pelo formulário público. O painel não envia respostas; use o canal de atendimento autorizado e preserve os dados pessoais.</p>
    <label className="block text-xs text-zinc-300">Buscar por nome ou e-mail<input type="search" className={adminField} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></label>
    <AdminQueryState query={query} />
    {!query.isError && query.data && <>
      {query.data.data.length === 0 && <p className={adminCard}>Nenhuma mensagem encontrada.</p>}
      {query.data.data.map((contact) => <article key={contact.id} className={`${adminCard} space-y-2`}>
        <h3 className="font-semibold">{contact.name}</h3>
        <p className="text-xs text-zinc-400">{contact.email} · {formatDateTime(contact.createdAt)}</p>
        <p className="whitespace-pre-wrap break-words text-sm text-zinc-200">{contact.message}</p>
      </article>)}
      <AdminPagination page={page} pages={query.data.pagination.totalPages} onPage={setPage} />
    </>}
  </section>;
}
