import { RecommendationsService } from './recommendations.service';

describe('RecommendationsService', () => {
  const track = { getMyInvestigation: jest.fn() };
  const skills = { goalsForInvestigation: jest.fn() };
  const learner = { getLearnerModel: jest.fn() };
  const knowledge = { approvedContext: jest.fn() };
  const references = { search: jest.fn() };
  const prisma = { enrollment: { findMany: jest.fn() }, activity: { findMany: jest.fn() }, course: { findMany: jest.fn() } };
  const service = new RecommendationsService(
    track as never, skills as never, learner as never, knowledge as never, references as never, prisma as never,
  );
  const signal = { skill: 'Python', mentions: 2, sampleSize: 5, sources: ['Fonte'], sourceUrls: [], collectedAt: '2025-01-01' };
  const investigation = {
    status: 'ready', profilePreferences: { careerGoals: ['fullstack'], primaryTechnology: 'python' },
    marketSkillEvidence: [signal],
  };
  const practice = { id: 'a', courseId: 'course-a', title: 'Funções', concepts: ['funcoes'] };

  beforeEach(() => {
    jest.resetAllMocks();
    track.getMyInvestigation.mockResolvedValue(investigation);
    skills.goalsForInvestigation.mockResolvedValue([{ signal, marketTopics: ['python'], knowledgeTopics: ['python', 'funcoes'], practice, excludedReason: null }]);
    learner.getLearnerModel.mockResolvedValue({ skills: [
      { skillTag: 'funcoes', title: 'Funções', attempts: 0, mastery: 0.9, weakSpot: true, lastSeen: null },
      { skillTag: 'loops', title: 'Loops', attempts: 9, weakSpot: true },
    ] });
    prisma.enrollment.findMany.mockResolvedValue([{ courseId: 'course-a' }]);
    prisma.course.findMany.mockResolvedValue([]);
    prisma.activity.findMany.mockResolvedValue([{ id: 'p', courseId: 'course-a', title: 'Projeto final', conceptTags: ['funcoes'] }]);
    knowledge.approvedContext.mockResolvedValue({
      lessons: [{ id: 'approved', topics: ['funcoes'] }, { id: 'unrelated', topics: ['loops'] }],
      entries: [{ slug: 'related', topicIds: ['funcoes'] }, { slug: 'unrelated', topicIds: ['loops'] }],
    });
    references.search.mockResolvedValue([
      { id: 'repo', kind: 'repository', url: 'https://github.com/example/project' },
      { id: 'unsafe', kind: 'repository', url: 'javascript:alert(1)' },
      { id: 'video', kind: 'video', url: 'https://example.com' },
    ]);
  });

  it('does not make recommendations without an investigation or market signals', async () => {
    track.getMyInvestigation.mockResolvedValueOnce(null);
    expect(await service.forUser('student')).toEqual({ status: 'investigation_unavailable', investigationStatus: 'not_started' });
    track.getMyInvestigation.mockResolvedValueOnce({ ...investigation, marketSkillEvidence: [] });
    expect(await service.forUser('student')).toEqual({
      status: 'no_market_evidence', objective: investigation.profilePreferences, recommendations: [],
    });
    expect(skills.goalsForInvestigation).not.toHaveBeenCalled();
    expect(learner.getLearnerModel).not.toHaveBeenCalled();
  });

  it('joins real signals, matched topics, enrolled projects and observed progress for the requesting user', async () => {
    const result = await service.forUser('student');
    expect(track.getMyInvestigation).toHaveBeenCalledWith('student');
    expect(learner.getLearnerModel).toHaveBeenCalledWith('student');
    expect(prisma.enrollment.findMany).toHaveBeenCalledWith({ where: { userId: 'student' }, select: { courseId: true } });
    expect(prisma.activity.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { courseId: { in: ['course-a'] }, isCapstone: true, conceptTags: { hasSome: ['python', 'funcoes'] } },
      select: { id: true, courseId: true, title: true, conceptTags: true },
    }));
    expect(result.status).toBe('ready');
    if (result.status !== 'ready') throw new Error('expected recommendations');
    expect(result.recommendations[0]).toMatchObject({
      signal, practice, progress: [{ topic: 'funcoes', attempts: 0, weakSpot: false }],
      lessons: [{ id: 'approved' }], entries: [{ slug: 'related' }],
      projects: [{ id: 'p' }], repositories: [{ id: 'repo' }],
    });
    expect(result.recommendations[0].progress[0]).not.toHaveProperty('mastery');
  });

  it('does not expose practices or projects for a course without enrollment', async () => {
    prisma.enrollment.findMany.mockResolvedValue([]);
    const result = await service.forUser('other-student');
    if (result.status !== 'ready') throw new Error('expected recommendations');
    expect(result.recommendations[0].practice).toBeNull();
    expect(result.recommendations[0].practiceUnavailableReason).toContain('matrícula');
    expect(result.recommendations[0].projects).toEqual([]);
    expect(result.recommendations[0].topics).toEqual(['python']);
    expect(prisma.activity.findMany).not.toHaveBeenCalled();
  });

  it('allows practices in the public library without exposing projects from other courses', async () => {
    prisma.enrollment.findMany.mockResolvedValue([]);
    prisma.course.findMany.mockResolvedValue([{ id: 'course-a' }]);
    const result = await service.forUser('student');
    if (result.status !== 'ready') throw new Error('expected recommendations');
    expect(result.recommendations[0].practice).toEqual(practice);
    expect(result.recommendations[0].topics).toEqual(['python', 'funcoes']);
    expect(result.recommendations[0].projects).toEqual([]);
    expect(prisma.activity.findMany).not.toHaveBeenCalled();
  });

  it('does not invent matches when the signal has no mapped topic', async () => {
    skills.goalsForInvestigation.mockResolvedValue([{ signal, knowledgeTopics: [], practice: null, excludedReason: 'Sem prática.' }]);
    const result = await service.forUser('student');
    if (result.status !== 'ready') throw new Error('expected recommendations');
    expect(result.recommendations[0]).toMatchObject({ topics: [], progress: [], lessons: [], entries: [], repositories: [], projects: [] });
    expect(knowledge.approvedContext).not.toHaveBeenCalled();
    expect(references.search).not.toHaveBeenCalled();
  });

  it('prioritizes observed weak spots without treating missing attempts as weakness', async () => {
    skills.goalsForInvestigation.mockResolvedValue([
      { signal: { ...signal, skill: 'first' }, knowledgeTopics: ['loops'], practice: null, excludedReason: null },
      { signal: { ...signal, skill: 'unknown' }, knowledgeTopics: ['arrays'], practice: null, excludedReason: null },
      { signal: { ...signal, skill: 'attention' }, knowledgeTopics: ['funcoes'], practice: null, excludedReason: null },
    ]);
    learner.getLearnerModel.mockResolvedValue({ skills: [
      { skillTag: 'loops', title: 'Loops', attempts: 2, weakSpot: false },
      { skillTag: 'funcoes', title: 'Funções', attempts: 3, weakSpot: true },
      { skillTag: 'arrays', title: 'Arrays', attempts: 0, weakSpot: true },
    ] });
    const result = await service.forUser('student');
    if (result.status !== 'ready') throw new Error('expected recommendations');
    expect(result.recommendations.map((item) => item.signal.skill)).toEqual(['attention', 'unknown', 'first']);
    expect(result.recommendations[1].progress[0].weakSpot).toBe(false);
  });

  it('surfaces knowledge failures instead of presenting an empty recommendation', async () => {
    knowledge.approvedContext.mockRejectedValue(new Error('knowledge unavailable'));
    await expect(service.forUser('student')).rejects.toThrow('knowledge unavailable');
  });
});
