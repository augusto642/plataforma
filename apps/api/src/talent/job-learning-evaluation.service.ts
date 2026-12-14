import { BadRequestException, Injectable } from '@nestjs/common';
import { marketTopicsForSkill } from '../dynamic-track/market-topics';
import { PrismaService } from '../prisma/prisma.service';
import { JobLearningService } from './job-learning.service';

const MAX_JOBS = 100;
const MAX_ACTIVITIES = 5000;

@Injectable()
export class JobLearningEvaluationService {
  constructor(private readonly prisma: PrismaService, private readonly learning: JobLearningService) {}

  async submit(userId: string, jobId: string, skill: string, activityId: string, helpful: boolean) {
    const result = await this.learning.forJob(userId, jobId);
    const requirement = result.requirements.find((entry) => entry.skill === skill);
    if (!requirement || ![...requirement.activities, ...requirement.projects].some((item) => item.id === activityId)) {
      throw new BadRequestException('Esta recomendação não está mais disponível. Atualize as práticas.');
    }
    const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    await this.prisma.jobLearningFeedback.deleteMany({ where: { createdAt: { lt: cutoff } } });
    await this.prisma.jobLearningFeedback.create({
      data: { jobId, activityId, skill: requirement.skill, helpful }, select: { id: true },
    });
    return { recorded: true };
  }

  async feedbackSummary() {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const rows = await this.prisma.$queryRaw<Array<{
      jobId: string; activityId: string; skill: string; helpful: bigint; notHelpful: bigint;
    }>>`
      SELECT job_id AS "jobId", activity_id AS "activityId", skill,
        count(*) FILTER (WHERE helpful) AS "helpful",
        count(*) FILTER (WHERE NOT helpful) AS "notHelpful"
      FROM job_learning_feedback WHERE created_at >= ${since}
      GROUP BY job_id, activity_id, skill HAVING count(*) >= 3
      ORDER BY count(*) DESC, job_id, activity_id, skill LIMIT 101
    `;
    const visible = rows.slice(0, 100);
    const [jobs, activities] = await Promise.all([
      this.prisma.jobPosting.findMany({ where: { id: { in: visible.map((row) => row.jobId) } }, select: { id: true, title: true } }),
      this.prisma.activity.findMany({ where: { id: { in: visible.map((row) => row.activityId) } }, select: { id: true, title: true } }),
    ]);
    const count = (value: bigint) => {
      const number = Number(value);
      if (!Number.isSafeInteger(number)) throw new Error('Contagem de feedback excede o limite seguro.');
      return number;
    };
    return {
      windowDays: 30, minimumResponses: 3, truncated: rows.length > 100,
      recommendations: visible.map((row) => ({
        jobId: row.jobId, jobTitle: jobs.find((job) => job.id === row.jobId)?.title ?? null,
        activityId: row.activityId, activityTitle: activities.find((activity) => activity.id === row.activityId)?.title ?? null,
        skill: row.skill, helpful: count(row.helpful), notHelpful: count(row.notHelpful),
      })),
    };
  }

  async coverage() {
    const jobs = await this.prisma.jobPosting.findMany({
      where: { expiresAt: { gt: new Date() } },
      select: { id: true, title: true, skills: true, level: true },
      orderBy: [{ postedAt: 'desc' }, { id: 'asc' }], take: MAX_JOBS + 1,
    });
    const visible = jobs.slice(0, MAX_JOBS);
    const skillsFor = (skills: string[]) => [...new Set(skills.map((skill) => skill.trim().toLowerCase()).filter(Boolean))];
    const topicsFor = (skill: string) => [...new Set([skill, ...marketTopicsForSkill(skill)])];
    const topics = [...new Set(visible.flatMap((job) =>
      skillsFor(job.skills).slice(0, 30).flatMap(topicsFor)))];
    const activities = topics.length ? await this.prisma.activity.findMany({
      where: { conceptTags: { hasSome: topics } },
      select: { id: true, title: true, isCapstone: true, conceptTags: true, course: { select: { title: true } } },
      orderBy: { id: 'asc' }, take: MAX_ACTIVITIES + 1,
    }) : [];
    const practices = activities.slice(0, MAX_ACTIVITIES);
    return {
      jobsTruncated: jobs.length > MAX_JOBS, activitiesTruncated: activities.length > MAX_ACTIVITIES,
      jobs: visible.map((job) => {
        const skills = skillsFor(job.skills);
        return {
          id: job.id, title: job.title, level: job.level, requirementsTruncated: skills.length > 30,
          requirements: skills.slice(0, 30).map((skill) => {
            const matching = practices.filter((item) => item.conceptTags.some((tag) => topicsFor(skill).includes(tag)));
            return {
              skill, activities: matching.filter((item) => !item.isCapstone).length,
              projects: matching.filter((item) => item.isCapstone).length,
              samples: [...matching.filter((item) => !item.isCapstone).slice(0, 2),
                ...matching.filter((item) => item.isCapstone).slice(0, 2)].map((item) => ({
                id: item.id, title: item.title, courseTitle: item.course.title,
                kind: item.isCapstone ? 'project' as const : 'activity' as const,
              })),
            };
          }),
        };
      }),
    };
  }
}
