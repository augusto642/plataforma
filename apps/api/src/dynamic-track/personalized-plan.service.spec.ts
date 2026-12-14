import { PersonalizedPlanService } from './personalized-plan.service';

describe('PersonalizedPlanService', () => {
  const track = { getMyInvestigation: jest.fn() };
  const prisma = {
    catalogTrack: { findMany: jest.fn(), findFirst: jest.fn() },
    course: { findUnique: jest.fn(), findMany: jest.fn() },
    enrollment: { findMany: jest.fn() },
    submission: { groupBy: jest.fn() },
    activityReviewState: { findMany: jest.fn() },
  };
  const service = new PersonalizedPlanService(track as never, prisma as never);
  const investigation = {
    status: 'ready', profilePreferences: { careerGoals: ['fullstack'], primaryTechnology: 'python' },
    startCourse: { slug: 'python', title: 'Python' },
  };
  const course = { id: 'course', slug: 'python', title: 'Python', isPublicLibrary: false };
  const course2 = { id: 'course-2', slug: 'api', title: 'APIs', isPublicLibrary: false };
  const a = { id: 'a', title: 'Funções', conceptTags: ['funcoes'], isCapstone: false };
  const b = { id: 'b', title: 'Projeto', conceptTags: ['loops'], isCapstone: true };
  const group = (activityId: string, status: string, day = '2026-01-02') =>
    ({ activityId, status, _max: { createdAt: new Date(day) } });

  beforeEach(() => {
    jest.resetAllMocks();
    track.getMyInvestigation.mockResolvedValue(investigation);
    prisma.catalogTrack.findMany.mockResolvedValue([{ slug: 'backend', title: 'Backend' }]);
    prisma.catalogTrack.findFirst.mockResolvedValue({ slug: 'backend', title: 'Backend', courses: [{ course, level: 'beginner' }, { course: course2, level: 'junior' }] });
    prisma.course.findUnique.mockResolvedValue(course);
    prisma.course.findMany.mockResolvedValue([{ id: 'course', activities: [a, b] }]);
    prisma.enrollment.findMany.mockResolvedValue([{ courseId: 'course' }]);
    prisma.submission.groupBy.mockResolvedValue([group('a', 'passed'), group('b', 'failed')]);
    prisma.activityReviewState.findMany.mockResolvedValue([]);
  });

  it('uses the suggested course and real progress without requiring market signals', async () => {
    const result = await service.forUser('student');
    expect(result).toMatchObject({
      status: 'ready', objective: investigation.profilePreferences, selectedTrack: null,
      next: { kind: 'activity', courseId: 'course', activityId: 'b' },
      courses: [{ access: 'accessible', steps: [{ id: 'a', state: 'passed' }, { id: 'b', kind: 'project', state: 'attempted' }] }],
    });
    expect(prisma.submission.groupBy).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: 'student', activityId: { in: ['a', 'b'] }, isBattleRun: false },
    }));
    expect(prisma.course.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: { in: ['course'] } },
    }));
  });

  it('advances to the next catalog course as the learner passes activities', async () => {
    prisma.enrollment.findMany.mockResolvedValue([{ courseId: 'course' }, { courseId: 'course-2' }]);
    prisma.course.findMany.mockResolvedValue([
      { id: 'course', activities: [a] },
      { id: 'course-2', activities: [b] },
    ]);
    prisma.submission.groupBy.mockResolvedValue([group('a', 'passed')]);
    const result = await service.forUser('student', 'backend');
    expect(result).toMatchObject({
      status: 'ready', selectedTrack: { slug: 'backend' },
      next: { kind: 'activity', courseId: 'course-2', activityId: 'b' },
      courses: [{ id: 'course', level: 'beginner' }, { id: 'course-2', level: 'junior', access: 'accessible' }],
    });
    expect(prisma.catalogTrack.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ slug: 'backend', published: true }),
    }));
  });

  it('stops at a course needing enrollment without querying or revealing its activities', async () => {
    prisma.submission.groupBy.mockResolvedValue([group('a', 'passed'), group('b', 'passed')]);
    const result = await service.forUser('student', 'backend');
    expect(result).toMatchObject({ next: { kind: 'enrollment', courseId: 'course-2' }, courses: [{}, { id: 'course-2', access: 'enrollment_required' }] });
    expect(prisma.course.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: { in: ['course'] } } }));
    if (result.status !== 'ready') throw new Error('expected plan');
    expect(result.courses[1]).not.toHaveProperty('steps');
  });

  it('permits a public initial course and derives state from the latest non-passed submission', async () => {
    prisma.enrollment.findMany.mockResolvedValue([]);
    prisma.course.findUnique.mockResolvedValue({ ...course, isPublicLibrary: true });
    prisma.submission.groupBy.mockResolvedValue([group('a', 'queued', '2026-01-01'), group('a', 'error')]);
    const result = await service.forUser('student');
    expect(result).toMatchObject({ courses: [{ access: 'accessible', enrolled: false, steps: [{ state: 'evaluation_error' }, { state: 'not_started' }] }] });
  });

  it('returns only due reviews for visible accessible activities of the authenticated learner', async () => {
    prisma.activityReviewState.findMany.mockResolvedValue([{ activityId: 'a', dueAt: new Date('2026-01-01') }]);
    const result = await service.forUser('student');
    expect(result).toMatchObject({ reviews: [{ courseId: 'course', activityId: 'a', title: 'Funções' }] });
    expect(prisma.activityReviewState.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: 'student', activityId: { in: ['a', 'b'] }, dueAt: { lte: expect.any(Date) } },
    }));
  });

  it('does not silently infer unpublished or missing tracks or an initial course', async () => {
    prisma.catalogTrack.findFirst.mockResolvedValue(null);
    expect(await service.forUser('student', 'backend')).toMatchObject({ status: 'track_unavailable' });
    expect(prisma.course.findMany).not.toHaveBeenCalled();
    track.getMyInvestigation.mockResolvedValueOnce(null).mockResolvedValueOnce({ ...investigation, startCourse: null });
    expect(await service.forUser('student')).toEqual({ status: 'investigation_unavailable', investigationStatus: 'not_started' });
    expect(await service.forUser('student')).toMatchObject({ status: 'course_unavailable' });
    await expect(service.forUser('student', '../other')).rejects.toThrow('Trilha inválida');
  });

  it('rejects malformed, oversized and non-string track query values before any database access', async () => {
    for (const slug of ['', 'a'.repeat(101), ['backend'] as never, { slug: 'backend' } as never]) {
      await expect(service.forUser('student', slug)).rejects.toThrow('Trilha inválida');
    }
    expect(track.getMyInvestigation).not.toHaveBeenCalled();
    expect(prisma.catalogTrack.findFirst).not.toHaveBeenCalled();
  });

  it('does not advance past an empty course or a truncated course with approved visible steps', async () => {
    prisma.course.findMany.mockResolvedValueOnce([{ id: 'course', activities: [] }]);
    expect(await service.forUser('student')).toMatchObject({ next: { kind: 'empty', courseId: 'course' } });
    const activities = Array.from({ length: 201 }, (_, index) => ({ ...a, id: `${index}` }));
    prisma.course.findMany.mockResolvedValueOnce([{ id: 'course', activities }]);
    prisma.submission.groupBy.mockResolvedValue(activities.slice(0, 200).map((activity) => group(activity.id, 'passed')));
    const result = await service.forUser('student');
    expect(result).toMatchObject({ next: { kind: 'truncated', courseId: 'course' }, courses: [{ truncated: true }] });
  });

  it('suggests unfinished practice matching the learner technology and declared level, without changing the course order', async () => {
    track.getMyInvestigation.mockResolvedValue({
      ...investigation, profilePreferences: { ...investigation.profilePreferences, experienceLevel: 'junior' },
    });
    prisma.course.findMany.mockResolvedValue([{ id: 'course', activities: [
      { ...a, language: 'python', lessonPayload: { targetLevel: 'beginner' }, testCode: 'assert example()' },
      { ...b, language: 'python', lessonPayload: { targetLevel: 'junior' }, testCode: 'assert example()' },
    ] }]);
    prisma.submission.groupBy.mockResolvedValue([]);
    const result = await service.forUser('student');
    expect(result).toMatchObject({
      next: { kind: 'activity', activityId: 'a' },
      profilePractice: { activityId: 'b', level: 'junior', levelMatches: true },
    });
    prisma.submission.groupBy.mockResolvedValue([group('b', 'passed')]);
    expect(await service.forUser('student')).toMatchObject({ profilePractice: null });
  });

  it('does not reveal or recommend inaccessible practice or infer a technology match', async () => {
    track.getMyInvestigation.mockResolvedValue({
      ...investigation, profilePreferences: { ...investigation.profilePreferences, primaryTechnology: 'react-nextjs', experienceLevel: 'junior' },
    });
    prisma.course.findMany.mockResolvedValue([{ id: 'course', activities: [
      { ...a, language: 'javascript', lessonPayload: { targetLevel: 'junior' }, testCode: 'assert(example())' },
    ] }]);
    prisma.submission.groupBy.mockResolvedValue([]);
    expect(await service.forUser('student')).toMatchObject({ profilePractice: null });
    prisma.enrollment.findMany.mockResolvedValue([]);
    expect(await service.forUser('student')).toMatchObject({ next: { kind: 'enrollment' }, profilePractice: null });
  });

  it('does not suggest theory or an activity without authored tests as practice', async () => {
    prisma.course.findMany.mockResolvedValue([{ id: 'course', activities: [
      { ...a, language: 'python', lessonPayload: { activityKind: 'theory' }, testCode: 'assert example()' },
      { ...b, language: 'python', lessonPayload: { activityKind: 'project' }, testCode: 'PENDENTE-AUTORIA-ADMIN' },
    ] }]);
    prisma.submission.groupBy.mockResolvedValue([]);
    expect(await service.forUser('student')).toMatchObject({ profilePractice: null });
  });
});
