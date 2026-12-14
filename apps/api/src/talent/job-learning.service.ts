import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { marketTopicsForSkill } from '../dynamic-track/market-topics';

const MAX_ACTIVITIES = 200;
const MAX_EVIDENCE = 500;
const COURSE_LEVELS = ['beginner', 'junior', 'mid'] as const;
type CourseLevel = typeof COURSE_LEVELS[number];

function classifyCourse(levels: Array<string | null>): CourseLevel | 'unclassified' | 'conflicting' {
  const known = [...new Set(levels.filter((level): level is CourseLevel =>
    COURSE_LEVELS.some((value) => value === level)))];
  return known.length > 1 || levels.some((level) => level !== null && !COURSE_LEVELS.some((value) => value === level))
    ? 'conflicting' : known[0] ?? 'unclassified';
}

function levelFit(level: CourseLevel | 'unclassified' | 'conflicting', jobLevel: string) {
  const target = ['beginner', 'junior', 'mid', 'senior'].indexOf(jobLevel);
  const actual = COURSE_LEVELS.findIndex((value) => value === level);
  if (target < 0 || actual < 0) return 'unknown' as const;
  return actual === target ? 'same' as const : actual < target ? 'below' as const : 'above' as const;
}

function safeSourceUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

@Injectable()
export class JobLearningService {
  constructor(private readonly prisma: PrismaService) {}

  async forJob(userId: string, jobId: string) {
    const job = await this.prisma.jobPosting.findFirst({
      where: { id: jobId, expiresAt: { gt: new Date() } },
      select: {
        id: true, title: true, skills: true, level: true, source: true,
        externalUrl: true, postedAt: true, expiresAt: true,
        company: { select: { name: true } },
      },
    });
    if (!job) throw new NotFoundException('Vaga não encontrada ou expirada.');
    const allSkills = [...new Set(job.skills.map((skill) => skill.trim().toLowerCase()).filter(Boolean))];
    const skills = allSkills.slice(0, 30);
    const topicsFor = (skill: string) => [...new Set([skill, ...marketTopicsForSkill(skill)])];
    const topics = [...new Set(skills.flatMap(topicsFor))];
    const [activities, passed] = topics.length ? await Promise.all([
      this.prisma.activity.findMany({
        where: {
          conceptTags: { hasSome: topics },
          course: { OR: [{ isPublicLibrary: true }, { enrollments: { some: { userId } } }] },
        },
        select: {
          id: true, courseId: true, title: true, isCapstone: true, conceptTags: true,
          course: { select: { trackCourses: { where: { track: { published: true } }, select: { level: true } } } },
        },
        orderBy: [{ isCapstone: 'asc' }, { order: 'asc' }, { id: 'asc' }],
        take: MAX_ACTIVITIES + 1,
      }),
      this.prisma.submission.findMany({
        where: { userId, status: 'passed', isBattleRun: false, activity: { conceptTags: { hasSome: topics } } },
        select: { activity: { select: {
          conceptTags: true,
          course: { select: { trackCourses: { where: { track: { published: true } }, select: { level: true } } } },
        } } },
        distinct: ['activityId'],
        orderBy: { createdAt: 'desc' },
        take: MAX_EVIDENCE + 1,
      }),
    ]) : [[], []];
    const visible = activities.slice(0, MAX_ACTIVITIES);
    const evidenceTruncated = passed.length > MAX_EVIDENCE;
    const proven = passed.slice(0, MAX_EVIDENCE).map((submission) => ({
      tags: submission.activity.conceptTags.map((tag) => tag.trim().toLowerCase()),
      courseLevel: classifyCourse(submission.activity.course.trackCourses.map((entry) => entry.level)),
    }));
    const groups = visible.length ? await this.prisma.submission.groupBy({
      by: ['activityId', 'status'],
      where: { userId, isBattleRun: false, activityId: { in: visible.map((activity) => activity.id) } },
      _max: { createdAt: true },
    }) : [];
    const byActivity = new Map<string, typeof groups>();
    for (const group of groups) {
      const entries = byActivity.get(group.activityId) ?? [];
      entries.push(group);
      byActivity.set(group.activityId, entries);
    }
    const enriched = visible.map((activity) => {
      const entries = byActivity.get(activity.id) ?? [];
      const latest = [...entries].sort((a, b) =>
        (b._max.createdAt?.getTime() ?? 0) - (a._max.createdAt?.getTime() ?? 0) || a.status.localeCompare(b.status))[0];
      const state = entries.some((entry) => entry.status === 'passed') ? 'passed' as const
        : latest && ['pending', 'queued', 'running'].includes(latest.status) ? 'evaluating' as const
          : latest?.status === 'failed' ? 'attempted' as const
            : latest?.status === 'error' ? 'evaluation_error' as const : 'not_started' as const;
      const courseLevel = classifyCourse(activity.course.trackCourses.map((entry) => entry.level));
      return {
        id: activity.id, courseId: activity.courseId, title: activity.title,
        kind: activity.isCapstone ? 'project' as const : 'activity' as const,
        state, courseLevel, levelFit: levelFit(courseLevel, job.level),
        tags: activity.conceptTags.map((tag) => tag.trim().toLowerCase()),
      };
    });
    return {
      job: { ...job, externalUrl: safeSourceUrl(job.externalUrl), skills },
      requirementsTruncated: allSkills.length > skills.length,
      activitiesTruncated: activities.length > MAX_ACTIVITIES,
      evidenceTruncated,
      requirements: skills.map((skill) => {
        const matchingTopics = topicsFor(skill);
        const rank = { same: 0, below: 1, unknown: 2, above: 3 };
        const related = enriched.filter((activity) => activity.tags.some((tag) => matchingTopics.includes(tag)))
          .sort((a, b) => Number(a.state === 'passed') - Number(b.state === 'passed') || rank[a.levelFit] - rank[b.levelFit]);
        const project = (isProject: boolean) => related.filter((item) => (item.kind === 'project') === isProject)
          .slice(0, 3).map(({ tags: _tags, ...item }) => item);
        const evidenceLevels = [...new Set(proven.filter((item) => item.tags.some((tag) => matchingTopics.includes(tag)))
          .map((item) => item.courseLevel))];
        return {
          skill,
          evidence: evidenceLevels.length ? 'passed' as const : evidenceTruncated ? 'unknown' as const : 'no_passed' as const,
          evidenceLevels,
          activities: project(false),
          projects: project(true),
        };
      }),
    };
  }
}
