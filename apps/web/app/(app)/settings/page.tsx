'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { SettingsTab } from './types';
import { SettingsSidebar } from './components/SettingsSidebar';
import { ProfileTab } from './components/ProfileTab';
import { GitKeysTab } from './components/GitKeysTab';
import { TutorPreferencesTab } from './components/TutorPreferencesTab';
import { BillingTab } from './components/BillingTab';
import { SecurityTab } from './components/SecurityTab';
import { ToastNotification } from './components/ToastNotification';
import { useSidebar } from '../../context/SidebarContext';
import { StudentSidebar } from '../../components/StudentSidebar';
import { StudentHeader } from '../../components/StudentHeader';
import { PrivacyTab } from './components/PrivacyTab';

export default function SettingsPage() {
  const { isCollapsed } = useSidebar();
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div className="min-h-screen bg-[#070A12] text-[#F4F4F5] font-sans antialiased flex selection:bg-[#8257E5] selection:text-white">
      {/* Toast Notification Container */}
      <ToastNotification message={toast?.message ?? null} type={toast?.type ?? 'success'} />

      {/* Sidebar Lateral Retrátil Oficial */}
      <StudentSidebar />

      {/* Conteúdo com Largura Dinâmica */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ease-in-out ${
          isCollapsed ? 'md:ml-20' : 'md:ml-64'
        }`}
      >
        <StudentHeader
          title="Configurações da Conta"
          subtitle="Preferências & Perfil"
        />

        {/* MAIN CONTAINER */}
        <main className="max-w-[1240px] w-full mx-auto px-5 lg:px-8 py-8 flex-1">
          <div className="mb-8 pb-6 border-b border-[#22293F]">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#161B2E] border border-[#22293F] text-[#C4B5FD] text-xs font-mono font-semibold mb-3">
              <span>PREFERÊNCIAS DA CONTA &amp; AMBIENTE</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold font-heading text-[#F4F4F5] tracking-tight leading-tight">
              Configurações &amp; Privacidade
            </h1>
            <p className="text-[#94A3B8] text-sm max-w-2xl mt-1 leading-relaxed">
              Consulte sua conta e gerencie as opções disponíveis de privacidade e faturamento.
            </p>
          </div>

          <div className="rounded-2xl border border-[#1E2538] bg-[#0A0E19]/80 p-4 sm:p-5" style={{ backgroundImage: 'radial-gradient(600px circle at 12% 0%, rgba(130,87,229,0.16), transparent 60%)' }}>
          <div className="grid grid-cols-1 md:grid-cols-[224px_minmax(0,1fr)] gap-5 items-start">
            <SettingsSidebar
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />

            <section id={`settings-panel-${activeTab}`} role="tabpanel" aria-labelledby={`settings-tab-${activeTab}`} tabIndex={0} className="relative min-w-0 rounded-xl border border-[#222B42] bg-[#0D111C]/90 px-5 sm:px-6 py-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5]">
              <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#8257E5] via-[#C4B5FD]/40 to-transparent" />
              {activeTab === 'profile' && (
                <ProfileTab onNotify={(msg, type) => showToast(msg, type)} />
              )}

              {activeTab === 'git-ssh' && <GitKeysTab />}

              {activeTab === 'tutor' && <TutorPreferencesTab />}

              {activeTab === 'editor' && <><Unavailable title="Editor e Sandbox" description="As preferências do editor são ajustadas na própria IDE, não nesta tela." /><Link href="/ide" className="mt-4 inline-flex min-h-11 items-center text-sm text-[#C4B5FD] underline">Abrir IDE</Link></>}

              {activeTab === 'accessibility' && <Unavailable title="Acessibilidade" description="Ainda não há preferências de acessibilidade persistidas nesta área. As configurações de movimento do seu dispositivo continuam sendo respeitadas onde disponíveis." />}

              {activeTab === 'billing' && <BillingTab />}

              {activeTab === 'security' && <SecurityTab />}
              {activeTab === 'privacy' && <PrivacyTab />}
            </section>
          </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function Unavailable({ title, description }: { title: string; description: string }) {
  return <div className="space-y-3"><h2 className="text-xl font-semibold text-white">{title}</h2><p className="text-sm text-zinc-400">{description}</p><p className="text-xs text-zinc-400">Ainda não disponível</p></div>;
}
