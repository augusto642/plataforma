import { ArrayMaxSize, ArrayUnique, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, MaxLength, Min, ValidateIf } from 'class-validator';

export const COURSE_LEVELS = ['beginner', 'junior', 'mid'] as const;
export type CourseLevel = typeof COURSE_LEVELS[number];

export class SaveCatalogTrackDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @IsString()
  @MaxLength(2000)
  description!: string;

  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(50)
  @IsUUID('4', { each: true })
  courseIds!: string[];

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(50)
  @IsIn([...COURSE_LEVELS, null], { each: true })
  courseLevels?: Array<CourseLevel | null>;

  @IsBoolean()
  published!: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  version?: number;
}

export class CreateCatalogTrackDto extends SaveCatalogTrackDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  slug!: string;
}
