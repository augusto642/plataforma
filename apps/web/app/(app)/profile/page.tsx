'use client';

import React, { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { StudentSidebar } from '../../components/StudentSidebar';
import { StudentHeader } from '../../components/StudentHeader';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../../context/SidebarContext';
import { getMyTalentProfile, type TalentProfile } from '../../lib/talent';

type Tab = 'overview' | 'projects' | 'history';
const tabs: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Visão geral' },
  { id: 'projects', label: 'Projetos' },
  { id: 'history', label: 'Histórico e conquistas' },
];

const card = 'rounded-xl border border-[#22293F] bg-[#0D111C] p-5';
const link = 'inline-flex min-h-11 items-center rounded-lg border border-[#8257E5]/50 px-4 text-sm font-medium text-[#C4B5FD] hover:bg-[#8257E5]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5]';

export default function ProfilePage() {
  const { user, isLoading, refreshSession } = useAuth();
  const { isCollapsed } = useSidebar();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [data, setData] = useState<TalentProfile | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'error' | 'ready'>('loading');
  const [attempt, setAttempt] = useState(0);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ overview: null, projects: null, history: null });
  const userId = user?.id;
  const currentData = data?.id === userId ? data : null;

  useEffect(() => {
    if (isLoading || !userId) return;
    let active = true;
    setLoadState('loading');
    setData(null);
    getMyTalentProfile().then(
      (result) => {
        if (active) {
          setData(result);
          setLoadState('ready');
        }
      },
      () => {
        if (active) setLoadState('error');
      },
    );
    return () => { active = false; };
  }, [userId, isLoading, attempt]);

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    setActiveTab(tabs[next].id);
    tabRefs.current[tabs[next].id]?.focus();
  }

  return (
    <div className="flex min-h-screen bg-[#070A12] font-sans text-[#F4F4F5]">
      <StudentSidebar />
      <div className={`flex min-h-screen flex-1 flex-col motion-safe:transition-all ${isCollapsed ? 'md:ml-20' : 'md:ml-64'}`}>
        <StudentHeader title="Meu Perfil" subtitle="Identidade e trajetória" />
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-5 py-8 lg:px-10">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-[#C4B5FD]">Sua trajetória</p>
            <h1 className="mt-2 text-3xl font-semibold">Meu Perfil</h1>
          </div>
          {isLoading ? (
            <p role="status" className={card}>Carregando seu perfil…</p>
          ) : !user ? (
            <div className={`${card} space-y-4`}>
              <p>Não foi possível identificar sua conta. Entre novamente ou tente atualizar a sessão.</p>
              <div className="flex flex-wrap gap-3">
                <Link className={link} href="/login">Entrar</Link>
                <button className={link} type="button" onClick={() => void refreshSession()}>Tentar novamente</button>
              </div>
            </div>
          ) : (
            <>
              <section className="overflow-hidden rounded-xl border border-[#22293F] bg-gradient-to-br from-[#131A29] via-[#0D111C] to-[#0B1519] p-6">
                <div className="flex flex-col justify-between gap-5 sm:flex-row">
                  <div className="flex items-start gap-4">
                    <div aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-[#8257E5]/50 bg-[#131A29] text-xl font-semibold text-[#C4B5FD]">
                      {user.name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?'}
                    </div>
                    <div className="space-y-2">
                      <h2 className="text-xl font-semibold">{user.name}</h2>
                      {user.nickname && <p className="font-mono text-sm text-[#00E5FF]">@{user.nickname}</p>}
                      {currentData?.profile?.headline && <p className="text-sm text-zinc-300">{currentData.profile.headline}</p>}
                      {currentData && <p className="text-xs text-zinc-400">{currentData.effectivelyVisible ? 'Visível para empresas parceiras no Talent Match' : 'Oculto para empresas no Talent Match'}</p>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-start gap-2">
                    <Link href="/talent" className={link}>Editar perfil Talent Match</Link>
                    <Link href="/settings" className={link}>Privacidade e conta</Link>
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#22293F] pt-5 sm:grid-cols-3">
                  {user.xp != null && <Metric label="XP" value={user.xp.toLocaleString('pt-BR')} />}
                  {user.level != null && <Metric label="Nível" value={String(user.level)} />}
                  {user.streakDays != null && <Metric label="Sequência" value={`${user.streakDays} dia(s)`} />}
                </div>
              </section>

              {(loadState === 'loading' || (loadState === 'ready' && !currentData)) && <p role="status" className={card}>Carregando projetos e conquistas…</p>}
              {loadState === 'error' && (
                <div role="alert" className={`${card} space-y-3`}>
                  <p>Não foi possível carregar projetos e conquistas. Tente novamente.</p>
                  <button type="button" className={link} onClick={() => setAttempt((value) => value + 1)}>Tentar novamente</button>
                </div>
              )}
              {loadState === 'ready' && currentData && (
                <>
                  <div role="tablist" aria-label="Seções do perfil" className="flex flex-wrap gap-2 border-b border-[#22293F] pb-2">
                    {tabs.map((tab, index) => (
                      <button key={tab.id} ref={(element) => { tabRefs.current[tab.id] = element; }} id={`profile-tab-${tab.id}`} type="button" role="tab" aria-selected={activeTab === tab.id} aria-controls={`profile-panel-${tab.id}`} tabIndex={activeTab === tab.id ? 0 : -1} onClick={() => setActiveTab(tab.id)} onKeyDown={(event) => onTabKeyDown(event, index)} className={`rounded-lg px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] ${activeTab === tab.id ? 'bg-[#8257E5]/20 text-[#C4B5FD]' : 'text-zinc-400 hover:text-white'}`}>
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <div id={`profile-panel-${activeTab}`} role="tabpanel" aria-labelledby={`profile-tab-${activeTab}`} tabIndex={0} className="space-y-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5]">
                    {activeTab === 'overview' && (
                      <div className="grid gap-4 md:grid-cols-2">
                        <section className={`${card} space-y-3`}>
                          <h2 className="font-semibold">Skills comprovadas</h2>
                          <p className="text-sm text-zinc-400">Resultado do último cálculo no Talent Match; novas atividades podem não aparecer até você recalcular.</p>
                          {currentData.profile?.skillsProven.length ? <ul className="flex flex-wrap gap-2">{currentData.profile.skillsProven.map((skill) => <li key={skill} className="rounded-md bg-[#161B2E] px-3 py-1 text-sm text-zinc-200">{skill}</li>)}</ul> : <p className="text-sm text-zinc-400">Nenhuma skill no último cálculo do perfil.</p>}
                          <Link href="/talent" className={link}>Gerenciar perfil e skills</Link>
                        </section>
                        <section className={`${card} space-y-3`}>
                          <h2 className="font-semibold">Sua aprendizagem</h2>
                          <p className="text-sm text-zinc-400">Acompanhe seus cursos e projetos nas áreas de aprendizagem.</p>
                          <Link href="/courses" className={link}>Ver cursos</Link>
                        </section>
                      </div>
                    )}
                    {activeTab === 'projects' && (
                      <section className={`${card} space-y-3`}>
                        <h2 className="font-semibold">Projetos no Talent Match</h2>
                        {currentData.profile?.projectUrls.length ? (
                          <ul className="space-y-2 text-sm text-zinc-300">{currentData.profile.projectUrls.map((url, index) => <li key={`${url}-${index}`} className="break-all">{url}</li>)}</ul>
                        ) : <p className="text-sm text-zinc-400">Você ainda não adicionou links de projetos ao Talent Match.</p>}
                        <div className="flex flex-wrap gap-2"><Link href="/talent" className={link}>Gerenciar links</Link><Link href="/projetos" className={link}>Ver projetos guiados</Link></div>
                      </section>
                    )}
                    {activeTab === 'history' && (
                      <section className={`${card} space-y-3`}>
                        <h2 className="font-semibold">Certificados emitidos</h2>
                        {currentData.certificates.length ? <ul className="space-y-3">{currentData.certificates.map((certificate) => <li key={certificate.code} className="rounded-lg border border-[#22293F] p-3"><p className="font-medium">{certificate.title}</p><p className="mt-1 text-xs text-zinc-400">Emitido em {new Date(certificate.issuedAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</p></li>)}</ul> : <p className="text-sm text-zinc-400">Nenhum certificado emitido ainda.</p>}
                        <p className="text-sm text-zinc-400">O histórico detalhado de atividades não está disponível nesta página.</p>
                      </section>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg border border-[#22293F] bg-[#0D111C]/80 p-3"><span className="block text-xs text-zinc-400">{label}</span><span className="mt-1 block font-mono text-lg font-semibold">{value}</span></div>;
}
