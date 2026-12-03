import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { INITIAL_PROFILE_DATA, CERTIFICATES_DATA } from './data';
import { isSafeProfileUrl, safeDecodeUsername, sanitizeStoredProfile } from './utils';
import { ActivityHeatmap } from './components/ActivityHeatmap';
import { ProfileHeader } from './components/ProfileHeader';
import { CertificateModal } from './components/CertificateModal';
import { ProfileEditModal } from './components/ProfileEditModal';

describe('profile sanitization and URL safety', () => {
  it('accepts safe https/relative URLs and rejects unsafe schemes or CSS-breaking characters', () => {
    expect(isSafeProfileUrl('https://example.com/avatar.png')).toBe(true);
    expect(isSafeProfileUrl('/images/student-avatar.jpg')).toBe(true);
    expect(isSafeProfileUrl('')).toBe(true);
    expect(isSafeProfileUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeProfileUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeProfileUrl('//evil.example.com/x.png')).toBe(false);
    expect(isSafeProfileUrl('https://example.com/a")')).toBe(false);
  });

  it('merges valid partial fields while clamping bounds and rejecting unsafe social/media URLs', () => {
    const merged = sanitizeStoredProfile(
      {
        name: 'Maria Clara',
        level: 52,
        currentXp: -10,
        nextLevelXp: 0,
        globalRank: 0,
        handle: null,
        bannerUrl: 'javascript:alert(1)',
        avatarUrl: 'https://cdn.example.com/photo.jpg',
        githubUrl: 'javascript:alert(2)',
        linkedinUrl: 'https://linkedin.com/in/mariaclara',
        twitterUrl: 'data:text/html,bad',
      },
      INITIAL_PROFILE_DATA,
    );

    expect(merged.name).toBe('Maria Clara');
    expect(merged.level).toBe(52);
    expect(merged.currentXp).toBe(INITIAL_PROFILE_DATA.currentXp);
    expect(merged.nextLevelXp).toBe(1);
    expect(merged.globalRank).toBe(1);
    expect(merged.handle).toBe(INITIAL_PROFILE_DATA.handle);
    expect(merged.bannerUrl).toBe(INITIAL_PROFILE_DATA.bannerUrl);
    expect(merged.avatarUrl).toBe('https://cdn.example.com/photo.jpg');
    expect(merged.githubUrl).toBe(INITIAL_PROFILE_DATA.githubUrl);
    expect(merged.linkedinUrl).toBe('https://linkedin.com/in/mariaclara');
    expect(merged.twitterUrl).toBe(INITIAL_PROFILE_DATA.twitterUrl);
  });

  it('returns fallback when raw storage value is null, primitive, or array', () => {
    expect(sanitizeStoredProfile(null, INITIAL_PROFILE_DATA)).toEqual(INITIAL_PROFILE_DATA);
    expect(sanitizeStoredProfile('corrupted', INITIAL_PROFILE_DATA)).toEqual(INITIAL_PROFILE_DATA);
    expect(sanitizeStoredProfile(['bad'], INITIAL_PROFILE_DATA)).toEqual(INITIAL_PROFILE_DATA);
  });

  it('safely decodes malformed percent-encoded usernames without throwing URIError', () => {
    expect(safeDecodeUsername('%40augusto')).toBe('augusto');
    expect(safeDecodeUsername('%ZZ')).toBe('%ZZ');
    expect(safeDecodeUsername(undefined)).toBe('augusto');
  });
});

describe('profile components accessibility and security', () => {
  it('renders ActivityHeatmap with roving tabindex and aria-live status', () => {
    const html = renderToStaticMarkup(
      React.createElement(ActivityHeatmap, { onDayClick: vi.fn() }),
    );
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('tabindex="-1"');
  });

  it('omits Editar Perfil on public ProfileHeader and blocks unsafe URLs', () => {
    const publicHtml = renderToStaticMarkup(
      React.createElement(ProfileHeader, {
        profile: {
          ...INITIAL_PROFILE_DATA,
          bannerUrl: 'javascript:alert(1)',
          avatarUrl: 'javascript:alert(2)',
          githubUrl: 'javascript:alert(3)',
          linkedinUrl: 'data:text/html,bad',
          twitterUrl: 'javascript:alert(4)',
        },
        onShare: vi.fn(),
      }),
    );
    expect(publicHtml).not.toContain('Editar Perfil');
    expect(publicHtml).not.toContain('javascript:');
    expect(publicHtml).not.toContain('data:text/html');

    const privateHtml = renderToStaticMarkup(
      React.createElement(ProfileHeader, {
        profile: INITIAL_PROFILE_DATA,
        onShare: vi.fn(),
        onEdit: vi.fn(),
      }),
    );
    expect(privateHtml).toContain('Editar Perfil');
  });

  it('renders CertificateModal and ProfileEditModal with accessible dialog attributes', () => {
    const certHtml = renderToStaticMarkup(
      React.createElement(CertificateModal, {
        certificate: CERTIFICATES_DATA[0],
        studentName: 'Alexandre',
        onClose: vi.fn(),
        onDownload: vi.fn(),
      }),
    );
    expect(certHtml).toContain('role="dialog"');
    expect(certHtml).toContain('aria-modal="true"');
    expect(certHtml).toContain('id="certificate-modal-title"');
    expect(certHtml).toContain('aria-label="Fechar modal de certificado"');

    const editHtml = renderToStaticMarkup(
      React.createElement(ProfileEditModal, {
        isOpen: true,
        profile: {
          ...INITIAL_PROFILE_DATA,
          avatarUrl: 'javascript:alert(1)',
          bannerUrl: 'javascript:alert(2)',
        },
        onClose: vi.fn(),
        onSave: vi.fn(),
      }),
    );
    expect(editHtml).toContain('role="dialog"');
    expect(editHtml).toContain('aria-modal="true"');
    expect(editHtml).toContain('aria-label="Fechar modal de edição"');
    expect(editHtml).not.toContain('javascript:');
  });
});
