import { IsEmail, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

/** Fase 4 premium (desenho §5.2) — DTOs do enabler B2B (sem venda, sem SLA). */

export class CreateOrganizationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  name!: string;

  @IsInt()
  @Min(0)
  @Max(100000)
  seats!: number;

  @IsOptional()
  @IsUUID()
  companyId?: string;
}

export class UpdateOrganizationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  name!: string;

  @IsInt()
  @Min(0)
  @Max(100000)
  seats!: number;
}

export class AddOrgMemberDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsIn(['admin', 'member'])
  role?: 'admin' | 'member';
}
