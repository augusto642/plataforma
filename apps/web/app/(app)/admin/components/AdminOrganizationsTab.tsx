'use client';

import React, { useState } from 'react';
import { AdminFeedback, AdminPagination, AdminQueryState, adminButton, adminCard, adminField, adminRequest, useAdminAction, useAdminQuery, type AdminPage } from './admin-api';

interface Organization { id: string; name: string; seats: number; _count: { members: number } }
interface Member { userId: string; name: string; role: string; xp: number; level: number; enrollmentsCount: number }

export function AdminOrganizationsTab() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [seats, setSeats] = useState(10);
  const [selected, setSelected] = useState<Organization | null>(null);
  const query = useAdminQuery<AdminPage<Organization>>(`/organizations/admin?${new URLSearchParams({ page: String(page), search })}`);
  const action = useAdminAction();
  return <section className="space-y-5">
    <h2 className="text-xl font-bold text-white">Organizações e equipes</h2>
    <p className="text-sm text-zinc-400">Crie organizações, consulte ocupação e gerencie membros. Licenças são concessões administrativas, não vendas B2B.</p>
    <form className={`${adminCard} grid gap-3 sm:grid-cols-3`} onSubmit={async (event) => {
      event.preventDefault();
      if (await action.run(() => adminRequest('/organizations', 'POST', { name: name.trim(), seats }), 'Organização criada.', query.refetch)) setName('');
    }}>
      <label className="text-xs text-zinc-300">Nome<input required minLength={2} maxLength={200} className={adminField} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="text-xs text-zinc-300">Licenças<input required type="number" min={0} max={100000} className={adminField} value={seats} onChange={(e) => setSeats(e.target.valueAsNumber)} /></label>
      <button className={`${adminButton} self-end`} disabled={action.busy}>Criar organização</button>
    </form>
    <AdminFeedback action={action} />
    <label className="block text-xs text-zinc-300">Buscar organizações<input type="search" className={adminField} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></label>
    <AdminQueryState query={query} />
    {!query.isError && query.data && <>
      {query.data.data.length === 0 && <p className={adminCard}>Nenhuma organização encontrada.</p>}
      {query.data.data.map((org) => <article key={org.id} className={`${adminCard} flex items-center justify-between gap-3`}>
        <div><h3 className="font-semibold">{org.name}</h3><p className="text-xs text-zinc-400">{org._count.members} de {org.seats} licenças ocupadas</p></div>
        <button type="button" className={adminButton} onClick={() => setSelected(org)}>Gerenciar membros de {org.name}</button>
      </article>)}
      <AdminPagination page={page} pages={query.data.pagination.totalPages} onPage={setPage} />
    </>}
    {selected && <OrganizationMembers key={selected.id} org={selected} onClose={() => setSelected(null)} onChanged={async () => {
      const result = await query.refetch();
      const updated = result.data?.data.find((org) => org.id === selected.id);
      if (updated) setSelected(updated);
      return result;
    }} />}
  </section>;
}

function OrganizationMembers({ org, onClose, onChanged }: { org: Organization; onClose: () => void; onChanged: () => Promise<{ isError: boolean }> }) {
  const query = useAdminQuery<Member[]>(`/organizations/${org.id}/members`);
  const action = useAdminAction();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [name, setName] = useState(org.name);
  const [seats, setSeats] = useState(org.seats);
  const refresh = async () => {
    const [members, organizations] = await Promise.all([query.refetch(), onChanged()]);
    return { isError: members.isError || organizations.isError };
  };
  return <section className={`${adminCard} space-y-4`} aria-label={`Membros de ${org.name}`}>
    <div className="flex justify-between gap-3"><h3 className="font-semibold">Membros de {org.name}</h3><button type="button" className={adminButton} onClick={onClose}>Fechar membros</button></div>
    <form className="grid gap-3 sm:grid-cols-3" onSubmit={(event) => {
      event.preventDefault();
      if (window.confirm(`Salvar nome e limite de ${seats} licenças desta organização?`)) void action.run(
        () => adminRequest(`/organizations/${org.id}`, 'PATCH', { name: name.trim(), seats }), 'Organização atualizada.', refresh);
    }}>
      <label className="text-xs text-zinc-300">Nome da organização<input required minLength={2} maxLength={200} className={adminField} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="text-xs text-zinc-300">Limite de licenças<input required type="number" min={0} max={100000} className={adminField} value={seats} onChange={(e) => setSeats(e.target.valueAsNumber)} /></label>
      <button className={`${adminButton} self-end`} disabled={action.busy}>Salvar organização</button>
    </form>
    <p className="text-xs text-zinc-400">Adicione contas existentes. Esta ação não envia convite por e-mail.</p>
    <form className="grid gap-3 sm:grid-cols-3" onSubmit={async (e) => {
      e.preventDefault();
      if (await action.run(() => adminRequest(`/organizations/${org.id}/members`, 'POST', { email: email.trim().toLowerCase(), role }), 'Membro adicionado.', refresh)) setEmail('');
    }}>
      <label className="text-xs text-zinc-300">E-mail do membro<input required type="email" className={adminField} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="text-xs text-zinc-300">Papel na organização<select className={adminField} value={role} onChange={(e) => setRole(e.target.value)}><option value="member">Membro</option><option value="admin">Administrador da organização</option></select></label>
      <button className={`${adminButton} self-end`} disabled={action.busy}>Adicionar membro</button>
    </form>
    <AdminFeedback action={action} /><AdminQueryState query={query} />
    {!query.isError && query.data?.length === 0 && <p className="text-sm text-zinc-400">Nenhum membro.</p>}
    {!query.isError && query.data?.map((member) => <div key={member.userId} className="flex items-center justify-between gap-3 border-t border-[#272738] pt-3">
      <div><p className="text-sm">{member.name} · {member.role}</p><p className="text-xs text-zinc-400">Nível {member.level} · {member.xp} XP · {member.enrollmentsCount} matrículas</p></div>
      <button type="button" className={adminButton} disabled={action.busy} onClick={() => {
        if (window.confirm(`Remover ${member.name} de ${org.name}?`)) void action.run(() => adminRequest(`/organizations/${org.id}/members/${member.userId}`, 'DELETE'), 'Membro removido.', refresh);
      }}>Remover membro</button>
    </div>)}
  </section>;
}
