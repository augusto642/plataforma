import type { CourseProgressEntry } from '../courses/types';

export interface MyProgress {
  xp: number;
  level: number;
  streakDays: number;
  averageScore: number;
  totalSubmissionsCount: number;
  coursesProgress: CourseProgressEntry[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export function parseMyProgress(raw: unknown): MyProgress | null {
  if (!isRecord(raw) || !isCount(raw.xp) || !isCount(raw.level) || raw.level < 1
    || !isCount(raw.streakDays) || !isCount(raw.totalSubmissionsCount)
    || typeof raw.averageScore !== 'number' || !Number.isFinite(raw.averageScore)
    || !Array.isArray(raw.coursesProgress)) return null;

  const coursesProgress: CourseProgressEntry[] = [];
  for (const item of raw.coursesProgress) {
    if (!isRecord(item) || typeof item.courseId !== 'string' || !item.courseId
      || typeof item.courseTitle !== 'string' || !item.courseTitle
      || typeof item.slug !== 'string' || !item.slug
      || !isCount(item.totalActivities) || !isCount(item.completedActivities)
      || item.completedActivities > item.totalActivities
      || typeof item.progressPercent !== 'number' || !Number.isFinite(item.progressPercent)
      || item.progressPercent < 0 || item.progressPercent > 100) return null;
    coursesProgress.push({
      courseId: item.courseId,
      courseTitle: item.courseTitle,
      slug: item.slug,
      totalActivities: item.totalActivities,
      completedActivities: item.completedActivities,
      progressPercent: item.progressPercent,
    });
  }

  return {
    xp: raw.xp,
    level: raw.level,
    streakDays: raw.streakDays,
    averageScore: raw.averageScore,
    totalSubmissionsCount: raw.totalSubmissionsCount,
    coursesProgress,
  };
}

export function summarizeCourseProgress(courses: CourseProgressEntry[]) {
  const total = courses.reduce((sum, course) => sum + course.totalActivities, 0);
  const completed = courses.reduce((sum, course) => sum + course.completedActivities, 0);
  return { total, completed, percent: total > 0 ? Math.round((completed / total) * 100) : null };
}
