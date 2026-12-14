import { expect, test, type Page } from '@playwright/test';

// Exercita a UI sem serviços externos. As guardas HTTP reais são cobertas na API.
test.use({ storageState: { cookies: [], origins: [] } });

async function setupApi(page: Page, role = 'admin') {
  const webOrigin = process.env.WEB_URL || 'http://localhost:3001';
  const state = {
    certificateRevoked: false, certificateUnavailable: false,
    organizations: [] as { id: string; name: string; seats: number; _count: { members: number } }[],
    members: [] as { userId: string; name: string; role: string; xp: number; level: number; enrollmentsCount: number }[],
    activities: [] as Record<string, unknown>[],
    adminCalls: 0,
    revocations: 0,
    metricsAvailable: false,
    knowledgeReportUnavailable: false,
    knowledgeDraftConflict: false,
    knowledgeDrafts: [] as Array<{ expectedCurrentVersion: number; expectedLatestVersion: number; summary: string; contentMarkdown: string; linkedSlugs: string[] }>,
    knowledgePublishedVersion: 1,
    knowledgePublishRequests: [] as unknown[],
    knowledgeCreatedEntries: [] as Array<{ slug: string; title: string; topicIds: string[]; summary: string; contentMarkdown: string; linkedSlugs: string[] }>,
    segmentVersion: 1,
    segmentPayload: { trackSlug: 'python', stageSlug: 'funcoes', title: 'Funções', order: 1, segmentVersion: 1, activities: [{ slug: 'exercicio', testCode: 'assert ok', hiddenTests: 'assert privado' }] },
    approvals: [] as unknown[],
  };
  await page.route('http://localhost:3000/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();
    const respond = (json: unknown, status = 200) => route.fulfill({
      status, json, headers: { 'Access-Control-Allow-Origin': webOrigin, 'Access-Control-Allow-Credentials': 'true' },
    });
    const paged = (data: unknown[]) => ({ data, pagination: { page: Number(url.searchParams.get('page') ?? 1), limit: 25, total: data.length, totalPages: data.length ? 1 : 0 } });
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: {
      'Access-Control-Allow-Origin': webOrigin, 'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE', 'Access-Control-Allow-Headers': 'content-type',
    } });
    if (path === '/users/me') return respond({ id: 'admin-test', name: 'Administrador de teste', email: 'admin@example.test', role });
    if (path.startsWith('/admin/')) state.adminCalls++;
    if (path === '/admin/metrics') {
      if (!state.metricsAvailable) return respond({ message: 'Métricas indisponíveis no teste de UI.' }, 503);
      return respond({
        timestamp: '2026-12-10T00:00:00Z',
        system: { uptimeSeconds: 100, memory: { rssMb: 20, heapTotalMb: 10, heapUsedMb: 5, externalMb: 1 }, nodeVersion: 'v22', platform: 'linux', httpRequestsTotal: 10, httpErrorsTotal: 1, avgLatencyMs: 42, activeSubmissions: 0 },
        platform: { users: { total: 25, students: 21, instructors: 3, admins: 1, activeLast24h: 4 }, courses: { total: 5, publicLibrary: 2, totalEnrollments: 31 }, activities: { total: 12 }, submissions: { total: 0, passed: 0, failed: 0, pendingOrRunning: 0, passRate: 0 } },
        ai: { calls: 8, failedCalls: 1, blockedCalls: 2, fallbackCalls: 3, fallbackRate: 0.3, promptTokens: 10, completionTokens: 5, totalTokens: 15, pricedCalls: 1, unpricedCalls: 7, estimatedCostUsd: 0.01, pricingCheckedAt: '2026-12-10' },
        aiQuality: { windowDays: 30, total: 2, helpful: 1, notHelpful: 1, concerns: { tooMuchAnswer: 0, incorrect: 0, unclear: 1 } },
        queues: [], cache: { status: 'connected', pingLatencyMs: 2 },
      });
    }
    if (path === '/admin/health') return respond({ status: 'healthy' });
    if (path === '/admin/ai/operator-audit') return respond([]);
    if (path === '/admin/knowledge/entries') return respond([
      { slug: 'funcoes', title: 'Funções', status: 'active', currentVersion: state.knowledgePublishedVersion, versionsCount: 1 + state.knowledgeDrafts.length, draftVersions: state.knowledgeDrafts.length, topicIds: ['python'], linkedSlugs: state.knowledgePublishedVersion > 1 ? state.knowledgeDrafts[state.knowledgePublishedVersion - 2].linkedSlugs : [] },
      { slug: 'repeticao', title: 'Repetição', status: 'draft', currentVersion: 1, versionsCount: 1, draftVersions: 1, topicIds: ['python', 'loops'], linkedSlugs: [] },
      ...state.knowledgeCreatedEntries.map((entry) => ({ ...entry, status: 'draft', currentVersion: 1, versionsCount: 1, draftVersions: 1 })),
    ]);
    if (path === '/admin/knowledge/entries/capabilities') return respond({ canCreateEntries: true });
    if (path === '/admin/knowledge/entries/funcoes' && method === 'GET') return respond({
      slug: 'funcoes', title: 'Funções', status: 'active', currentVersion: state.knowledgePublishedVersion, topicIds: ['python'], canCreateDraft: true,
      versions: [
        { version: 1, status: state.knowledgePublishedVersion === 1 ? 'active' : 'superseded', summary: 'Resumo real da entrada.', keyExamples: [] },
        ...state.knowledgeDrafts.map((draft, index) => ({
          version: index + 2, status: state.knowledgePublishedVersion === index + 2 ? 'active' : 'draft',
          summary: draft.summary, contentMarkdown: draft.contentMarkdown, linkedSlugs: draft.linkedSlugs,
          baseVersion: 1, keyExamples: [], reviewHash: 'a'.repeat(64),
        })),
      ],
    });
    if (path === '/admin/knowledge/entries/funcoes/versions/2/publish' && method === 'POST') {
      state.knowledgePublishRequests.push(request.postDataJSON());
      state.knowledgePublishedVersion = 2;
      return respond({ slug: 'funcoes', version: 2, status: 'active' });
    }
    if (path === '/admin/knowledge/entries/drafts' && method === 'POST') {
      const entry = request.postDataJSON();
      state.knowledgeCreatedEntries.push(entry);
      return respond({ slug: entry.slug, version: 1, baseVersion: 1, status: 'draft' }, 201);
    }
    const newEntry = state.knowledgeCreatedEntries.find((entry) => path === `/admin/knowledge/entries/${entry.slug}`);
    if (newEntry && method === 'GET') return respond({
      slug: newEntry.slug, title: newEntry.title, status: 'draft', currentVersion: 1, topicIds: newEntry.topicIds, canCreateDraft: true,
      versions: [{ version: 1, status: 'draft', summary: newEntry.summary, contentMarkdown: newEntry.contentMarkdown, linkedSlugs: newEntry.linkedSlugs, baseVersion: 1, keyExamples: [], reviewHash: 'b'.repeat(64) }],
    });
    if (path === '/admin/knowledge/entries/funcoes/drafts' && method === 'POST') {
      if (state.knowledgeDraftConflict) return respond({ message: 'A entrada foi alterada. Recarregue antes de salvar um novo rascunho.' }, 409);
      state.knowledgeDrafts.push(request.postDataJSON());
      return respond({ slug: 'funcoes', version: state.knowledgeDrafts.length + 1, baseVersion: 1, status: 'draft' }, 201);
    }
    if (['/admin/knowledge/research', '/admin/knowledge/references', '/admin/knowledge/curation-candidates'].includes(path)) return respond([]);
    if (path === '/admin/knowledge/evolution-report') return state.knowledgeReportUnavailable
      ? respond({ message: 'Relatório indisponível.' }, 503)
      : respond({});
    if (path === '/admin/knowledge/review-queue') return respond({ open: [], resolved: [] });
    if (path === '/admin/knowledge/pipeline-budget') return respond({ date: '2026-12-09', cap: 200, used: 0, remaining: 200 });
    if (path === '/admin/knowledge/job-research-preflight') return respond({ sources: { adzuna: false, tavily: false }, dailyBudget: 0, enabled: false });
    if (path === '/admin/knowledge/tracks/python/segments') return respond([{
      stageSlug: 'funcoes', title: 'Funções', order: 1, status: 'draft', activities: 1,
      segmentVersion: state.segmentVersion, generatedAt: null, contentHash: String(state.segmentVersion).repeat(64), topics: ['funcoes'], language: 'python',
    }]);
    if (path === `/admin/knowledge/tracks/python/segments/funcoes/revisions/${state.segmentVersion}`) return respond({
      version: state.segmentVersion, contentHash: String(state.segmentVersion).repeat(64), payload: state.segmentPayload, report: {},
    });
    if (path === '/admin/knowledge/tracks/python/segments/funcoes/import' && method === 'POST') {
      state.segmentPayload = request.postDataJSON().payload;
      state.segmentVersion = state.segmentPayload.segmentVersion;
      return respond({ version: state.segmentVersion, status: 'draft' }, 201);
    }
    if (path === '/admin/knowledge/tracks/python/segments/funcoes/approve' && method === 'POST') {
      state.approvals.push(request.postDataJSON());
      return respond({ catalogPublished: false }, 201);
    }
    if (path === '/admin/users') {
      const currentPage = Number(url.searchParams.get('page') ?? 1);
      return respond({ data: [], pagination: { page: currentPage, limit: 100, total: 101, totalPages: 2 } });
    }
    if (path === '/courses') return respond([{
      id: 'course-test', title: 'Curso para gestão', slug: 'curso-gestao', description: '',
      isPublicLibrary: false, instructor: null, instructorId: 'admin-test',
      createdAt: '2026-01-01', updatedAt: '2026-01-01', _count: { enrollments: 0, activities: 0 },
    }]);
    if (path === '/organizations/admin') return respond(paged(state.organizations));
    if (path === '/organizations' && method === 'POST') {
      const body = request.postDataJSON();
      state.organizations.push({ id: 'org-test', name: body.name, seats: body.seats, _count: { members: 0 } });
      return respond({ id: 'org-test' }, 201);
    }
    if (path === '/organizations/org-test' && method === 'PATCH') {
      Object.assign(state.organizations[0], request.postDataJSON());
      return respond(state.organizations[0]);
    }
    if (path === '/organizations/org-test/members' && method === 'POST') {
      state.members.push({ userId: 'member-test', name: 'Pessoa da equipe', role: request.postDataJSON().role, xp: 0, level: 1, enrollmentsCount: 0 });
      state.organizations[0]._count.members++;
      return respond({ id: 'membership-test' }, 201);
    }
    if (path === '/organizations/org-test/members/member-test' && method === 'DELETE') {
      state.members = []; state.organizations[0]._count.members = 0;
      return route.fulfill({ status: 204 });
    }
    if (path === '/organizations/org-test/members') return respond(state.members);
    if (path === '/certificates/admin') {
      if (state.certificateUnavailable) return respond({ message: 'Certificados temporariamente indisponíveis.' }, 503);
      return respond(paged([{ id: 'cert-test', code: 'a'.repeat(64), title: 'Certificado de teste', kind: 'module',
        issuedAt: '2026-01-01T10:00:00Z', revokedAt: state.certificateRevoked ? '2026-12-09T10:00:00Z' : null,
        user: { id: 'member-test', name: 'Pessoa da equipe' } }]));
    }
    if (path === '/certificates/admin/cert-test/revoke') {
      state.revocations++; state.certificateRevoked = true;
      return respond({ id: 'cert-test', revokedAt: '2026-12-09T10:00:00Z' });
    }
    if (path === '/activities' && method === 'POST') {
      const body = request.postDataJSON();
      state.activities.push({ id: 'activity-test', ...body });
      return respond({ id: 'activity-test' }, 201);
    }
    if (path === '/activities' && method === 'GET') return respond(state.activities);
    if (path === '/activities/activity-test' && method === 'DELETE') {
      state.activities = [];
      return route.fulfill({ status: 204 });
    }
    if (path === '/billing/admin/subscriptions') return respond([]);
    if (path === '/billing/admin/readiness') return respond({ mode: 'test', provider: 'simulated', livePaymentsEnabled: false, checks: [] });
    if (path === '/admin/community/flags') return respond([]);
    if (path === '/admin/contact-messages') return respond(paged([{ id: 'contact-test', name: 'Contato teste', email: 'contato@example.test', message: '<script>texto não confiável</script>', createdAt: '2026-12-01T10:00:00Z' }]));
    return respond({});
  });
  return state;
}

