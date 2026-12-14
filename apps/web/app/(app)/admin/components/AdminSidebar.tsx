'use client';

import React from 'react';
import Link from 'next/link';
import Logo from '../../../components/Logo';
import type { AdminTab } from '../types';
import { adminModules } from '../navigation';
import { MaterialIcon } from '../../../components/MaterialIcon';

export const moduleIcons: Record<AdminTab, string> = {
  overview: 'dashboard', users: 'group', instructors: 'school', organizations: 'groups',
  courses: 'menu_book', activities: 'code', tracks: 'map', certificates: 'verified',
  community: 'forum', contacts: 'mail', billing: 'payments', funnel: 'query_stats',
  aiRooms: 'smart_toy', knowledge: 'auto_stories', system: 'monitor_heart', audit: 'history',
};

interface AdminSidebarProps {
  currentTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  usersCount: number | null;
  coursesCount: number | null;
  instructorsCount: number | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AdminSidebar({ currentTab, onSelectTab, usersCount, coursesCount, instructorsCount, mobileOpen, onCloseMobile }: AdminSidebarProps) {
  const counts: Partial<Record<AdminTab, number | null>> = { users: usersCount, courses: coursesCount, instructors: instructorsCount };
  const content = <div className="flex h-full w-64 flex-col border-r border-[#292a38] bg-[#10111a] xl:w-72">
    <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#27272A] px-5">
      <Logo size="sm" href="/" /><span className="rounded border border-[#8257E5]/40 px-2 py-1 text-[10px] font-bold text-[#C4B5FD]">ADMIN</span>
      {mobileOpen && <button type="button" aria-label="Fechar menu administrativo" className="p-2 text-zinc-300 lg:hidden" onClick={onCloseMobile}>×</button>}
    </div>
    <nav aria-label="Módulos administrativos" className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {adminModules.map((module, index) => <React.Fragment key={module.id}>
        {(index === 0 || adminModules[index - 1].group !== module.group) && <p className="px-3 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">{module.group}</p>}
        <button type="button" aria-current={currentTab === module.id ? 'page' : undefined} onClick={() => { onSelectTab(module.id); onCloseMobile(); }}
          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors ${currentTab === module.id ? 'border-[#8257E5]/40 bg-[#8257E5]/15 font-semibold text-white shadow-[inset_3px_0_0_#8257e5]' : 'border-transparent text-zinc-400 hover:bg-[#1d1e2a] hover:text-white'}`}>
          <span className="flex min-w-0 items-center gap-3"><MaterialIcon name={moduleIcons[module.id]} className="shrink-0 text-[19px]" />{module.label}</span>
          {counts[module.id] != null && <span className="rounded-full bg-[#27272A] px-2 py-0.5 text-[10px]">{counts[module.id]}</span>}
        </button>
      </React.Fragment>)}
    </nav>
    <div className="shrink-0 space-y-3 border-t border-[#27272A] p-4 text-xs text-zinc-400">
      <Link href="/dashboard" className="flex items-center gap-3 hover:text-white"><MaterialIcon name="school" className="text-[18px]" />Painel do aluno</Link>
      <Link href="/settings" className="flex items-center gap-3 hover:text-white"><MaterialIcon name="settings" className="text-[18px]" />Minha conta e segurança</Link>
      <p className="text-[10px] text-zinc-500">Ações autorizadas pela API da plataforma.</p>
    </div>
  </div>;
  return <>
    <aside className="fixed bottom-0 left-0 top-0 z-40 hidden lg:flex">{content}</aside>
    {mobileOpen && <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu administrativo">
      <button type="button" className="fixed inset-0 bg-black/80" aria-label="Fechar navegação" onClick={onCloseMobile} />
      <div className="relative z-10 h-full">{content}</div>
    </div>}
  </>;
}
