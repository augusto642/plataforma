import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { computeCoursePath } from '../adaptation/adaptation.rules';
import { PrismaService } from '../prisma/prisma.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';
import { calculateNextReview } from './spaced-review';
import { selectPersonalizedGuidance } from '../knowledge/track-generation/personalized-guidance';

/** Mesmo padrão de `SubmissionsService`: P2002 por duck-typing (code). */
function isPrismaP2002(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: string }).code === 'P2002'
  );
}

@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaService) {}  async create(dto: CreateActivityDto, userId?: string, userRole?: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: dto.courseId },
    });
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    if (userRole !== 'admin' && userId && course.instructorId !== userId) {
      throw new ForbiddenException('Apenas o instrutor responsável pelo curso ou administradores podem adicionar atividades');
    }

    const existing = await this.prisma.activity.findUnique({
      where: {
        courseId_slug: {
          courseId: dto.courseId,
          slug: dto.slug,
        },
      },
    });
    if (existing) {
      throw new ConflictException(
        'Activity with this slug already exists in the course',
      );
    }

    return this.prisma.activity.create({
      data: {
        courseId: dto.courseId,
        title: dto.title,
        slug: dto.slug,
        description: dto.description,
        instructions: dto.instructions,
        language: dto.language ?? 'javascript',
        initialCode: dto.initialCode,
        testCode: dto.testCode,
        hiddenTests: dto.hiddenTests,
        timeLimitMs: dto.timeLimitMs ?? 5000,
        memoryLimitMb: dto.memoryLimitMb ?? 256,
        order: dto.order ?? 0,
        conceptTags: dto.conceptTags ?? [],
        referenceSolution: dto.referenceSolution,
        giteaTemplateRepo: dto.giteaTemplateRepo,
      },
    });
  }

  async getConcepts(): Promise<string[]> {
    const activities = await this.prisma.activity.findMany({
      select: { conceptTags: true },
    });
    const concepts = new Set<string>();
    for (const activity of activities) {
      for (const tag of activity.conceptTags) {
        concepts.add(tag);
      }
    }
    return Array.from(concepts).sort();
  }

  async getLibrary() {
    return this.prisma.activity.findMany({
      where: { course: { isPublicLibrary: true } },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        language: true,
        order: true,
        conceptTags: true,
        course: { select: { id: true, title: true, slug: true } },
      },
    });
  }

  async copyToCourse(
    courseId: string,
    activityId: string,
    userId: string,
    userRole: string,
  ) {
    const targetCourse = await this.prisma.course.findUnique({
      where: { id: courseId },
    });
    if (!targetCourse) {
      throw new NotFoundException('Course not found');
    }
    if (userRole !== 'admin' && targetCourse.instructorId !== userId) {
      throw new ForbiddenException('Apenas o instrutor responsável pelo curso ou administradores podem copiar atividades para ele');
    }

    const source = await this.prisma.activity.findUnique({
      where: { id: activityId },
      include: { course: { select: { instructorId: true, isPublicLibrary: true } } },
    });
    if (!source) {
      throw new NotFoundException('Activity not found');
    }
    const isOwnActivity = source.course.instructorId === userId;
    if (userRole !== 'admin' && !isOwnActivity && !source.course.isPublicLibrary) {
      throw new ForbiddenException('Apenas atividades da biblioteca pública ou do seu próprio curso podem ser copiadas');
    }

    const lastOrder = await this.prisma.activity.aggregate({
      where: { courseId },
      _max: { order: true },
    });
    const nextOrder = (lastOrder._max.order ?? 0) + 1;

    const slugExists = await this.prisma.activity.findUnique({
      where: { courseId_slug: { courseId, slug: source.slug } },
      select: { id: true },
    });
    let slug = source.slug;
    let title = source.title;
    if (slugExists) {
      const existingSlugs = await this.prisma.activity.findMany({
        where: { courseId, slug: { startsWith: `${source.slug}-` } },
        select: { slug: true },
      });
      const taken = new Set(existingSlugs.map((a) => a.slug));
      let suffix = 2;
      while (taken.has(`${source.slug}-${suffix}`)) {
        suffix++;
      }
      slug = `${source.slug}-${suffix}`;
      title = `${source.title} (cópia)`;
    }

    return this.prisma.activity.create({
      data: {
        courseId,
        title,
        slug,
        description: source.description,
        instructions: source.instructions,
        language: source.language,
        initialCode: source.initialCode,
        testCode: source.testCode,
        hiddenTests: source.hiddenTests,
        timeLimitMs: source.timeLimitMs,
        memoryLimitMb: source.memoryLimitMb,
        order: nextOrder,
        conceptTags: source.conceptTags,
        referenceSolution: source.referenceSolution,
      },
    });
  }

  async findByCourse(
    courseId: string,
    userRole: string = 'student',
    userId?: string,
    conceptTag?: string,
  ) {
    const activities = await this.prisma.activity.findMany({
      where: {
        courseId,
        ...(conceptTag ? { conceptTags: { has: conceptTag } } : {}),
      },
      orderBy: { order: 'asc' },
      include: { course: { select: { instructorId: true } } },
    });

    // Finding MÉDIA — AppSec: hiddenTests/referenceSolution vazavam para
    // QUALQUER instructor (o strip era só `if role === 'student'`). Agora só
    // admin ou o instrutor dono do curso recebem esses campos; os demais
    // (students e instructors de outros cursos) recebem a atividade sem eles.
    const course = activities[0]?.course;
    const canSeePrivilegedFields =
      userRole === 'admin' || (userRole === 'instructor' && !!userId && course?.instructorId === userId);
    const profile = await this.profileForGuidance(userId, activities.map((activity) => activity.lessonPayload));

    return activities.map((act) => {
      const { referenceSolution, hiddenTests, course: _course, ...rest } = act;
      const personalizedGuidance = this.guidanceFor(rest.lessonPayload, profile);
      if (canSeePrivilegedFields) {
        return { ...rest, hiddenTests, referenceSolution, personalizedGuidance };
      }
      return { ...rest, personalizedGuidance };
    });
  }

  private async profileForGuidance(userId: string | undefined, lessons: unknown[]): Promise<unknown> {
    if (!userId || !lessons.some((lesson) => lesson && typeof lesson === 'object' && !Array.isArray(lesson) && 'personalizedGuidance' in lesson)) return null;
    const investigation = await this.prisma.trackInvestigation.findUnique({
      where: { userId }, select: { profileSnapshot: true },
    });
    return investigation?.profileSnapshot ?? null;
  }

  private guidanceFor(lesson: unknown, profile: unknown) {
    if (!lesson || typeof lesson !== 'object' || Array.isArray(lesson) || !('personalizedGuidance' in lesson)) return null;
    return selectPersonalizedGuidance(lesson.personalizedGuidance, profile);
  }

  async findById(id: string, userRole: string = 'student', userId?: string) {
    const activity = await this.prisma.activity.findUnique({
      where: { id },
      include: {
        course: {
          select: { id: true, title: true, slug: true, instructorId: true },
        },
      },
    });

    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    // Ver findByCourse: privileged fields só para admin ou instrutor dono.
    const canSeePrivilegedFields =
      userRole === 'admin' ||
      (userRole === 'instructor' &&
        !!userId &&
        activity.course.instructorId === userId);

    const { referenceSolution, hiddenTests, course, ...rest } = activity;
    const profile = await this.profileForGuidance(userId, [rest.lessonPayload]);
    const personalizedGuidance = this.guidanceFor(rest.lessonPayload, profile);
    const publicCourse = {
      id: course.id,
      title: course.title,
      slug: course.slug,
    };

    if (canSeePrivilegedFields) {
      return { ...rest, course: publicCourse, hiddenTests, referenceSolution, personalizedGuidance };
    }

    return { ...rest, course: publicCourse, personalizedGuidance };
  }

  async getDaily(userId: string) {
    const enrollments = await this.prisma.enrollment.findMany({
      where: { userId },
      select: { courseId: true },
    });
    const courseIds = enrollments.map((e) => e.courseId);
    if (courseIds.length === 0) {
      return { activity: null };
    }

    const activities = await this.prisma.activity.findMany({
      where: { courseId: { in: courseIds } },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        title: true,
        language: true,
        description: true,
        order: true,
        conceptTags: true,
        courseId: true,
        course: { select: { id: true, title: true, slug: true } },
      },
    });
    if (activities.length === 0) {
      return { activity: null };
    }

    const passedActivityIds = new Set(
      (
        await this.prisma.submission.findMany({
          where: {
            userId,
            status: 'passed',
            activityId: { in: activities.map((a) => a.id) },
          },
          distinct: ['activityId'],
          select: { activityId: true },
        })
      ).map((s) => s.activityId),
    );

    // Sprint 21 — o desafio diário usa a MESMA derivação de conclusão
    // do progresso (computeCoursePath): atividade de módulo concluído
    // por test-out não é oferecida como pendente.
    const effectiveCompletedIds = new Set<string>(passedActivityIds);
    const byCourse = new Map<string, typeof activities>();
    for (const activity of activities) {
      const list = byCourse.get(activity.courseId) ?? [];
      list.push(activity);
      byCourse.set(activity.courseId, list);
    }
    for (const courseActivities of byCourse.values()) {
      const path = computeCoursePath(
        courseActivities.map((a) => ({
          id: a.id,
          slug: '',
          title: a.title,
          order: a.order,
          conceptTags: a.conceptTags,
        })),
        passedActivityIds,
      );
      for (const id of path.effectiveCompletedIds) {
        effectiveCompletedIds.add(id);
      }
    }

    const now = new Date();
    const dueReviews = await this.prisma.activityReviewState.findMany({
      where: {
        userId,
        activityId: { in: activities.map((activity) => activity.id) },
        dueAt: { lte: now },
      },
      orderBy: [{ dueAt: 'asc' }, { activityId: 'asc' }],
      select: { activityId: true, dueAt: true, intervalDays: true },
    });
    const dueReview = dueReviews[0];
    const pending = activities.find((a) => !effectiveCompletedIds.has(a.id));
    const chosen =
      (dueReview && activities.find((activity) => activity.id === dueReview.activityId)) ||
      pending ||
      activities[activities.length - 1];

    return {
      activity: {
        id: chosen.id,
        title: chosen.title,
        language: chosen.language,
        description: chosen.description,
        course: chosen.course,
        review: dueReview
          ? {
              dueAt: dueReview.dueAt,
              intervalDays: dueReview.intervalDays,
            }
          : null,
      },
    };
  }

  async getReferenceSolution(id: string, userId: string, userRole: string) {
    const activity = await this.prisma.activity.findUnique({
      where: { id },
      include: {
        course: { select: { instructorId: true } },
      },
    });
    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    const isOwnerOrAdmin = userRole === 'admin' || activity.course.instructorId === userId;
    if (!isOwnerOrAdmin) {
      const passedSubmission = await this.prisma.submission.findFirst({
        where: { activityId: id, userId, status: 'passed' },
        select: { id: true },
      });
      if (!passedSubmission) {
        throw new ForbiddenException('Disponível após passar na atividade');
      }
    }

    return { referenceSolution: activity.referenceSolution };
  }

  async update(id: string, dto: UpdateActivityDto, userId?: string, userRole?: string) {
    const act = await this.prisma.activity.findUnique({
      where: { id },
      include: { course: true },
    });
    if (!act) {
      throw new NotFoundException('Activity not found');
    }
    if (userRole !== 'admin' && userId && act.course.instructorId !== userId) {
      throw new ForbiddenException('Apenas o instrutor responsável ou administradores podem modificar esta atividade');
    }
    return this.prisma.activity.update({
      where: { id },
      data: dto,
    });
  }

  async delete(id: string, userId?: string, userRole?: string) {
    const act = await this.prisma.activity.findUnique({
      where: { id },
      include: { course: true },
    });
    if (!act) {
      throw new NotFoundException('Activity not found');
    }
    if (userRole !== 'admin' && userId && act.course.instructorId !== userId) {
      throw new ForbiddenException('Apenas o instrutor responsável ou administradores podem excluir esta atividade');
    }
    await this.prisma.activity.delete({ where: { id } });
  }

  /**
   * Fase 5 premium (desenho §6.2) — sincronização da fila offline de
   * revisão do PWA. O cliente guarda respostas de revisão (flashcards/
   * quiz) em localStorage/IndexedDB sem rede e as envia ao voltar online.
   * Idempotência: `commitSha = review-sync:<clientId>` + a unique
   * (activityId, userId, commitSha) de Submission — reenvio do mesmo
   * item devolve o registro existente (`deduped: true`), sem duplicar.
   * Corrida (D2, QA Fase 5): dois envios CONCORRENTES passam ambos
   * pelo `findFirst` antes de qualquer `create`; o perdedor bate no
   * P2002 da unique e, em vez de 500, volta com o registro vencedor
   * (`deduped: true`) — o mesmo padrão de `SubmissionsService.create`.
   * Sem tabela nova (reusa Submission) e SEM XP: a sincronização nunca
   * chama a gamificação — revisar offline não minta XP nem streak, só
   * registra o resultado para o mapa de gaps e o modelo do aluno.
   * Execução de código (Piston) NÃO passa por aqui e fica sempre online.
   */
  async syncReview(
    userId: string,
    activityId: string,
    dto: { clientId: string; score: number; passed: boolean },
  ) {
    const activity = await this.prisma.activity.findUnique({
      where: { id: activityId },
      select: { id: true },
    });
    if (!activity) throw new NotFoundException('Atividade não encontrada.');
    if (!dto.clientId || typeof dto.clientId !== 'string') {
      throw new BadRequestException('clientId é obrigatório para idempotência.');
    }
    if (typeof dto.score !== 'number' || dto.score < 0 || dto.score > 100) {
      throw new BadRequestException('score deve ser um número entre 0 e 100.');
    }
    if (typeof dto.passed !== 'boolean') {
      throw new BadRequestException('passed deve ser booleano.');
    }
    const commitSha = `review-sync:${dto.clientId}`;
    const existing = await this.prisma.submission.findFirst({
      where: { activityId, userId, commitSha },
      select: { id: true },
    });
    if (existing) {
      return { synced: true, deduped: true, submissionId: existing.id };
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await tx.submission.create({
          data: {
            activityId,
            userId,
            commitSha,
            status: dto.passed ? 'passed' : 'failed',
            score: dto.score,
            maxScore: 100,
            xpAwarded: false,
          },
        });
        const previous = await tx.activityReviewState.findUnique({
          where: { userId_activityId: { userId, activityId } },
          select: { repetitions: true, intervalDays: true, lastPassed: true },
        });
        const schedule = calculateNextReview(previous, dto.passed, new Date());
        await tx.activityReviewState.upsert({
          where: { userId_activityId: { userId, activityId } },
          create: { userId, activityId, ...schedule },
          update: schedule,
        });

        return { synced: true, deduped: false, submissionId: created.id };
      });
    } catch (error: unknown) {
      if (isPrismaP2002(error)) {
        // Corrida: o outro envio venceu e criou o registro. Devolve-o
        // como dedupado — nunca 500, nunca duplicata.
        const winner = await this.prisma.submission.findFirst({
          where: { activityId, userId, commitSha },
          select: { id: true },
        });
        if (winner) {
          return { synced: true, deduped: true, submissionId: winner.id };
        }
      }
      throw error;
    }
  }
}
