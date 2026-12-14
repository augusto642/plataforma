'use client';

import React, { useState } from 'react';
import { adminModules } from '../navigation';
import type { AdminTab } from '../types';
import { adminCard, adminField } from './admin-api';
import { MaterialIcon } from '../../../components/MaterialIcon';
import Image from 'next/image';

export function AdminControlCenter({ onNavigate }: { onNavigate: (tab: AdminTab) => void }) {
  const [search, setSearch] = useState('');
  const term = search.trim().toLocaleLowerCase('pt-BR');
  const modules = adminModules.filter((module) => module.id !== 'overview' && `${module.label} ${module.description}`.toLocaleLowerCase('pt-BR').includes(term));
  return <section className="space-y-4" aria-labelledby="admin-center-title">
    <header className="relative overflow-hidden rounded-2xl border border-[#8257e5]/25 bg-[#161322] px-5 py-6 sm:px-7 sm:py-7">
      <Image src="/nexus-home/universo-nexus.svg" alt="" fill sizes="(max-width: 1024px) 100vw, 75vw" className="pointer-events-none object-cover object-right opacity-20" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#161322] via-[#161322]/95 to-[#161322]/50" />
      <div className="relative"><p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#C4B5FD]"><MaterialIcon name="dashboard" className="text-[17px]" />Nexus Code · Administração</p>
      <h1 id="admin-center-title" className="text-3xl font-semibold text-white">Central de gestão</h1>
      <p className="mt-2 text-sm text-zinc-400">Acompanhe a plataforma e acesse suas ferramentas em um só lugar.</p></div>
    </header>
    <details className="rounded-2xl border border-[#27272A] bg-[#121217]">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#996DFF]">
        <MaterialIcon name="grid_view" className="text-xl text-[#C4B5FD]" />
        Explorar ferramentas
        <MaterialIcon name="expand_more" className="ml-auto text-xl text-zinc-400" />
      </summary>
      <div className="space-y-4 border-t border-[#27272A] p-4">
        <label className="block text-xs text-zinc-300">Encontrar uma ferramenta
          <input type="search" className={adminField} placeholder="Ex.: certificados, equipes, testes..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((module) => <button key={module.id} type="button" className={`${adminCard} text-left transition-colors hover:border-[#8257E5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#996DFF]`} onClick={() => onNavigate(module.id)}>
            <span className="text-[10px] uppercase tracking-widest text-[#C4B5FD]">{module.group}</span>
            <span className="mt-2 block font-semibold text-white">{module.label}</span>
            <span className="mt-2 block text-xs leading-relaxed text-zinc-400">{module.description}</span>
          </button>)}
        </div>
        {modules.length === 0 && <p className="text-sm text-zinc-400">Nenhuma ferramenta encontrada.</p>}
      </div>
    </details>
  </section>;
}
