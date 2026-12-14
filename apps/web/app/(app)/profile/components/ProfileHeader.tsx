'use client';
import Image from 'next/image';

import React, { useEffect, useRef, useState } from 'react';
import { UserProfile } from '../types';
import { BANNER_PRESETS } from '../data';
import { isSafeProfileUrl } from '../utils';

interface ProfileHeaderProps {
  profile: UserProfile;
  onShare: () => void;
  onEdit?: () => void;
}

export function ProfileHeader({ profile, onShare, onEdit }: ProfileHeaderProps) {
  const [avatarError, setAvatarError] = useState(false);
  const [copiedHandle, setCopiedHandle] = useState(false);
  const [copiedCli, setCopiedCli] = useState(false);
  const copyHandleTimerRef = useRef<number | null>(null);
  const copyCliTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyHandleTimerRef.current !== null) {
        window.clearTimeout(copyHandleTimerRef.current);
      }
      if (copyCliTimerRef.current !== null) {
        window.clearTimeout(copyCliTimerRef.current);
      }
    };
  }, []);

  const selectedTheme = BANNER_PRESETS.find((b) => b.id === profile.bannerTheme);
  const safeBannerUrl = profile.bannerUrl && isSafeProfileUrl(profile.bannerUrl) ? profile.bannerUrl.trim() : '';
  const safeAvatarUrl = profile.avatarUrl && isSafeProfileUrl(profile.avatarUrl) ? profile.avatarUrl.trim() : '';
  const safeGithubUrl = profile.githubUrl && isSafeProfileUrl(profile.githubUrl) ? profile.githubUrl.trim() : '';
  const safeLinkedinUrl = profile.linkedinUrl && isSafeProfileUrl(profile.linkedinUrl) ? profile.linkedinUrl.trim() : '';
  const safeTwitterUrl = profile.twitterUrl && isSafeProfileUrl(profile.twitterUrl) ? profile.twitterUrl.trim() : '';
  const bannerBackground = safeBannerUrl
    ? `url("${safeBannerUrl}") center/cover no-repeat`
    : selectedTheme
      ? selectedTheme.gradient
      : 'linear-gradient(135deg, #070A12 0%, #121530 50%, #071D26 100%)';

  const xpPercent = Math.min(100, Math.round((profile.currentXp / Math.max(1, profile.nextLevelXp)) * 100));
  const cleanHandle = profile.handle.replace(/^@/, '');
  const cliCommand = `npx nexus-dev @${cleanHandle}`;

  const handleCopyHandle = async () => {
    if (typeof window === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(`@${cleanHandle}`);
      setCopiedHandle(true);
      if (copyHandleTimerRef.current !== null) window.clearTimeout(copyHandleTimerRef.current);
      copyHandleTimerRef.current = window.setTimeout(() => setCopiedHandle(false), 2000);
    } catch {}
  };

  const handleCopyCli = async () => {
    if (typeof window === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(cliCommand);
      setCopiedCli(true);
      if (copyCliTimerRef.current !== null) window.clearTimeout(copyCliTimerRef.current);
      copyCliTimerRef.current = window.setTimeout(() => setCopiedCli(false), 2000);
    } catch {}
  };

  return (
    <section className="relative overflow-hidden rounded-2xl border border-[#16203A] bg-[#0B1021] shadow-2xl shadow-black/40">
      {/* COVER BANNER */}
      <div
        className="relative h-44 sm:h-48 overflow-hidden border-b border-[#16203A]"
        style={{ background: bannerBackground }}
      >
        {/* Ambient Auras */}
        <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[#8257E5]/20 blur-[80px]" />
        <div className="pointer-events-none absolute right-10 top-0 h-56 w-56 rounded-full bg-[#00E5FF]/15 blur-[80px]" />
        {/* Architectural dot-grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.2) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1021] via-[#0B1021]/20 to-transparent" />

        {/* TOP BAR OVERLAY */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-7">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#04D361]/35 bg-[#070A12]/85 px-3 py-1 text-[11px] font-mono font-semibold tracking-wide text-[#04D361] backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-[#04D361] animate-pulse motion-reduce:animate-none" />
              <span>{profile.status}</span>
            </div>

            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#070A12]/75 px-3 py-1 font-mono text-[11px] text-[#94A3B8] backdrop-blur-md">
              <span className="text-[#00E5FF]">GPG</span>
              <span>0x9F48...A7B2</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCli}
              title="Copiar comando CLI do perfil"
              className="hidden md:inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#070A12]/80 px-3 py-1.5 font-mono text-[11px] text-[#CBD5E1] backdrop-blur-md transition-colors hover:border-[#00E5FF]/50 hover:text-white cursor-pointer"
            >
              <span className="text-[#04D361]">$</span>
              <span>{cliCommand}</span>
              <span className="text-[#94A3B8]">{copiedCli ? 'copiado' : 'copiar'}</span>
            </button>

            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#070A12]/85 px-3 py-1.5 text-xs font-medium text-[#E2E8F0] backdrop-blur-md transition-colors hover:border-[#8257E5] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer"
              >
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
                <span>Editar Perfil</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* IDENTITY ROW */}
      <div className="px-5 pb-6 sm:px-7">
        <div className="relative -mt-14 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          {/* AVATAR + CORE IDENTITY */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
            <div className="relative h-28 w-28 sm:h-32 sm:w-32 shrink-0 rounded-2xl border-2 border-[#8257E5]/60 bg-[#070A12] p-1 shadow-2xl shadow-black/70">
              <div className="relative h-full w-full overflow-hidden rounded-xl bg-[#121829] flex items-center justify-center">
                {safeAvatarUrl && !avatarError ? (
                  <Image
                    key={safeAvatarUrl}
                    src={safeAvatarUrl}
                    alt={profile.name}
                    fill
                    unoptimized
                    onError={() => setAvatarError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#8257E5" strokeWidth="1.8">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                )}
              </div>
              <span className="absolute -bottom-2.5 -right-2.5 rounded-lg border border-[#16203A] bg-gradient-to-r from-[#8257E5] to-[#633BBC] px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wider text-white shadow-lg">
                LVL {profile.level}
              </span>
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {profile.name}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-md border border-[#8257E5]/40 bg-[#8257E5]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  Grandmaster Architect
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#00E5FF]">
                  Top 1% Global
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-[#94A3B8]">
                <span className="font-semibold text-[#E2E8F0]">{profile.role}</span>
                <span className="text-[#334155]" aria-hidden="true">•</span>
                <button
                  type="button"
                  onClick={handleCopyHandle}
                  title="Copiar @handle"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#16203A] bg-[#070A12] px-2.5 py-0.5 font-mono text-xs text-[#94A3B8] transition-colors hover:border-[#00E5FF]/50 hover:text-[#00E5FF] cursor-pointer"
                >
                  <span>@{cleanHandle}</span>
                  {copiedHandle ? (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#04D361" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  )}
                </button>
                <span className="text-[#334155]" aria-hidden="true">•</span>
                <span className="inline-flex items-center gap-1 text-xs text-[#94A3B8]">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  {profile.location}
                </span>
              </div>

              <p className="max-w-2xl pt-0.5 text-sm leading-relaxed text-[#CBD5E1]">
                {profile.bio}
              </p>
            </div>
          </div>

          {/* SOCIAL LINKS & SHARE CTA */}
          <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
            {safeGithubUrl && (
              <a
                href={safeGithubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#16203A] bg-[#070A12] px-3 text-xs font-mono text-[#CBD5E1] transition-colors hover:border-[#334155] hover:text-white"
              >
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                </svg>
                <span>GitHub</span>
              </a>
            )}
            {safeLinkedinUrl && (
              <a
                href={safeLinkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#16203A] bg-[#070A12] px-3 text-xs font-mono text-[#CBD5E1] transition-colors hover:border-[#0070F3]/60 hover:text-white"
              >
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                </svg>
                <span>LinkedIn</span>
              </a>
            )}
            {safeTwitterUrl && (
              <a
                href={safeTwitterUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X / Twitter"
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[#16203A] bg-[#070A12] px-3 text-xs font-mono text-[#CBD5E1] transition-colors hover:border-[#334155] hover:text-white"
              >
                X
              </a>
            )}
            <button
              type="button"
              onClick={onShare}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#04D361] px-3.5 text-xs font-bold text-[#071B0E] transition-colors hover:bg-[#19E673] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#04D361] cursor-pointer"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
              <span>Compartilhar URL</span>
            </button>
          </div>
        </div>

        {/* TELEMETRY KPI STRIP */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#16203A] pt-5 lg:grid-cols-4">
          <div className="rounded-xl border border-[#16203A] bg-[#070A12]/80 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8]">
              <span>EXPERIÊNCIA</span>
              <span className="text-[#C4B5FD]">{xpPercent}%</span>
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-lg font-bold text-white">
                {profile.currentXp.toLocaleString('pt-BR')}
              </span>
              <span className="font-mono text-xs text-[#64748B]">
                / {profile.nextLevelXp.toLocaleString('pt-BR')} XP
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#16203A]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8257E5] to-[#00E5FF]"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#16203A] bg-[#070A12]/80 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8]">
              <span>CONSISTÊNCIA</span>
              <span className="text-[#FFA116]">STREAK</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-lg font-bold text-white">{profile.streakDays} dias</span>
              <span className="font-mono text-xs text-[#64748B]">recorde {profile.highestStreak}d</span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#94A3B8]">Prática contínua verificada</p>
          </div>

          <div className="rounded-xl border border-[#16203A] bg-[#070A12]/80 p-3.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#94A3B8]">
              <span className="whitespace-nowrap">ENTREGAS</span>
              <span className="whitespace-nowrap text-[#04D361]">98.4% PASS</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-lg font-bold text-white">{profile.completedChallenges}</span>
              <span className="font-mono text-xs text-[#64748B]">desafios</span>
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-[#94A3B8]">
              {profile.totalContributions.toLocaleString('pt-BR')} commits no último ano
            </p>
          </div>

          <div className="rounded-xl border border-[#16203A] bg-[#070A12]/80 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8]">
              <span>POSIÇÃO GLOBAL</span>
              <span className="text-[#00E5FF]">ELITE</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-lg font-bold text-white">#{profile.globalRank}</span>
              <span className="font-mono text-xs text-[#64748B]">
                • {profile.verifiedCertificatesCount} certificados
              </span>
            </div>
            <p className="mt-1.5 truncate text-[11px] text-[#94A3B8]">{profile.specialty}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
