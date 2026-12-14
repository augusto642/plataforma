import { Controller, Get, Header, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { CertificateService } from './certificate.service';
import { AdminListQueryDto } from '../common/dto/admin-list-query.dto';

/**
 * Fase 1 premium (desenho §2.5) — rotas do certificado verificável.
 * A rota legada `GET /courses/certificates/verify/:code` continua
 * existindo (CoursesController); esta é a rota canônica nova.
 * Verificação pública sem JWT: código desconhecido ou revogado = 404,
 * sem vazar o motivo.
 */
@Controller('certificates')
export class CertificatesController {
  constructor(private readonly certificates: CertificateService) {}

  @Public()
  @Get('verify/:code')
  verify(@Param('code') code: string) {
    return this.certificates.verifyByCode(code);
  }

  @Public()
  @Get('status/:code')
  @Header('Cache-Control', 'no-store')
  status(@Param('code') code: string) {
    return this.certificates.status(code);
  }

  @Get('me')
  listMine(@CurrentUser() user: JwtPayload) {
    return this.certificates.listMine(user.sub);
  }

  @Get('admin')
  @Roles(Role.admin)
  @Header('Cache-Control', 'no-store')
  listAdmin(@Query() query: AdminListQueryDto) {
    return this.certificates.listAdmin(query);
  }

  @Post('courses/:courseId/issue')
  issueModule(
    @CurrentUser() user: JwtPayload,
    @Param('courseId') courseId: string,
  ) {
    return this.certificates.issueModuleCertificate(user.sub, courseId);
  }

  @Post('admin/:id/revoke')
  @Roles(Role.admin)
  revoke(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: JwtPayload) {
    return this.certificates.revoke(id, user.sub);
  }
}
