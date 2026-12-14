'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { MaterialIcon } from '../../../components/MaterialIcon';

type Instructor = {
  email: string;
  name: string;
  courses: string[];
  xp: number;
  level: number;
  submissions: number;
  talentVisible: boolean;
  joined: string;
};

const initialInstructors: Instructor[] = [
  { name: 'Lia Santos', email: 'lia@example.test', courses: ['Fundamentos de Python', 'Lógica de programação'], xp: 2450, level: 8, submissions: 42, talentVisible: true, joined: '12/03/2024' },
  { name: 'Bruno Lima', email: 'bruno@example.test', courses: ['JavaScript inicial'], xp: 1680, level: 6, submissions: 28, talentVisible: false, joined: '18/06/2024' },
  { name: 'Ana Rocha', email: 'ana@example.test', courses: [], xp: 720, level: 3, submissions: 12, talentVisible: true, joined: '09/01/2025' },
];

const panel = 'rounded-2xl border border-[#292b3a] bg-[#14151f]';
const field = 'w-full rounded-xl border border-[#353645] bg-[#10111a] px-3 py-2.5 text-sm text-white';
const button = 'inline-flex items-center justify-center gap-2 rounded-xl border border-[#3b3a4b] px-3 py-2 text-sm font-medium text-[#d3d4df] transition hover:border-[#996dff] hover:text-white';
const formatNumber = (value: number) => value.toLocaleString('pt-BR');

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <MaterialIcon name={name} className={`text-[19px] ${className}`} />;
}

