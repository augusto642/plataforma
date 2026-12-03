import { UserProfile } from './types';

export const PROFILE_STORAGE_KEY = 'nexus_student_custom_profile';
export const PROFILE_UPDATED_EVENT = 'nexus_profile_updated';
export const TOAST_DURATION_MS = 3500;

export function safeDecodeUsername(raw?: string): string {
  if (!raw) return 'augusto';
  try {
    return decodeURIComponent(raw).replace(/^@/, '') || 'augusto';
  } catch {
    return raw.replace(/^@/, '') || 'augusto';
  }
}

export function isSafeProfileUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (/["'()<>\\]/.test(trimmed)) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  return /^https?:\/\//i.test(trimmed);
}

function pickString(raw: Record<string, unknown>, key: keyof UserProfile, fallback: string): string {
  const val = raw[key];
  return typeof val === 'string' && val.trim().length > 0 ? val : fallback;
}

function pickOptionalSafeUrl(
  raw: Record<string, unknown>,
  key: keyof UserProfile,
  fallback?: string,
): string | undefined {
  const val = raw[key];
  if (val === undefined) return fallback;
  return isSafeProfileUrl(val) ? val.trim() : fallback;
}

function pickNonNegativeInt(raw: Record<string, unknown>, key: keyof UserProfile, fallback: number): number {
  const val = raw[key];
  return typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.floor(val) : fallback;
}

export function sanitizeStoredProfile(raw: unknown, fallback: UserProfile): UserProfile {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return fallback;
  }
  const obj = raw as Record<string, unknown>;

  return {
    ...fallback,
    name: pickString(obj, 'name', fallback.name),
    handle: pickString(obj, 'handle', fallback.handle),
    role: pickString(obj, 'role', fallback.role),
    specialty: pickString(obj, 'specialty', fallback.specialty),
    bio: pickString(obj, 'bio', fallback.bio),
    location: pickString(obj, 'location', fallback.location),
    status: pickString(obj, 'status', fallback.status),
    avatarPresetId: typeof obj.avatarPresetId === 'string' ? obj.avatarPresetId : fallback.avatarPresetId,
    bannerTheme: typeof obj.bannerTheme === 'string' ? obj.bannerTheme : fallback.bannerTheme,
    avatarUrl: pickOptionalSafeUrl(obj, 'avatarUrl', fallback.avatarUrl),
    bannerUrl: pickOptionalSafeUrl(obj, 'bannerUrl', fallback.bannerUrl),
    githubUrl: pickOptionalSafeUrl(obj, 'githubUrl', fallback.githubUrl) ?? fallback.githubUrl,
    linkedinUrl: pickOptionalSafeUrl(obj, 'linkedinUrl', fallback.linkedinUrl) ?? fallback.linkedinUrl,
    twitterUrl: pickOptionalSafeUrl(obj, 'twitterUrl', fallback.twitterUrl) ?? fallback.twitterUrl,
    level: pickNonNegativeInt(obj, 'level', fallback.level),
    currentXp: pickNonNegativeInt(obj, 'currentXp', fallback.currentXp),
    nextLevelXp: Math.max(1, pickNonNegativeInt(obj, 'nextLevelXp', fallback.nextLevelXp)),
    streakDays: pickNonNegativeInt(obj, 'streakDays', fallback.streakDays),
    highestStreak: pickNonNegativeInt(obj, 'highestStreak', fallback.highestStreak),
    totalContributions: pickNonNegativeInt(obj, 'totalContributions', fallback.totalContributions),
    completedChallenges: pickNonNegativeInt(obj, 'completedChallenges', fallback.completedChallenges),
    verifiedCertificatesCount: pickNonNegativeInt(
      obj,
      'verifiedCertificatesCount',
      fallback.verifiedCertificatesCount,
    ),
    globalRank: Math.max(1, pickNonNegativeInt(obj, 'globalRank', fallback.globalRank)),
  };
}
