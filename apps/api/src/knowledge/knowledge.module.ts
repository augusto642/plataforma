import { Module, forwardRef } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from '../prisma/prisma.module';
import { CacheModule } from '../cache/cache.module';
import { AiModule } from '../ai/ai.module';
import { KnowledgeService } from './knowledge.service';
import { CuratedReferencesController, CuratedReferencesService } from './curated-references.controller';
import { KnowledgeContextController } from './knowledge-context.controller';
import { KnowledgeFeedbackController } from './knowledge-feedback.controller';
import { IntegrationSecretsController } from './integration-secrets.controller';
import { IntegrationSecretsService } from './integration-secrets.service';
import { KmsService } from './kms.service';
import { ResearchService } from './research/research.service';
import { ResearchProcessor } from './research/research.processor';
import { JobsMarketProvider } from './research/jobs-market.provider';
import { AdzunaJobsProvider } from './research/adzuna-jobs.provider';
import { TavilyJobsProvider } from './research/tavily-jobs.provider';
import { TrackGenerationService } from './track-generation/track-generation.service';
import { TrackGenerationProcessor } from './track-generation/track-generation.processor';
import { PipelineStateService } from './track-generation/pipeline-state.service';
import { PipelinePublicationService } from './track-generation/pipeline-publication.service';
import { ContentValidationModule } from '../courses/content-validation.module';

@Module({
  imports: [
    PrismaModule,
    CacheModule,
    ContentValidationModule,
    BullModule.registerQueue({ name: 'research' }, { name: 'track-generation' }),
    // forwardRef nos DOIS lados (AiModule idem): AiModule importa
    // KnowledgeModule (tutora consulta a base) e o TrackGenerationService
    // precisa do LlmClient da AiModule (Sprint 22). O forwardRef quebra o
    // ciclo sem criar módulo paralelo — a diretriz "nada ao lado da Nexus"
    // vale também para módulos.
    forwardRef(() => AiModule),
  ],
  controllers: [CuratedReferencesController, KnowledgeContextController, IntegrationSecretsController, KnowledgeFeedbackController],
  providers: [
    KnowledgeService,
    CuratedReferencesService,
    IntegrationSecretsService,
    KmsService,
    ResearchService,
    ResearchProcessor,
    JobsMarketProvider,
    AdzunaJobsProvider,
    TavilyJobsProvider,
    TrackGenerationService,
    TrackGenerationProcessor,
    PipelineStateService,
    PipelinePublicationService,
  ],
  exports: [KnowledgeService, CuratedReferencesService, KmsService, ResearchService, JobsMarketProvider, TrackGenerationService],
})
export class KnowledgeModule {}
