import { ConflictException, Injectable } from '@nestjs/common';
import { Activity, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PistonRunnerService } from '../submissions/runner/runner.service';
import { contentHash, parsePipelineSnapshot } from '../knowledge/track-generation/pipeline-content';
import { readInteractiveLesson } from '@plataforma/contracts';

type ValidatableActivity = Pick<Activity, 'slug' | 'language' | 'initialCode' | 'testCode' | 'hiddenTests' | 'referenceSolution' | 'timeLimitMs' | 'memoryLimitMb'> & { lessonPayload: unknown; negativeSolutions?: string[] };

export const validatedActivitySelection = {
  slug: true, language: true, initialCode: true, testCode: true, hiddenTests: true,
  referenceSolution: true, timeLimitMs: true, memoryLimitMb: true, lessonPayload: true,
} satisfies Prisma.ActivitySelect;

@Injectable()
export class ContentValidationService {
  constructor(private readonly prisma: PrismaService, private readonly runner: PistonRunnerService) {}

  async validateActivities(activities: ValidatableActivity[]) {
    const report: Array<{ slug: string; publicTests: number; hiddenTests: number; durationMs: number; negativeSolutionsChecked?: number }> = [];
    for (const activity of activities) {
      const payload = activity.lessonPayload;
      if (payload && typeof payload === 'object' && 'activityKind' in payload && payload.activityKind === 'theory') {
        if ('interactiveLesson' in payload) {
          const lesson = readInteractiveLesson(payload.interactiveLesson);
          if (!lesson) throw new ConflictException(`atividade ${activity.slug}: aula interativa inválida`);
          const result = await this.runner.executePractice(activity.language, lesson.example.code, {
            stdin: lesson.example.stdin, timeLimitMs: activity.timeLimitMs, memoryLimitMb: activity.memoryLimitMb,
          });
          if (result.status !== 'passed') throw new ConflictException(`atividade ${activity.slug}: exemplo não executou no Piston (${result.kind ?? result.status})`);
          const normalize = (text: string) => text.replace(/\r\n/g, '\n').replace(/\n+$/, '');
          if (normalize(result.stdout) !== normalize(lesson.example.expectedOutput)) {
            throw new ConflictException(`atividade ${activity.slug}: saída do exemplo diverge da saída esperada`);
          }
        }
        continue;
      }
      if (payload && typeof payload === 'object' && 'testQualityControls' in payload &&
          payload.testQualityControls === 'required' && !activity.negativeSolutions) {
        throw new ConflictException(`atividade ${activity.slug}: controles de qualidade obrigatórios ausentes`);
      }
      if (!activity.referenceSolution?.trim() || !activity.testCode?.trim() || /PENDENTE-AUTORIA-ADMIN/.test(activity.testCode)) {
        throw new ConflictException(`atividade ${activity.slug}: testes públicos e solução de referência autorais obrigatórios`);
      }
      const options = {
        language: activity.language, code: activity.referenceSolution, testScript: activity.testCode,
        hiddenTests: activity.hiddenTests ?? undefined, timeLimitMs: activity.timeLimitMs, memoryLimitMb: activity.memoryLimitMb,
      };
      const reference = await this.runner.executeInSandbox(options);
      if (reference.status !== 'passed' || reference.maxScore <= 0 || !reference.testCases.length || reference.testCases.some((test) => !test.passed)) {
        throw new ConflictException(`atividade ${activity.slug}: referência reprovada no Piston (${reference.kind ?? reference.status})`);
      }
      const publicTests = reference.testCases.filter((test) => !test.isHidden).length;
      const hiddenTests = reference.testCases.filter((test) => test.isHidden).length;
      if (!publicTests || (activity.hiddenTests?.trim() && !hiddenTests)) {
        throw new ConflictException(`atividade ${activity.slug}: nenhum teste público/oculto executável correspondente`);
      }
      const negative = await this.runner.executeInSandbox({ ...options, code: activity.initialCode });
      if (negative.kind === 'sandbox_unavailable' || negative.kind === 'unsupported' || negative.kind === 'timeout' || negative.kind === 'signal' || negative.status === 'error') {
        throw new ConflictException(`atividade ${activity.slug}: controle negativo inconclusivo (${negative.kind ?? negative.status})`);
      }
      if (negative.status === 'passed' || !negative.testCases.some((test) => !test.passed)) {
        throw new ConflictException(`atividade ${activity.slug}: os testes também aprovam o código inicial; revise os casos`);
      }
      let durationMs = reference.durationMs + negative.durationMs;
      if (activity.negativeSolutions) {
        const mutants = activity.negativeSolutions;
        if (mutants.length < 2 || mutants.length > 3 || new Set(mutants.map((code) => code.trim())).size !== mutants.length ||
            mutants.some((code) => !code.trim() || code.trim() === activity.referenceSolution?.trim() || code.trim() === activity.initialCode?.trim())) {
          throw new ConflictException(`atividade ${activity.slug}: controles de qualidade inválidos ou duplicados`);
        }
        for (const code of mutants) {
          const result = await this.runner.executeInSandbox({ ...options, code });
          durationMs += result.durationMs;
          if (result.status === 'error' || ['sandbox_unavailable', 'unsupported', 'timeout', 'signal', 'compile_error', 'output_limit'].includes(result.kind ?? '') ||
              result.testCases.some((test) => ['sandbox_unavailable', 'unsupported', 'timeout', 'signal', 'compile_error', 'output_limit'].includes(test.kind ?? '')) ||
              !result.testCases.some((test) => test.passed)) {
            throw new ConflictException(`atividade ${activity.slug}: controle de qualidade inconclusivo; revise a solução incorreta`);
          }
          if (result.status === 'passed' || !result.testCases.some((test) => !test.passed)) {
            throw new ConflictException(`atividade ${activity.slug}: testes aprovam uma solução incorreta`);
          }
        }
      }
      report.push({ slug: activity.slug, publicTests, hiddenTests, durationMs,
        ...(activity.negativeSolutions ? { negativeSolutionsChecked: activity.negativeSolutions.length } : {}) });
    }
    if (!report.length) throw new ConflictException('publicação exige pelo menos um exercício validado no Piston');
    return { engine: 'piston', validatedAt: new Date().toISOString(), activities: report };
  }

