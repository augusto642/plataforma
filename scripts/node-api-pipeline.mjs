import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NODE_API_SNAPSHOTS, NODE_API_TRACK, levelsForNodeApiCourses } from './node-api-track-content.mjs';

const mode = process.argv[2] ?? 'validate';
if (!['validate', 'import', 'classify'].includes(mode)) throw new Error('Uso: node scripts/node-api-pipeline.mjs validate|import|classify');
const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(new URL('../apps/api/package.json', import.meta.url));
require('reflect-metadata');
const env = require('dotenv').parse(readFileSync(join(root, '.env.local')));
if (env.NEXUS_LOCAL_SETUP !== '1' || !['localhost', '127.0.0.1'].includes(new URL(env.DATABASE_URL).hostname)) {
  throw new Error('Este comando só opera no ambiente local isolado.');
}
process.env.DATABASE_URL = env.DATABASE_URL;
const { ConfigService } = require('@nestjs/config');
const { PrismaService } = require(join(root, 'apps', 'api', 'dist', 'prisma', 'prisma.service.js'));
const { PistonRunnerService } = require(join(root, 'apps', 'api', 'dist', 'submissions', 'runner', 'runner.service.js'));
const { ContentValidationService } = require(join(root, 'apps', 'api', 'dist', 'courses', 'content-validation.service.js'));
const { PipelineStateService } = require(join(root, 'apps', 'api', 'dist', 'knowledge', 'track-generation', 'pipeline-state.service.js'));
const { CatalogTracksService } = require(join(root, 'apps', 'api', 'dist', 'courses', 'catalog-tracks.service.js'));
const { contentHash, parsePipelineSnapshot } = require(join(root, 'apps', 'api', 'dist', 'knowledge', 'track-generation', 'pipeline-content.js'));
const snapshots = NODE_API_SNAPSHOTS.map(parsePipelineSnapshot);
const prisma = new PrismaService();
try {
  if (mode === 'validate') {
    const validation = new ContentValidationService(prisma, new PistonRunnerService(new ConfigService(env)));
    for (const snapshot of snapshots) {
      const report = await validation.validateActivities(snapshot.activities);
      console.log(`${snapshot.stageSlug}: ${report.activities.length} atividade(s) validadas no Piston.`);
    }
    console.log('Nenhum conteúdo foi publicado.');
  } else {
    const admin = await prisma.user.findUnique({ where: { email: env.LOCAL_ADMIN_EMAIL } });
    if (!admin || admin.role !== 'admin') throw new Error('É necessário um administrador local já existente.');
    if (mode === 'classify') {
      const track = await prisma.catalogTrack.findUniqueOrThrow({
        where: { slug: NODE_API_TRACK.slug }, include: { courses: { orderBy: { position: 'asc' } } },
      });
      const revisions = await prisma.contentPipelineRevision.findMany({
        where: { trackSlug: NODE_API_TRACK.slug, status: 'published', courseId: { in: track.courses.map((course) => course.courseId) } },
        select: { courseId: true, stageSlug: true, contentHash: true },
      });
      const approvedHashes = Object.fromEntries(snapshots.map((snapshot) => [snapshot.stageSlug, contentHash(snapshot)]));
      const levels = levelsForNodeApiCourses(track.courses, revisions, approvedHashes);
      if (levels.some((level, index) => level !== track.courses[index].level)) {
        const validation = new ContentValidationService(prisma, new PistonRunnerService(new ConfigService(env)));
        await new CatalogTracksService(prisma, validation).update(track.id, {
          title: track.title, description: track.description, published: track.published, version: track.version,
          courseIds: track.courses.map((course) => course.courseId), courseLevels: levels,
        }, admin.id);
        console.log('Cursos autorais correspondentes classificados como pleno; classificações existentes preservadas.');
      } else {
        console.log('Nenhuma classificação a alterar.');
      }
    } else {
      const state = new PipelineStateService(prisma);
      await state.createTrack(NODE_API_TRACK.slug, NODE_API_TRACK.title, snapshots.map((snapshot) => ({
        stageSlug: snapshot.stageSlug, title: snapshot.title, order: snapshot.order,
        topics: [...new Set(snapshot.activities.flatMap((activity) => activity.conceptTags))],
        language: 'typescript',
      })));
      for (const snapshot of snapshots) {
        await state.prepare({
          goal: NODE_API_TRACK.title, goalSlug: snapshot.trackSlug, stageSlug: snapshot.stageSlug,
          stageTitle: snapshot.title, stageOrder: snapshot.order, segmentVersion: snapshot.segmentVersion,
          topics: [...new Set(snapshot.activities.flatMap((activity) => activity.conceptTags))],
          language: 'typescript', trigger: 'T3',
        });
        await state.save(snapshot, { source: 'nexus-original-node-api@1', review: 'human-pedagogical-review-not-performed' }, admin.id);
      }
      console.log('Revisões importadas em rascunho. Nenhum curso foi publicado ou aprovado.');
    }
  }
} finally {
  await prisma.$disconnect();
}
