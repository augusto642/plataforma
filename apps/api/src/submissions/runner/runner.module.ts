import { Module } from '@nestjs/common';
import { PistonRunnerService } from './runner.service';

@Module({
  providers: [PistonRunnerService],
  exports: [PistonRunnerService],
})
export class RunnerModule {}
