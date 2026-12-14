import { PipelinePublicationService } from './pipeline-publication.service';
import { contentHash, parsePipelineSnapshot } from './pipeline-content';

    describe('publicação de projeto guiado', () => {
      const candidateId = 'c8f76a24-02db-4d6e-a587-1f91cd01187a';
      const trackSlug = `guided-${candidateId}`;
      const url = 'https://github.com/org/app';
      const project = {
        candidateId, commit: 'a'.repeat(40), license: 'MIT', targetLevel: 'junior',
        levelReason: 'Pratica funções', referenceUrl: url, declaredLicense: 'MIT', researchId: 'research',
      };
      const candidate = {
        status: 'published', publishedAt: new Date(), publishedBy: 'admin', topics: ['python'],
        reference: { kind: 'repository', status: 'approved', reviewedAt: new Date(), reviewedBy: 'admin', url, license: 'MIT' },
      };

      function setup() {
        const snapshot = parsePipelineSnapshot({
          trackSlug, stageSlug: 'projeto', title: 'Projeto', order: 1, segmentVersion: 1,
          activities: [{ slug: 'projeto', title: 'Projeto', description: 'Construa', language: 'python',
            initialCode: 'pass', testCode: 'assert True', hiddenTests: '', referenceSolution: 'pass',
            negativeSolutions: ['incorreto 1', 'incorreto 2'],
            conceptTags: ['python'], lessonPayload: { activityKind: 'project', guidedProject: project } }],
        });
        const hash = contentHash(snapshot);
        const row = { id: 'revision', status: 'draft', contentHash: hash, payload: snapshot, report: {
          source: 'guided-repository', candidateId, commit: project.commit, license: 'MIT',
          referenceUrl: url, declaredLicense: 'MIT', researchId: 'research', originalContentConfirmed: true,
        } };
        const tx = {
          knowledgeCurationCandidate: { findUnique: jest.fn().mockResolvedValue(candidate) },
          contentPipelineRevision: {
            updateMany: jest.fn().mockResolvedValue({ count: 1 }), update: jest.fn(),
            findMany: jest.fn().mockResolvedValue([{ stageSlug: 'projeto', courseId: 'new' }]),
          },
          course: { create: jest.fn().mockResolvedValue({ id: 'new' }) },
          catalogTrack: {
            upsert: jest.fn().mockResolvedValue({ id: 'track' }),
            findUniqueOrThrow: jest.fn().mockResolvedValue({ published: false, courses: [] }),
            update: jest.fn(),
          },
          catalogTrackCourse: { deleteMany: jest.fn(), createMany: jest.fn() },
          adminAuditEvent: { create: jest.fn() },
          contentPipelineTrack: { findUniqueOrThrow: jest.fn().mockResolvedValue({ goal: 'Projeto' }) },
          $queryRaw: jest.fn(),
        };
        const prisma = {
          knowledgeCurationCandidate: { findUnique: jest.fn().mockResolvedValue(candidate) },
          contentPipelineRevision: { findUnique: jest.fn().mockResolvedValue(row) },
          $transaction: (fn: (value: typeof tx) => unknown) => fn(tx),
        };
        const validation = { validateActivities: jest.fn().mockResolvedValue({ engine: 'piston' }) };
        const service = new PipelinePublicationService(prisma as never, validation as never);
        return { row, hash, tx, prisma, validation, service };
      }

      it('valida a fonte, verifica novamente na transação e persiste o nível', async () => {
        const { hash, tx, validation, service } = setup();
        await service.approve(trackSlug, 'projeto', 1, hash, 'admin');
        expect(validation.validateActivities).toHaveBeenCalledTimes(1);
        const createdActivity = tx.course.create.mock.calls[0][0].data.activities.create[0];
        expect(createdActivity).not.toHaveProperty('negativeSolutions');
        expect(tx.knowledgeCurationCandidate.findUnique).toHaveBeenCalledTimes(1);
        expect(tx.catalogTrackCourse.createMany).toHaveBeenCalledWith({ data: [
          { trackId: 'track', courseId: 'new', position: 0, level: 'junior' },
        ] });
      });

      it('rejeita relatório de proveniência adulterado antes de executar Piston', async () => {
        const { row, hash, validation, service } = setup();
        row.report.commit = 'b'.repeat(40);
        await expect(service.approve(trackSlug, 'projeto', 1, hash, 'admin')).rejects.toThrow('Proveniência');
        expect(validation.validateActivities).not.toHaveBeenCalled();
      });

      it.each([
        { ...candidate, status: 'archived' },
        { ...candidate, topics: ['outro'] },
        { ...candidate, reference: { ...candidate.reference, url: 'https://github.com/org/other' } },
      ])('rejeita fonte retirada ou alterada antes de executar Piston', async (invalid) => {
        const { prisma, hash, validation, service } = setup();
        prisma.knowledgeCurationCandidate.findUnique.mockResolvedValue(invalid);
        await expect(service.approve(trackSlug, 'projeto', 1, hash, 'admin')).rejects.toThrow('referência ou seus conceitos mudaram');
        expect(validation.validateActivities).not.toHaveBeenCalled();
      });

      it('não publica se a fonte for retirada durante a validação', async () => {
        const { hash, tx, service } = setup();
        tx.knowledgeCurationCandidate.findUnique.mockResolvedValue({ ...candidate, status: 'archived' });
        await expect(service.approve(trackSlug, 'projeto', 1, hash, 'admin')).rejects.toThrow('referência ou seus conceitos mudaram');
        expect(tx.contentPipelineRevision.updateMany).not.toHaveBeenCalled();
        expect(tx.course.create).not.toHaveBeenCalled();
      });
    });

