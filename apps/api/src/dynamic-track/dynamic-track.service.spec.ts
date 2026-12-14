import { ConflictException, HttpException, HttpStatus, Logger } from '@nestjs/common';
import {
  DynamicTrackService,
  trackInvestigationJobId,
} from './dynamic-track.service';

function investigationRow(overrides: Record<string, unknown> = {}) {
  const now = new Date('2026-11-10T10:00:00.000Z');
  return {
    id: 'inv-1',
    userId: 'user-1',
    status: 'investigating',
    profileSnapshot: {
      expLevel: 'mid',
      timeCommitment: '10h',
      careerGoal: 'lead',
      sourceTrack: null,
      diagnosticTrackId: null,
    },
    suggestedTrack: null,
    rationale: null,
    marketEvidence: null,
    slaDueAt: new Date('2026-11-12T10:00:00.000Z'),
    completedAt: null,
    notifiedAt: null,
    emailStatus: 'not-attempted',
    failureReason: null,
    lastRetryAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function buildService(deps: {
  prisma?: Record<string, unknown>;
  queue?: Record<string, unknown> | null;
  research?: Record<string, unknown> | null;
  mailer?: Record<string, unknown> | null;
} = {}) {
  const prisma = {
    trackInvestigation: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      findMany: jest.fn(),
    },
    diagnosticResult: { findFirst: jest.fn() },
    marketSignal: { upsert: jest.fn() },
    course: { findUnique: jest.fn() },
    user: { findUnique: jest.fn() },
    ...(deps.prisma ?? {}),
  };
  const queue =
    deps.queue === null
      ? undefined
      : {
          getJob: jest.fn().mockResolvedValue(null),
          add: jest.fn().mockResolvedValue({ id: 'job-1' }),
          ...(deps.queue ?? {}),
        };
  const research =
    deps.research === null
      ? undefined
      : { collect: jest.fn(), ...(deps.research ?? {}) };
  const mailer =
    deps.mailer === null
      ? undefined
      : { sendTrackReady: jest.fn().mockResolvedValue(undefined), ...(deps.mailer ?? {}) };
  const service = new DynamicTrackService(
    prisma as never,
    queue as never,
    research as never,
    mailer as never,
  );
  return { service, prisma, queue, research, mailer };
}

describe('DynamicTrackService.saveLearningProfile', () => {
  it('dispensa a etapa sem criar uma investigação', async () => {
    const update = jest.fn();
    const { service, queue } = buildService({ prisma: { user: { update } } });

    await service.saveLearningProfile('user-1', { skipped: true });

    expect(update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { learningProfilePending: false },
    });
    expect(queue?.add).not.toHaveBeenCalled();
  });

  it('persiste preferências e enfileira a trilha no primeiro acesso', async () => {
    const tx = {
      user: { update: jest.fn() },
      trackInvestigation: { findUnique: jest.fn().mockResolvedValue(null), upsert: jest.fn() },
    };
    const $transaction = jest.fn((callback: (client: typeof tx) => unknown) => callback(tx));
    const { service, queue } = buildService({ prisma: { $transaction } });

    await service.saveLearningProfile('user-1', {
      experienceLevel: 'beginner', careerGoal: 'fullstack', weeklyTimeCommitment: '5h',
    });

    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' }, data: { learningProfilePending: false },
    });
    expect(tx.trackInvestigation.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: 'user-1' },
      create: expect.objectContaining({
        profileSnapshot: expect.objectContaining({
          expLevel: 'beginner', careerGoal: 'fullstack', timeCommitment: '5h',
        }),
      }),
    }));
    expect(queue?.add).toHaveBeenCalledWith('investigate', { userId: 'user-1' }, expect.any(Object));
  });
});

