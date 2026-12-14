import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JobLearningService } from './job-learning.service';
import { JobLearningEvaluationService } from './job-learning-evaluation.service';

function mocks() {
  const prisma = {
    jobLearningFeedback: { create: jest.fn().mockResolvedValue({ id: 'feedback' }), deleteMany: jest.fn().mockResolvedValue({ count: 0 }) },
    jobPosting: { findMany: jest.fn().mockResolvedValue([]) },
    activity: { findMany: jest.fn().mockResolvedValue([]) },
    $queryRaw: jest.fn().mockResolvedValue([]),
  };
  const learning = { forJob: jest.fn().mockResolvedValue({
    requirements: [{ skill: 'git', activities: [{ id: 'activity' }], projects: [] }],
  }) };
  return { prisma, learning, service: new JobLearningEvaluationService(prisma as unknown as PrismaService, learning as unknown as JobLearningService) };
}

describe('avaliação de práticas de vagas', () => {
  it('registra somente referência à recomendação e resposta, sem identidade', async () => {
    const { prisma, learning, service } = mocks();
    expect(await service.submit('user', 'job', 'git', 'activity', true)).toEqual({ recorded: true });
    expect(learning.forJob).toHaveBeenCalledWith('user', 'job');
    expect(prisma.jobLearningFeedback.create).toHaveBeenCalledWith({
      data: { jobId: 'job', activityId: 'activity', skill: 'git', helpful: true }, select: { id: true },
    });
    expect(prisma.jobLearningFeedback.deleteMany).toHaveBeenCalledWith({ where: { createdAt: { lt: expect.any(Date) } } });
  });

  it('rejeita prática ou requisito que não estejam na recomendação atual', async () => {
    const { prisma, service } = mocks();
    await expect(service.submit('user', 'job', 'sql', 'activity', false)).rejects.toThrow(BadRequestException);
    await expect(service.submit('user', 'job', 'git', 'private', false)).rejects.toThrow(BadRequestException);
    expect(prisma.jobLearningFeedback.create).not.toHaveBeenCalled();
  });

  it('conta correspondências por vaga sem confundir ausência com revisão de relevância', async () => {
    const { prisma, service } = mocks();
    prisma.jobPosting.findMany.mockResolvedValue([
      { id: 'j1', title: 'Dev', skills: ['Node.js', 'node.js', 'git'], level: 'junior' },
    ]);
    prisma.activity.findMany.mockResolvedValue([
      { id: 'a', title: 'Atividade', isCapstone: false, conceptTags: ['nodejs'], course: { title: 'Node' } },
      { id: 'p', title: 'Projeto', isCapstone: true, conceptTags: ['nodejs'], course: { title: 'Node' } },
    ]);
    const result = await service.coverage();
    expect(result).toMatchObject({
      jobsTruncated: false, activitiesTruncated: false,
      jobs: [{ id: 'j1', requirements: [
        { skill: 'node.js', activities: 1, projects: 1, samples: [{ title: 'Atividade', courseTitle: 'Node' }, { title: 'Projeto', courseTitle: 'Node' }] },
        { skill: 'git', activities: 0, projects: 0, samples: [] },
      ] }],
    });
    expect(prisma.activity.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { conceptTags: { hasSome: expect.arrayContaining(['node.js', 'nodejs', 'git']) } },
    }));
  });

  it('sinaliza que contagens não são completas quando as atividades são truncadas', async () => {
    const { prisma, service } = mocks();
    prisma.jobPosting.findMany.mockResolvedValue([{ id: 'j', title: 'Dev', skills: ['git'], level: 'junior' }]);
    prisma.activity.findMany.mockResolvedValue(Array.from({ length: 5001 }, (_, index) => ({
      id: `${index}`, title: 'Atividade', isCapstone: false, conceptTags: ['git'], course: { title: 'Git' },
    })));
    const result = await service.coverage();
    expect(result.activitiesTruncated).toBe(true);
    expect(result.jobs[0].requirements[0].activities).toBe(5000);
  });
});
