import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { COURSE_LEVELS, CreateCatalogTrackDto, SaveCatalogTrackDto } from './catalog-tracks.dto';
import { ContentValidationService } from './content-validation.service';

const courseSelection = {
  orderBy: { position: 'asc' as const },
  select: { level: true, course: { select: { id: true, slug: true, title: true, description: true, isPublicLibrary: true, _count: { select: { activities: true } } } } },
};

@Injectable()
export class CatalogTracksService {
  constructor(private readonly prisma: PrismaService, private readonly validation: ContentValidationService) {}

  async list(publishedOnly: boolean) {
    const tracks = await this.prisma.catalogTrack.findMany({
      where: publishedOnly ? { published: true, courses: { every: { course: { isPublicLibrary: false } } } } : {},
      include: { courses: courseSelection },
      orderBy: { createdAt: 'asc' },
    });
    return tracks.map((track) => ({
      id: track.id,
      slug: track.slug,
      title: track.title,
      description: track.description,
      ...(publishedOnly ? {} : { published: track.published, version: track.version }),
      courses: track.courses.map(({ course, level }) => ({
        id: course.id, slug: course.slug, title: course.title,
        description: course.description, activityCount: course._count.activities, level,
      })),
    }));
  }

  async create(dto: CreateCatalogTrackDto, adminId: string) {
    if (dto.published || dto.version !== undefined) throw new BadRequestException('Crie a trilha como rascunho antes de publicar.');
    this.validate(dto);
    const levels = dto.courseLevels ?? dto.courseIds.map(() => null);
    this.validateLevels(dto.courseIds, levels);
    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.validateCourses(tx, dto.courseIds);
        const track = await tx.catalogTrack.create({
          data: {
            slug: dto.slug,
            title: dto.title.trim(),
            description: dto.description.trim(),
            courses: { create: dto.courseIds.map((courseId, position) => ({ courseId, position, level: levels[position] })) },
          },
        });
        await tx.adminAuditEvent.create({ data: {
          adminId, action: 'catalog-track.created', targetType: 'catalog-track',
          targetId: track.id, newValue: 'draft',
        } });
        return track;
      });
    } catch (error) {
      if (this.isUniqueViolation(error)) throw new ConflictException('Já existe uma trilha com este slug.');
      throw error;
    }
  }

  async update(id: string, dto: SaveCatalogTrackDto, adminId: string) {
    this.validate(dto);
    if (dto.version === undefined) throw new BadRequestException('Informe a versão da trilha.');
    const validatedHash = dto.published ? await this.validation.validateCourses(dto.courseIds) : null;
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.catalogTrack.findUnique({ where: { id } });
      if (!current) throw new NotFoundException('Trilha não encontrada.');
      const existing = dto.courseLevels === undefined
        ? await tx.catalogTrackCourse.findMany({ where: { trackId: id }, select: { courseId: true, level: true } })
        : [];
      const previousLevels = new Map(existing.map(({ courseId, level }) => [courseId, level]));
      const levels = dto.courseLevels ?? dto.courseIds.map((courseId) => previousLevels.get(courseId) ?? null);
      this.validateLevels(dto.courseIds, levels);
      await this.validateCourses(tx, dto.courseIds);
      if (validatedHash) await this.validation.assertUnchanged(tx, dto.courseIds, validatedHash);
      const changed = await tx.catalogTrack.updateMany({
        where: { id, version: dto.version },
        data: { title: dto.title.trim(), description: dto.description.trim(), published: dto.published, version: { increment: 1 } },
      });
      if (!changed.count) throw new ConflictException('A trilha foi alterada. Atualize a página antes de salvar.');
      await tx.catalogTrackCourse.deleteMany({ where: { trackId: id } });
      if (dto.courseIds.length) {
        await tx.catalogTrackCourse.createMany({
          data: dto.courseIds.map((courseId, position) => ({ trackId: id, courseId, position, level: levels[position] })),
        });
      }
      await tx.adminAuditEvent.create({ data: {
        adminId, action: 'catalog-track.updated', targetType: 'catalog-track', targetId: id,
        previousValue: current.published ? 'published' : 'draft',
        newValue: dto.published ? 'published' : 'draft',
        changedFields: ['title', 'description', 'courses', 'levels', 'published'],
      } });
      return tx.catalogTrack.findUniqueOrThrow({ where: { id } });
    });
  }

  private validate(dto: SaveCatalogTrackDto) {
    if (!dto.title.trim()) throw new BadRequestException('Informe o título da trilha.');
    if (dto.published && dto.courseIds.length < 2) throw new BadRequestException('Uma trilha publicada precisa de pelo menos dois cursos.');
  }

  private validateLevels(ids: string[], levels: Array<string | null>) {
    if (ids.length !== levels.length) throw new BadRequestException('Informe um nível para cada curso.');
    let last = -1;
    for (const level of levels) {
      if (level === null) continue;
      const index = COURSE_LEVELS.findIndex((value) => value === level);
      if (index < 0 || index < last) throw new BadRequestException('Os níveis devem seguir a ordem iniciante, júnior e pleno.');
      last = index;
    }
  }

  private async validateCourses(tx: Pick<PrismaService, 'course'>, ids: string[]) {
    const count = await tx.course.count({ where: { id: { in: ids }, isPublicLibrary: false } });
    if (count !== ids.length) throw new BadRequestException('Selecione apenas cursos disponíveis no catálogo.');
  }

  private isUniqueViolation(error: unknown) {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
  }
}