describe('DynamicTrackService.createForUser', () => {
  it('cria investigating com SLA +48h e enfileira 1 job idempotente', async () => {
    const { service, prisma, queue } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(null);
    (prisma.trackInvestigation.create as jest.Mock).mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        ...investigationRow(),
        ...data,
      }),
    );
    const before = Date.now();
    const { investigation, queued } = await service.createForUser('user-1', {
      expLevel: 'mid',
      careerGoal: 'lead',
    });

    expect(investigation.status).toBe('investigating');
    expect(queued).toBe(true);
    const sla = new Date(
      (investigation as unknown as { slaDueAt: string }).slaDueAt,
    ).getTime();
    expect(sla - before).toBeGreaterThanOrEqual(48 * 60 * 60 * 1000 - 5000);
    expect(sla - before).toBeLessThanOrEqual(48 * 60 * 60 * 1000 + 5000);
    expect(queue!.add).toHaveBeenCalledWith(
      'investigate',
      { userId: 'user-1' },
      expect.objectContaining({
        jobId: trackInvestigationJobId('user-1'),
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
      }),
    );
    expect(trackInvestigationJobId('user-1')).toBe(
      'track-investigation-user-1',
    );
  });

  it('investigação existente não duplica nem re-enfileira', async () => {
    const { service, prisma, queue } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(
      investigationRow(),
    );
    const { investigation, deduped } = await service.createForUser('user-1', {});
    expect(investigation.id).toBe('inv-1');
    expect(deduped).toBe(true);
    expect(prisma.trackInvestigation.create).not.toHaveBeenCalled();
    expect(queue!.add).not.toHaveBeenCalled();
  });

  it('falha de enqueue não desfaz a criação (linha fica investigating)', async () => {
    const { service, prisma } = buildService({
      queue: { add: jest.fn().mockRejectedValue(new Error('redis fora')) },
    });
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(null);
    (prisma.trackInvestigation.create as jest.Mock).mockResolvedValue(
      investigationRow(),
    );
    const { investigation, queued } = await service.createForUser('user-1', {});
    expect(investigation.status).toBe('investigating');
    expect(queued).toBe(false);
  });

  it('job existente esperando ⇒ dedupe (sem add)', async () => {
    const { service, prisma, queue } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(null);
    (prisma.trackInvestigation.create as jest.Mock).mockResolvedValue(
      investigationRow(),
    );
    (queue!.getJob as jest.Mock).mockResolvedValue({
      id: 'existing',
      getState: jest.fn().mockResolvedValue('waiting'),
      remove: jest.fn(),
    });
    const { queued, deduped } = await service.createForUser('user-1', {});
    expect(queued).toBe(false);
    expect(deduped).toBe(true);
    expect(queue!.add).not.toHaveBeenCalled();
  });

  it('job existente CONCLUÍDO ⇒ remove e re-enfileira (não é duplicata)', async () => {
    const { service, prisma, queue } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(null);
    (prisma.trackInvestigation.create as jest.Mock).mockResolvedValue(
      investigationRow(),
    );
    const remove = jest.fn().mockResolvedValue(undefined);
    (queue!.getJob as jest.Mock).mockResolvedValue({
      id: 'existing',
      getState: jest.fn().mockResolvedValue('completed'),
      remove,
    });
    const { queued, deduped } = await service.createForUser('user-1', {});
    expect(remove).toHaveBeenCalled();
    expect(queue!.add).toHaveBeenCalled();
    expect(queued).toBe(true);
    expect(deduped).toBe(false);
  });

  it('sem fila ⇒ queued false, sem throw', async () => {
    const { service, prisma } = buildService({ queue: null });
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(null);
    (prisma.trackInvestigation.create as jest.Mock).mockResolvedValue(
      investigationRow(),
    );
    const { queued } = await service.createForUser('user-1', {});
    expect(queued).toBe(false);
  });
});