describe('PipelinePublicationService', () => {
  it('marks projects and preserves levels of unchanged courses while leaving new courses unclassified', async () => {
    const snapshot = parsePipelineSnapshot({
      trackSlug: 'python', stageSlug: 'projeto', title: 'Projeto', order: 2, segmentVersion: 1,
      activities: [
        { slug: 'exercicio', title: 'Exercício', description: 'Pratique', language: 'python',
          initialCode: 'pass', testCode: 'assert True', hiddenTests: '', referenceSolution: 'pass',
          conceptTags: [], lessonPayload: { activityKind: 'exercise' } },
        { slug: 'projeto', title: 'Projeto', description: 'Construa', language: 'python',
          initialCode: 'pass', testCode: 'assert True', hiddenTests: '', referenceSolution: 'pass',
          conceptTags: [], lessonPayload: { activityKind: 'project' } },
      ],
    });
    const hash = contentHash(snapshot);
    const row = { id: 'revision', status: 'draft', contentHash: hash, payload: snapshot, report: {} };
    const tx = {
      contentPipelineRevision: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        update: jest.fn(),
        count: jest.fn().mockResolvedValue(1),
        findMany: jest.fn().mockResolvedValue([
          { stageSlug: 'base', courseId: 'original' }, { stageSlug: 'projeto', courseId: 'new' },
        ]),
      },
      course: { create: jest.fn().mockResolvedValue({ id: 'new' }) },
      catalogTrack: {
        upsert: jest.fn().mockResolvedValue({ id: 'track' }),
        findUniqueOrThrow: jest.fn().mockResolvedValue({ published: false, courses: [{ courseId: 'original', level: 'beginner' }] }),
        update: jest.fn(),
      },
      catalogTrackCourse: { deleteMany: jest.fn(), createMany: jest.fn() },
      adminAuditEvent: { create: jest.fn() },
      contentPipelineTrack: { findUniqueOrThrow: jest.fn().mockResolvedValue({ goal: 'Python' }) },
      $queryRaw: jest.fn(),
    };
    const prisma = {
      contentPipelineRevision: { findUnique: jest.fn().mockResolvedValue(row) },
      $transaction: (fn: (value: typeof tx) => unknown) => fn(tx),
    };
    const validation = { validateActivities: jest.fn().mockResolvedValue({ engine: 'piston' }) };
    const service = new PipelinePublicationService(prisma as never, validation as never);

    await service.approve('python', 'projeto', 1, hash, 'admin');

    expect(tx.course.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ activities: { create: [
        expect.objectContaining({ slug: 'exercicio', isCapstone: false }),
        expect.objectContaining({ slug: 'projeto', isCapstone: true }),
      ] } }),
    }));
    expect(tx.catalogTrackCourse.createMany).toHaveBeenCalledWith({ data: [
      { trackId: 'track', courseId: 'original', position: 0, level: 'beginner' },
      { trackId: 'track', courseId: 'new', position: 1, level: null },
    ] });
  });
});
