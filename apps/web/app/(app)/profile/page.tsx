'use client';

import React, { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { ProfileTab, DigitalCertificate, UserProfile, SkillAxis } from './types';
import {
  INITIAL_PROFILE_DATA,
  TRACKS_PROGRESS_DATA,
  RECENT_ACTIVITIES_DATA,
  GIT_REPOSITORIES_DATA,
  BADGES_DATA,
  CERTIFICATES_DATA,
  INITIAL_SKILLS_RADAR
} from './data';
import { ProfileHeader } from './components/ProfileHeader';
import { OverviewTab } from './components/OverviewTab';
import { RepositoriesTab } from './components/RepositoriesTab';
import { AchievementsTab } from './components/AchievementsTab';
import { CertificatesTab } from './components/CertificatesTab';
import { SkillRadarTab } from './components/SkillRadarTab';
import { CertificateModal } from './components/CertificateModal';
import { ProfileEditModal } from './components/ProfileEditModal';
import { Toast } from './components/Toast';
import { StudentSidebar } from '../../components/StudentSidebar';
import { StudentHeader } from '../../components/StudentHeader';
import { MaterialIcon } from '../../components/MaterialIcon';
import { useSidebar } from '../../context/SidebarContext';
import {
  PROFILE_STORAGE_KEY,
  PROFILE_UPDATED_EVENT,
  TOAST_DURATION_MS,
  sanitizeStoredProfile,
} from './utils';

const PROFILE_TABS: ReadonlyArray<{
  id: ProfileTab;
  label: string;
  icon: string;
  count?: number;
  countTone?: string;
}> = [
  { id: 'overview', label: 'Visão Geral', icon: 'grid_view' },
  { id: 'repos', label: 'Repositórios Git', icon: 'code', count: GIT_REPOSITORIES_DATA.length, countTone: 'text-[#C4B5FD]' },
  { id: 'achievements', label: 'Conquistas', icon: 'military_tech', count: BADGES_DATA.length, countTone: 'text-[#C4B5FD]' },
  { id: 'certificates', label: 'Certificados Oficiais', icon: 'verified', count: CERTIFICATES_DATA.length, countTone: 'text-[#00E5FF]' },
  { id: 'radar', label: 'Simulador de Atributos', icon: 'radar' },
];

export default function ProfilePage() {
  const { isCollapsed } = useSidebar();
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE_DATA);
  const [skills, setSkills] = useState<SkillAxis[]>(INITIAL_SKILLS_RADAR);
  const [selectedCertificate, setSelectedCertificate] = useState<DigitalCertificate | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const tabRefs = useRef<Record<ProfileTab, HTMLButtonElement | null>>({
    overview: null,
    repos: null,
    achievements: null,
    certificates: null,
    radar: null,
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        setProfile(sanitizeStoredProfile(JSON.parse(saved), INITIAL_PROFILE_DATA));
      }
    } catch {}
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, TOAST_DURATION_MS);
  };

  const handleShare = async () => {
    if (typeof window === 'undefined' || !navigator.clipboard?.writeText) {
      showToast('Área de transferência indisponível neste navegador.');
      return;
    }
    const cleanHandle = profile.handle.replace(/^@/, '');
    const url = `${window.location.origin}/profile/${encodeURIComponent(cleanHandle)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link público do perfil copiado para a área de transferência.');
    } catch {
      showToast('Não foi possível copiar o link do perfil.');
    }
  };

  const handleEditProfile = () => {
    setIsEditModalOpen(true);
  };

  const handleSaveProfile = (updated: Partial<UserProfile>) => {
    const next = sanitizeStoredProfile({ ...profile, ...updated }, INITIAL_PROFILE_DATA);
    setProfile(next);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
        window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT));
      } catch {}
    }
    showToast('Perfil do desenvolvedor atualizado com sucesso.');
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % PROFILE_TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + PROFILE_TABS.length) % PROFILE_TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = PROFILE_TABS.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const nextTab = PROFILE_TABS[nextIdx].id;
      setActiveTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    }
  };

  const handleSkillScoreChange = (index: number, newScore: number) => {
    setSkills((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], score: newScore };
      return next;
    });
  };

  const handleDayClick = (day: { formattedDate: string; count: number }) => {
    showToast(`${day.formattedDate}: ${day.count} commits e desafios resolvidos.`);
  };

  const handleOpenCertificate = (cert: DigitalCertificate) => {
    setSelectedCertificate(cert);
  };

  const handleDownloadCertificate = () => {
    showToast('Preparando download do certificado oficial em PDF.');
  };

  return (
    <div className="min-h-screen bg-[#070A12] text-[#F1F5F9] font-sans antialiased flex selection:bg-[#8257E5] selection:text-white">
      {/* Ambient Glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[900px] h-[320px] bg-gradient-to-b from-[#8257E5]/12 via-[#00E5FF]/6 to-transparent blur-[140px] pointer-events-none -z-10" />

      {/* TOAST FEEDBACK */}
      <Toast message={toastMessage} />

      {/* Sidebar Lateral Oficial com Suporte a Retrair */}
      <StudentSidebar />

      {/* Área de Conteúdo à Direita com Largura Dinâmica */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ease-in-out ${
          isCollapsed ? 'md:ml-20' : 'md:ml-64'
        }`}
      >
        {/* Header Superior */}
        <StudentHeader
          title="Perfil & Portfólio"
          subtitle="Identidade Técnica & Certificações Digitais"
          actions={
            <div className="flex items-center gap-2">
              <Link
                href="/settings"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B1021] border border-[#16203A] hover:border-[#04D361]/50 text-xs font-mono text-[#94A3B8] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5]"
              >
                <MaterialIcon name="shield" className="text-sm text-[#04D361]" />
                <span>Privacidade LGPD</span>
              </Link>
              <button
                type="button"
                onClick={handleShare}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111420] border border-[#1C2133] hover:border-[#8257E5] text-xs font-mono text-[#94A3B8] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer shadow-sm"
              >
                <MaterialIcon name="share" className="text-sm text-[#00E5FF]" />
                <span>Compartilhar Perfil</span>
              </button>
            </div>
          }
        />

        {/* MAIN CONTAINER */}
        <main className="max-w-7xl mx-auto w-full px-5 lg:px-10 py-8 flex-1 pb-20 space-y-8">
          {/* HERO PROFILE HEADER */}
          <ProfileHeader profile={profile} onShare={handleShare} onEdit={handleEditProfile} />

          {/* INTERACTIVE TABS BAR */}
          <div
            role="tablist"
            aria-label="Seções do perfil do desenvolvedor"
            className="flex items-center gap-2 border-b border-[#16203A] pb-2 overflow-x-auto text-xs font-mono font-semibold"
          >
            {PROFILE_TABS.map((tab, idx) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  id={`app-profile-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`app-profile-panel-${tab.id}`}
                  tabIndex={isActive ? 0 : -1}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] ${
                    isActive
                      ? 'bg-[#8257E5]/20 text-[#C4B5FD] border border-[#8257E5]/40'
                      : 'text-[#94A3B8] hover:text-white hover:bg-[#0B1021]'
                  }`}
                >
                  <MaterialIcon name={tab.icon} className="text-[16px]" />
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span className={`px-1.5 py-0.5 rounded-md bg-[#16203A] text-[10px] ${tab.countTone ?? 'text-[#C4B5FD]'}`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* TAB CONTENTS */}
          <div
            id={`app-profile-panel-${activeTab}`}
            role="tabpanel"
            tabIndex={0}
            aria-labelledby={`app-profile-tab-${activeTab}`}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] rounded-xl"
          >
            {activeTab === 'overview' && (
              <OverviewTab
                tracks={TRACKS_PROGRESS_DATA}
                activities={RECENT_ACTIVITIES_DATA}
                repos={GIT_REPOSITORIES_DATA}
                certificates={CERTIFICATES_DATA}
                handle={profile.handle}
                specialty={profile.specialty}
                onNavigateTab={setActiveTab}
                onDayClick={handleDayClick}
              />
            )}

            {activeTab === 'repos' && <RepositoriesTab repos={GIT_REPOSITORIES_DATA} />}

            {activeTab === 'achievements' && <AchievementsTab badges={BADGES_DATA} />}

            {activeTab === 'certificates' && (
              <CertificatesTab
                certificates={CERTIFICATES_DATA}
                onOpenCertificate={handleOpenCertificate}
              />
            )}

            {activeTab === 'radar' && (
              <SkillRadarTab skills={skills} onSkillScoreChange={handleSkillScoreChange} />
            )}
          </div>
        </main>

        {/* Rodapé Minimalista */}
        <footer className="h-16 border-t border-[#1C2133] px-8 flex items-center justify-between text-xs font-mono text-[#64748B]">
          <span>© 2026 Nexus Code • Dados ilustrativos de portfólio</span>
          <Link href="/settings" className="hover:text-white transition-colors">
            Controles de privacidade (LGPD)
          </Link>
        </footer>
      </div>

      {/* MODAL DE CERTIFICADO DIGITAL */}
      <CertificateModal
        certificate={selectedCertificate}
        studentName={profile.name}
        onClose={() => setSelectedCertificate(null)}
        onDownload={handleDownloadCertificate}
      />

      {/* MODAL DE EDIÇÃO DE PERFIL */}
      {isEditModalOpen && (
        <ProfileEditModal
          isOpen={isEditModalOpen}
          profile={profile}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleSaveProfile}
        />
      )}
    </div>
  );
}
