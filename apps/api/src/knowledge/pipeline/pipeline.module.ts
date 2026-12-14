/**
 * Pipeline CLI do conhecimento (V3) — módulo mínimo para o contexto
 * standalone do `pipeline/main.ts`. NÃO é o AppModule: só Config + LlmClient
 * + Prisma para a reserva transacional do orçamento. Sem Redis nem rotas.
 */
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LlmClient } from '../../ai/llm-client';
import { KnowledgeSummarizeService } from '../summarize.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { PipelineBudgetService } from '../../ai/llm/pipeline-budget.service';

@Module({
  imports: [
    PrismaModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env', '../.env'],
    }),
  ],
  providers: [LlmClient, PipelineBudgetService, KnowledgeSummarizeService],
  exports: [KnowledgeSummarizeService],
})
export class KnowledgePipelineModule {}
