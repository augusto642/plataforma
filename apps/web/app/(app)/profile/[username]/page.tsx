'use client';

import React, { useState, useEffect, useRef, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Logo from '../../../components/Logo';
import { MaterialIcon } from '../../../components/MaterialIcon';
import { ProfileTab, DigitalCertificate, UserProfile, SkillAxis } from '../types';
import {
  INITIAL_PROFILE_DATA,
  TRACKS_PROGRESS_DATA,
  RECENT_ACTIVITIES_DATA,
  GIT_REPOSITORIES_DATA,
  BADGES_DATA,
  CERTIFICATES_DATA,
  INITIAL_SKILLS_RADAR,
} from '../data';
import { TOAST_DURATION_MS, safeDecodeUsername } from '../utils';
import { ProfileHeader } from '../components/ProfileHeader';
import { OverviewTab } from '../components/OverviewTab';
import { RepositoriesTab } from '../components/RepositoriesTab';
import { AchievementsTab } from '../components/AchievementsTab';
import { CertificatesTab } from '../components/CertificatesTab';
import { SkillRadarTab } from '../components/SkillRadarTab';
import { CertificateModal } from '../components/CertificateModal';
import { Toast } from '../components/Toast';

const PUBLIC_TABS: ReadonlyArray<{
  id: ProfileTab;
  label: string;
  icon: string;
  count?: number;
}> = [
  { id: 'overview', label: 'Visão Geral', icon: 'grid_view' },
  { id: 'repos', label: 'Repositórios Git', icon: 'code', count: GIT_REPOSITORIES_DATA.length },
  { id: 'achievements', label: 'Conquistas', icon: 'military_tech', count: BADGES_DATA.length },
  { id: 'certificates', label: 'Certificados Oficiais', icon: 'verified', count: CERTIFICATES_DATA.length },
  { id: 'radar', label: 'Radar de Habilidades 6D', icon: 'radar' },
];

export default function DynamicProfilePage() {
  const params = useParams();
  const rawUsername = params?.username as string | undefined;
  const username = safeDecodeUsername(rawUsername);

  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [profile, setProfile] = useState<UserProfile>(() => ({
    ...INITIAL_PROFILE_DATA,
    handle: username,
    name: username
      .replace(/[-_.]/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase()),
  }));
  const [skills, setSkills] = useState<SkillAxis[]>(INITIAL_SKILLS_RADAR);
  const [selectedCertificate, setSelectedCertificate] = useState<DigitalCertificate | null>(null);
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
    if (rawUsername) {
      const cleanHandle = safeDecodeUsername(rawUsername);
      setProfile((prev) => ({
        ...prev,
        handle: cleanHandle,
      }));
    }
  }, [rawUsername]);

  useEffect(() => {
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
    const url = `${window.location.origin}/profile/${encodeURIComponent(profile.handle.replace(/^@/, ''))}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link público do perfil copiado para a área de transferência.');
    } catch {
      showToast('Não foi possível copiar o link do perfil.');
    }
  };

  const handleSkillScoreChange = (index: number, newScore: number) => {
    setSkills((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], score: newScore };
      return copy;
    });
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % PUBLIC_TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + PUBLIC_TABS.length) % PUBLIC_TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = PUBLIC_TABS.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const nextTab = PUBLIC_TABS[nextIdx].id;
      setActiveTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    }
  };

  return (
    <div className="min-h-screen bg-[#070A12] text-[#F1F5F9] font-sans antialiased overflow-x-hidden selection:bg-[#8257E5] selection:text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#16203A] bg-[#070A12]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 lg:px-10">
          <div className="flex items-center gap-8">
            <Logo />

            <nav className="hidden md:flex items-center gap-6 text-sm">
              <Link href="/dashboard" className="text-[#94A3B8] transition-colors hover:text-white">
                Dashboard
              </Link>
              <Link href="/courses" className="text-[#94A3B8] transition-colors hover:text-white">
                Cursos
              </Link>
              <Link href="/ide" className="text-[#94A3B8] transition-colors hover:text-white">
                Web IDE
              </Link>
              <span className="font-semibold text-white">Perfil Público</span>
            </nav>
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#8257E5]/40 bg-[#8257E5]/15 px-3.5 py-2 font-mono text-xs font-semibold text-[#C4B5FD] transition-colors hover:bg-[#8257E5]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer"
          >
            <MaterialIcon name="share" className="text-sm text-[#00E5FF]" />
            <span>Compartilhar</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-8 px-5 py-8 pb-20 lg:px-10">
        <ProfileHeader profile={profile} onShare={handleShare} />

        {/* Tab Navigation */}
        <div
          role="tablist"
          aria-label="Seções do perfil público"
          className="flex flex-wrap items-center gap-2 border-b border-[#16203A] pb-2.5 text-xs font-mono font-semibold"
        >
          {PUBLIC_TABS.map((tab, idx) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                id={`public-profile-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`public-profile-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer ${
                  isActive
                    ? 'border border-[#8257E5]/40 bg-[#8257E5]/20 text-[#C4B5FD]'
                    : 'text-[#94A3B8] hover:bg-[#0B1021] hover:text-white'
                }`}
              >
                <MaterialIcon name={tab.icon} className="text-[16px]" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="rounded-md bg-[#16203A] px-1.5 py-0.5 text-[10px] text-[#C4B5FD]">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Contents */}
        <div
          id={`public-profile-panel-${activeTab}`}
          role="tabpanel"
          tabIndex={0}
          aria-labelledby={`public-profile-tab-${activeTab}`}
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
              onDayClick={(day) => showToast(`${day.count} contribuições em ${day.formattedDate}.`)}
            />
          )}

          {activeTab === 'repos' && <RepositoriesTab repos={GIT_REPOSITORIES_DATA} />}

          {activeTab === 'achievements' && <AchievementsTab badges={BADGES_DATA} />}

          {activeTab === 'certificates' && (
            <CertificatesTab
              certificates={CERTIFICATES_DATA}
              onOpenCertificate={(cert) => setSelectedCertificate(cert)}
            />
          )}

          {activeTab === 'radar' && (
            <SkillRadarTab skills={skills} onSkillScoreChange={handleSkillScoreChange} />
          )}
        </div>
      </main>

      {/* Modals & Toasts */}
      {selectedCertificate && (
        <CertificateModal
          certificate={selectedCertificate}
          studentName={profile.name}
          onClose={() => setSelectedCertificate(null)}
          onDownload={() => showToast('Certificado baixado com sucesso.')}
        />
      )}

      <footer className="border-t border-[#16203A] px-6 py-5 text-center font-mono text-xs text-[#64748B]">
        © 2026 Nexus Code • Prévia pública com dados ilustrativos de portfólio
      </footer>

      <Toast message={toastMessage} />
    </div>
  );
}