test('overview shows real metrics, recovers from errors and keeps tools accessible', async ({ page }) => {
  const state = await setupApi(page);
  await page.goto('/admin');
  await expect(page.locator('main').getByRole('alert')).toContainText('Métricas indisponíveis');
  await expect(page.getByLabel('Indicadores principais')).toHaveCount(0);
  state.metricsAvailable = true;
  await page.getByRole('button', { name: 'Tentar novamente' }).click();
  const indicators = page.getByLabel('Indicadores principais');
  await expect(indicators).toBeVisible();
  await expect(indicators.getByText('Matrículas', { exact: true }).locator('../..')).toContainText('31');
  await expect(indicators.getByText('Taxa de aprovação', { exact: true }).locator('../..')).toContainText('N/D');
  await expect(indicators.getByText('Chamadas de IA hoje', { exact: true }).locator('../..')).toContainText('8');
  await page.getByText('Explorar ferramentas').click();
  await page.getByLabel('Encontrar uma ferramenta').fill('certificados');
  await page.getByRole('button', { name: /Certificados Consultar emissões/ }).click();
  await expect(page.getByRole('heading', { name: 'Certificado de teste' })).toBeVisible();
});

test('administrator reviews and imports a new revision before approving it', async ({ page }) => {
  const state = await setupApi(page);
  await page.goto('/admin#knowledge');
  await page.getByPlaceholder('slug do objetivo (ex.: desenvolvedor-java)').fill('python');
  await page.getByRole('button', { name: 'Carregar segmentos' }).click();
  const approve = page.getByRole('button', { name: 'Aprovar segmento' });
  await expect(approve).toBeDisabled();
  await page.getByRole('button', { name: 'Ver revisão v1' }).click();
  await expect(page.getByText(/assert privado/)).toBeVisible();
  await expect(approve).toBeEnabled();
  await page.getByRole('button', { name: 'Preparar nova versão' }).click();
  const editor = page.getByLabel('Nova versão de funcoes (JSON)');
  await editor.fill('{');
  await page.getByRole('button', { name: 'Importar rascunho' }).click();
  await expect(page.getByText(/JSON válido/)).toBeVisible();
  const updated = { ...state.segmentPayload, segmentVersion: 2, title: 'Funções revisadas' };
  await editor.fill(JSON.stringify(updated));
  await page.getByRole('button', { name: 'Importar rascunho' }).click();
  await expect(page.getByText(/importada como rascunho/)).toBeVisible();
  expect(state.segmentPayload).toEqual(updated);
  await expect(approve).toBeDisabled();
  await page.getByRole('button', { name: 'Ver revisão v2' }).click();
  await approve.click();
  expect(state.approvals).toEqual([{ version: 2, contentHash: '2'.repeat(64) }]);
});

