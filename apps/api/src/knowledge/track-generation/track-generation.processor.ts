/**
 * Worker da fila `track-generation` (DESIGN §4.5 / delta §I2.2 — H2).
 * Concorrência 1 (um segmento por vez: bound de gasto LLM, §I9.2).
 * Encadeamento: o job REUSA a fila `research` para a coleta fresca
 * (enfileira a coleta lá e aguarda o documento por polling, sem bloquear
 * o worker de research com sleep longo — o polling é curto e com timeout;
 * sem fila research injetada, coleta direta pelo mesmo ResearchService,
 * que é o código que o worker da fila research executa).
 * Falha de validação ⇒ revisão `failed`, NADA é publicado.
 * Retry: até 3 tentativas com backoff (BullMQ attempts); após isso, o
 * segmento mantém falha no PostgreSQL e no job.
 */
import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { TrackGenerationService, type SegmentJobData } from './track-generation.service';

@Processor('track-generation', { concurrency: 1 })
export class TrackGenerationProcessor extends WorkerHost {
  constructor(private readonly trackGeneration: TrackGenerationService) {
    super();
  }

  async process(job: Job<SegmentJobData>): Promise<{ ok: boolean; stageSlug: string; activities: number; marketAligned: boolean }> {
    const data = job.data;
    if (job.name !== 'generate-segment') throw new Error(`job desconhecido na fila track-generation: ${job.name}`);
    // 1. Pesquisa fresca do segmento (vagas sempre novas, §I2.3), via fila
    // research. Se a coleta falhar, o job e a revisão falham —
    // nunca gera com pesquisa velha fingida de fresca.
    const state = this.trackGeneration.state;
    if (!state) throw new Error('estado transacional do pipeline indisponível');
    if (!await state.start(data)) return { ok: true, stageSlug: data.stageSlug, activities: 0, marketAligned: false };
    try {
      this.trackGeneration.validateGenerationOptions(data);
      const [research, context] = await Promise.all([
        this.trackGeneration.collectFreshResearch(data.goal),
        this.trackGeneration.approvedContext(data.topics),
      ]);
      const { segment, report } = this.trackGeneration.buildSegmentDraft(data, research, undefined, context);
      if (data.generationMode === 'ai-complete') {
        report.aiGeneration = await this.trackGeneration.generateCompleteSegmentWithLlm(segment, {
          context, targetLevel: data.targetLevel, learningObjective: data.learningObjective,
        });
      } else if (this.trackGeneration.hasLlm()) {
        report.aiGeneration = await this.trackGeneration.redactSegmentWithLlm(segment, { context });
      }
      await this.trackGeneration.writeSegmentFiles(segment, report);
      return {
        ok: true,
        stageSlug: data.stageSlug,
        activities: (segment.activities as unknown[]).length,
        marketAligned: report.marketAligned as boolean,
      };
    } catch (error) {
      await state.fail(data, error);
      throw error;
    }
  }
}
