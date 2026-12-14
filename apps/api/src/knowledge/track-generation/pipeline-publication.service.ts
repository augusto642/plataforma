import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ContentValidationService } from '../../courses/content-validation.service';
import { contentHash, jsonValue, parsePipelineSnapshot, type PipelineSnapshot } from './pipeline-content';
import type { Prisma } from '@prisma/client';

type GuidedSource = { candidateId: string; commit: string; license: string; targetLevel: 'beginner' | 'junior' | 'mid'; referenceUrl: string; declaredLicense: string };

function guidedSource(snapshot: PipelineSnapshot, report: Prisma.JsonValue): GuidedSource | null {
  const project = snapshot.activities[0]?.lessonPayload.guidedProject;
  if (!snapshot.trackSlug.startsWith('guided-') && !project) return null;
  if (snapshot.activities.length !== 1 || snapshot.activities[0].lessonPayload.activityKind !== 'project' ||
      !project || typeof project !== 'object' || Array.isArray(project) ||
      !('candidateId' in project) || !('commit' in project) || !('license' in project) || !('targetLevel' in project) ||
      !('referenceUrl' in project) || !('declaredLicense' in project) || !('researchId' in project) ||
      !report || typeof report !== 'object' || Array.isArray(report)) {
    throw new ConflictException('Proveniência do projeto guiado inválida.');
  }
  const { candidateId, commit, license, targetLevel } = project;
  if (typeof candidateId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(candidateId) ||
      snapshot.trackSlug !== `guided-${candidateId}` || typeof commit !== 'string' || !/^[a-f0-9]{40}$/i.test(commit) ||
      typeof license !== 'string' || !license || (targetLevel !== 'beginner' && targetLevel !== 'junior' && targetLevel !== 'mid') ||
      report.source !== 'guided-repository' || report.candidateId !== candidateId || report.commit !== commit ||
      report.license !== license || report.originalContentConfirmed !== true ||
      typeof report.referenceUrl !== 'string' || typeof report.declaredLicense !== 'string' ||
      project.referenceUrl !== report.referenceUrl || project.declaredLicense !== report.declaredLicense ||
      typeof project.researchId !== 'string' || !project.researchId || project.researchId !== report.researchId) {
    throw new ConflictException('Proveniência do projeto guiado inválida.');
  }
  return { candidateId, commit, license, targetLevel, referenceUrl: report.referenceUrl, declaredLicense: report.declaredLicense };
}

async function assertGuidedSource(
  prisma: Pick<Prisma.TransactionClient, 'knowledgeCurationCandidate'>,
  source: GuidedSource,
  topics: string[],
) {
  const candidate = await prisma.knowledgeCurationCandidate.findUnique({
    where: { id: source.candidateId }, include: { reference: true },
  });
  if (!candidate || candidate.status !== 'published' || !candidate.publishedAt || !candidate.publishedBy ||
      candidate.reference.status !== 'approved' || !candidate.reference.reviewedAt || !candidate.reference.reviewedBy ||
      candidate.reference.kind !== 'repository' || candidate.reference.url !== source.referenceUrl ||
      candidate.reference.license !== source.declaredLicense ||
      topics.length !== candidate.topics.length || topics.some((topic, index) => topic !== candidate.topics[index])) {
    throw new ConflictException('A referência ou seus conceitos mudaram; revise e crie uma nova versão do projeto.');
  }
}

@Injectable()
export class PipelinePublicationService {
  constructor(private readonly prisma: PrismaService, private readonly validation: ContentValidationService) {}

