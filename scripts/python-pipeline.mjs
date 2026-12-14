import { createRequire } from 'node:module';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PYTHON_COURSES, PYTHON_TRACK, levelsForPythonCourses } from './python-track-content.mjs';
import { validateKnowledge } from './validate-knowledge.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(new URL('../apps/api/package.json', import.meta.url));
require('reflect-metadata');
const mode = process.argv[2] ?? 'validate';
if (!['validate', 'import', 'approve'].includes(mode)) throw new Error('Uso: node scripts/python-pipeline.mjs validate|import|approve [--acknowledge-automated-review]');
if (mode === 'approve' && !process.argv.includes('--acknowledge-automated-review')) {
  throw new Error('Aprovação exige autorização do operador: --acknowledge-automated-review. Não significa revisão pedagógica humana.');
}
const envPath = join(root, '.env.local');
if (!existsSync(envPath)) throw new Error('Configure primeiro os serviços locais.');
const env = require('dotenv').parse(readFileSync(envPath));
if (env.NEXUS_LOCAL_SETUP !== '1' || !['localhost', '127.0.0.1'].includes(new URL(env.DATABASE_URL).hostname)) {
  throw new Error('Este comando só opera no ambiente local isolado.');
}
process.env.DATABASE_URL = env.DATABASE_URL;
const { ConfigService } = require('@nestjs/config');
const { PrismaService } = require(join(root, 'apps', 'api', 'dist', 'prisma', 'prisma.service.js'));
const { PistonRunnerService } = require(join(root, 'apps', 'api', 'dist', 'submissions', 'runner', 'runner.service.js'));
const { ContentValidationService } = require(join(root, 'apps', 'api', 'dist', 'courses', 'content-validation.service.js'));
const { PipelineStateService } = require(join(root, 'apps', 'api', 'dist', 'knowledge', 'track-generation', 'pipeline-state.service.js'));
const { PipelinePublicationService } = require(join(root, 'apps', 'api', 'dist', 'knowledge', 'track-generation', 'pipeline-publication.service.js'));
const { CatalogTracksService } = require(join(root, 'apps', 'api', 'dist', 'courses', 'catalog-tracks.service.js'));
const { parsePipelineSnapshot } = require(join(root, 'apps', 'api', 'dist', 'knowledge', 'track-generation', 'pipeline-content.js'));
const { failures } = validateKnowledge(join(root, 'content'));
if (failures.length) throw new Error(`Acervo inválido: ${failures.join('; ')}`);
const prisma = new PrismaService();
const runner = new PistonRunnerService(new ConfigService(env));
const validation = new ContentValidationService(prisma, runner);
const state = new PipelineStateService(prisma);
const publication = new PipelinePublicationService(prisma, validation);
const snapshots = PYTHON_COURSES.map((course, index) => parsePipelineSnapshot({
  trackSlug: PYTHON_TRACK.slug, stageSlug: course.slug, title: course.title, order: index + 1, segmentVersion: 1,
  activities: course.activities.map((activity) => ({
    ...activity, lessonPayload: { ...activity.lessonPayload, activityKind: activity.isCapstone ? 'project' : 'exercise', knowledgeSources: [{ id: `nexus-python-zero/v1/${['variaveis', 'funcoes', 'decisoes', 'repeticoes', 'estruturas'][index]}` }] },
  })),
}));
try {
  if (mode === 'validate') {
    let publicTests = 0;
    let hiddenTests = 0;
    for (const snapshot of snapshots) {
      const report = await validation.validateActivities(snapshot.activities);
      publicTests += report.activities.reduce((sum, activity) => sum + activity.publicTests, 0);
      hiddenTests += report.activities.reduce((sum, activity) => sum + activity.hiddenTests, 0);
      console.log(`${snapshot.stageSlug}: referência e controle negativo verificados (${report.activities.length} atividades).`);
    }
    console.log(JSON.stringify({ courses: snapshots.length, activities: snapshots.reduce((sum, snapshot) => sum + snapshot.activities.length, 0), publicTests, hiddenTests, engine: 'piston', published: false }));
  } else {
    const bcrypt = require('bcrypt');
    let admin = await prisma.user.findUnique({ where: { email: env.LOCAL_ADMIN_EMAIL } });
    if (admin && admin.role !== 'admin') throw new Error('Conta existente não é administrativa; nenhuma promoção automática.');
    if (!admin) admin = await prisma.user.create({
      data: { email: env.LOCAL_ADMIN_EMAIL, name: 'Administrador local', role: 'admin', passwordHash: await bcrypt.hash(env.LOCAL_ADMIN_PASSWORD, 12), emailVerifiedAt: new Date() },
    });
    await state.createTrack(PYTHON_TRACK.slug, PYTHON_TRACK.title, snapshots.map((snapshot) => ({
      stageSlug: snapshot.stageSlug, title: snapshot.title, order: snapshot.order,
      topics: [...new Set(snapshot.activities.flatMap((activity) => activity.conceptTags))], language: 'python',
    })));
    for (const snapshot of snapshots) {
      await state.prepare({
        goal: PYTHON_TRACK.title, goalSlug: snapshot.trackSlug, stageSlug: snapshot.stageSlug, stageTitle: snapshot.title,
        topics: [...new Set(snapshot.activities.flatMap((activity) => activity.conceptTags))],
        stageOrder: snapshot.order, segmentVersion: snapshot.segmentVersion, language: 'python', trigger: 'T3',
      });
      const saved = await state.save(snapshot, { source: 'nexus-original-python@1', review: 'technical-automated; human-pedagogical-review-not-performed' }, admin.id);
      if (mode === 'approve') await publication.approve(snapshot.trackSlug, snapshot.stageSlug, snapshot.segmentVersion, saved.contentHash, admin.id);
    }
    if (mode === 'approve') {
      const lessonsDir = join(root, 'content', 'knowledge', 'lessons', 'nexus-python-zero');
      const source = await prisma.knowledgeSource.upsert({
        where: { slug: PYTHON_TRACK.slug }, create: { slug: PYTHON_TRACK.slug, name: PYTHON_TRACK.title, kind: 'original' }, update: {},
      });
      for (const file of readdirSync(lessonsDir).filter((file) => file.endsWith('.json'))) {
        const path = join(lessonsDir, file);
        const lesson = JSON.parse(readFileSync(path, 'utf8'));
        const review = lesson.review ?? { method: 'automated-technical-with-operator-authorization', humanPedagogicalReview: false, approvedBy: admin.id, approvedAt: new Date().toISOString() };
        const payload = {
          sourceId: source.id, title: lesson.lessonTitle, summary: lesson.summary, topics: lesson.topics, prerequisites: lesson.prerequisites,
          difficulty: lesson.difficulty, reviewStatus: 'approved', extractedAt: new Date(lesson.extractedAt), extractorVersion: lesson.extractorVersion,
          sourceReference: lesson.source.documentId, provenance: { source: lesson.source, review },
        };
        await prisma.$transaction(async (tx) => {
          const current = await tx.knowledgeLesson.findUnique({ where: { stableId: lesson.id } });
          if (current && current.summary !== payload.summary) throw new Error('Acervo versionado: alterações exigem novo id de versão.');
          const saved = await tx.knowledgeLesson.upsert({ where: { stableId: lesson.id }, create: { stableId: lesson.id, ...payload }, update: {} });
          if (!current) await tx.adminAuditEvent.create({ data: {
            adminId: admin.id, action: 'knowledge.original-approved', targetType: 'knowledge-lesson', targetId: saved.id, newValue: 'approved', changedFields: ['reviewStatus', 'provenance'],
          } });
        });
        writeFileSync(path, `${JSON.stringify({ ...lesson, reviewStatus: 'approved', review }, null, 2)}\n`);
      }
      const track = await prisma.catalogTrack.findUniqueOrThrow({ where: { slug: PYTHON_TRACK.slug }, include: { courses: { orderBy: { position: 'asc' } } } });
      if (!track.published) {
        const revisions = await prisma.contentPipelineRevision.findMany({
          where: { trackSlug: PYTHON_TRACK.slug, status: 'published', courseId: { in: track.courses.map((course) => course.courseId) } },
          select: { courseId: true, stageSlug: true },
        });
        await new CatalogTracksService(prisma, validation).update(track.id, {
          title: PYTHON_TRACK.title, description: PYTHON_TRACK.description.replace('Conteúdo em rascunho, aguardando revisão pedagógica.', 'Conteúdo autoral com revisão técnica automatizada e publicação autorizada pelo operador; revisão pedagógica humana ainda não realizada.'),
          courseIds: track.courses.map((course) => course.courseId),
          courseLevels: levelsForPythonCourses(track.courses, revisions),
          published: true, version: track.version,
        }, admin.id);
      }
      console.log('Trilha publicada: cinco cursos e quinze atividades. Cinco resumos autorais aprovados; revisão pedagógica humana permanece pendente.');
    } else console.log('Cinco revisões importadas em draft. Nenhum curso ou resumo foi publicado/aprovado.');
  }
} finally {
  await prisma.$disconnect();
}