describe('DynamicTrackService.getMyInvestigation', () => {
  it('null quando nunca investigado', async () => {
    const { service, prisma } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(null);
    expect(await service.getMyInvestigation('user-1')).toBeNull();
  });

  it('ready resolve startCourse só quando o slug existe no banco', async () => {
    const { service, prisma } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(
      investigationRow({
        status: 'ready',
        suggestedTrack: 'backend',
        rationale: { reasons: ['career-goal:lead'], basis: 'profile-only' },
        marketEvidence: [],
        completedAt: new Date('2026-11-10T11:00:00.000Z'),
      }),
    );
    (prisma.course.findUnique as jest.Mock).mockResolvedValue({
      slug: 'introducao-python',
      title: 'Introdução a Python',
    });
    const view = await service.getMyInvestigation('user-1');
    expect(view!.status).toBe('ready');
    expect(view!.trackName).toBe('Desenvolvimento Back-end');
    expect(view!.startCourse).toEqual({
      slug: 'introducao-python',
      title: 'Introdução a Python',
    });
    expect(view!.rationaleText).toContain('liderança técnica');
    expect(view!.marketEvidence).toEqual([]);
    expect(view!.basis).toBe('profile-only');
  });

  it('ready com primaryTechnology no snapshot inclui a tecnologia no rationaleText', async () => {
    const { service, prisma } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(
      investigationRow({
        status: 'ready',
        suggestedTrack: 'ai',
        profileSnapshot: {
          expLevel: 'junior',
          careerGoal: 'data_science',
          primaryTechnology: 'Python',
          hasProgrammedBefore: true,
          priorLanguage: 'python',
          challengeId: 'reg-python-v1',
          assessmentSource: 'llm',
        },
        rationale: {
          reasons: ['career-goal:data_science', 'primary-technology'],
          basis: 'profile-only',
        },
        marketEvidence: [],
      }),
    );
    (prisma.course.findUnique as jest.Mock).mockResolvedValue(null);
    const view = await service.getMyInvestigation('user-1');
    expect(view!.rationaleText).toContain('Ciência de Dados');
    expect(view!.rationaleText).toContain('Python');
    expect(view!.profilePreferences?.experienceLevel).toBe('junior');
  });

  it('ready com múltiplos careerGoals no snapshot inclui contexto no rationaleText', async () => {
    const { service, prisma } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(
      investigationRow({
        status: 'ready',
        suggestedTrack: 'ai',
        profileSnapshot: {
          expLevel: 'mid',
          careerGoal: 'mlops',
          careerGoals: ['mlops', 'platform_engineering', 'gamedev'],
        },
        rationale: {
          reasons: ['career-goal:mlops'],
          basis: 'profile-only',
        },
        marketEvidence: [],
      }),
    );
    (prisma.course.findUnique as jest.Mock).mockResolvedValue(null);
    const view = await service.getMyInvestigation('user-1');
    expect(view!.rationaleText).toContain('MLOps');
    expect(view!.rationaleText).toContain('Platform Engineering');
    expect(view!.rationaleText).toContain('Game Developer');
  });

  it('ready com slug inexistente ⇒ startCourse null (nunca slug inventado)', async () => {
    const { service, prisma } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(
      investigationRow({
        status: 'ready',
        suggestedTrack: 'backend',
        rationale: { reasons: ['career-goal:lead'], basis: 'profile-only' },
        marketEvidence: [],
      }),
    );
    (prisma.course.findUnique as jest.Mock).mockResolvedValue(null);
    const view = await service.getMyInvestigation('user-1');
    expect(view!.startCourse).toBeNull();
  });

  it('investigating com SLA vencido ⇒ overdue true', async () => {
    const { service, prisma } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(
      investigationRow({
        slaDueAt: new Date(Date.now() - 1000),
      }),
    );
    const view = await service.getMyInvestigation('user-1');
    expect(view!.overdue).toBe(true);
  });
});

describe('DynamicTrackService.startForUser', () => {
  it('conta sem investigação: cria a partir do careerTier', async () => {
    const { service, prisma, queue } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(null);
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      careerTier: 'junior',
    });
    (prisma.trackInvestigation.create as jest.Mock).mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        ...investigationRow(),
        ...data,
      }),
    );
    const { created } = await service.startForUser('user-1');
    expect(created).toBe(true);
    const snapshot = (prisma.trackInvestigation.create as jest.Mock).mock
      .calls[0][0].data.profileSnapshot;
    expect(snapshot.expLevel).toBe('junior');
    expect(queue!.add).toHaveBeenCalled();
  });

  it('investigating existente ⇒ devolve sem duplicar', async () => {
    const { service, prisma, queue } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(
      investigationRow(),
    );
    const { created } = await service.startForUser('user-1');
    expect(created).toBe(false);
    expect(queue!.add).not.toHaveBeenCalled();
  });

  it('failed há menos de 24h ⇒ 429 honesto', async () => {
    const { service, prisma } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(
      investigationRow({
        status: 'failed',
        failureReason: 'banco fora',
        lastRetryAt: new Date(Date.now() - 60 * 60 * 1000),
      }),
    );
    let thrown: unknown;
    try {
      await service.startForUser('user-1');
    } catch (err) {
      thrown = err;
    }
    expect(thrown).toBeInstanceOf(HttpException);
    expect((thrown as HttpException).getStatus()).toBe(
      HttpStatus.TOO_MANY_REQUESTS,
    );
  });

  it('failed há mais de 24h ⇒ reseta e re-enfileira', async () => {
    const { service, prisma, queue } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(
      investigationRow({
        status: 'failed',
        failureReason: 'banco fora',
        lastRetryAt: new Date(Date.now() - 25 * 60 * 60 * 1000),
      }),
    );
    (prisma.trackInvestigation.update as jest.Mock).mockResolvedValue(
      investigationRow({ status: 'investigating', failureReason: null }),
    );
    const { view } = await service.startForUser('user-1');
    expect(view.status).toBe('investigating');
    expect(queue!.add).toHaveBeenCalled();
  });
});

