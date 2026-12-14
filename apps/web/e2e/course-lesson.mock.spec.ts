import { expect, test, type Page } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

const course = { id: 'course-1', title: 'Python', slug: 'python' };
const example = { code: 'print(1)', stdin: '', expectedOutput: '1' };
const sections = ['Conceito', 'Outro passo'].map((title) => ({
  title, content: `Explicação ${title}`,
  question: { prompt: `Pergunta ${title}?`, options: ['Sim', 'Não'], correctIndex: 0, explanation: 'Explicação da resposta.' },
}));
const visual = { type: 'concept-flow', title: 'Da entrada ao resultado', objects: ['Entrada', 'Resultado'],
  steps: [{ title: 'Primeiro elemento', description: 'Começamos pela entrada.', activeObject: 0 },
    { title: 'Segundo elemento', description: 'Observamos o resultado.', activeObject: 1 }] };
const theory = { id: 'theory-1', title: 'Aula de Python', description: 'Introdução real', language: 'python', course,
  lessonPayload: { activityKind: 'theory', interactiveLesson: { sections, example, visual } } };
const exercise = { id: 'exercise-1', title: 'Exercício de Python', language: 'python', description: 'Resolva', lessonPayload: { activityKind: 'exercise' } };

async function mockApi(page: Page) {
  await page.route('**/users/me', (route) => route.fulfill({ json: { id: 'user-1', name: 'Aluno', role: 'student' } }));
  await page.route('**/activities?*', (route) => route.fulfill({ json: [theory, exercise] }));
  await page.route('**/activities/theory-1', (route) => route.fulfill({ json: theory }));
  await page.route('**/submissions/practice', (route) => route.fulfill({ json: { status: 'passed', kind: 'passed', stdout: '1\n', stderr: '', durationMs: 1 } }));
  await page.route('**/courses', (route) => route.fulfill({ json: [course] }));
}

test('aula real usa conteúdo recebido, exemplo formativo e atividade separada', async ({ page }) => {
  await mockApi(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/aula/theory-1');
  await expect(page.getByRole('heading', { name: 'Aula de Python' })).toBeVisible();
  await expect(page.getByText('Explicação Conceito')).toBeVisible();
  await page.getByLabel('Não', { exact: true }).check();
  await expect(page.getByRole('status').filter({ hasText: 'Ainda não.' })).toBeVisible();
  await page.getByRole('button', { name: 'Próxima etapa' }).click();
  await expect(page.getByText('Explicação Outro passo')).toBeVisible();
  await page.getByRole('button', { name: '← Anterior', exact: true }).click();
  await expect(page.getByLabel('Não', { exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Executar exemplo' }).click();
  await expect(page.getByText('Execução concluída.')).toBeVisible();
  const scene = page.getByRole('region', { name: 'Da entrada ao resultado' });
  await expect(scene.locator('canvas')).toBeVisible();
  await expect(scene.getByText('Entrada · em destaque')).toBeVisible();
  await scene.getByRole('button', { name: 'Próximo passo' }).click();
  await expect(scene.getByText('Resultado · em destaque')).toBeVisible();
  await expect(scene.getByText('Observamos o resultado.')).toBeVisible();
  await expect(page.getByRole('link', { name: /Ir para a atividade/ })).toHaveAttribute('href', '/ide?course=course-1&activity=exercise-1');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('link', { name: /Ir para a atividade/ }).click();
  await expect(page).toHaveURL(/\/ide\?course=course-1&activity=exercise-1$/);
  await page.getByRole('button', { name: '📖 Instruções' }).click();
  await expect(page.getByRole('heading', { name: 'Exercício de Python' })).toBeVisible();
});

test('a visualização funciona sem WebGL e respeita a navegação por passos', async ({ page }) => {
  await mockApi(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null;
        return Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
  await page.goto('/aula/theory-1');
  const scene = page.getByRole('region', { name: 'Da entrada ao resultado' });
  await expect(scene.getByText('Visualização 3D indisponível', { exact: false })).toBeVisible();
  await scene.getByRole('button', { name: 'Próximo passo' }).click();
  await expect(scene.getByText('Resultado · em destaque')).toBeVisible();
  await expect(scene.getByText('Observamos o resultado.')).toBeVisible();
});

test('IDE direciona atividade teórica para página de aula', async ({ page }) => {
  await mockApi(page);
  await page.goto('/ide?course=course-1&activity=theory-1');
  await expect(page).toHaveURL(/\/aula\/theory-1$/);
  await expect(page.getByRole('heading', { name: 'Aula de Python' })).toBeVisible();
});

test('aula sem conteúdo estruturado mantém texto e falha de acesso é informada', async ({ page }) => {
  await mockApi(page);
  await page.route('**/activities/theory-1', (route) => route.fulfill({ json: { ...theory, lessonPayload: { activityKind: 'theory' } } }));
  await page.goto('/aula/theory-1');
  await expect(page.getByText('Introdução real')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Executar exemplo' })).toHaveCount(0);
  await page.route('**/activities/theory-1', (route) => route.fulfill({ status: 403, json: { message: 'Forbidden' } }));
  await page.reload();
  await expect(page.getByRole('alert').filter({ hasText: 'Você não tem acesso' })).toBeVisible();
});
