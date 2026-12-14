import { PrismaService } from '../prisma/prisma.service';
import { JobLearningService } from './job-learning.service';
import { JobLearningEvaluationService } from './job-learning-evaluation.service';

const integration = process.env.JOB_LEARNING_DB_INTEGRATION === '1' ? describe : describe.skip;

integration('práticas por vaga no PostgreSQL descartável', () => {
  let prisma: PrismaService;
  const user = '00000000-0000-0000-0000-000000000001';
  const other = '00000000-0000-0000-0000-000000000002';
  const job = '10000000-0000-0000-0000-000000000001';

  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL!);
    if (!['localhost', '127.0.0.1'].includes(url.hostname) || url.pathname !== '/job_learning_disposable_test') {
      throw new Error('Teste exige banco local descartável job_learning_disposable_test.');
    }
    prisma = new PrismaService();
    await prisma.$connect();
    await prisma.$executeRaw`CREATE TYPE "JobSource" AS ENUM ('aggregated', 'partner')`;
    await prisma.$executeRaw`CREATE TYPE "SubmissionStatus" AS ENUM ('pending', 'queued', 'running', 'passed', 'failed', 'error')`;
    await prisma.$executeRaw`CREATE TABLE companies (id uuid PRIMARY KEY, name text NOT NULL)`;
    await prisma.$executeRaw`CREATE TABLE job_postings (id uuid PRIMARY KEY, title text NOT NULL, skills text[] NOT NULL, level text NOT NULL, source "JobSource" NOT NULL, external_url text, posted_at timestamp NOT NULL, expires_at timestamp NOT NULL, company_id uuid)`;
    await prisma.$executeRaw`CREATE TABLE courses (id uuid PRIMARY KEY, title text NOT NULL, is_public_library boolean NOT NULL)`;
    await prisma.$executeRaw`CREATE TABLE catalog_tracks (id uuid PRIMARY KEY, published boolean NOT NULL)`;
    await prisma.$executeRaw`CREATE TABLE catalog_track_courses (track_id uuid NOT NULL, course_id uuid NOT NULL, level text)`;
    await prisma.$executeRaw`CREATE TABLE enrollments (id uuid PRIMARY KEY, user_id uuid NOT NULL, course_id uuid NOT NULL)`;
    await prisma.$executeRaw`CREATE TABLE activities (id uuid PRIMARY KEY, course_id uuid NOT NULL, title text NOT NULL, is_capstone boolean NOT NULL, concept_tags text[] NOT NULL, "order" int NOT NULL)`;
    await prisma.$executeRaw`CREATE TABLE submissions (id uuid PRIMARY KEY, activity_id uuid NOT NULL, user_id uuid NOT NULL, status "SubmissionStatus" NOT NULL, is_battle_run boolean NOT NULL, created_at timestamp NOT NULL)`;
    await prisma.$executeRaw`CREATE TABLE job_learning_feedback (id uuid PRIMARY KEY, job_id uuid NOT NULL, activity_id uuid NOT NULL, skill text NOT NULL, helpful boolean NOT NULL, created_at timestamp NOT NULL DEFAULT now())`;
    await prisma.$executeRaw`INSERT INTO job_postings VALUES (${job}::uuid, 'Dev', ARRAY['Node.js','Git','SQL'], 'junior', 'aggregated', NULL, now(), now() + interval '1 day', NULL)`;
    await prisma.$executeRaw`INSERT INTO courses VALUES
      ('20000000-0000-0000-0000-000000000001', 'Biblioteca', true),
      ('20000000-0000-0000-0000-000000000002', 'Curso', false),
      ('20000000-0000-0000-0000-000000000003', 'Privado', false)`;
    await prisma.$executeRaw`INSERT INTO catalog_tracks VALUES ('40000000-0000-0000-0000-000000000001', true), ('40000000-0000-0000-0000-000000000002', false)`;
    await prisma.$executeRaw`INSERT INTO catalog_track_courses VALUES
      ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'junior'),
      ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'mid')`;
    await prisma.$executeRaw`INSERT INTO enrollments VALUES (gen_random_uuid(), ${user}::uuid, '20000000-0000-0000-0000-000000000002')`;
    await prisma.$executeRaw`INSERT INTO activities VALUES
      ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Node', false, ARRAY['nodejs'], 1),
      ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'Projeto Git', true, ARRAY['git'], 2),
      ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000003', 'Privada', false, ARRAY['sql'], 3),
      ('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', 'SQL público', false, ARRAY['sql'], 4)`;
    await prisma.$executeRaw`INSERT INTO submissions VALUES
      (gen_random_uuid(), '30000000-0000-0000-0000-000000000001', ${user}::uuid, 'passed', false, now()),
      (gen_random_uuid(), '30000000-0000-0000-0000-000000000001', ${user}::uuid, 'passed', false, now() - interval '1 minute'),
      (gen_random_uuid(), '30000000-0000-0000-0000-000000000002', ${user}::uuid, 'failed', false, now()),
      (gen_random_uuid(), '30000000-0000-0000-0000-000000000002', ${user}::uuid, 'passed', true, now()),
      (gen_random_uuid(), '30000000-0000-0000-0000-000000000004', ${other}::uuid, 'passed', false, now())`;
  });

  afterAll(async () => { if (prisma) await prisma.$disconnect(); });

  it('respeita matrícula, biblioteca pública e evidência pessoal, sem incluir batalhas', async () => {
    const result = await new JobLearningService(prisma).forJob(user, job);
    expect(result.evidenceTruncated).toBe(false);
    expect(result.requirements).toMatchObject([
      { skill: 'node.js', evidence: 'passed', activities: [{ title: 'Node', state: 'passed', courseLevel: 'junior' }] },
      { skill: 'git', evidence: 'no_passed', projects: [{ title: 'Projeto Git', state: 'attempted' }] },
      { skill: 'sql', evidence: 'no_passed', activities: [{ title: 'SQL público', state: 'not_started' }] },
    ]);
    expect(JSON.stringify(result)).not.toContain('Privada');
    expect(result.requirements[0].evidenceLevels).toEqual(['junior']);
  });

  it('apura correspondências do catálogo inteiro para revisão administrativa', async () => {
    const service = new JobLearningEvaluationService(prisma, new JobLearningService(prisma));
    const result = await service.coverage();
    expect(result.jobs[0].requirements).toMatchObject([
      { skill: 'node.js', activities: 1, projects: 0, samples: [{ title: 'Node', courseTitle: 'Biblioteca' }] },
      { skill: 'git', activities: 0, projects: 1 },
      { skill: 'sql', activities: 2, projects: 0 },
    ]);
  });

  it('limita evidências por atividade distinta e sinaliza histórico incompleto', async () => {
    await prisma.$executeRaw`UPDATE job_postings SET skills = ARRAY['bulk', 'missing'] WHERE id = ${job}::uuid`;
    await prisma.$executeRaw`INSERT INTO activities
      SELECT gen_random_uuid(), '20000000-0000-0000-0000-000000000003'::uuid, 'Bulk', false, ARRAY['bulk'], n FROM generate_series(1, 501) n`;
    await prisma.$executeRaw`INSERT INTO submissions
      SELECT gen_random_uuid(), id, ${user}::uuid, 'passed'::"SubmissionStatus", false, now()
      FROM activities WHERE concept_tags = ARRAY['bulk']`;
    const result = await new JobLearningService(prisma).forJob(user, job);
    expect(result.evidenceTruncated).toBe(true);
    expect(result.requirements).toMatchObject([
      { skill: 'bulk', evidence: 'passed' },
      { skill: 'missing', evidence: 'unknown' },
    ]);
  });

  it('agrupa feedback real por recomendação e oculta grupos com menos de três respostas', async () => {
    await prisma.$executeRaw`INSERT INTO job_learning_feedback VALUES
      (gen_random_uuid(), ${job}::uuid, '30000000-0000-0000-0000-000000000001', 'node.js', true, now()),
      (gen_random_uuid(), ${job}::uuid, '30000000-0000-0000-0000-000000000001', 'node.js', true, now()),
      (gen_random_uuid(), ${job}::uuid, '30000000-0000-0000-0000-000000000001', 'node.js', false, now()),
      (gen_random_uuid(), ${job}::uuid, '30000000-0000-0000-0000-000000000002', 'git', false, now()),
      (gen_random_uuid(), ${job}::uuid, '30000000-0000-0000-0000-000000000002', 'git', false, now()),
      (gen_random_uuid(), ${job}::uuid, '30000000-0000-0000-0000-000000000002', 'git', false, now() - interval '31 days')`;
    const service = new JobLearningEvaluationService(prisma, new JobLearningService(prisma));
    const result = await service.feedbackSummary();
    expect(result.recommendations).toEqual([expect.objectContaining({
      jobId: job, jobTitle: 'Dev', activityTitle: 'Node', skill: 'node.js', helpful: 2, notHelpful: 1,
    })]);
  });
});