describe('DynamicTrackService.markSeen', () => {
  it('ready sem notifiedAt ⇒ marca; investigating ⇒ não marca', async () => {
    const { service, prisma } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock)
      .mockResolvedValueOnce(
        investigationRow({
          status: 'ready',
          suggestedTrack: 'frontend',
          rationale: { reasons: ['default-entry'], basis: 'profile-only' },
          marketEvidence: [],
        }),
      )
      .mockResolvedValueOnce(investigationRow());
    (prisma.trackInvestigation.update as jest.Mock).mockResolvedValue(
      investigationRow({
        status: 'ready',
        suggestedTrack: 'frontend',
        rationale: { reasons: ['default-entry'], basis: 'profile-only' },
        marketEvidence: [],
        notifiedAt: new Date('2026-11-10T12:00:00.000Z'),
      }),
    );
    (prisma.course.findUnique as jest.Mock).mockResolvedValue({
      slug: 'algoritmos-javascript',
      title: 'Algoritmos com JavaScript',
    });
    const seen = await service.markSeen('user-1');
    expect(seen!.notifiedAt).not.toBeNull();
    const untouched = await service.markSeen('user-1');
    expect(untouched!.notifiedAt).toBeNull();
    expect(prisma.trackInvestigation.update).toHaveBeenCalledTimes(1);
  });
});

