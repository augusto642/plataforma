import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ProfileScreen } from './ProfileScreen';
import {
  INITIAL_SHARED_STATE,
  HEATMAP_DAYS_COUNT,
  buildProfileHeatmapDays,
  getNextHeatmapCellIndex,
} from '../../ecosystem-data';

const baseSharedState = { ...INITIAL_SHARED_STATE };

describe('ProfileScreen', () => {
  it('renders privacy-by-default (LGPD) and honest prototype notice', () => {
    const html = renderToStaticMarkup(
      React.createElement(ProfileScreen, {
        sharedState: baseSharedState,
        reducedMotion: false,
        onNavigate: vi.fn(),
        onUpdateSharedState: vi.fn(),
        onToggleReducedMotion: vi.fn(),
        onOpenTutor: vi.fn(),
        onAnnounce: vi.fn(),
      }),
    );

    expect(html).toContain('Perfil privado (LGPD)');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('Prévia ilustrativa · Dados simulados');
    expect(html).not.toContain('https://nexuscode.dev.br/@alexandre');
  });

  it('wires WAI-ARIA tabs, accordion sibling panel, and roving heatmap focus', () => {
    const html = renderToStaticMarkup(
      React.createElement(ProfileScreen, {
        sharedState: baseSharedState,
        reducedMotion: false,
        onNavigate: vi.fn(),
        onUpdateSharedState: vi.fn(),
        onToggleReducedMotion: vi.fn(),
        onOpenTutor: vi.fn(),
        onAnnounce: vi.fn(),
      }),
    );

    expect(html).toContain('role="tablist"');
    expect(html).toContain('role="tab"');
    expect(html).toContain('aria-controls="profile-panel-overview"');
    expect(html).toContain('role="tabpanel"');
    expect(html).toContain('aria-labelledby="profile-tab-overview"');
    expect(html).toContain('aria-controls="history-panel-h1"');
    expect(html).toContain('id="history-panel-h1"');
    expect(html).toContain('id="history-panel-h2" hidden=""');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('tabindex="-1"');
  });

  it('updates metrics reactively when sharedState.ideSolved is true and respects reducedMotion', () => {
    const htmlDefault = renderToStaticMarkup(
      React.createElement(ProfileScreen, {
        sharedState: baseSharedState,
        reducedMotion: false,
        onNavigate: vi.fn(),
        onUpdateSharedState: vi.fn(),
        onToggleReducedMotion: vi.fn(),
        onOpenTutor: vi.fn(),
        onAnnounce: vi.fn(),
      }),
    );
    expect(htmlDefault).toContain('>148<');
    expect(htmlDefault).toContain('>32<');
    expect(htmlDefault).toContain('82%');
    expect(htmlDefault).toContain('profile-enter');

    const htmlSolved = renderToStaticMarkup(
      React.createElement(ProfileScreen, {
        sharedState: { ...baseSharedState, ideSolved: true },
        reducedMotion: true,
        onNavigate: vi.fn(),
        onUpdateSharedState: vi.fn(),
        onToggleReducedMotion: vi.fn(),
        onOpenTutor: vi.fn(),
        onAnnounce: vi.fn(),
      }),
    );
    expect(htmlSolved).toContain('>149<');
    expect(htmlSolved).toContain('>33<');
    expect(htmlSolved).toContain('86%');
    expect(htmlSolved).not.toContain('profile-enter');
    expect(htmlSolved).not.toContain('profile-tab-panel');
  });

  it('builds 182 deterministic heatmap days and only increments today on ideSolved', () => {
    const daysA = buildProfileHeatmapDays(false);
    const daysB = buildProfileHeatmapDays(false);
    const daysSolved = buildProfileHeatmapDays(true);

    expect(daysA).toHaveLength(HEATMAP_DAYS_COUNT);
    expect(daysA).toEqual(daysB);
    expect(daysSolved.slice(0, -1)).toEqual(daysA.slice(0, -1));
    expect(daysSolved[HEATMAP_DAYS_COUNT - 1].count).toBe(daysA[HEATMAP_DAYS_COUNT - 1].count + 1);
  });

  it('computes bounded heatmap roving navigation across columns and rows', () => {
    expect(getNextHeatmapCellIndex(181, 'ArrowLeft', 182, 7)).toEqual({ nextIdx: 174, handled: true });
    expect(getNextHeatmapCellIndex(3, 'ArrowLeft', 182, 7)).toEqual({ nextIdx: null, handled: true });
    expect(getNextHeatmapCellIndex(181, 'ArrowRight', 182, 7)).toEqual({ nextIdx: null, handled: true });
    expect(getNextHeatmapCellIndex(10, 'ArrowRight', 182, 7)).toEqual({ nextIdx: 17, handled: true });
    expect(getNextHeatmapCellIndex(10, 'ArrowUp', 182, 7)).toEqual({ nextIdx: 9, handled: true });
    expect(getNextHeatmapCellIndex(10, 'ArrowDown', 182, 7)).toEqual({ nextIdx: 11, handled: true });
    expect(getNextHeatmapCellIndex(10, 'Home', 182, 7)).toEqual({ nextIdx: 0, handled: true });
    expect(getNextHeatmapCellIndex(10, 'End', 182, 7)).toEqual({ nextIdx: 181, handled: true });
    expect(getNextHeatmapCellIndex(10, 'Enter', 182, 7)).toEqual({ nextIdx: null, handled: false });
  });
});
