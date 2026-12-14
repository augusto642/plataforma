import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DynamicTrackService } from './dynamic-track.service';

const MAX_ACTIVITIES = 200;
const MAX_TRACKS = 100;

@Injectable()
export class PersonalizedPlanService {
  constructor(
    private readonly track: DynamicTrackService,
    private readonly prisma: PrismaService,
  ) {}

  async forUser(userId: string, selectedSlug?: string) {
    if (selectedSlug !== undefined && (typeof selectedSlug !== 'string' || selectedSlug.length > 100 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(selectedSlug))) {
      throw new BadRequestException('Trilha inválida.');
    }
    const investigation = await this.track.getMyInvestigation(userId);
    if (!investigation || investigation.status !== 'ready') {
      return { status: 'investigation_unavailable' as const, investigationStatus: investigation?.status ?? 'not_started' };
    }
    const objective = investigation.profilePreferences ?? null;
    const tracks = await this.prisma.catalogTrack.findMany({
      where: { published: true, courses: { every: { course: { isPublicLibrary: false } } } },
      select: { slug: true, title: true },
      orderBy: [{ title: 'asc' }, { slug: 'asc' }],
      take: MAX_TRACKS + 1,
    });
    const catalog = tracks.slice(0, MAX_TRACKS);
    const tracksTruncated = tracks.length > MAX_TRACKS;
    let selectedTrack: { slug: string; title: string } | null = null;
    let courses: Array<{ id: string; slug: string; title: string; isPublicLibrary: boolean; level: string | null }>;
    if (selectedSlug) {
      const selected = await this.prisma.catalogTrack.findFirst({
        where: { slug: selectedSlug, published: true, courses: { every: { course: { isPublicLibrary: false } } } },
        select: {
          slug: true, title: true,
          courses: {
            orderBy: { position: 'asc' },
            select: { level: true, course: { select: { id: true, slug: true, title: true, isPublicLibrary: true } } },
            take: 51,
          },
        },
      });
      if (!selected) return { status: 'track_unavailable' as const, objective, catalog, tracksTruncated };
      selectedTrack = { slug: selected.slug, title: selected.title };
      courses = selected.courses.map(({ course, level }) => ({ ...course, level }));
    } else {
      if (!investigation.startCourse) return { status: 'course_unavailable' as const, objective, catalog, tracksTruncated };
      const course = await this.prisma.course.findUnique({
        where: { slug: investigation.startCourse.slug },
        select: { id: true, slug: true, title: true, isPublicLibrary: true },
      });
      if (!course) return { status: 'course_unavailable' as const, objective, catalog, tracksTruncated };
      courses = [{ ...course, level: null }];
    }

    const coursesTruncated = courses.length > 50;
    courses = courses.slice(0, 50);
    const enrollments = await this.prisma.enrollment.findMany({
      where: { userId, courseId: { in: courses.map((course) => course.id) } },
      select: { courseId: true },
    });
    const enrolled = new Set(enrollments.map(({ courseId }) => courseId));
    const accessibleIds = courses.filter((course) => course.isPublicLibrary || enrolled.has(course.id)).map((course) => course.id);
    const accessibleCourses = accessibleIds.length ? await this.prisma.course.findMany({
      where: { id: { in: accessibleIds } },
      select: {
        id: true,
        activities: {
          orderBy: [{ isCapstone: 'asc' }, { order: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
          take: MAX_ACTIVITIES + 1,
          select: { id: true, title: true, conceptTags: true, isCapstone: true, language: true, lessonPayload: true, testCode: true },
        },
      },
    }) : [];
    const activitiesByCourse = new Map(accessibleCourses.map((course) => [course.id, course.activities]));
    const visibleIds = accessibleCourses.flatMap((course) => course.activities.slice(0, MAX_ACTIVITIES).map((activity) => activity.id));
    const [groups, reviews] = visibleIds.length ? await Promise.all([
      this.prisma.submission.groupBy({
        by: ['activityId', 'status'],
        where: { userId, activityId: { in: visibleIds }, isBattleRun: false },
        _max: { createdAt: true },
      }),
      this.prisma.activityReviewState.findMany({
        where: { userId, activityId: { in: visibleIds }, dueAt: { lte: new Date() } },
        select: { activityId: true, dueAt: true },
        orderBy: [{ dueAt: 'asc' }, { activityId: 'asc' }],
        take: 3,
      }),
    ]) : [[], []];
    const groupsByActivity = new Map<string, typeof groups>();
    for (const group of groups) {
      const attempts = groupsByActivity.get(group.activityId) ?? [];
      attempts.push(group);
      groupsByActivity.set(group.activityId, attempts);
    }
    const planCourses = courses.map((course) => {
      const available = course.isPublicLibrary || enrolled.has(course.id);
      const view = { id: course.id, slug: course.slug, title: course.title, level: course.level };
      if (!available) return { ...view, access: 'enrollment_required' as const };
      const activities = activitiesByCourse.get(course.id);
      if (!activities) throw new Error('Curso acessível indisponível durante a leitura do plano.');
      const steps = activities.slice(0, MAX_ACTIVITIES).map((activity) => {
        const attempts = groupsByActivity.get(activity.id) ?? [];
        const latest = [...attempts].sort((a, b) =>
          (b._max.createdAt?.getTime() ?? 0) - (a._max.createdAt?.getTime() ?? 0) || a.status.localeCompare(b.status))[0];
        const state = attempts.some((group) => group.status === 'passed') ? 'passed' as const
          : latest && ['pending', 'queued', 'running'].includes(latest.status) ? 'evaluating' as const
            : latest?.status === 'failed' ? 'attempted' as const
              : latest?.status === 'error' ? 'evaluation_error' as const : 'not_started' as const;
        const lesson = activity.lessonPayload;
        const target = lesson && typeof lesson === 'object' && !Array.isArray(lesson) ? lesson.targetLevel : null;
        const activityKind = lesson && typeof lesson === 'object' && !Array.isArray(lesson) ? lesson.activityKind : null;
        const targetLevel = target === 'beginner' || target === 'junior' || target === 'mid' ? target : course.level;
        return { id: activity.id, title: activity.title, kind: activity.isCapstone ? 'project' as const : 'activity' as const, topics: activity.conceptTags, state,
          language: activity.language, targetLevel, practiceEligible: activityKind !== 'theory' && Boolean(activity.testCode?.trim()) &&
            !activity.testCode?.includes('PENDENTE-AUTORIA-ADMIN') };
      });
      return { ...view, access: 'accessible' as const, enrolled: enrolled.has(course.id), steps, truncated: activities.length > MAX_ACTIVITIES };
    });
    const nextCourse = planCourses.find((course) =>
      course.access === 'enrollment_required' || !course.steps.length || course.truncated || course.steps.some((step) => step.state !== 'passed'));
    const next = !nextCourse ? null : nextCourse.access === 'enrollment_required'
      ? { kind: 'enrollment' as const, courseId: nextCourse.id }
      : !nextCourse.steps.length ? { kind: 'empty' as const, courseId: nextCourse.id }
        : (() => {
          const step = nextCourse.steps.find((item) => item.state !== 'passed');
          return step ? { kind: 'activity' as const, courseId: nextCourse.id, activityId: step.id }
            : { kind: 'truncated' as const, courseId: nextCourse.id };
        })();
    const technology = objective?.primaryTechnology?.toLowerCase();
    const experienceLevel = objective?.experienceLevel;
    const supportedLanguages = ['python', 'javascript', 'typescript', 'java'];
    const profilePractice = nextCourse?.access === 'accessible' && technology && supportedLanguages.includes(technology)
      ? (() => {
        const candidates = nextCourse.steps.filter((step) => step.practiceEligible && step.state !== 'passed' && step.language === technology &&
          (!experienceLevel || !step.targetLevel || step.targetLevel === experienceLevel));
        const step = candidates.find((candidate) => experienceLevel && candidate.targetLevel === experienceLevel) ?? candidates[0];
        return step ? { courseId: nextCourse.id, activityId: step.id, title: step.title,
          technology, level: step.targetLevel, levelMatches: Boolean(experienceLevel && step.targetLevel === experienceLevel) } : null;
      })() : null;
    const reviewItems = reviews.flatMap((review) => {
      for (const course of planCourses) {
        if (course.access !== 'accessible') continue;
        const step = course.steps.find((item) => item.id === review.activityId);
        if (step) return [{ courseId: course.id, activityId: step.id, title: step.title, dueAt: review.dueAt }];
      }
      return [];
    });
    return {
      status: 'ready' as const, objective, catalog, tracksTruncated,
      selectedTrack, courses: planCourses, coursesTruncated, next, profilePractice, reviews: reviewItems,
    };
  }
}