describe('DynamicTrackService.runInvestigation', () => {
  it('noop quando não há investigação ou não está investigating', async () => {
    const { service, prisma } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(investigationRow({ status: 'ready' }));
    expect(await service.runInvestigation('user-1')).toEqual({
      action: 'noop',
    });
    expect(await service.runInvestigation('user-1')).toEqual({
      action: 'noop',
    });
  });

  it('ready profile-only quando a pesquisa falha (fail-closed)', async () => {
    const { service, prisma, mailer } = buildService({
      research: {
        collect: jest.fn().mockRejectedValue(new Error('sem chave de busca')),
      },
    });
    (prisma.trackInvestigation.findUnique as jest.Mock)
      .mockResolvedValueOnce(investigationRow())
      .mockResolvedValueOnce(investigationRow());
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      email: 'a@b.c',
      name: 'Ana',
    });
    (prisma.diagnosticResult.findFirst as jest.Mock).mockResolvedValue(null);
    (prisma.trackInvestigation.update as jest.Mock).mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        ...investigationRow(),
        ...data,
      }),
    );
    const result = await service.runInvestigation('user-1');
    expect(result).toEqual({
      action: 'ready',
      track: 'backend',
      basis: 'profile-only',
      evidenceCount: 0,
    });
    const updateData = (prisma.trackInvestigation.update as jest.Mock).mock
      .calls[0][0].data;
    expect(updateData.status).toBe('ready');
    expect(updateData.suggestedTrack).toBe('backend');
    expect(updateData.rationale.basis).toBe('profile-only');
    expect(updateData.rationale.reasons).toEqual(['career-goal:lead']);
    expect(updateData.marketEvidence).toEqual([]);
    expect(mailer!.sendTrackReady).toHaveBeenCalledWith(
      'a@b.c',
      'Ana',
      'Desenvolvimento Back-end',
    );
  });

  it('expõe evidência agregada de vagas com proveniência sem persistir texto bruto', async () => {
    const collectedAt = '2026-11-14T12:30:00.000Z';
    const { service, prisma } = buildService({
      research: {
        collect: jest.fn().mockResolvedValue({
          id: 'research-backend',
          sourcesAvailable: ['jobs'],
          sourcesUnavailable: [],
          market: {
            skills: [{
              skill: 'PostgreSQL',
              mentions: 2,
              sampleSize: 8,
              sources: ['adzuna', 'tavily'],
              sourceUrls: ['https://jobs.example/1', 'https://jobs.example/2'],
              collectedAt,
              title: 'Nunca expor o título original',
              text: 'Nunca expor o texto da vaga',
            }],
          },
        }),
      },
      mailer: null,
    });
    (prisma.trackInvestigation.findUnique as jest.Mock)
      .mockResolvedValueOnce(investigationRow())
      .mockResolvedValueOnce(investigationRow());
    (prisma.diagnosticResult.findFirst as jest.Mock).mockResolvedValue(null);
    (prisma.trackInvestigation.update as jest.Mock).mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        ...investigationRow(),
        ...data,
      }),
    );

    const result = await service.runInvestigation('user-1');
    const updateData = (prisma.trackInvestigation.update as jest.Mock).mock
      .calls[0][0].data;

    expect(result.basis).toBe('profile+market');
    expect(updateData.rationale.marketSkills).toEqual([{
      skill: 'PostgreSQL',
      mentions: 2,
      sampleSize: 8,
      sources: ['adzuna', 'tavily'],
      sourceUrls: ['https://jobs.example/1', 'https://jobs.example/2'],
      collectedAt,
    }]);
    expect(JSON.stringify(updateData.rationale)).not.toContain('Nunca expor');
    expect(JSON.stringify(updateData.rationale)).not.toContain('texto da vaga');

    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(
      investigationRow({
        status: 'ready',
        suggestedTrack: 'backend',
        rationale: updateData.rationale,
        marketEvidence: [],
      }),
    );
    const view = await service.getMyInvestigation('user-1');
    expect(view?.marketSkillEvidence).toEqual(updateData.rationale.marketSkills);
  });

  it('ignora dados de habilidades quando a fonte de vagas não está disponível', async () => {
    const { service, prisma } = buildService({
      research: {
        collect: jest.fn().mockResolvedValue({
          sourcesAvailable: ['github'],
          market: {
            skills: [{
              skill: 'Python',
              mentions: 4,
              sampleSize: 10,
              sources: ['adzuna'],
              sourceUrls: ['https://jobs.example/python'],
              collectedAt: '2026-11-14T12:30:00.000Z',
            }],
          },
        }),
      },
      mailer: null,
    });

    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(investigationRow());
    (prisma.diagnosticResult.findFirst as jest.Mock).mockResolvedValue(null);
    (prisma.trackInvestigation.update as jest.Mock).mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        ...investigationRow(),
        ...data,
      }),
    );

    const result = await service.runInvestigation('user-1');

    expect(result.basis).toBe('profile-only');
    expect((prisma.trackInvestigation.update as jest.Mock).mock.calls[0][0].data.rationale)
      .not.toHaveProperty('marketSkills');
  });

  it('não apresenta sinais sem fonte identificada como evidência de mercado', async () => {
    const { service, prisma } = buildService({ research: null, mailer: null });
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(investigationRow({
      status: 'ready',
      rationale: { marketSkills: [{
        skill: 'Python', mentions: 1, sampleSize: 1, sources: [' ', ''],
        sourceUrls: [], collectedAt: '2026-11-14T12:30:00.000Z',
      }] },
    }));
    expect((await service.getMyInvestigation('user-1'))?.marketSkillEvidence).toEqual([]);
  });

  it('diagnóstico do aluno tem precedência sobre objetivo e hint', async () => {
    const { service, prisma } = buildService({ research: null, mailer: null });
    (prisma.trackInvestigation.findUnique as jest.Mock)
      .mockResolvedValueOnce(
        investigationRow({
          profileSnapshot: {
            careerGoal: 'lead',
            sourceTrack: 'frontend',
            diagnosticTrackId: null,
          },
        }),
      )
      .mockResolvedValueOnce(
        investigationRow({
          profileSnapshot: {
            careerGoal: 'lead',
            sourceTrack: 'frontend',
            diagnosticTrackId: null,
          },
        }),
      );
    (prisma.diagnosticResult.findFirst as jest.Mock).mockResolvedValue({
      archetype: 'automatizador',
    });
    (prisma.trackInvestigation.update as jest.Mock).mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        ...investigationRow(),
        ...data,
      }),
    );
    const result = await service.runInvestigation('user-1');
    // automatizador → ai (ver quiz-v1 ARCHETYPES)
    expect(result.track).toBe('ai');
    const updateData = (prisma.trackInvestigation.update as jest.Mock).mock
      .calls[0][0].data;
    expect(updateData.rationale.reasons).toEqual(['diagnostic']);
  });

  it('e-mail falho não derruba a investigação (pending-smtp, continua ready)', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const { service, prisma, mailer } = buildService({
      research: null,
      mailer: {
        sendTrackReady: jest
          .fn()
          .mockRejectedValue(new Error('SMTP falhou para a@b.c')),
      },
    });
    (prisma.trackInvestigation.findUnique as jest.Mock)
      .mockResolvedValueOnce(investigationRow())
      .mockResolvedValueOnce(investigationRow());
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      email: 'a@b.c',
      name: 'Ana',
    });
    (prisma.diagnosticResult.findFirst as jest.Mock).mockResolvedValue(null);
    (prisma.trackInvestigation.update as jest.Mock).mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        ...investigationRow(),
        ...data,
      }),
    );
    const result = await service.runInvestigation('user-1');
    expect(result.action).toBe('ready');
    expect(mailer!.sendTrackReady).toHaveBeenCalled();
    const statuses = (prisma.trackInvestigation.update as jest.Mock).mock.calls.map(
      (c) => c[0].data,
    );
    expect(statuses[0].status).toBe('ready');
    expect(statuses[1].emailStatus).toBe('pending-smtp');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('emailStatus pending-smtp'));
    expect(JSON.stringify(warn.mock.calls)).not.toContain('a@b.c');
    warn.mockRestore();
  });

  it('sem mailer ⇒ pending-smtp, investigação continua ready', async () => {
    const { service, prisma } = buildService({
      research: null,
      mailer: null,
    });
    (prisma.trackInvestigation.findUnique as jest.Mock)
      .mockResolvedValueOnce(investigationRow())
      .mockResolvedValueOnce(investigationRow());
    (prisma.diagnosticResult.findFirst as jest.Mock).mockResolvedValue(null);
    (prisma.trackInvestigation.update as jest.Mock).mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        ...investigationRow(),
        ...data,
      }),
    );
    const result = await service.runInvestigation('user-1');
    expect(result.action).toBe('ready');
    const statuses = (prisma.trackInvestigation.update as jest.Mock).mock.calls.map(
      (c) => c[0].data,
    );
    expect(statuses[1].emailStatus).toBe('pending-smtp');
  });

  it('parseSnapshot filtra careerGoals inválidos e runInvestigation usa careerGoals[0] como fallback', async () => {
    const collect = jest.fn().mockResolvedValue(null);
    const { service, prisma } = buildService({
      research: { collect },
      mailer: null,
    });
    const rowWithMultiple = investigationRow({
      profileSnapshot: {
        expLevel: 'junior',
        careerGoal: null,
        careerGoals: ['invalido', 'blockchain', 'embedded_iot'],
      },
    });
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(
      rowWithMultiple,
    );
    (prisma.diagnosticResult.findFirst as jest.Mock).mockResolvedValue(null);
    (prisma.trackInvestigation.update as jest.Mock).mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        ...rowWithMultiple,
        ...data,
      }),
    );

    const input = await service.resolveSuggestionInput('user-1');
    expect(input.careerGoals).toEqual(['blockchain', 'embedded_iot']);

    const result = await service.runInvestigation('user-1');
    expect(result.track).toBe('web3');
    expect(collect).toHaveBeenCalledWith('blockchain');
  });
});

