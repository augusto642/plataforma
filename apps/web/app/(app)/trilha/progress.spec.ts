import { describe, expect, it } from 'vitest';
import { parseMyProgress, summarizeCourseProgress } from './progress';

const response = {
  xp: 150,
  level: 2,
  streakDays: 3,
  averageScore: 80,
  totalSubmissionsCount: 2,
  coursesProgress: [
    { courseId: '1', courseTitle: 'JavaScript', slug: 'javascript', totalActivities: 2, completedActivities: 1, progressPercent: 50 },
    { courseId: '2', courseTitle: 'Python', slug: 'python', totalActivities: 8, completedActivities: 0, progressPercent: 0 },
  ],
};

describe('progresso da jornada', () => {
  it('usa atividades reais como base para o progresso agregado', () => {
    const parsed = parseMyProgress(response);
    expect(parsed?.xp).toBe(150);
    expect(summarizeCourseProgress(parsed!.coursesProgress)).toEqual({ completed: 1, total: 10, percent: 10 });
  });

  it('não inventa percentual quando não há atividades', () => {
    expect(summarizeCourseProgress([])).toEqual({ completed: 0, total: 0, percent: null });
  });

  it('rejeita respostas incompletas ou com progresso impossível', () => {
    expect(parseMyProgress({ coursesProgress: [] })).toBeNull();
    expect(parseMyProgress({ ...response, coursesProgress: [{ ...response.coursesProgress[0], completedActivities: 3 }] })).toBeNull();
    expect(parseMyProgress({ ...response, coursesProgress: [{ ...response.coursesProgress[0], slug: '' }] })).toBeNull();
  });
});
