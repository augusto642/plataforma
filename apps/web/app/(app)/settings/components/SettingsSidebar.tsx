'use client';

import React, { useRef } from 'react';
import { SettingsTab } from '../types';

const tabs: { id: SettingsTab; label: string; icon: string; group: string }[] = [
  { id: 'profile', label: 'Conta e perfil', icon: '◈', group: 'Geral' },
  { id: 'tutor', label: 'Tutora Lumi', icon: '✦', group: 'Geral' },
  { id: 'editor', label: 'Editor e Sandbox', icon: '⌘', group: 'Geral' },
  { id: 'accessibility', label: 'Acessibilidade', icon: '◉', group: 'Geral' },
  { id: 'git-ssh', label: 'Repositórios Git', icon: '◇', group: 'Plataforma e conta' },
  { id: 'billing', label: 'Plano e faturamento', icon: '◫', group: 'Plataforma e conta' },
  { id: 'security', label: 'Segurança', icon: '⌑', group: 'Plataforma e conta' },
  { id: 'privacy', label: 'Privacidade e LGPD', icon: '▤', group: 'Plataforma e conta' },
];

export function SettingsSidebar({ activeTab, onTabChange }: {
  activeTab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    onTabChange(tabs[next].id);
    refs.current[next]?.focus();
  }
  return (
    <nav role="tablist" aria-label="Seções de configuração" className="flex md:flex-col gap-2 overflow-x-auto pb-2 md:pb-0 md:sticky md:top-6">
      {['Geral', 'Plataforma e conta'].map(group => (
        <div key={group} className="shrink-0">
          <p className="hidden md:block px-3 pb-1 pt-2 font-mono text-[11px] uppercase tracking-wider text-zinc-500">{group}</p>
          <div className="flex md:flex-col gap-1">
            {tabs.map((tab, index) => tab.group === group && (
              <button key={tab.id} ref={el => { refs.current[index] = el; }}
                id={`settings-tab-${tab.id}`} role="tab" type="button"
                aria-selected={activeTab === tab.id} aria-controls={`settings-panel-${tab.id}`}
                tabIndex={activeTab === tab.id ? 0 : -1}
                onClick={() => onTabChange(tab.id)} onKeyDown={event => onKeyDown(event, index)}
                className={`flex items-center gap-2.5 whitespace-nowrap rounded-lg border px-3 py-2.5 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] ${activeTab === tab.id ? 'border-[#8257E5]/40 bg-[#8257E5]/15 text-white' : 'border-transparent text-zinc-400 hover:bg-[#111625] hover:text-white'}`}>
                <span aria-hidden="true" className="text-[#C4B5FD]">{tab.icon}</span>{tab.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}
