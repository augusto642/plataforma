import { Injectable } from '@nestjs/common';
import { LearnerModelService } from '../adaptation/learner-model.service';
import { CuratedReferencesService } from '../knowledge/curated-references.controller';
import { KnowledgeService } from '../knowledge/knowledge.service';
import { PrismaService } from '../prisma/prisma.service';
import { DynamicTrackService } from './dynamic-track.service';
import { SkillEvidenceService } from './skill-evidence.service';

const MAX_SIGNALS = 12;

function isSafeLink(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

@Injectable()
export class RecommendationsService {
  constructor(
    private readonly track: DynamicTrackService,
    private readonly skills: SkillEvidenceService,
    private readonly learner: LearnerModelService,
    private readonly knowledge: KnowledgeService,
    private readonly references: CuratedReferencesService,
    private readonly prisma: PrismaService,
  ) {}

  async forUser(userId: string) {
    const investigation = await this.track.getMyInvestigation(userId);
    if (!investigation || investigation.status !== 'ready') {
      return { status: 'investigation_unavailable' as const, investigationStatus: investigation?.status ?? 'not_started' };
    }

    const objective = investigation.profilePreferences ?? null;
    if (!investigation.marketSkillEvidence.length) {
      return { status: 'no_market_evidence' as const, objective, recommendations: [] };
    }

    const [goals, model] = await Promise.all([
      this.skills.goalsForInvestigation(investigation),
      this.learner.getLearnerModel(userId),
    ]);
    const selected = goals.slice(0, MAX_SIGNALS);
    const practiceCourseIds = [...new Set(selected.flatMap((goal) => goal.practice ? [goal.practice.courseId] : []))];
    const [enrollments, publicCourses] = await Promise.all([
      this.prisma.enrollment.findMany({ where: { userId }, select: { courseId: true } }),
      practiceCourseIds.length
        ? this.prisma.course.findMany({
            where: { id: { in: practiceCourseIds }, isPublicLibrary: true },
            select: { id: true },
          })
        : [],
    ]);
    const enrolled = new Set(enrollments.map((entry) => entry.courseId));
    const accessible = new Set([...enrolled, ...publicCourses.map((course) => course.id)]);
    const topicsFor = (goal: typeof selected[number]) =>
      [...new Set(goal.practice && !accessible.has(goal.practice.courseId) ? goal.marketTopics : goal.knowledgeTopics)];
    const allTopics = [...new Set(selected.flatMap(topicsFor))];
    const projects = enrolled.size && allTopics.length
      ? await this.prisma.activity.findMany({
          where: { courseId: { in: [...enrolled] }, isCapstone: true, conceptTags: { hasSome: allTopics } },
          select: { id: true, courseId: true, title: true, conceptTags: true },
          orderBy: [{ order: 'asc' }, { id: 'asc' }],
          take: 100,
        })
      : [];

    const recommendations = await Promise.all(selected.map(async (goal) => {
      const topics = topicsFor(goal);
      const progress = model.skills
        .filter((skill) => topics.includes(skill.skillTag))
        .map((skill) => ({
          topic: skill.skillTag,
          title: skill.title,
          attempts: skill.attempts,
          lastSeen: skill.lastSeen,
          weakSpot: skill.attempts > 0 && skill.weakSpot,
        }));
      const [context, references] = topics.length
        ? await Promise.all([this.knowledge.approvedContext(topics), this.references.search(topics, 'repository')])
        : [null, []];

      return {
        signal: goal.signal,
        topics,
        progress,
        practice: goal.practice && accessible.has(goal.practice.courseId) ? goal.practice : null,
        practiceUnavailableReason: goal.practice && !accessible.has(goal.practice.courseId)
          ? 'A prática identificada exige matrícula no curso.'
          : goal.excludedReason,
        lessons: (context?.lessons ?? []).filter((item) => item.topics.some((topic) => topics.includes(topic))),
        entries: (context?.entries ?? []).filter((item) => item.topicIds.some((topic) => topics.includes(topic)))
          .map(({ slug, title, version, summary, topicIds, courseName, lessonTitle }) =>
            ({ slug, title, version, summary, topicIds, courseName, lessonTitle })),
        projects: projects.filter((item) => item.conceptTags.some((topic) => topics.includes(topic))).slice(0, 3),
        repositories: references.filter((item) => item.kind === 'repository' && isSafeLink(item.url)),
      };
    }));

    const priority = (item: typeof recommendations[number]) =>
      item.progress.some((progress) => progress.weakSpot) ? 0
        : item.progress.some((progress) => progress.attempts > 0) ? 2 : 1;
    recommendations.sort((a, b) => priority(a) - priority(b));

    return {
      status: 'ready' as const,
      objective,
      omittedSignals: Math.max(0, goals.length - selected.length),
      recommendations,
    };
  }
}
