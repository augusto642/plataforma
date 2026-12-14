'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { MaterialIcon } from '../../../components/MaterialIcon';

type Role = 'Aluno' | 'Instrutor' | 'Admin';
type Plan = 'Gratuito' | 'Pro' | 'Career';
type DemoUser = { id: string; name: string; email: string; role: Role; plan: Plan; enrollments: number; submissions: number };
type Action = { type: 'create' } | { type: 'role' | 'plan'; userId: string };

const initialUsers: DemoUser[] = [
  { id: '1', name: 'Marina Costa', email: 'marina@example.test', role: 'Aluno', plan: 'Gratuito', enrollments: 2, submissions: 18 },
  { id: '2', name: 'Rafael Oliveira', email: 'rafael@example.test', role: 'Aluno', plan: 'Pro', enrollments: 3, submissions: 24 },
  { id: '3', name: 'Lia Santos', email: 'lia@example.test', role: 'Instrutor', plan: 'Gratuito', enrollments: 0, submissions: 0 },
  { id: '4', name: 'Camila Souza', email: 'camila@example.test', role: 'Aluno', plan: 'Career', enrollments: 4, submissions: 36 },
  { id: '5', name: 'Pedro Alves', email: 'pedro@example.test', role: 'Admin', plan: 'Gratuito', enrollments: 0, submissions: 0 },
];

const card = 'rounded-2xl border border-[#292b3a] bg-[#14151f]';
const field = 'w-full rounded-xl border border-[#353645] bg-[#10111a] px-3 py-2.5 text-sm text-white';
const secondary = 'inline-flex items-center justify-center gap-2 rounded-xl border border-[#3b3a4b] px-3 py-2 text-xs font-semibold text-[#d3d4df] transition-colors hover:border-[#996dff] hover:text-white';
const roles: Role[] = ['Aluno', 'Instrutor', 'Admin'];
const plans: Plan[] = ['Gratuito', 'Pro', 'Career'];

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <MaterialIcon name={name} className={`text-[19px] ${className}`} />;
}

