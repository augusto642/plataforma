import { BadRequestException } from '@nestjs/common';
import { CAREER_GOALS, EXPERIENCE_LEVELS, type CareerGoal, type ExperienceLevel } from '@plataforma/contracts';

export interface PersonalizedGuidance {
  level: ExperienceLevel;
  careerGoals: CareerGoal[];
  text: string;
}

export function parsePersonalizedGuidance(value: unknown): PersonalizedGuidance[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 12) {
    throw new BadRequestException('Orientações personalizadas inválidas.');
  }
  const result = value.map((item): PersonalizedGuidance => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new BadRequestException('Orientação personalizada inválida.');
    const data = item as Record<string, unknown>;
    if (typeof data.level !== 'string' || !(EXPERIENCE_LEVELS as readonly string[]).includes(data.level) ||
        !Array.isArray(data.careerGoals) || data.careerGoals.length > 3 ||
        data.careerGoals.some((goal) => typeof goal !== 'string' || !(CAREER_GOALS as readonly string[]).includes(goal)) ||
        new Set(data.careerGoals).size !== data.careerGoals.length ||
        typeof data.text !== 'string' || !data.text.trim() || data.text.length > 2000) {
      throw new BadRequestException('Orientação personalizada inválida.');
    }
    return { level: data.level as ExperienceLevel, careerGoals: data.careerGoals as CareerGoal[], text: data.text };
  });
  const keys = result.map(({ level, careerGoals }) => `${level}:${[...careerGoals].sort().join(',')}`);
  if (new Set(keys).size !== keys.length) throw new BadRequestException('Orientações personalizadas duplicadas.');
  const targets = result.flatMap(({ level, careerGoals }) => careerGoals.map((goal) => `${level}:${goal}`));
  if (new Set(targets).size !== targets.length) throw new BadRequestException('Objetivos de orientações personalizadas sobrepostos.');
  return result;
}

export function selectPersonalizedGuidance(value: unknown, profile: unknown): PersonalizedGuidance | null {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) return null;
  const data = profile as Record<string, unknown>;
  if (typeof data.expLevel !== 'string' || !(EXPERIENCE_LEVELS as readonly string[]).includes(data.expLevel)) return null;
  const goals = new Set([
    ...(Array.isArray(data.careerGoals) ? data.careerGoals : []),
    data.careerGoal,
  ].filter((goal): goal is CareerGoal => typeof goal === 'string' && (CAREER_GOALS as readonly string[]).includes(goal)));
  const variants = parsePersonalizedGuidance(value);
  const sameLevel = variants.filter((variant) => variant.level === data.expLevel);
  return sameLevel.find((variant) => variant.careerGoals.some((goal) => goals.has(goal))) ??
    sameLevel.find((variant) => variant.careerGoals.length === 0) ?? null;
}
