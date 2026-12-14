import { Body, Controller, Delete, Get, Header, Param, Put, UseGuards } from '@nestjs/common';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { Role } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { IntegrationSecretsService } from './integration-secrets.service';

class SaveIntegrationSecretDto {
  @IsString()
  @MinLength(1)
  @MaxLength(16384)
  value!: string;
}

@Controller('admin/knowledge/integration-secrets')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.admin)
export class IntegrationSecretsController {
  constructor(private readonly secrets: IntegrationSecretsService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  list() {
    return this.secrets.list();
  }

  @Put(':name')
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async save(@Param('name') name: string, @Body() dto: SaveIntegrationSecretDto, @CurrentUser() user: JwtPayload) {
    await this.secrets.save(name, dto.value, user.sub);
    return { saved: true };
  }

  @Delete(':name')
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async remove(@Param('name') name: string, @CurrentUser() user: JwtPayload) {
    return { removed: await this.secrets.remove(name, user.sub) };
  }
}
