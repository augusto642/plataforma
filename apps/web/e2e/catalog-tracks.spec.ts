import { expect, test } from '@playwright/test';

test('admin curates and publishes an ordered track without exposing drafts', async ({ page }) => {
  const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
  const slug = `e2e-fundamentos-${Date.now()}`;
  const title = `Trilha E2E ${Date.now()}`;

  const forbidden = await page.request.get(`${api}/catalog-tracks/admin`);
  expect(forbidden.status()).toBe(403);
  expect((await page.request.get(`${api}/catalog-tracks`)).status()).toBe(401);

  await page.context().clearCookies();
  const login = await page.request.post(`${api}/auth/login`, {
    data: { email: 'admin@plataforma.local', password: 'admin12345', adultConfirmed: true },
  });
  expect(login.ok()).toBe(true);

  await page.goto('/admin');
  await page.getByRole('navigation', { name: 'Módulos administrativos' }).getByRole('button', { name: 'Trilhas', exact: true }).click();
  const editor = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Trilhas de cursos' }) });
  await expect(editor.getByText('Nova trilha')).toBeVisible();
  await editor.getByLabel('Título', { exact: true }).fill(title);
  await editor.getByLabel('Slug', { exact: true }).fill(slug);
  await editor.getByLabel('Descrição', { exact: true }).fill('Trilha de teste isolado.');
  await editor.getByRole('checkbox', { name: 'Algoritmos e Estruturas em JavaScript' }).check();
  await editor.getByRole('checkbox', { name: 'Sintaxe Python — Trilha Completa' }).check();
  await editor.getByRole('button', { name: 'Criar rascunho' }).click();
  const trackRow = editor.locator('li').filter({ hasText: title });
  await expect(trackRow).toContainText('Rascunho');

  const tokenResponse = await page.request.post(`${api}/auth/guest-age-eligibility`, { data: { adultConfirmed: true } });
  expect(tokenResponse.ok()).toBe(true);
  const { token } = await tokenResponse.json();
  const publicOptions = { headers: { 'x-age-eligibility-token': token } };
  const draftsHidden = await (await page.request.get(`${api}/catalog-tracks`, publicOptions)).json();
  expect(draftsHidden.some((track: { slug: string }) => track.slug === slug)).toBe(false);

  await trackRow.getByRole('button', { name: 'Editar' }).click();
  await editor.getByRole('button', { name: 'Descer curso 1' }).click();
  await editor.getByRole('checkbox', { name: 'Publicar trilha' }).check();
  await editor.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(trackRow).toContainText('Publicada');
  const tracks = await (await page.request.get(`${api}/catalog-tracks`, publicOptions)).json();
  const published = tracks.find((track: { slug: string }) => track.slug === slug);
  expect(published.courses.map((course: { slug: string }) => course.slug)).toEqual(['introducao-python', 'algoritmos-javascript']);

  await page.goto('/trilhas');
  await page.getByRole('checkbox', { name: /Confirmo que tenho 18 anos/ }).check();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.locator('article').filter({ hasText: title }).getByRole('link', { name: 'Abrir trilha' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  const courseHeadings = page.getByRole('heading', { level: 3 });
  await expect(courseHeadings.nth(0)).toHaveText('Sintaxe Python — Trilha Completa');
  await expect(courseHeadings.nth(1)).toHaveText('Algoritmos e Estruturas em JavaScript');

  const adminTracks = await (await page.request.get(`${api}/catalog-tracks/admin`)).json();
  const current = adminTracks.find((track: { slug: string }) => track.slug === slug);
  const staleUpdate = await page.request.put(`${api}/catalog-tracks/admin/${current.id}`, {
    data: { title: 'Edição antiga', description: current.description, courseIds: current.courses.map((course: { id: string }) => course.id), published: true, version: current.version - 1 },
  });
  expect(staleUpdate.status()).toBe(409);

  await page.goto('/admin');
  await page.getByRole('navigation', { name: 'Módulos administrativos' }).getByRole('button', { name: 'Trilhas', exact: true }).click();
  await trackRow.getByRole('button', { name: 'Editar' }).click();
  await editor.getByRole('checkbox', { name: 'Publicar trilha' }).uncheck();
  await page.route('**/catalog-tracks/admin', async (route) => {
    if (route.request().method() === 'GET') await route.fulfill({ status: 503 });
    else await route.continue();
  });
  await editor.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(editor.getByRole('status')).toContainText('Trilha salva, mas a lista não foi atualizada');
  await expect(editor.getByRole('alert')).toContainText('Não foi possível carregar as trilhas');
  const unpublished = await (await page.request.get(`${api}/catalog-tracks`, publicOptions)).json();
  expect(unpublished.some((track: { slug: string }) => track.slug === slug)).toBe(false);
  await page.unroute('**/catalog-tracks/admin');
  await editor.getByRole('button', { name: 'Tentar novamente' }).click();
  await expect(trackRow).toContainText('Rascunho');
});
