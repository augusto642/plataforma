import { Language } from '@prisma/client';
import { GuidedProjectsService } from './guided-projects.service';
import { CreateGuidedProjectDto } from './dto/guided-project.dto';

describe('GuidedProjectsService', () => {
  const candidateId = 'c8f76a24-02db-4d6e-a587-1f91cd01187a';
  const reference = {
    kind: 'repository', status: 'approved', reviewedAt: new Date(), reviewedBy: 'admin',
    title: 'org/app', url: 'https://github.com/org/app', author: 'org', license: 'MIT',
  };
  const candidate = {
    status: 'published', publishedAt: new Date(), publishedBy: 'admin', topics: ['python'], reference,
  };
  const dto: CreateGuidedProjectDto = {
    title: 'Projeto', objective: 'Construa algo', steps: ['Primeira etapa'], criteria: ['Passa nos testes'],
    level: 'junior', levelReason: 'Pratica funções', language: Language.python, initialCode: 'pass',
    testCode: 'assert f() == 1', hiddenTests: '', referenceSolution: 'def f(): return 1', originalContentConfirmed: true,
  };
  const repo = { archived: false, license: 'MIT', commit: 'a'.repeat(40) };

  function setup() {
    const prisma = {
      knowledgeCurationCandidate: { findUnique: jest.fn().mockResolvedValue(candidate) },
      contentPipelineRevision: { findFirst: jest.fn().mockResolvedValue({ version: 2 }) },
    };
    const research = { inspectReference: jest.fn().mockResolvedValue({
      id: 'research', collectedAt: '2026-01-01', sourceAnalysis: { type: 'repository', data: repo },
    }) };
    const tracks = { importGuidedProject: jest.fn().mockResolvedValue({ version: 3, status: 'draft' }) };
    return { prisma, research, tracks, service: new GuidedProjectsService(prisma as never, research as never, tracks as never) };
  }

  it('cria revisão autoral em rascunho com nível e proveniência vinculada ao commit', async () => {
    const { service, research, tracks } = setup();
    const result = await service.create(candidateId, dto, 'admin');
    expect(research.inspectReference).toHaveBeenCalledWith(expect.objectContaining({ candidateId }), { contentProcessingAuthorized: false });
    expect(tracks.importGuidedProject).toHaveBeenCalledWith(
      `guided-${candidateId}`, 'projeto',
      expect.objectContaining({ segmentVersion: 3, activities: [expect.objectContaining({
        conceptTags: ['python'], lessonPayload: { activityKind: 'project', guidedProject: expect.objectContaining({
          candidateId, commit: repo.commit, targetLevel: 'junior', referenceUrl: reference.url, declaredLicense: 'MIT',
        }) },
      })] }),
      expect.objectContaining({ candidateId, researchId: 'research', commit: repo.commit, originalContentConfirmed: true }),
      'admin',
    );
    expect(result.status).toBe('draft');
  });

  it.each([
    { ...candidate, status: 'archived' },
    { ...candidate, reference: { ...reference, status: 'pending' } },
    { ...candidate, reference: { ...reference, license: '' } },
    { ...candidate, topics: [] },
  ])('recusa referência sem curadoria válida', async (invalid) => {
    const { service, prisma, research } = setup();
    prisma.knowledgeCurationCandidate.findUnique.mockResolvedValue(invalid);
    await expect(service.create(candidateId, dto, 'admin')).rejects.toThrow('Publique primeiro');
    expect(research.inspectReference).not.toHaveBeenCalled();
  });

  it('exige confirmação de autoria', async () => {
    const { service, research } = setup();
    await expect(service.create(candidateId, { ...dto, originalContentConfirmed: false }, 'admin')).rejects.toThrow('autoria');
    expect(research.inspectReference).not.toHaveBeenCalled();
  });

  it.each([{ ...repo, archived: true }, { ...repo, license: null }, { ...repo, license: 'NOASSERTION' }])(
    'recusa repositório arquivado ou sem licença identificável', async (invalid) => {
      const { service, research, tracks } = setup();
      research.inspectReference.mockResolvedValue({ id: 'research', sourceAnalysis: { type: 'repository', data: invalid } });
      await expect(service.create(candidateId, dto, 'admin')).rejects.toThrow('arquivado ou não informa licença');
      expect(tracks.importGuidedProject).not.toHaveBeenCalled();
    },
  );
});
