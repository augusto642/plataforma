import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { RunnerModule } from '../submissions/runner/runner.module';
import { ContentValidationService } from './content-validation.service';

@Module({
  imports: [PrismaModule, RunnerModule],
  providers: [ContentValidationService],
  exports: [ContentValidationService],
})
export class ContentValidationModule {}