  private courses(client: Pick<PrismaService, 'course'>, ids: string[]) {
    return client.course.findMany({
      where: { id: { in: ids } }, orderBy: { id: 'asc' },
      select: { id: true, activities: { orderBy: { id: 'asc' }, select: validatedActivitySelection },
        pipelineRevision: { select: { payload: true, contentHash: true } } },
    });
  }

  async validateCourses(ids: string[]) {
    const courses = await this.courses(this.prisma, ids);
    if (courses.length !== ids.length) throw new ConflictException('curso não encontrado');
    for (const course of courses) {
      const revision = course.pipelineRevision;
      if (!revision) {
        await this.validateActivities(course.activities);
        continue;
      }
      const snapshot = parsePipelineSnapshot(revision.payload);
      if (!revision.contentHash || contentHash(snapshot) !== revision.contentHash) throw new ConflictException('revisão de conteúdo inconsistente');
      const controls = new Map(snapshot.activities.filter((item) => item.negativeSolutions).map((item) => [item.slug, item.negativeSolutions]));
      if ([...controls.keys()].some((slug) => !course.activities.some((activity) => activity.slug === slug))) {
        throw new ConflictException('atividade com controles de qualidade foi removida ou renomeada');
      }
      await this.validateActivities(course.activities.map((activity) => ({ ...activity, negativeSolutions: controls.get(activity.slug) })));
    }
    return contentHash(courses);
  }

  async assertUnchanged(tx: Prisma.TransactionClient, ids: string[], expected: string) {
    for (const id of [...ids].sort()) await tx.$queryRaw`SELECT "id" FROM "courses" WHERE "id" = ${id}::uuid FOR UPDATE`;
    if (contentHash(await this.courses(tx, ids)) !== expected) throw new ConflictException('conteúdo alterado durante a validação: execute a publicação novamente');
  }
}
