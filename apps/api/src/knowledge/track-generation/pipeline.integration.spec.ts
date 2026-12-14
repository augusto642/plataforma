import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { PistonRunnerService } from '../../submissions/runner/runner.service';
import { ContentValidationService } from '../../courses/content-validation.service';
import { CatalogTracksService } from '../../courses/catalog-tracks.service';
import { PipelineStateService } from './pipeline-state.service';
import { PipelinePublicationService } from './pipeline-publication.service';
import { parsePipelineSnapshot } from './pipeline-content';

const integration = process.env.PIPELINE_INTEGRATION === '1' ? describe : describe.skip;

integration('pipeline: PostgreSQL e Piston reais, sem LLM externo', () => {
  const suffix = randomUUID();
  const slug = `pipeline-it-${suffix}`;
  let prisma: PrismaService;
  let state: PipelineStateService;
  let publication: PipelinePublicationService;
  let catalog: CatalogTracksService;
  let adminId: string;

  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL!);
    if (!['localhost', '127.0.0.1'].includes(url.hostname) || !/local|test/.test(url.pathname)) throw new Error('integração exige banco local/teste isolado');
    prisma = new PrismaService();
    const validation = new ContentValidationService(prisma, new PistonRunnerService(new ConfigService()));
    state = new PipelineStateService(prisma);
    publication = new PipelinePublicationService(prisma, validation);
    catalog = new CatalogTracksService(prisma, validation);
    const admin = await prisma.user.create({ data: { email: `${suffix}@pipeline.example.test`, name: 'Pipeline integration', role: 'admin' } });
    adminId = admin.id;
  }, 30000);

  afterAll(async () => {
    if (!prisma) return;
    const courses = await prisma.contentPipelineRevision.findMany({ where: { trackSlug: slug }, select: { courseId: true } });
    await prisma.catalogTrack.deleteMany({ where: { slug } });
    await prisma.contentPipelineRevision.deleteMany({ where: { trackSlug: slug } });
    await prisma.contentPipelineTrack.deleteMany({ where: { slug } });
    await prisma.course.deleteMany({ where: { id: { in: courses.flatMap((row) => row.courseId ? [row.courseId] : []) } } });
    if (adminId) {
      await prisma.adminAuditEvent.deleteMany({ where: { adminId } });
      await prisma.user.delete({ where: { id: adminId } });
    }
    await prisma.$disconnect();
  }, 30000);

  async function draft(stage: string, version: number, position: number, reference = 'def soma(a, b):\n    return a + b') {
    const snapshot = parsePipelineSnapshot({
      trackSlug: slug, stageSlug: stage, title: stage, order: position, segmentVersion: version,
      activities: [{
        slug: 'soma', title: 'Some dois números', description: 'Implemente soma(a, b).', language: 'python',
        initialCode: 'def soma(a, b):\n    pass', referenceSolution: reference,
        testCode: 'assert soma(2, 3) == 5', hiddenTests: 'assert soma(0, 0) == 0',
        conceptTags: ['funcoes'], lessonPayload: { activityKind: 'exercise', reviewStatus: 'draft' },
      }],
    });
    await state.prepare({
      goal: slug, goalSlug: slug, stageSlug: stage, stageTitle: stage, stageOrder: position,
      segmentVersion: version, topics: ['funcoes'], language: 'python', trigger: 'T3',
    });
    return { snapshot, saved: await state.save(snapshot, { source: 'integration' }, adminId) };
  }

  it('nega sintaxe inválida, mantém snapshot imutável, importa uma vez e publica só após execução real', async () => {
    const invalid = await draft('etapa-um', 1, 1, 'this is not valid python !!!');
    await expect(publication.approve(slug, 'etapa-um', 1, invalid.saved.contentHash!, adminId)).rejects.toThrow('referência reprovada');
    expect(await prisma.course.count({ where: { instructorId: adminId } })).toBe(0);
    expect((await state.revision(slug, 'etapa-um', 1)).status).toBe('draft');

    const first = await draft('etapa-um', 2, 1);
    await expect(state.save({ ...first.snapshot, title: 'alterado' }, {})).rejects.toThrow('imutável');
    await expect(publication.approve(slug, 'etapa-um', 2, '0'.repeat(64), adminId)).rejects.toThrow('hash');
    const concurrent = await Promise.all([
      publication.approve(slug, 'etapa-um', 2, first.saved.contentHash!, adminId),
      publication.approve(slug, 'etapa-um', 2, first.saved.contentHash!, adminId),
    ]);
    expect(concurrent[0].courseId).toBe(concurrent[1].courseId);
    expect(await prisma.course.count({ where: { instructorId: adminId } })).toBe(1);
    expect(await prisma.adminAuditEvent.count({ where: { adminId, action: 'content_pipeline.approved' } })).toBe(1);

    const second = await draft('etapa-dois', 1, 2);
    await publication.approve(slug, 'etapa-dois', 1, second.saved.contentHash!, adminId);
    const track = await prisma.catalogTrack.findUniqueOrThrow({ where: { slug }, include: { courses: { orderBy: { position: 'asc' } } } });
    expect(track.published).toBe(false);
    const published = await catalog.update(track.id, {
      title: 'Integração', description: 'Piston real', published: true,
      version: track.version, courseIds: track.courses.map((course) => course.courseId),
    }, adminId);
    expect(published.published).toBe(true);
    expect((await state.list(slug)).map((row) => row.status)).toEqual(['active', 'active']);

    const imported = await prisma.activity.findFirstOrThrow({ where: { courseId: concurrent[0].courseId! } });
    await expect(prisma.activity.update({ where: { id: imported.id }, data: { testCode: 'assert True' } })).rejects.toThrow();
    expect((await prisma.activity.findUniqueOrThrow({ where: { id: imported.id } })).testCode).toBe('assert soma(2, 3) == 5');
  }, 180000);
});
