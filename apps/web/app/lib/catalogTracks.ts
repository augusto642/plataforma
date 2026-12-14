export const courseLevels = ['beginner', 'junior', 'mid'] as const;
export type CourseLevel = typeof courseLevels[number];
export const courseLevelLabels: Record<CourseLevel, string> = {
  beginner: 'Iniciante', junior: 'Júnior', mid: 'Pleno',
};

function isCourseLevel(value: unknown): value is CourseLevel | null {
  return value === null || value === 'beginner' || value === 'junior' || value === 'mid';
}

export interface CatalogTrackCourse {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  activityCount: number;
  level: CourseLevel | null;
}

export interface CatalogTrack {
  id: string;
  slug: string;
  title: string;
  description: string;
  courses: CatalogTrackCourse[];
}

export interface AdminCatalogTrack {
  id: string;
  slug: string;
  title: string;
  description: string;
  published: boolean;
  version: number;
  courses: { id: string; title: string; level: CourseLevel | null }[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function parseAdminCatalogTracks(value: unknown): AdminCatalogTrack[] | null {
  if (!Array.isArray(value)) return null;
  const tracks: AdminCatalogTrack[] = [];
  for (const track of value) {
    if (!isRecord(track) || typeof track.id !== 'string' || !track.id.trim()
      || typeof track.slug !== 'string' || !track.slug.trim()
      || typeof track.title !== 'string' || !track.title.trim()
      || typeof track.description !== 'string' || typeof track.published !== 'boolean'
      || typeof track.version !== 'number' || !Number.isSafeInteger(track.version) || track.version < 1
      || !Array.isArray(track.courses)) return null;
    const courses: AdminCatalogTrack['courses'] = [];
    for (const course of track.courses) {
      if (!isRecord(course)) return null;
      const level = course.level ?? null;
      if (typeof course.id !== 'string' || !course.id.trim()
        || typeof course.title !== 'string' || !course.title.trim()
        || !isCourseLevel(level)) return null;
      courses.push({ id: course.id, title: course.title, level });
    }
    tracks.push({ id: track.id, slug: track.slug, title: track.title, description: track.description,
      published: track.published, version: track.version, courses });
  }
  return tracks;
}

export function parseCatalogTracks(value: unknown): CatalogTrack[] | null {
  if (!Array.isArray(value)) return null;
  const tracks: CatalogTrack[] = [];
  for (const track of value) {
    if (!isRecord(track) || typeof track.id !== 'string' || !track.id.trim()
      || typeof track.slug !== 'string' || !track.slug.trim()
      || typeof track.title !== 'string' || !track.title.trim()
      || typeof track.description !== 'string' || !Array.isArray(track.courses)
      || track.courses.length < 2) return null;
    const courses: CatalogTrackCourse[] = [];
    for (const course of track.courses) {
      if (!isRecord(course)) return null;
      const level = course.level ?? null;
      if (typeof course.id !== 'string' || !course.id.trim()
        || typeof course.slug !== 'string' || !course.slug.trim()
        || typeof course.title !== 'string' || !course.title.trim()
        || (course.description !== null && typeof course.description !== 'string')
        || typeof course.activityCount !== 'number' || !Number.isSafeInteger(course.activityCount)
        || course.activityCount < 0 || !isCourseLevel(level)) return null;
      courses.push({ id: course.id, slug: course.slug, title: course.title, description: course.description, activityCount: course.activityCount, level });
    }
    tracks.push({ id: track.id, slug: track.slug, title: track.title, description: track.description, courses });
  }
  return tracks;
}