  async approve(trackSlug: string, stageSlug: string, version: number, expectedHash: string, adminId: string) {
    const row = await this.prisma.contentPipelineRevision.findUnique({
      where: { trackSlug_stageSlug_version: { trackSlug, stageSlug, version } },
    });
    if (!row) throw new NotFoundException('revisão não encontrada');
    if (row.contentHash !== expectedHash) throw new ConflictException('conteúdo alterado: revise a versão e seu hash antes de aprovar');
    if (row.status === 'published') return { courseId: row.courseId, version, idempotent: true };
    if (row.status !== 'draft') throw new ConflictException('só draft pode ser aprovado');
    const snapshot = parsePipelineSnapshot(row.payload);
    if (contentHash(snapshot) !== expectedHash) throw new ConflictException('snapshot inconsistente');
    const source = guidedSource(snapshot, row.report);
    if (source) await assertGuidedSource(this.prisma, source, snapshot.activities[0].conceptTags);
    const level = snapshot.activities[0]?.lessonPayload.targetLevel;
    const declaredLevel = (level === 'beginner' || level === 'junior' || level === 'mid') &&
      snapshot.activities.every((activity) => activity.lessonPayload.targetLevel === level) ? level : null;
    const validation = await this.validation.validateActivities(snapshot.activities);
    return this.prisma.$transaction(async (tx) => {
      if (source) {
        await tx.$queryRaw`SELECT c."id" FROM "knowledge_curation_candidates" c JOIN "knowledge_references" r ON r."id" = c."reference_id" WHERE c."id" = ${source.candidateId}::uuid FOR UPDATE OF c, r`;
        await assertGuidedSource(tx, source, snapshot.activities[0].conceptTags);
      }
      const claimed = await tx.contentPipelineRevision.updateMany({
        where: { id: row.id, status: 'draft', contentHash: expectedHash }, data: { status: 'published' },
      });
      if (!claimed.count) {
        const current = await tx.contentPipelineRevision.findUniqueOrThrow({ where: { id: row.id } });
        if (current.status === 'published' && current.courseId) return { courseId: current.courseId, version, idempotent: true };
        throw new ConflictException('revisão alterada durante a aprovação');
      }
      const course = await tx.course.create({
        data: {
          slug: `pipeline-${row.id}`, title: snapshot.title, description: `Etapa ${snapshot.order} · revisão ${version}`,
          instructorId: adminId, isPublicLibrary: false,
          activities: { create: snapshot.activities.map(({ negativeSolutions: _negativeSolutions, ...activity }) => ({
            ...activity, isCapstone: activity.lessonPayload.activityKind === 'project',
            lessonPayload: { ...activity.lessonPayload, reviewStatus: 'approved', reviewedBy: adminId, reviewMethod: 'admin-and-piston', segment: { trackSlug, stageSlug, segmentVersion: version } },
          })) },
        },
      });
      await tx.contentPipelineRevision.update({
        where: { id: row.id }, data: { courseId: course.id, approvedBy: adminId, publishedAt: new Date(), report: jsonValue({ generation: row.report, validation }) },
      });
      const track = await tx.catalogTrack.upsert({
        where: { slug: trackSlug },
        create: { slug: trackSlug, title: (await tx.contentPipelineTrack.findUniqueOrThrow({ where: { slug: trackSlug } })).goal, description: 'Conteúdo autoral revisado, com exercícios validados no Piston.', published: false },
        update: {},
      });
      await tx.$queryRaw`SELECT "id" FROM "catalog_tracks" WHERE "id" = ${track.id}::uuid FOR UPDATE`;
      const currentTrack = await tx.catalogTrack.findUniqueOrThrow({
        where: { id: track.id }, include: { courses: { select: { courseId: true, level: true } } },
      });
      if (currentTrack.published) {
        throw new ConflictException('despublique a trilha antes de substituir/adicionar uma revisão; o conteúdo dos alunos será preservado');
      }
      if (currentTrack.courses.length) {
        const owned = await tx.contentPipelineRevision.count({
          where: { trackSlug, status: 'published', courseId: { in: currentTrack.courses.map((course) => course.courseId) } },
        });
        if (owned !== currentTrack.courses.length) throw new ConflictException('trilha com cursos externos ao pipeline: não será sobrescrita');
      }
      const revisions = await tx.contentPipelineRevision.findMany({
        where: { trackSlug, status: 'published', courseId: { not: null } }, orderBy: [{ position: 'asc' }, { version: 'desc' }],
      });
      const latestByStage = new Map<string, string>();
      for (const revision of revisions) if (!latestByStage.has(revision.stageSlug) && revision.courseId) latestByStage.set(revision.stageSlug, revision.courseId);
      const levelsByCourse = new Map(currentTrack.courses.map((course) => [course.courseId, course.level]));
      await tx.catalogTrackCourse.deleteMany({ where: { trackId: track.id } });
      await tx.catalogTrackCourse.createMany({
        data: [...latestByStage.values()].map((courseId, position) => ({
          trackId: track.id, courseId, position,
          level: courseId === course.id ? source?.targetLevel ?? declaredLevel : levelsByCourse.get(courseId) ?? null,
        })),
      });
      await tx.catalogTrack.update({ where: { id: track.id }, data: { version: { increment: 1 } } });
      await tx.adminAuditEvent.create({
        data: { adminId, action: 'content_pipeline.approved', targetType: 'pipeline-revision', targetId: row.id, previousValue: 'draft', newValue: String(version), changedFields: ['status', 'courseId', 'validation'] },
      });
      return { courseId: course.id, catalogTrackId: track.id, version, idempotent: false, catalogPublished: false };
    });
  }
}
