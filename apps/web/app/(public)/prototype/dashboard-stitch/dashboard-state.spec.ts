import { describe, expect, it } from 'vitest';
import { isCorrectDashboardAnswer } from './stitch-dashboard';

describe('dashboard prototype state', () => {
  it('accepts only the demonstrated correct answer', () => {
    expect(isCorrectDashboardAnswer('170')).toBe(true);
    expect(isCorrectDashboardAnswer('185')).toBe(false);
    expect(isCorrectDashboardAnswer('215')).toBe(false);
  });
});
