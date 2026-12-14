import { Module } from '@nestjs/common';
import { ActivitiesModule } from '../activities/activities.module';
import { ActivityAccessModule } from '../activities/activity-access.module';
import { AuthModule } from '../auth/auth.module';
import { CacheModule } from '../cache/cache.module';
import { GiteaModule } from '../gitea/gitea.module';
import { CertificatesController } from './certificates.controller';
import { CertificateService } from './certificate.service';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { CatalogTracksController } from './catalog-tracks.controller';
import { CatalogTracksService } from './catalog-tracks.service';
import { ContentValidationModule } from './content-validation.module';

@Module({
  imports: [ActivitiesModule, ActivityAccessModule, AuthModule, GiteaModule, CacheModule, ContentValidationModule],
  controllers: [CoursesController, CertificatesController, CatalogTracksController],
  providers: [CoursesService, CertificateService, CatalogTracksService],
  exports: [CoursesService, CertificateService],
})
export class CoursesModule {}