test('knowledge graph uses actual topics and supports selecting and searching entries', async ({ page }) => {
  await setupApi(page);
  await page.goto('/admin#knowledge');
  await expect(page.getByText(/2 entradas · 2 tópicos · 3 conexões com tópicos/)).toBeVisible();
  await expect(page.locator('canvas').first()).toBeVisible();
  await expect(page.getByText(/Linhas verdes representam vínculos diretos publicados/)).toBeVisible();
  await page.getByRole('button', { name: 'Funções', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Detalhes da entrada' })).toContainText('Resumo real da entrada.');
  await page.getByLabel('Buscar entradas').fill('repetição');
  await expect(page.getByText('Repetição', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Funções', exact: true })).toHaveCount(0);
  await page.getByLabel('Buscar entradas').fill('inexistente');
  await expect(page.getByRole('status')).toContainText('Nenhuma entrada encontrada');
});

test('knowledge entries remain accessible when the evolution report fails', async ({ page }) => {
  const state = await setupApi(page);
  state.knowledgeReportUnavailable = true;
  await page.goto('/admin#knowledge');
  await expect(page.getByRole('alert').filter({ hasText: 'Relatório indisponível.' })).toBeVisible();
  await expect(page.getByText(/2 entradas · 2 tópicos · 3 conexões com tópicos/)).toBeVisible();
  await page.getByRole('button', { name: 'Funções', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Detalhes da entrada' })).toContainText('Resumo real da entrada.');
});

test('editor saves a separate draft and keeps content on conflicts', async ({ page }) => {
  const state = await setupApi(page);
  await page.goto('/admin#knowledge');
  await page.getByRole('button', { name: 'Funções', exact: true }).click();
  await page.getByRole('button', { name: 'Editar rascunho' }).click();
  await page.getByLabel('Resumo para a tutora').fill('Resumo revisado.');
  const editor = page.locator('.ProseMirror[contenteditable="true"]');
  await editor.fill('Conteúdo revisado');
  state.knowledgeDraftConflict = true;
  await page.getByRole('button', { name: 'Salvar rascunho' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'A entrada foi alterada' })).toBeVisible();
  await expect(editor).toContainText('Conteúdo revisado');
  expect(state.knowledgeDrafts).toEqual([]);
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByRole('navigation', { name: 'Módulos administrativos' }).getByRole('button', { name: /Gestão de Usuários/ }).click();
  await expect(editor).toContainText('Conteúdo revisado');
  state.knowledgeDraftConflict = false;
  await page.getByRole('button', { name: 'Salvar rascunho' }).click();
  await expect(page.getByText('Rascunho salvo. Revise antes de publicar.')).toBeVisible();
  expect(state.knowledgeDrafts).toHaveLength(1);
  expect(state.knowledgeDrafts[0]).toMatchObject({
    expectedCurrentVersion: 1, expectedLatestVersion: 1, summary: 'Resumo revisado.',
  });
  expect(state.knowledgeDrafts[0].contentMarkdown).toContain('Conteúdo revisado');
});

test('links and reviewed content are published only after confirmation', async ({ page }) => {
  const state = await setupApi(page);
  await page.goto('/admin#knowledge');
  await page.getByRole('button', { name: 'Funções', exact: true }).click();
  await page.getByRole('button', { name: 'Editar rascunho' }).click();
  await page.getByLabel('Resumo para a tutora').fill('Resumo publicado');
  await page.locator('.ProseMirror[contenteditable="true"]').fill('Nota publicada');
  await page.getByText('Vínculos com outras notas', { exact: false }).click();
  await page.getByLabel('Repetição (repeticao)').check();
  await page.getByRole('button', { name: 'Salvar rascunho' }).click();
  await page.getByRole('button', { name: 'Revisar v2' }).click();
  const review = page.getByRole('region', { name: 'Revisão da versão 2' });
  await expect(review).toContainText('Nota publicada');
  await expect(review).toContainText('repeticao');
  await expect(page.getByText(/0 vínculos publicados/)).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await review.getByRole('button', { name: 'Confirmar publicação' }).click();
  await expect(page.getByText('Versão 2 publicada no banco.')).toBeVisible();
  await expect(page.getByText(/1 vínculos publicados/)).toBeVisible();
  expect(state.knowledgePublishRequests).toEqual([{ reviewHash: 'a'.repeat(64) }]);
  expect(state.knowledgeDrafts[0].linkedSlugs).toEqual(['repeticao']);
});

test('administrator creates a new knowledge entry as a reviewable draft', async ({ page }) => {
  const state = await setupApi(page);
  await page.goto('/admin#knowledge');
  await page.getByRole('button', { name: 'Nova entrada' }).click();
  const form = page.locator('form').filter({ hasText: 'Nova entrada · começa como rascunho' });
  await form.getByLabel('Slug').fill('fundamentos-python');
  await form.getByLabel('Título').fill('Fundamentos de Python');
  await form.getByLabel('Tópicos (separados por vírgula)').fill('python, fundamentos');
  await form.getByLabel('Resumo usado pela tutora').fill('Conceitos básicos da linguagem.');
  await form.getByLabel('Conteúdo Markdown').fill('# Fundamentos\n\nVariáveis e tipos.');
  await form.getByText('Vínculos com outras notas', { exact: false }).click();
  await form.getByLabel('Repetição (repeticao)').check();
  await form.getByRole('button', { name: 'Criar rascunho' }).click();
  await expect(page.getByRole('status')).toContainText('Entrada criada como rascunho');
  await expect(page.getByRole('heading', { name: 'Fundamentos de Python', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Revisar v1' })).toBeVisible();
  expect(state.knowledgeCreatedEntries).toEqual([{
    slug: 'fundamentos-python',
    title: 'Fundamentos de Python',
    topicIds: ['python', 'fundamentos'],
    summary: 'Conceitos básicos da linguagem.',
    contentMarkdown: '# Fundamentos\n\nVariáveis e tipos.',
    linkedSlugs: ['repeticao'],
  }]);
});

test('student cannot render administrative tools or request administrative data', async ({ page }) => {
  const state = await setupApi(page, 'student');
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Área restrita a administradores' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Módulos administrativos' })).toHaveCount(0);
  expect(state.adminCalls).toBe(0);
});

test('administrator navigates all management areas and performs confirmed operations', async ({ page }) => {
  const state = await setupApi(page);
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Central de gestão' })).toBeVisible();
  const navigation = page.getByRole('navigation', { name: 'Módulos administrativos' });
  await navigation.getByRole('button', { name: 'Organizações', exact: true }).click();
  await page.getByLabel('Nome', { exact: true }).fill('Equipe de teste');
  await page.getByLabel('Licenças', { exact: true }).fill('3');
  await page.getByRole('button', { name: 'Criar organização', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Organização criada.');
  await page.getByRole('button', { name: 'Gerenciar membros de Equipe de teste' }).click();
  await page.getByLabel('Nome da organização', { exact: true }).fill('Equipe atualizada');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Salvar organização', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Membros de Equipe atualizada', exact: true })).toBeVisible();
  await page.getByLabel('E-mail do membro').fill('pessoa@example.test');
  await page.getByRole('button', { name: 'Adicionar membro', exact: true }).click();
  await expect(page.getByText('Pessoa da equipe · member')).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Remover membro', exact: true }).click();
  await expect(page.getByText('Nenhum membro.', { exact: true })).toBeVisible();

  await navigation.getByRole('button', { name: 'Certificados', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Certificado de teste', exact: true })).toBeVisible();
  const certificatePreview = page.getByRole('region', { name: 'Prévia do certificado: Certificado de teste' });
  await expect(certificatePreview).toContainText('Pessoa da equipe');
  await expect(certificatePreview).toContainText('Registrado');
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByRole('button', { name: 'Revogar', exact: true }).click();
  expect(state.revocations).toBe(0);
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Revogar', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Revogar', exact: true })).toBeDisabled();
  await expect(certificatePreview).toContainText('Revogado');
  expect(state.revocations).toBe(1);

  await navigation.getByRole('button', { name: 'Atividades', exact: true }).click();
  await page.getByLabel('Curso das atividades').selectOption('course-test');
  await page.getByLabel('Título da atividade').fill('Atividade de teste');
  await page.getByLabel('Slug da atividade').fill('atividade-teste');
  await page.getByLabel('Descrição', { exact: true }).fill('Prática de teste.');
  await page.getByLabel('Código inicial', { exact: true }).fill('print(1)');
  await page.getByLabel('Testes ocultos (somente equipe)', { exact: true }).fill('teste privado');
  await page.getByRole('button', { name: 'Criar atividade', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Atividade de teste', exact: true })).toBeVisible();
  expect(state.activities[0]).toMatchObject({ courseId: 'course-test', hiddenTests: 'teste privado', timeLimitMs: 5000 });
  await page.getByRole('button', { name: 'Editar atividade', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Testes ocultos (somente equipe)', exact: true })).toHaveValue('teste privado');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Excluir atividade', exact: true }).click();
  await expect(page.getByText('Nenhuma atividade neste curso.')).toBeVisible();

  await navigation.getByRole('button', { name: 'Cobrança e assinaturas', exact: true }).click();
  await expect(page.getByText(/Cobranças reais permanecem bloqueadas/)).toBeVisible();
  await navigation.getByRole('button', { name: 'Moderação', exact: true }).click();
  await expect(page.getByText('Nenhuma publicação aguardando moderação.')).toBeVisible();
  await navigation.getByRole('button', { name: 'Mensagens de contato', exact: true }).click();
  await expect(page.getByText('<script>texto não confiável</script>', { exact: true })).toBeVisible();

  await navigation.getByRole('button', { name: /Gestão de Usuários/ }).click();
  await page.getByRole('button', { name: 'Próxima', exact: true }).click();
  await expect(page.getByText('Página 2 de 2', { exact: true })).toBeVisible();
  const filtered = page.waitForRequest((request) => request.url().includes('/admin/users?') && new URL(request.url()).searchParams.get('role') === 'instructor');
  await page.getByRole('button', { name: 'Instrutor', exact: true }).click();
  expect(new URL((await filtered).url()).searchParams.get('page')).toBe('1');
});

test('administrator sees server failures and can retry instead of an empty success state', async ({ page }) => {
  const state = await setupApi(page);
  state.certificateUnavailable = true;
  await page.goto('/admin#certificates');
  await expect(page.locator('main').getByRole('alert')).toContainText('Certificados temporariamente indisponíveis.');
  await expect(page.getByText('Nenhum certificado encontrado.')).toHaveCount(0);
  state.certificateUnavailable = false;
  await page.getByRole('button', { name: 'Tentar novamente', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Certificado de teste', exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Abrir Menu', exact: true }).click();
  const menu = page.getByRole('dialog', { name: 'Menu administrativo' });
  await menu.getByRole('button', { name: 'Mensagens de contato', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mensagens de contato', exact: true })).toBeVisible();
});
