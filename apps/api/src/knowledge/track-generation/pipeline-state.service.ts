import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { contentHash, jsonValue, parsePipelineSnapshot } from './pipeline-content';
import type { SegmentJobData } from './track-generation.service';

export interface PipelineStagePlan {
  stageSlug: string;
  title: string;
  topics: string[];
  language?: string;
  order: number;
}

@Injectable()
export class PipelineStateService {
  constructor(private readonly prisma: PrismaService) {}

  async createTrack(slug: string, goal: string, stages: PipelineStagePlan[]) {
    return this.prisma.contentPipelineTrack.upsert({
      where: { slug }, create: { slug, goal, plan: jsonValue(stages) }, update: {},
    });
  }

  async track(slug: string) {
    const row = await this.prisma.contentPipelineTrack.findUnique({ where: { slug } });
    if (!row) throw new NotFoundException(`trilha incremental não encontrada: ${slug}`);
    return { ...row, stages: row.plan as unknown as PipelineStagePlan[] };
  }

  async prepare(data: SegmentJobData) {
    await this.createTrack(data.goalSlug, data.goal, []);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "slug" FROM "content_pipeline_tracks" WHERE "slug" = ${data.goalSlug} FOR UPDATE`;
      const track = await tx.contentPipelineTrack.findUniqueOrThrow({ where: { slug: data.goalSlug } });
      const stages = track.plan as unknown as PipelineStagePlan[];
      if (stages.some((stage) => stage.order === data.stageOrder && stage.stageSlug !== data.stageSlug)) throw new ConflictException('posição já usada por outra etapa');
      if (stages.some((stage) => stage.stageSlug === data.stageSlug && stage.order !== data.stageOrder)) throw new ConflictException('ordem da etapa não pode mudar entre revisões');
      if (!stages.some((stage) => stage.stageSlug === data.stageSlug)) {
        stages.push({ stageSlug: data.stageSlug, title: data.stageTitle, topics: data.topics, language: data.language, order: data.stageOrder });
        await tx.contentPipelineTrack.update({ where: { slug: track.slug }, data: { plan: jsonValue(stages) } });
      }
      const version = data.segmentVersion ?? 1;
      const latest = await tx.contentPipelineRevision.findFirst({
        where: { trackSlug: data.goalSlug, stageSlug: data.stageSlug }, orderBy: { version: 'desc' },
      });
      if (version > (latest?.version ?? 0) + 1) throw new ConflictException('revisões devem ser sequenciais');
      if (latest && version < latest.version) throw new ConflictException('revisão antiga: recarregue o segmento');
      return tx.contentPipelineRevision.upsert({
        where: { trackSlug_stageSlug_version: { trackSlug: data.goalSlug, stageSlug: data.stageSlug, version } },
        create: { trackSlug: data.goalSlug, stageSlug: data.stageSlug, version, position: data.stageOrder, title: data.stageTitle, payload: {}, report: {} },
        update: {},
      });
    });
  }

  async start(data: SegmentJobData) {
    const row = await this.prepare(data);
    if (row.status === 'draft' || row.status === 'published') return false;
    await this.prisma.contentPipelineRevision.update({ where: { id: row.id }, data: { status: 'generating', error: null } });
    return true;
  }

  async fail(data: SegmentJobData, error: unknown) {
    await this.prisma.contentPipelineRevision.updateMany({
      where: { trackSlug: data.goalSlug, stageSlug: data.stageSlug, version: data.segmentVersion ?? 1, status: { in: ['planned', 'generating', 'failed'] } },
      data: { status: 'failed', error: error instanceof Error ? error.name : 'GenerationError' },
    });
  }

  async save(input: unknown, report: unknown, adminId?: string) {
    const snapshot = parsePipelineSnapshot(input);
    const hash = contentHash(snapshot);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.contentPipelineRevision.findUnique({
        where: { trackSlug_stageSlug_version: { trackSlug: snapshot.trackSlug, stageSlug: snapshot.stageSlug, version: snapshot.segmentVersion } },
      });
      if (!row) throw new NotFoundException('prepare a revisão antes de importar o conteúdo');
      if (row.contentHash) {
        if (row.contentHash !== hash) throw new ConflictException('revisão imutável: importe uma nova versão');
        return row;
      }
      const changed = await tx.contentPipelineRevision.updateMany({
        where: { id: row.id, contentHash: null, status: { not: 'published' } },
        data: { payload: jsonValue(snapshot), report: jsonValue(report), contentHash: hash, status: 'draft', error: null },
      });
      if (!changed.count) throw new ConflictException('revisão alterada durante a importação');
      if (adminId) await tx.adminAuditEvent.create({
        data: { adminId, action: 'content_pipeline.import', targetType: 'pipeline-revision', targetId: row.id, newValue: String(row.version), changedFields: ['payload', 'contentHash'] },
      });
      return tx.contentPipelineRevision.findUniqueOrThrow({ where: { id: row.id } });
    });
  }

  async list(slug: string) {
    const track = await this.track(slug);
    const revisions = await this.prisma.contentPipelineRevision.findMany({ where: { trackSlug: slug }, orderBy: { version: 'desc' } });
    return track.stages.map((stage) => {
      const row = revisions.find((revision) => revision.stageSlug === stage.stageSlug);
      const payload = row?.contentHash ? parsePipelineSnapshot(row.payload) : null;
      return {
        stageSlug: stage.stageSlug, title: stage.title, order: stage.order,
        status: row?.status === 'published' ? 'active' as const : row?.status ?? 'planned',
        activities: payload?.activities.length ?? 0, segmentVersion: row?.version ?? 0,
        topics: stage.topics, language: stage.language ?? 'python',
        generatedAt: row?.contentHash ? row.createdAt.toISOString() : null,
        contentHash: row?.contentHash ?? null, courseId: row?.courseId ?? null, error: row?.error ?? null,
      };
    }).sort((a, b) => a.order - b.order);
  }

  async revision(trackSlug: string, stageSlug: string, version: number) {
    const row = await this.prisma.contentPipelineRevision.findUnique({
      where: { trackSlug_stageSlug_version: { trackSlug, stageSlug, version } },
    });
    if (!row) throw new NotFoundException('revisão não encontrada');
    return { version: row.version, contentHash: row.contentHash, payload: row.payload, report: row.report, status: row.status };
  }
}
