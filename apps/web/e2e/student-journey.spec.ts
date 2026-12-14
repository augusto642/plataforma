import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const origin = process.env.WEB_URL || 'http://localhost:3001';

test.use({ storageState: { cookies: [], origins: [] }, actionTimeout: 15000 });
test.skip(process.env.E2E_REAL_RUNNER !== 'true', 'Requires an isolated, real Piston runner');

async function setCode(page: Page, code: string) {
  const editor = page.locator('.monaco-editor').first();
  await expect(editor).toBeVisible({ timeout: 30000 });
  await editor.click({ timeout: 15000 });
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText(code);
}

test('student practices, submits and sees persisted course progress', async ({ page }) => {
  test.setTimeout(180_000);
  const request = page.request;
  const headers = { origin };
  const register = await request.post(`${api}/auth/register`, {
    headers,
    data: {
      email: `e2e-${randomUUID()}@example.test`,
      name: 'Aluno E2E',
      password: 'Journey-test-password-2026',
      adultConfirmed: true,
      termsAccepted: true,
      privacyAcknowledged: true,
    },
  });
  expect(register.ok(), `registration returned ${register.status()}`).toBeTruthy();

  const coursesResponse = await request.get(`${api}/courses`);
  expect(coursesResponse.ok()).toBeTruthy();
  const courses: Array<{ id: string; slug: string; title: string }> = await coursesResponse.json();
  const course = courses.find((item) => item.slug === 'algoritmos-javascript');
  expect(course).toBeDefined();
  if (!course) throw new Error('Seeded JavaScript course is missing');

  const enrollment = await request.post(`${api}/courses/${course.id}/enroll`, { headers, data: {} });
  expect(enrollment.ok(), `enrollment returned ${enrollment.status()}`).toBeTruthy();

  async function progress() {
    const response = await request.get(`${api}/users/me/progress`);
    expect(response.ok()).toBeTruthy();
    return response.json() as Promise<{
      xp: number;
      coursesProgress: Array<{ courseId: string; completedActivities: number }>;
    }>;
  }
  const before = await progress();
  expect(before.coursesProgress.find((item) => item.courseId === course.id)?.completedActivities).toBe(0);

  await page.goto(`/courses/${course.slug}`);
  const adultConfirmation = page.getByRole('checkbox', { name: /Confirmo que tenho 18 anos/ });
  await adultConfirmation.check();
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Atividades do curso' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: '1. Soma de Dois Números' })).toBeVisible();
  await page.getByRole('link', { name: /Praticar na IDE/ }).click();
  await page.getByRole('button', { name: new RegExp(course.title) }).click();
  await page.getByRole('button', { name: /Soma de Dois Números/ }).click();

  await setCode(page, "console.log('execucao-e2e');\nfunction soma(a, b) { return a - b; }");
  const [practiceResponse] = await Promise.all([
    page.waitForResponse((response) => response.url().endsWith('/submissions/practice') && response.request().method() === 'POST'),
    page.getByRole('button', { name: /Executar Código/ }).click(),
  ]);
  expect(practiceResponse.ok()).toBeTruthy();
  const practice = await practiceResponse.json();
  expect(practice.status, practice.errorMessage).toBe('passed');
  expect(practice.stdout).toContain('execucao-e2e');
  await expect(page.getByText('execucao-e2e', { exact: true })).toBeVisible({ timeout: 60000 });
  expect((await progress()).xp).toBe(before.xp);
  await page.getByRole('button', { name: 'Enviar para avaliação' }).click();
  await expect(page.getByText(/Alguns testes falharam|revise o código e execute novamente/)).toBeVisible({ timeout: 60000 });
  const failed = await progress();
  expect(failed.coursesProgress.find((item) => item.courseId === course.id)?.completedActivities).toBe(0);

  await setCode(page, 'function soma(a, b) { return a + b; }');
  await page.getByRole('button', { name: 'Enviar para avaliação' }).click();
  await expect(page.getByText(/Atividade concluída/)).toBeVisible({ timeout: 60000 });
  await expect.poll(async () => {
    const current = await progress();
    return current.coursesProgress.find((item) => item.courseId === course.id)?.completedActivities;
  }, { timeout: 30000 }).toBe(1);
  const completed = await progress();
  expect(completed.xp).toBeGreaterThan(failed.xp);

  await page.goto('/trilha');
  const courseCard = page.getByRole('article').filter({ has: page.getByRole('heading', { name: course.title }) });
  await expect(courseCard.getByText(/1 de \d+ atividades/)).toBeVisible();
  await page.reload();
  await expect(courseCard.getByText(/1 de \d+ atividades/)).toBeVisible();
});