describe('DynamicTrackService admin', () => {
  it('reenqueue de ready ⇒ ConflictException; de failed ⇒ reseta', async () => {
    const { service, prisma, queue } = buildService();
    (prisma.trackInvestigation.findUnique as jest.Mock)
      .mockResolvedValueOnce(investigationRow({ status: 'ready' }))
      .mockResolvedValueOnce(
        investigationRow({ status: 'failed', failureReason: 'x' }),
      );
    await expect(service.reenqueueAdmin('inv-1')).rejects.toBeInstanceOf(
      ConflictException,
    );
    (prisma.trackInvestigation.update as jest.Mock).mockResolvedValue(
      investigationRow({ status: 'investigating' }),
    );
    const out = await service.reenqueueAdmin('inv-1');
    expect(out.investigation.status).toBe('investigating');
    expect(queue!.add).toHaveBeenCalled();
  });
});

describe('DynamicTrackService.refreshForUser', () => {
  it('recalcula trilha com novos objetivos e tecnologia sem bloquear 24h', async () => {
    const { service, prisma } = buildService({ research: null, mailer: null });
    const existing = investigationRow({
      status: 'ready',
      suggestedTrack: 'frontend',
      profileSnapshot: {
        expLevel: 'beginner',
        careerGoal: 'fullstack',
        careerGoals: ['fullstack'],
        primaryTechnology: 'javascript',
      },
      rationale: {
        reasons: ['career-goal:fullstack', 'primary-technology'],
        basis: 'profile-only',
      },
      completedAt: new Date('2026-11-10T11:00:00.000Z'),
    });
    (prisma.trackInvestigation.findUnique as jest.Mock).mockResolvedValue(existing);
    (prisma.diagnosticResult.findFirst as jest.Mock).mockResolvedValue(null);
    (prisma.course.findUnique as jest.Mock).mockResolvedValue({
      slug: 'introducao-python',
      title: 'Introdução à Programação com Python',
    });
    (prisma.trackInvestigation.update as jest.Mock).mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        ...existing,
        ...data,
      }),
    );

    const view = await service.refreshForUser('user-1', {
      careerGoals: ['ai', 'data_science'],
      primaryTechnology: 'python',
    });

    expect(view.suggestedTrack).toBe('ai');
    expect(view.trackName).toBe('Inteligência Artificial');
    expect(view.startCourse?.slug).toBe('introducao-python');
  });
});

