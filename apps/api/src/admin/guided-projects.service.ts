import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ResearchService } from '../knowledge/research/research.service';
import { TrackGenerationService } from '../knowledge/track-generation/track-generation.service';
import { CreateGuidedProjectDto } from './dto/guided-project.dto';

@Injectable()
export class GuidedProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly research: ResearchService,
    private readonly tracks: TrackGenerationService,
  ) {}

  async create(candidateId: string, dto: CreateGuidedProjectDto, adminId: string) {
    const candidate = await this.prisma.knowledgeCurationCandidate.findUnique({
      where: { id: candidateId }, include: { reference: true },
    });
    if (!candidate) throw new NotFoundException('Referência de curadoria não encontrada.');
    const reference = candidate.reference;
    if (candidate.status !== 'published' || !candidate.publishedAt || !candidate.publishedBy ||
        reference.kind !== 'repository' || reference.status !== 'approved' || !reference.reviewedAt ||
        !reference.reviewedBy || !reference.license?.trim() || !candidate.topics.length) {
      throw new ConflictException('Publique primeiro a referência de repositório, com licença e conceitos revisados.');
    }
    if (!dto.originalContentConfirmed) throw new BadRequestException('Confirme a autoria original do projeto.');
    const inspection = await this.research.inspectReference({
      candidateId, kind: reference.kind, title: reference.title, url: reference.url,
      author: reference.author, license: reference.license,
    }, { contentProcessingAuthorized: false });
    if (inspection.sourceAnalysis?.type !== 'repository') throw new ConflictException('Análise de repositório indisponível.');
    const repo = inspection.sourceAnalysis.data;
    if (repo.archived || !repo.license || repo.license === 'NOASSERTION') {
      throw new ConflictException('O repositório está arquivado ou não informa licença identificável; revise a fonte.');
    }
    const trackSlug = `guided-${candidateId}`;
    const latest = await this.prisma.contentPipelineRevision.findFirst({
      where: { trackSlug, stageSlug: 'projeto' }, orderBy: { version: 'desc' }, select: { version: true },
    });
    const version = (latest?.version ?? 0) + 1;
    const description = `${dto.objective.trim()}\n\nEtapas:\n${dto.steps.map((step, index) => `${index + 1}. ${step.trim()}`).join('\n')}` +
      `\n\nCritérios de conclusão:\n${dto.criteria.map((criterion, index) => `${index + 1}. ${criterion.trim()}`).join('\n')}`;
    const snapshot = {
      trackSlug, stageSlug: 'projeto', title: dto.title.trim(), order: 1, segmentVersion: version,
      activities: [{
        slug: 'projeto', title: dto.title.trim(), description, instructions: '', language: dto.language,
        initialCode: dto.initialCode, testCode: dto.testCode, hiddenTests: dto.hiddenTests,
        referenceSolution: dto.referenceSolution, conceptTags: candidate.topics, order: 1,
        timeLimitMs: 5000, memoryLimitMb: 256,
        lessonPayload: {
          activityKind: 'project', guidedProject: {
            candidateId, commit: repo.commit, license: repo.license, targetLevel: dto.level,
            levelReason: dto.levelReason.trim(), referenceUrl: reference.url, declaredLicense: reference.license,
            researchId: inspection.id,
          },
        },
      }],
    };
    const saved = await this.tracks.importGuidedProject(trackSlug, 'projeto', snapshot, {
      source: 'guided-repository', candidateId, researchId: inspection.id, inspectedAt: inspection.collectedAt,
      commit: repo.commit, license: repo.license, referenceUrl: reference.url,
      declaredLicense: reference.license, originalContentConfirmed: true,
    }, adminId);
    return { ...saved, trackSlug, stageSlug: 'projeto', researchId: inspection.id };
  }
}
