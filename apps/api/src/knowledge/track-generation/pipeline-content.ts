import { BadRequestException } from '@nestjs/common';
import { Language, Prisma } from '@prisma/client';
import { createHash } from 'node:crypto';
import { parsePersonalizedGuidance } from './personalized-guidance';
import { readInteractiveLesson } from '@plataforma/contracts';

export function jsonValue(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new BadRequestException('conteúdo deve ser um objeto');
  return value as Record<string, unknown>;
}

function text(value: unknown, name: string, max: number, required = true): string {
  if (value === undefined && !required) return '';
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) {
    throw new BadRequestException(`${name} inválido`);
  }
  return value;
}

export interface PipelineActivity {
  slug: string;
  title: string;
  description: string;
  instructions: string;
  language: Language;
  initialCode: string;
  testCode: string;
  hiddenTests: string;
  referenceSolution: string;
  negativeSolutions?: string[];
  conceptTags: string[];
  lessonPayload: Prisma.InputJsonObject;
  order: number;
  timeLimitMs: number;
  memoryLimitMb: number;
}

export interface PipelineSnapshot {
  trackSlug: string;
  stageSlug: string;
  title: string;
  order: number;
  segmentVersion: number;
  activities: PipelineActivity[];
}

function positiveInteger(value: unknown, name: string, max: number): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1 || value > max) {
    throw new BadRequestException(`${name} inválido`);
  }
  return value;
}

export function parsePipelineSnapshot(input: unknown): PipelineSnapshot {
  const raw = object(input);
  const slug = (value: unknown) => {
    const result = text(value, 'slug', 100);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(result)) throw new BadRequestException('slug inválido');
    return result;
  };
  if (!Array.isArray(raw.activities) || !raw.activities.length || raw.activities.length > 100) {
    throw new BadRequestException('segmento exige de 1 a 100 atividades');
  }
  const activities = raw.activities.map((value, index): PipelineActivity => {
    const activity = object(value);
    const language = text(activity.language, 'language', 32);
    if (!Object.values(Language).some((item) => item === language)) throw new BadRequestException('linguagem inválida');
    const lesson = object(activity.lessonPayload);
    if (lesson.personalizedGuidance !== undefined) parsePersonalizedGuidance(lesson.personalizedGuidance);
    if (lesson.interactiveLesson !== undefined &&
        (lesson.activityKind !== 'theory' || !readInteractiveLesson(lesson.interactiveLesson))) {
      throw new BadRequestException('Aula interativa inválida.');
    }
    if (!['theory', 'exercise', 'project'].includes(String(lesson.activityKind))) {
      throw new BadRequestException('activityKind inválido');
    }
    if (!Array.isArray(activity.conceptTags) || activity.conceptTags.length > 20 || activity.conceptTags.some((tag) => typeof tag !== 'string' || !tag.trim() || tag.length > 100)) {
      throw new BadRequestException('conceptTags inválido');
    }
    if (activity.negativeSolutions !== undefined &&
        (!Array.isArray(activity.negativeSolutions) || activity.negativeSolutions.length < 2 || activity.negativeSolutions.length > 3 ||
         activity.negativeSolutions.some((code) => typeof code !== 'string' || !code.trim() || code.length > 20000) ||
         new Set(activity.negativeSolutions).size !== activity.negativeSolutions.length)) {
      throw new BadRequestException('negativeSolutions exige de duas a três soluções incorretas distintas');
    }
    return {
      slug: slug(activity.slug), title: text(activity.title, 'title', 200),
      description: text(activity.description, 'description', 20000),
      instructions: text(activity.instructions, 'instructions', 20000, false),
      language: language as Language,
      initialCode: text(activity.initialCode, 'initialCode', 100000, false),
      testCode: text(activity.testCode, 'testCode', 100000, false),
      hiddenTests: text(activity.hiddenTests, 'hiddenTests', 100000, false),
      referenceSolution: text(activity.referenceSolution, 'referenceSolution', 100000, false),
      ...(activity.negativeSolutions === undefined ? {} : { negativeSolutions: activity.negativeSolutions as string[] }),
      conceptTags: activity.conceptTags as string[],
      lessonPayload: jsonValue(lesson) as Prisma.InputJsonObject,
      order: index + 1,
      timeLimitMs: positiveInteger(activity.timeLimitMs ?? 5000, 'timeLimitMs', 10000),
      memoryLimitMb: positiveInteger(activity.memoryLimitMb ?? 256, 'memoryLimitMb', 512),
    };
  });
  if (new Set(activities.map((activity) => activity.slug)).size !== activities.length) throw new BadRequestException('slugs de atividades duplicados');
  return {
    trackSlug: slug(raw.trackSlug), stageSlug: slug(raw.stageSlug), title: text(raw.title, 'title', 200),
    order: positiveInteger(raw.order, 'order', 1000),
    segmentVersion: positiveInteger(raw.segmentVersion ?? 1, 'segmentVersion', 10000),
    activities,
  };
}

export function contentHash(value: unknown): string {
  const canonical = JSON.stringify(value, (_key: string, item: unknown) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return item;
    const record = item as Record<string, unknown>;
    return Object.fromEntries(Object.keys(record).sort().map((key) => [key, record[key]]));
  });
  return createHash('sha256').update(canonical).digest('hex');
}