function Avatar({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('pt-BR');
  const colors = ['from-[#8257e5] to-[#00e5ff]', 'from-[#04d361] to-[#00a9bd]', 'from-[#ffa116] to-[#e36c83]'];
  const index = Array.from(name).reduce((sum, character) => sum + character.charCodeAt(0), 0) % colors.length;
  return <span aria-hidden="true" className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${colors[index]} p-[2px]`}><span className="flex h-full w-full items-center justify-center rounded-[14px] bg-[#171823] text-sm font-bold text-white">{initials}</span></span>;
}

export function PrototypeInstructors() {
  const [instructors, setInstructors] = useState(initialInstructors);
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('Todos');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const formRef = useRef<HTMLDivElement>(null);
  const filtered = instructors.filter((instructor) => {
    const term = search.trim().toLocaleLowerCase('pt-BR');
    return `${instructor.name} ${instructor.email}`.toLocaleLowerCase('pt-BR').includes(term)
      && (courseFilter === 'Todos' || (courseFilter === 'Com cursos' ? instructor.courses.length > 0 : instructor.courses.length === 0));
  });

  useEffect(() => {
    if (creating) formRef.current?.focus();
  }, [creating]);

  function createInstructor(event: React.FormEvent) {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLocaleLowerCase('pt-BR');
    if (cleanName.length < 2) { setError('Informe um nome com pelo menos dois caracteres.'); return; }
    if (instructors.some((instructor) => instructor.email.toLocaleLowerCase('pt-BR') === cleanEmail)) { setError('Este e-mail já está na lista demonstrativa.'); return; }
    setInstructors((current) => [...current, { name: cleanName, email: cleanEmail, courses: [], xp: 0, level: 1, submissions: 0, talentVisible: false, joined: 'Nesta demonstração' }]);
    setSearch('');
    setCourseFilter('Todos');
    setCreating(false);
    setError('');
    setName('');
    setEmail('');
    setNotice(`${cleanName} foi adicionado somente à demonstração.`);
  }

  return <div>
    <div className="relative mb-6 overflow-hidden rounded-2xl border border-[#8257e5]/25 bg-[#161322] p-5 sm:p-7">
      <Image src="/nexus-home/universo-nexus.svg" alt="" fill sizes="(max-width: 1024px) 100vw, 75vw" className="pointer-events-none object-cover object-right opacity-20" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#161322] via-[#161322]/95 to-[#161322]/50" />
      <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#bdaaff]"><Icon name="school" className="text-[17px]" />Pessoas / Educação</p><h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">Instrutores</h1><p className="mt-2 max-w-xl text-sm leading-relaxed text-[#b2b1c2]">Conheça a equipe e acompanhe os cursos e a participação dos instrutores.</p></div>
        <button type="button" onClick={() => { setCreating(true); setNotice(''); setError(''); }} className="inline-flex items-center gap-2 rounded-xl bg-[#8257e5] px-4 py-3 text-sm font-semibold text-white hover:bg-[#996dff]"><Icon name="person_add" />Cadastrar instrutor</button>
      </div>
    </div>
    <p className="mb-5 flex items-start gap-2 rounded-xl border border-[#574a79] bg-[#211b30] p-4 text-sm leading-relaxed text-[#d6cbff]"><Icon name="science" className="shrink-0 text-[18px]" /><span>Dados fictícios. Alterações são locais e desaparecem ao recarregar ou trocar de módulo; nada é enviado à plataforma.</span></p>
    <section aria-label="Resumo dos instrutores de exemplo" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[
        { label: 'Instrutores de exemplo', value: instructors.length, icon: 'school', tone: 'bg-[#8257e5]/15 text-[#c5b5ff]' },
        { label: 'Cursos ministrados', value: instructors.reduce((sum, item) => sum + item.courses.length, 0), icon: 'menu_book', tone: 'bg-[#00e5ff]/10 text-[#91eaf2]' },
        { label: 'Envios de código', value: instructors.reduce((sum, item) => sum + item.submissions, 0), icon: 'code', tone: 'bg-[#04d361]/10 text-[#83eab1]' },
        { label: 'Visíveis no Talent', value: instructors.filter((item) => item.talentVisible).length, icon: 'visibility', tone: 'bg-[#ffa116]/10 text-[#ffcc7b]' },
      ].map((item) => <article key={item.label} className={`${panel} flex items-center gap-4 p-4`}><span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.tone}`}><Icon name={item.icon} /></span><div><p className="text-xs text-[#b3b4c4]">{item.label}</p><p className="mt-1 text-2xl font-semibold text-white">{formatNumber(item.value)}</p></div></article>)}
    </section>
    {notice && <p role="status" className="mt-5 rounded-xl border border-[#305a47] bg-[#143026] p-4 text-sm text-[#a8e7c2]">{notice}</p>}
    {creating && <div ref={formRef} tabIndex={-1} role="region" aria-label="Cadastrar instrutor — demonstração" className={`${panel} mt-5 border-[#8257e5]/40 p-5 sm:p-6`}>
      <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-widest text-[#bdaaff]">Somente demonstração</p><h2 className="mt-2 text-lg font-semibold text-white">Cadastrar instrutor</h2></div><button type="button" onClick={() => { setCreating(false); setError(''); setName(''); setEmail(''); }} className={button}>Cancelar</button></div>
      <form onSubmit={createInstructor} className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2"><label className="space-y-2 text-sm text-[#d3d4df]">Nome do instrutor<input required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className={field} /></label><label className="space-y-2 text-sm text-[#d3d4df]">E-mail demonstrativo<input required type="email" maxLength={200} value={email} onChange={(event) => setEmail(event.target.value)} className={field} /></label></div>
        <p className="text-xs text-[#a3a4b4]">Não use dados reais. O cadastro real exige outras informações e acontece no painel administrativo.</p>
        {error && <p role="alert" className="text-sm text-[#fca5a5]">{error}</p>}
        <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#8257e5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#996dff]"><Icon name="check" />Adicionar à demonstração</button>
      </form>
    </div>}
    <section aria-label="Registros de Instrutores" className={`${panel} mt-5 overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6"><div><h2 className="text-lg font-semibold text-white">Equipe de exemplo</h2><p className="mt-1 text-sm text-[#a3a4b4]">{filtered.length} de {instructors.length} instrutores demonstrativos</p></div><span className="flex items-center gap-2 rounded-full bg-[#8257e5]/10 px-3 py-1.5 text-xs font-semibold text-[#c5b5ff]"><Icon name="group" className="text-[16px]" />Equipe docente</span></div>
      <div className="grid gap-3 border-y border-[#292b3a] bg-[#191a25] p-5 sm:grid-cols-[minmax(0,1fr)_200px] sm:px-6">
        <label className="space-y-2 text-xs text-[#b3b4c4]">Buscar instrutores<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nome ou e-mail" className={field} /></label>
        <label className="space-y-2 text-xs text-[#b3b4c4]">Filtrar por cursos<select value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)} className={field}><option>Todos</option><option>Com cursos</option><option>Sem cursos</option></select></label>
      </div>
      <div className="grid gap-4 p-5 sm:p-6 lg:grid-cols-2">{filtered.map((instructor) => <article key={instructor.email} className="min-w-0 rounded-2xl border border-[#303140] bg-[#1a1b27] p-5">
        <div className="flex items-start gap-3"><Avatar name={instructor.name} /><div className="min-w-0 flex-1"><h3 className="break-words font-semibold text-white">{instructor.name}</h3><p className="mt-1 break-all text-xs text-[#a3a4b4]">{instructor.email}</p><span className="mt-2 inline-flex rounded-full bg-[#8257e5]/15 px-2.5 py-1 text-xs text-[#cbbcff]">Instrutor · exemplo</span></div></div>
        <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-[#12131d] p-3 text-center">
          <div><p className="text-xs text-[#a3a4b4]">Cursos</p><p className="mt-1 font-semibold text-[#91eaf2]">{instructor.courses.length}</p></div>
          <div><p className="text-xs text-[#a3a4b4]">XP · Nível</p><p className="mt-1 text-sm font-semibold text-[#cbbcff]">{formatNumber(instructor.xp)} · {instructor.level}</p></div>
          <div><p className="text-xs text-[#a3a4b4]">Envios</p><p className="mt-1 font-semibold text-[#83eab1]">{instructor.submissions}</p></div>
        </div>
        <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs text-[#a3a4b4]"><span className="flex items-center gap-1"><Icon name="visibility" className="text-[16px]" />Talent: {instructor.talentVisible ? 'visível' : 'não visível'}</span><span>Desde: {instructor.joined}</span></div>
        <button type="button" aria-expanded={expanded === instructor.email} aria-label={`Consultar cursos: ${instructor.name}`} onClick={() => setExpanded(expanded === instructor.email ? null : instructor.email)} className={`${button} mt-4 w-full`}><Icon name="menu_book" />{expanded === instructor.email ? 'Ocultar cursos' : 'Consultar cursos'}</button>
        {expanded === instructor.email && <div className="mt-3 rounded-xl border border-[#353645] p-3"><p className="text-xs font-semibold text-[#cbbcff]">Cursos de exemplo</p>{instructor.courses.length ? <ul className="mt-2 space-y-1 text-sm text-[#d3d4df]">{instructor.courses.map((course) => <li key={course}>{course}</li>)}</ul> : <p className="mt-2 text-sm text-[#a3a4b4]">Nenhum curso vinculado nesta demonstração.</p>}</div>}
      </article>)}</div>
      {filtered.length === 0 && <div className="px-8 pb-8 text-center"><Icon name="search_off" className="text-[32px] text-[#a894f3]" /><p role="status" className="mt-2 text-sm text-[#b3b4c4]">Nenhum instrutor encontrado com esses filtros.</p><button type="button" className={`${button} mt-4`} onClick={() => { setSearch(''); setCourseFilter('Todos'); }}>Limpar filtros</button></div>}
    </section>
    <p className="mt-5 text-sm text-[#a3a4b4]">Para trabalhar com dados reais, <Link href="/admin#instructors" className="font-semibold text-[#c5b5ff] hover:text-white">abra os instrutores no painel real →</Link></p>
  </div>;
}
