import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JobLearningService } from './job-learning.service';

function mocks() {
  const prisma = {
    jobPosting: { findFirst: jest.fn().mockResolvedValue({
      id: 'job-1', title: 'Desenvolvedor', skills: [' React ', 'git', 'react'], level: 'junior',
      source: 'aggregated', externalUrl: 'https://example.org/vaga', company: null,
      postedAt: new Date('2026-01-01'), expiresAt: new Date('2099-01-01'),
    }) },
    activity: { findMany: jest.fn().mockResolvedValue([
      { id: 'a1', courseId: 'c1', title: 'Componentes', isCapstone: false, conceptTags: ['react'], course: { trackCourses: [] } },
      { id: 'a2', courseId: 'c1', title: 'Git', isCapstone: false, conceptTags: ['git'], course: { trackCourses: [] } },
      { id: 'p1', courseId: 'c1', title: 'Projeto', isCapstone: true, conceptTags: ['git'], course: { trackCourses: [] } },
    ]) },
    submission: {
      findMany: jest.fn().mockResolvedValue([{ activity: { conceptTags: ['react'], course: { trackCourses: [] } } }]),
      groupBy: jest.fn().mockResolvedValue([
        { activityId: 'a1', status: 'passed', _max: { createdAt: new Date('2026-01-01') } },
        { activityId: 'a2', status: 'failed', _max: { createdAt: new Date('2026-01-02') } },
      ]),
    },
  };
  return { prisma, service: new JobLearningService(prisma as unknown as PrismaService) };
}

describe('JobLearningService', () => {
  it('associa requisitos exatos, progresso individual e atividades acessíveis sem expor código', async () => {
    const { prisma, service } = mocks();
    const result = await service.forJob('user-1', 'job-1');
    expect(result.job.externalUrl).toBe('https://example.org/vaga');
    expect(result.requirements).toEqual([
      { skill: 'react', evidence: 'passed', evidenceLevels: ['unclassified'], activities: [
        { id: 'a1', courseId: 'c1', title: 'Componentes', kind: 'activity', state: 'passed', courseLevel: 'unclassified', levelFit: 'unknown' },
      ], projects: [] },
      { skill: 'git', evidence: 'no_passed', evidenceLevels: [], activities: [
        { id: 'a2', courseId: 'c1', title: 'Git', kind: 'activity', state: 'attempted', courseLevel: 'unclassified', levelFit: 'unknown' },
      ], projects: [
        { id: 'p1', courseId: 'c1', title: 'Projeto', kind: 'project', state: 'not_started', courseLevel: 'unclassified', levelFit: 'unknown' },
      ] },
    ]);
    expect(prisma.activity.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ course: { OR: [
        { isPublicLibrary: true }, { enrollments: { some: { userId: 'user-1' } } },
      ] } }),
    }));
    expect(prisma.submission.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ userId: 'user-1', status: 'passed', isBattleRun: false }),
    }));
    expect(prisma.submission.groupBy).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ userId: 'user-1', isBattleRun: false }),
    }));
  });

  it('não fornece dados para vaga expirada ou inexistente', async () => {
    const { prisma, service } = mocks();
    prisma.jobPosting.findFirst.mockResolvedValue(null);
    await expect(service.forJob('user-1', 'missing')).rejects.toThrow(NotFoundException);
    expect(prisma.jobPosting.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'missing', expiresAt: { gt: expect.any(Date) } },
    }));
    expect(prisma.activity.findMany).not.toHaveBeenCalled();
  });

  it('trata evidência truncada como desconhecida e não apresenta links inseguros', async () => {
    const { prisma, service } = mocks();
    prisma.jobPosting.findFirst.mockResolvedValue({
      id: 'job-1', title: 'Dev', skills: ['git'], level: 'junior', source: 'aggregated',
      externalUrl: 'javascript:alert(1)', company: null,
      postedAt: new Date(), expiresAt: new Date('2099-01-01'),
    });
    prisma.submission.findMany.mockResolvedValue(Array.from({ length: 501 }, () => ({ activity: { conceptTags: ['outro'], course: { trackCourses: [] } } })));
    const result = await service.forJob('user-1', 'job-1');
    expect(result.job.externalUrl).toBeNull();
    expect(result.evidenceTruncated).toBe(true);
    expect(result.requirements[0].evidence).toBe('unknown');
  });

  it('associa equivalências explícitas como Node.js à tag nodejs sem inferir outras habilidades', async () => {
    const { prisma, service } = mocks();
    prisma.jobPosting.findFirst.mockResolvedValue({
      id: 'job-1', title: 'Dev', skills: ['Node.js', 'não mapeada'], level: 'junior', source: 'aggregated',
      externalUrl: null, company: null, postedAt: new Date(), expiresAt: new Date('2099-01-01'),
    });
    prisma.activity.findMany.mockResolvedValue([
      { id: 'a1', courseId: 'c1', title: 'Node', isCapstone: false, conceptTags: ['nodejs'], course: { trackCourses: [] } },
    ]);
    prisma.submission.findMany.mockResolvedValue([{ activity: { conceptTags: ['nodejs'], course: { trackCourses: [{ level: 'beginner' }] } } }]);
    prisma.submission.groupBy.mockResolvedValue([]);
    const result = await service.forJob('user-1', 'job-1');
    expect(result.requirements[0]).toMatchObject({ skill: 'node.js', evidence: 'passed', evidenceLevels: ['beginner'], activities: [{ id: 'a1' }] });
    expect(result.requirements[1]).toMatchObject({ skill: 'não mapeada', evidence: 'no_passed', activities: [], projects: [] });
  });

  it('informa quando requisitos de vagas legadas excedem o limite', async () => {
    const { prisma, service } = mocks();
    prisma.jobPosting.findFirst.mockResolvedValue({
      id: 'job-1', title: 'Dev', skills: Array.from({ length: 31 }, (_, i) => `skill-${i}`),
      level: 'junior', source: 'aggregated', externalUrl: null, company: null,
      postedAt: new Date(), expiresAt: new Date('2099-01-01'),
    });
    prisma.activity.findMany.mockResolvedValue([]);
    prisma.submission.findMany.mockResolvedValue([]);
    const result = await service.forJob('user-1', 'job-1');
    expect(result.requirements).toHaveLength(30);
    expect(result.requirementsTruncated).toBe(true);
  });

  it('prioriza nível da vaga sem tratar classificação divergente como conhecida', async () => {
    const { prisma, service } = mocks();
    prisma.jobPosting.findFirst.mockResolvedValue({
      id: 'job-1', title: 'Dev', skills: ['git'], level: 'junior', source: 'aggregated',
      externalUrl: null, company: null, postedAt: new Date(), expiresAt: new Date('2099-01-01'),
    });
    const item = (id: string, levels: Array<string | null>) => ({
      id, courseId: id, title: id, isCapstone: false, conceptTags: ['git'],
      course: { trackCourses: levels.map((level) => ({ level })) },
    });
    prisma.activity.findMany.mockResolvedValue([
      item('above', ['mid']), item('conflict', ['junior', 'mid']), item('same', ['junior']), item('below', ['beginner']),
    ]);
    prisma.submission.findMany.mockResolvedValue([]);
    prisma.submission.groupBy.mockResolvedValue([]);
    const result = await service.forJob('user-1', 'job-1');
    expect(result.requirements[0].activities).toMatchObject([
      { id: 'same', courseLevel: 'junior', levelFit: 'same' },
      { id: 'below', courseLevel: 'beginner', levelFit: 'below' },
      { id: 'conflict', courseLevel: 'conflicting', levelFit: 'unknown' },
    ]);
  });
});