function Avatar({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('pt-BR');
  const colors = ['bg-[#332755] text-[#d5c6ff]', 'bg-[#123d33] text-[#8af0b9]', 'bg-[#163a47] text-[#8de7f2]', 'bg-[#48331f] text-[#ffce89]'];
  const index = Array.from(name).reduce((sum, character) => sum + character.charCodeAt(0), 0) % colors.length;
  return <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${colors[index]}`}>{initials}</span>;
}

export function PrototypeUsers() {
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | 'Todos'>('Todos');
  const [planFilter, setPlanFilter] = useState<Plan | 'Todos'>('Todos');
  const [action, setAction] = useState<Action | null>(null);
  const [role, setRole] = useState<Role>('Aluno');
  const [plan, setPlan] = useState<Plan>('Gratuito');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const actionRef = useRef<HTMLDivElement>(null);
  const selected = action && action.type !== 'create' ? users.find((user) => user.id === action.userId) : undefined;
  const filtered = users.filter((user) => {
    const term = search.trim().toLocaleLowerCase('pt-BR');
    return `${user.name} ${user.email}`.toLocaleLowerCase('pt-BR').includes(term)
      && (roleFilter === 'Todos' || user.role === roleFilter)
      && (planFilter === 'Todos' || user.plan === planFilter);
  });

  useEffect(() => {
    if (action) actionRef.current?.focus();
  }, [action]);

  function openAction(next: Action) {
    setError('');
    setNotice('');
    setName('');
    setEmail('');
    if (next.type !== 'create') {
      const user = users.find((entry) => entry.id === next.userId);
      if (!user) return;
      setRole(user.role);
      setPlan(user.plan);
    }
    setAction(next);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!action) return;
    if (action.type === 'create') {
      const cleanName = name.trim();
      const cleanEmail = email.trim().toLocaleLowerCase('pt-BR');
      if (cleanName.length < 2) { setError('Informe um nome com pelo menos dois caracteres.'); return; }
      if (users.some((user) => user.email.toLocaleLowerCase('pt-BR') === cleanEmail)) { setError('Este e-mail já está na lista demonstrativa.'); return; }
      setUsers((current) => [...current, { id: `demo-${Date.now()}`, name: cleanName, email: cleanEmail, role: 'Instrutor', plan: 'Gratuito', enrollments: 0, submissions: 0 }]);
      setSearch('');
      setRoleFilter('Todos');
      setPlanFilter('Todos');
      setNotice(`${cleanName} foi adicionado somente à demonstração.`);
    } else if (selected) {
      const actionType = action.type;
      setUsers((current) => current.map((user) => user.id !== selected.id ? user : { ...user, ...(actionType === 'role' ? { role } : { plan }) }));
      setNotice(`${actionType === 'role' ? 'Papel' : 'Plano'} de ${selected.name} atualizado somente na demonstração.`);
    }
    setAction(null);
    setError('');
  }

  return <div>
    <div className="relative mb-6 overflow-hidden rounded-2xl border border-[#8257e5]/25 bg-[#161322] p-5 sm:p-7">
      <Image src="/nexus-home/universo-nexus.svg" alt="" fill sizes="(max-width: 1024px) 100vw, 75vw" className="pointer-events-none object-cover object-right opacity-20" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#161322] via-[#161322]/95 to-[#161322]/50" />
      <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#bdaaff]"><Icon name="group" className="text-[17px]" />Pessoas / Administração</p><h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">Gestão de Usuários</h1><p className="mt-2 max-w-xl text-sm leading-relaxed text-[#b2b1c2]">Encontre contas e explore a gestão de papéis e planos.</p></div>
        <button type="button" onClick={() => openAction({ type: 'create' })} className="inline-flex items-center gap-2 rounded-xl bg-[#8257e5] px-4 py-3 text-sm font-semibold text-white hover:bg-[#996dff]"><Icon name="person_add" />Cadastrar instrutor</button>
      </div>
    </div>
    <p className="mb-5 flex items-start gap-2 rounded-xl border border-[#574a79] bg-[#211b30] p-4 text-sm leading-relaxed text-[#d6cbff]"><Icon name="science" className="shrink-0 text-[18px]" /><span>Dados fictícios. Alterações são locais e desaparecem ao recarregar ou trocar de módulo; nada é enviado à plataforma.</span></p>
    <section aria-label="Resumo dos usuários de exemplo" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {([
        { label: 'Contas de exemplo', value: users.length, icon: 'group', tone: 'bg-[#8257e5]/15 text-[#c5b5ff]' },
        { label: 'Alunos', value: users.filter((user) => user.role === 'Aluno').length, icon: 'school', tone: 'bg-[#04d361]/10 text-[#83eab1]' },
        { label: 'Instrutores', value: users.filter((user) => user.role === 'Instrutor').length, icon: 'person', tone: 'bg-[#00e5ff]/10 text-[#91eaf2]' },
        { label: 'Administradores', value: users.filter((user) => user.role === 'Admin').length, icon: 'shield', tone: 'bg-[#ffa116]/10 text-[#ffcc7b]' },
      ]).map((item) => <article key={item.label} className={`${card} flex items-center gap-4 p-4`}><span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.tone}`}><Icon name={item.icon} /></span><div><p className="text-xs text-[#b3b4c4]">{item.label}</p><p className="mt-1 text-2xl font-semibold text-white">{item.value}</p></div></article>)}
    </section>
    {notice && <p role="status" className="mt-5 rounded-xl border border-[#305a47] bg-[#143026] p-4 text-sm text-[#a8e7c2]">{notice}</p>}
    {action && <div ref={actionRef} tabIndex={-1} role="region" aria-label={`${action.type === 'create' ? 'Cadastrar instrutor' : action.type === 'role' ? 'Alterar papel' : 'Alterar plano'} — demonstração`} className={`${card} mt-5 border-[#8257e5]/40 p-5 sm:p-6`}>
      <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-widest text-[#bdaaff]">Somente demonstração</p><h2 className="mt-2 text-lg font-semibold text-white">{action.type === 'create' ? 'Cadastrar instrutor' : action.type === 'role' ? 'Alterar papel' : 'Alterar plano'}</h2>{selected && <p className="mt-1 text-sm text-[#a3a4b4]">{selected.name} · {selected.email}</p>}</div><button type="button" onClick={() => { setAction(null); setError(''); }} className={secondary}>Cancelar</button></div>
      <form onSubmit={submit} className="mt-5 space-y-4">
        {action.type === 'create' ? <><div className="grid gap-4 sm:grid-cols-2"><label className="space-y-2 text-sm text-[#d3d4df]">Nome do instrutor<input required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className={field} /></label><label className="space-y-2 text-sm text-[#d3d4df]">E-mail demonstrativo<input required type="email" maxLength={200} value={email} onChange={(event) => setEmail(event.target.value)} className={field} /></label></div><p className="text-xs text-[#a3a4b4]">Não use dados reais. O cadastro real exige outras informações e acontece no painel administrativo.</p></>
          : action.type === 'role' ? <label className="block max-w-sm space-y-2 text-sm text-[#d3d4df]">Papel demonstrativo<select value={role} onChange={(event) => setRole(event.target.value as Role)} className={field}>{roles.map((value) => <option key={value}>{value}</option>)}</select></label>
            : <label className="block max-w-sm space-y-2 text-sm text-[#d3d4df]">Plano demonstrativo<select value={plan} onChange={(event) => setPlan(event.target.value as Plan)} className={field}>{plans.map((value) => <option key={value}>{value}</option>)}</select></label>}
        {error && <p role="alert" className="text-sm text-[#fca5a5]">{error}</p>}
        <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#8257e5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#996dff]"><Icon name="check" className="text-[18px]" />{action.type === 'create' ? 'Adicionar à demonstração' : 'Concluir demonstração'}</button>
      </form>
    </div>}
    <section aria-label="Registros de Gestão de Usuários" className={`${card} mt-5 overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6"><div><h2 className="text-lg font-semibold text-white">Contas de exemplo</h2><p className="mt-1 text-sm text-[#a3a4b4]">{filtered.length} de {users.length} registros demonstrativos</p></div><span className="flex items-center gap-2 rounded-full bg-[#8257e5]/10 px-3 py-1.5 text-xs font-semibold text-[#c5b5ff]"><Icon name="group" className="text-[16px]" />Diretório</span></div>
      <div className="grid gap-3 border-y border-[#292b3a] bg-[#191a25] p-5 sm:grid-cols-2 sm:px-6 xl:grid-cols-[minmax(0,1fr)_180px_180px]">
        <label className="space-y-2 text-xs text-[#b3b4c4]">Buscar usuários<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nome ou e-mail" className={field} /></label>
        <label className="space-y-2 text-xs text-[#b3b4c4]">Filtrar por papel<select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value as Role | 'Todos')} className={field}><option>Todos</option>{roles.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="space-y-2 text-xs text-[#b3b4c4]">Filtrar por plano<select value={planFilter} onChange={(event) => setPlanFilter(event.target.value as Plan | 'Todos')} className={field}><option>Todos</option>{plans.map((value) => <option key={value}>{value}</option>)}</select></label>
      </div>
      <div className="divide-y divide-[#292b3a]">{filtered.map((user) => <article key={user.id} className="flex flex-wrap items-center gap-4 p-5 sm:px-6">
        <div className="flex min-w-[220px] flex-1 items-center gap-3"><Avatar name={user.name} /><div className="min-w-0"><h3 className="break-words text-sm font-semibold text-white">{user.name}</h3><p className="mt-1 break-all text-xs text-[#a3a4b4]">{user.email}</p></div></div>
        <div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${user.role === 'Admin' ? 'bg-[#3a3023] text-[#ffcc7b]' : user.role === 'Instrutor' ? 'bg-[#143944] text-[#91eaf2]' : 'bg-[#29213f] text-[#c5b5ff]'}`}>{user.role}</span><span className="rounded-full bg-[#1a342e] px-2.5 py-1 text-xs text-[#8ee4b6]">{user.plan}</span></div>
        <p className="text-xs text-[#a3a4b4]">{user.enrollments} matrículas · {user.submissions} envios</p>
        <div className="flex flex-wrap gap-2"><button type="button" aria-label={`Alterar papel: ${user.name}`} onClick={() => openAction({ type: 'role', userId: user.id })} className={secondary}><Icon name="manage_accounts" className="text-[16px]" />Papel</button><button type="button" aria-label={`Alterar plano: ${user.name}`} onClick={() => openAction({ type: 'plan', userId: user.id })} className={secondary}><Icon name="workspace_premium" className="text-[16px]" />Plano</button></div>
      </article>)}</div>
      {filtered.length === 0 && <div className="p-8 text-center"><Icon name="search_off" className="text-[32px] text-[#a894f3]" /><p role="status" className="mt-2 text-sm text-[#b3b4c4]">Nenhum usuário encontrado com esses filtros.</p><button type="button" className={`${secondary} mt-4`} onClick={() => { setSearch(''); setRoleFilter('Todos'); setPlanFilter('Todos'); }}>Limpar filtros</button></div>}
    </section>
    <p className="mt-5 text-sm text-[#a3a4b4]">Para trabalhar com dados reais, <Link href="/admin#users" className="font-semibold text-[#c5b5ff] hover:text-white">abra a gestão no painel real →</Link></p>
  </div>;
}
