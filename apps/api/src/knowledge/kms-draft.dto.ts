import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUrl, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export const KMS_RELATION_TYPES = ['prerequisite', 'explains', 'example', 'misconception', 'assessment', 'related'] as const;
export type KmsRelationType = typeof KMS_RELATION_TYPES[number];

export class KmsRelationDto {
  @IsString() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) @MaxLength(100)
  slug!: string;

  @IsIn(KMS_RELATION_TYPES)
  type!: KmsRelationType;
}

export class KmsProvenanceDto {
  @IsOptional() @IsString() @Matches(/\S/) @MaxLength(500)
  sourceReference?: string;

  @IsOptional() @IsUrl({ protocols: ['http', 'https'], require_protocol: true }) @MaxLength(2000)
  sourceUrl?: string;

  @IsOptional() @IsString() @Matches(/\S/) @MaxLength(200)
  author?: string;

  @IsOptional() @IsString() @Matches(/\S/) @MaxLength(200)
  license?: string;
}

function IsUniqueRelationSlug() {
  return ArrayUnique((relation: KmsRelationDto) => relation.slug);
}

export class CreateKmsEntryDto {
  @IsString() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) @MaxLength(100)
  slug!: string;

  @IsString() @IsNotEmpty() @Matches(/\S/) @MaxLength(200)
  title!: string;

  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(20) @ArrayUnique() @IsString({ each: true })
  @Matches(/^[a-z0-9][a-z0-9_-]{0,63}$/, { each: true })
  topicIds!: string[];

  @IsString() @Matches(/\S/) @MaxLength(1200)
  summary!: string;

  @IsString() @Matches(/\S/) @MaxLength(100000)
  contentMarkdown!: string;

  @IsArray() @ArrayMaxSize(100) @ArrayUnique() @IsString({ each: true }) @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { each: true }) @MaxLength(100, { each: true })
  linkedSlugs!: string[];

  @IsOptional() @IsArray() @ArrayMaxSize(100) @IsUniqueRelationSlug() @ValidateNested({ each: true }) @Type(() => KmsRelationDto)
  relations?: KmsRelationDto[];

  @IsOptional() @ValidateNested() @Type(() => KmsProvenanceDto)
  provenance?: KmsProvenanceDto;
}

export class CreateKmsDraftDto {
  @IsInt() @Min(1) @Max(1000000)
  expectedCurrentVersion!: number;

  @IsInt() @Min(1) @Max(1000000)
  expectedLatestVersion!: number;

  @IsString() @Matches(/\S/) @MaxLength(1200)
  summary!: string;

  @IsString() @Matches(/\S/) @MaxLength(100000)
  contentMarkdown!: string;

  @IsArray() @ArrayMaxSize(100) @ArrayUnique() @IsString({ each: true }) @Matches(/\S/, { each: true }) @MaxLength(200, { each: true })
  linkedSlugs!: string[];

  @IsOptional() @IsArray() @ArrayMaxSize(100) @IsUniqueRelationSlug() @ValidateNested({ each: true }) @Type(() => KmsRelationDto)
  relations?: KmsRelationDto[];

  @IsOptional() @ValidateNested() @Type(() => KmsProvenanceDto)
  provenance?: KmsProvenanceDto;
}

export class PublishKmsDraftDto {
  @IsString() @Matches(/^[a-f0-9]{64}$/)
  reviewHash!: string;
}

export class ResolveKmsReviewItemDto {
  @IsIn(['enrich', 'create', 'supersede', 'dismiss'])
  action!: 'enrich' | 'create' | 'supersede' | 'dismiss';

  @IsOptional() @IsString() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) @MaxLength(100)
  targetEntrySlug?: string;

  @IsString() @Matches(/\S/) @MaxLength(1000)
  reason!: string;
}

export class RejectKmsDraftDto {
  @IsString() @Matches(/\S/) @MaxLength(1000)
  reason!: string;
}
