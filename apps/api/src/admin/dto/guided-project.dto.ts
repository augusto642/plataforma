import { Language } from '@prisma/client';
import { ArrayMaxSize, ArrayMinSize, Equals, IsArray, IsBoolean, IsEnum, IsIn, IsString, Matches, MaxLength } from 'class-validator';

export class SearchRepositoriesDto {
  @IsString() @Matches(/\S/) @MaxLength(120)
  query!: string;
}

export class CreateGuidedProjectDto {
  @IsString() @Matches(/\S/) @MaxLength(200)
  title!: string;

  @IsString() @Matches(/\S/) @MaxLength(4000)
  objective!: string;

  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10) @IsString({ each: true }) @Matches(/\S/, { each: true }) @MaxLength(1000, { each: true })
  steps!: string[];

  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10) @IsString({ each: true }) @Matches(/\S/, { each: true }) @MaxLength(1000, { each: true })
  criteria!: string[];

  @IsIn(['beginner', 'junior', 'mid'])
  level!: 'beginner' | 'junior' | 'mid';

  @IsString() @Matches(/\S/) @MaxLength(1000)
  levelReason!: string;

  @IsEnum(Language)
  language!: Language;

  @IsString() @MaxLength(100000)
  initialCode!: string;

  @IsString() @Matches(/\S/) @MaxLength(100000)
  testCode!: string;

  @IsString() @MaxLength(100000)
  hiddenTests!: string;

  @IsString() @Matches(/\S/) @MaxLength(100000)
  referenceSolution!: string;

  @IsBoolean() @Equals(true)
  originalContentConfirmed!: boolean;
}