describe('DynamicTrackService.getImmediateMiniTrack', () => {
  it('uses the diagnosed course and returns only real uncompleted starter activities', async () => {
    const activities = [
      { id: 'activity-1', title: 'Variáveis', description: 'Pratique variáveis.', order: 1 },
      { id: 'activity-2', title: 'Condições', description: 'Pratique condições.', order: 2 },
    ];
    const { service, prisma } = buildService({
      prisma: {
        trackInvestigation: {
          findUnique: jest.fn().mockResolvedValue(
            investigationRow({
              profileSnapshot: { diagnosticTrackId: 'frontend' },
            }),
          ),
        },
        course: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'course-1',
            slug: 'algoritmos-javascript',
            title: 'Algoritmos com JavaScript',
            activities,
          }),
        },
      },
    });

    const result = await service.getImmediateMiniTrack('user-1');

    expect(result).toMatchObject({
      available: true,
      track: 'frontend',
      trackName: expect.any(String),
      course: { id: 'course-1', slug: 'algoritmos-javascript' },
      activities,
    });
    expect(prisma.course.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { slug: 'algoritmos-javascript' },
        select: expect.objectContaining({
          activities: expect.objectContaining({
            where: expect.objectContaining({
              submissions: { none: { userId: 'user-1', status: 'passed' } },
            }),
            take: 3,
          }),
        }),
      }),
    );
  });

  it('does not expose a mini-track after the investigation is no longer active', async () => {
    const { service, prisma } = buildService({
      prisma: {
        trackInvestigation: {
          findUnique: jest.fn().mockResolvedValue(
            investigationRow({ status: 'ready' }),
          ),
        },
      },
    });

    const result = await service.getImmediateMiniTrack('user-1');

    expect(result).toMatchObject({
      available: false,
      reason: 'investigation_not_active',
      activities: [],
    });
    expect(prisma.course.findUnique).not.toHaveBeenCalled();
  });
});
