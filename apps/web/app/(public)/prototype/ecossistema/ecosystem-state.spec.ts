import { describe, expect, it } from 'vitest';
import {
  COURSES_DATA,
  ECOSYSTEM_SCREENS,
  TRACKS_DATA,
  evaluateDiagnosticAnswer,
  evaluateDiagnosticSession,
  getIdeExercise,
  isValidScreenId,
} from './ecosystem-data';

describe('ecosystem prototype registry and pure helpers', () => {
  it('registers all 12 Stitch screens with unique ids and production routes', () => {
    expect(ECOSYSTEM_SCREENS).toHaveLength(12);
    const ids = new Set(ECOSYSTEM_SCREENS.map((s) => s.id));
    expect(ids.size).toBe(12);
    expect(ECOSYSTEM_SCREENS.every((s) => s.productionRoute.startsWith('/'))).toBe(true);
    expect(ECOSYSTEM_SCREENS.find((s) => s.id === 'diagnostico-nivel')?.showInSidebar).toBe(false);
  });

  it('validates screen ids safely', () => {
    expect(isValidScreenId('trilhas')).toBe(true);
    expect(isValidScreenId('courses')).toBe(true);
    expect(isValidScreenId('desafios')).toBe(true);
    expect(isValidScreenId('torre')).toBe(true);
    expect(isValidScreenId('profile')).toBe(true);
    expect(isValidScreenId('settings')).toBe(true);
    expect(isValidScreenId('aula')).toBe(false);
    expect(isValidScreenId('ide')).toBe(false);
    expect(isValidScreenId('projetos')).toBe(false);
    expect(isValidScreenId('inexistente')).toBe(false);
    expect(isValidScreenId(undefined)).toBe(false);
  });

  it('evaluates diagnostic question and 2-step session deterministically', () => {
    const ok = evaluateDiagnosticAnswer('12');
    expect(ok.correct).toBe(true);
    expect(ok.recommendedTrackId).toBe('js-fundamentos');

    const wrong = evaluateDiagnosticAnswer('10');
    expect(wrong.correct).toBe(false);

    expect(evaluateDiagnosticSession(true, true).score).toBe(2);
    expect(evaluateDiagnosticSession(true, false).score).toBe(1);
    expect(evaluateDiagnosticSession(false, false).score).toBe(0);
  });

  it('returns distinct IDE exercises per context and falls back safely', () => {
    expect(getIdeExercise('duplicados').id).toBe('duplicados');
    expect(getIdeExercise('cli-financeiro').id).toBe('cli-financeiro');
    expect(getIdeExercise('desconhecido').id).toBe('aplicar-taxa');
  });

  it('links every track in TRACKS_DATA to multiple valid courses in COURSES_DATA', () => {
    const courseIds = new Set(COURSES_DATA.map((c) => c.id));
    expect(TRACKS_DATA.length).toBeGreaterThanOrEqual(3);
    for (const track of TRACKS_DATA) {
      expect(track.courseIds.length).toBeGreaterThanOrEqual(2);
      expect(track.courseIds.every((id) => courseIds.has(id))).toBe(true);
    }
    const courseCovers = new Set(COURSES_DATA.map((c) => c.coverSrc));
    const trackCovers = new Set(TRACKS_DATA.map((t) => t.coverSrc));
    expect(courseCovers.size).toBe(COURSES_DATA.length);
    expect(trackCovers.size).toBe(TRACKS_DATA.length);
    for (const tc of trackCovers) {
      expect(courseCovers.has(tc)).toBe(false);
    }
  });
});
