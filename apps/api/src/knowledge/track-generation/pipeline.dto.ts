import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsBoolean, IsEnum, IsIn, IsInt, IsObject, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { Language } from '@prisma/client';

export class GeneratePipelineSegmentDto {
  @IsString() @Matches(/\S/) @MaxLength(200)
  title!: string;

  @IsArray() @ArrayNotEmpty() @ArrayMaxSize(20) @IsString({ each: true }) @MaxLength(100, { each: true }) @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { each: true })
  topics!: string[];

  @IsInt() @Min(1) @Max(1000)
  stageOrder!: number;

  @IsOptional() @IsEnum(Language)
  language?: Language;

  @IsOptional() @IsInt() @Min(1) @Max(10000)
  segmentVersion?: number;

  @IsOptional() @IsIn(['template', 'ai-complete'])
  generationMode?: 'template' | 'ai-complete';

  @IsOptional() @IsBoolean()
  includeProject?: boolean;

  @IsOptional() @IsIn(['beginner', 'junior', 'mid'])
  targetLevel?: 'beginner' | 'junior' | 'mid';

  @IsOptional() @IsString() @Matches(/\S/) @MaxLength(500)
  learningObjective?: string;
}

export class ApprovePipelineRevisionDto {
  @IsInt() @Min(1) @Max(10000)
  version!: number;

  @IsString() @Matches(/^[a-f0-9]{64}$/)
  contentHash!: string;
}

export class ImportPipelineRevisionDto {
  @IsObject()
  payload!: Record<string, unknown>;
}
