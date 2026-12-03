import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  INITIAL_SHARED_STATE,
  buildLgpdExportPreview,
} from '../../ecosystem-data';
import {
  SETTINGS_TABS,
  SettingsScreen,
  getNextSettingsTabIndex,
} from './SettingsScreen';

const baseSharedState = { ...INITIAL_SHARED_STATE };

function renderSettings(
  overrides?: Partial<React.ComponentProps<typeof SettingsScreen>>
) {
  return renderToStaticMarkup(
    React.createElement(SettingsScreen, {
      sharedState: baseSharedState,
      reducedMotion: false,
      onNavigate: vi.fn(),
      onUpdateSharedState: vi.fn(),
      onToggleReducedMotion: vi.fn(),
      onOpenTutor: vi.fn(),
      onAnnounce: vi.fn(),
      ...overrides,
    })
  );
}

describe('SettingsScreen', () => {
  it('renders honest prototype notice, privacy-by-default (LGPD) switches, and all 8 platform sections', () => {
    const html = renderSettings();

    expect(SETTINGS_TABS).toHaveLength(8);
    expect(html).toContain('Prévia local · alterações refletem nesta sessão sem gravar no servidor');
    expect(html).toContain('Portfólio público');
    expect(html).toContain('Portal de Talentos');
    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-checked="false"');
    expect(html).toContain('Plano e faturamento');
    expect(html).toContain('Segurança');
    expect(html).not.toContain('Restaurar padrões');
  });

  it('wires WAI-ARIA vertical tablist, roving tabIndex, and respects reducedMotion', () => {
    const htmlDefault = renderSettings({ reducedMotion: false });
    expect(htmlDefault).toContain('role="tablist"');
    expect(htmlDefault).toContain('aria-orientation="vertical"');
    expect(htmlDefault).toContain('role="tab"');
    expect(htmlDefault).toContain('aria-controls="panel-conta"');
    expect(htmlDefault).toContain('role="tabpanel"');
    expect(htmlDefault).toContain('aria-labelledby="tab-conta"');
    expect(htmlDefault).toContain('tabindex="0"');
    expect(htmlDefault).toContain('tabindex="-1"');
    expect(htmlDefault).toContain('fadeInPanel');

    const htmlReduced = renderSettings({ reducedMotion: true });
    expect(htmlReduced).not.toContain('fadeInPanel');
    expect(htmlReduced).toContain('Restaurar padrões');
  });

  it('reflects updated sharedState preferences and shows reset action', () => {
    const html = renderSettings({
      sharedState: {
        ...baseSharedState,
        publicProfile: true,
        talentVisible: true,
        planTier: 'pro',
        defaultHintLevel: 3,
        dailyReviewGoal: 10,
        editorFontSize: 16,
      },
    });

    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('Público');
    expect(html).toContain('Visível');
    expect(html).toContain('Restaurar padrões');
  });

  it('computes bounded keyboard tab navigation for ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Home, and End', () => {
    const total = SETTINGS_TABS.length;
    expect(getNextSettingsTabIndex(0, 'ArrowRight', total)).toBe(1);
    expect(getNextSettingsTabIndex(0, 'ArrowDown', total)).toBe(1);
    expect(getNextSettingsTabIndex(total - 1, 'ArrowDown', total)).toBe(0);
    expect(getNextSettingsTabIndex(0, 'ArrowLeft', total)).toBe(total - 1);
    expect(getNextSettingsTabIndex(0, 'ArrowUp', total)).toBe(total - 1);
    expect(getNextSettingsTabIndex(3, 'Home', total)).toBe(0);
    expect(getNextSettingsTabIndex(1, 'End', total)).toBe(total - 1);
    expect(getNextSettingsTabIndex(2, 'Enter', total)).toBeNull();
  });

  it('builds a sanitized LGPD export preview with plan, talentPortalVisible, codeSnapshot, and without session tokens', () => {
    const payload = buildLgpdExportPreview(
      { ...baseSharedState, ideSolved: true, publicProfile: true, talentVisible: true, planTier: 'pro' },
      true
    );
    const serialized = JSON.stringify(payload);

    expect(payload.account.plan).toBe('pro');
    expect(payload.account.portfolioVisibility).toBe('public');
    expect(payload.account.talentPortalVisible).toBe(true);
    expect(payload.preferences.reducedMotion).toBe(true);
    expect(payload.submissions[0].codeSnapshot).toContain('aplicarTaxa');
    expect(payload.submissions[0].status).toBe('passed');
    expect(payload.excludedSensitiveFields).toContain('session_cookies');
    expect(payload.excludedSensitiveFields).toContain('refresh_tokens');
    expect(serialized).not.toContain('alexandre@exemplo.dev');
    expect(serialized).not.toContain('Bearer ');
  });
});
