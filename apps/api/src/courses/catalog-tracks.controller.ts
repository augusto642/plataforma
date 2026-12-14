import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Post, Put, UnauthorizedException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthService } from '../auth/auth.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { ErrorCodes, withErrorCode } from '../common/errors/error-codes';
import { CreateCatalogTrackDto, SaveCatalogTrackDto } from './catalog-tracks.dto';
import { CatalogTracksService } from './catalog-tracks.service';

@Controller('catalog-tracks')
export class CatalogTracksController {
  constructor(private readonly tracks: CatalogTracksService, private readonly auth: AuthService) {}

  @Public()
  @Get()
  async list(@Headers('x-age-eligibility-token') token?: string) {
    if (!await this.auth.verifyGuestAgeEligibilityToken(token)) {
      throw new UnauthorizedException(withErrorCode('Confirme que você tem 18 anos ou mais para acessar o catálogo.', ErrorCodes.AUTH_ADULT_ELIGIBILITY_REQUIRED));
    }
    return this.tracks.list(true);
  }

  @Get('admin')
  @Roles(Role.admin)
  listAdmin() {
    return this.tracks.list(false);
  }

  @Post('admin')
  @Roles(Role.admin)
  create(@Body() dto: CreateCatalogTrackDto, @CurrentUser() user: JwtPayload) {
    return this.tracks.create(dto, user.sub);
  }

  @Put('admin/:id')
  @Roles(Role.admin)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SaveCatalogTrackDto, @CurrentUser() user: JwtPayload) {
    return this.tracks.update(id, dto, user.sub);
  }
}
