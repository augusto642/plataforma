import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { CacheModule } from '../cache/cache.module';
import { ActivityAccessModule } from '../activities/activity-access.module';
import { GamificationModule } from '../gamification/gamification.module';
import { EvaluatorService } from './evaluator/evaluator.service';
import { RunnerModule } from './runner/runner.module';
import { SubmissionEventsService } from './submission-events.service';
import { SubmissionProcessor } from './submission.processor';
import { SubmissionsController } from './submissions.controller';
import { SubmissionsService } from './submissions.service';

@Module({
  imports: [
    RunnerModule,
    ActivityAccessModule,
    BullModule.registerQueue({
      name: 'submissions',
      defaultJobOptions: {
        removeOnComplete: { count: 100, age: 24 * 3600 },
        removeOnFail: { age: 24 * 3600 },
      },
    }),
    GamificationModule,
    CacheModule,
  ],
  controllers: [SubmissionsController],
  providers: [
    SubmissionsService,
    EvaluatorService,
    SubmissionProcessor,
    SubmissionEventsService,
  ],
  exports: [SubmissionsService, EvaluatorService, RunnerModule, SubmissionEventsService],
})
export class SubmissionsModule {}
