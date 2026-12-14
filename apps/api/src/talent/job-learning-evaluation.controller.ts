import { Body, Controller, Get, Header, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { IsBoolean, IsString, IsUUID, MaxLength } from 'class-validator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { JobLearningEvaluationService } from './job-learning-evaluation.service';

class JobLearningFeedbackDto {
  @IsString()
  @MaxLength(1000)
  skill!: string;

  @IsUUID()
  activityId!: string;

  @IsBoolean()
  helpful!: boolean;
}

@Controller('talent/job-learning')
@UseGuards(JwtAuthGuard)
export class JobLearningEvaluationController {
  constructor(private readonly evaluation: JobLearningEvaluationService) {}

  @Post(':jobId/feedback')
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  submit(@CurrentUser() user: JwtPayload, @Param('jobId', ParseUUIDPipe) jobId: string, @Body() dto: JobLearningFeedbackDto) {
    return this.evaluation.submit(user.sub, jobId, dto.skill, dto.activityId, dto.helpful);
  }

  @Get('feedback/summary')
  @UseGuards(RolesGuard)
  @Roles(Role.admin)
  @Header('Cache-Control', 'no-store')
  feedbackSummary() {
    return this.evaluation.feedbackSummary();
  }

  @Get('coverage')
  @UseGuards(RolesGuard)
  @Roles(Role.admin)
  @Header('Cache-Control', 'no-store')
  coverage() {
    return this.evaluation.coverage();
  }
}
