import { expect, test, type Page, type Route } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

const LOOP_SOLUTION = 'pontos = [10, 20, 30]\ntotal = 0\nfor ponto in pontos:\n    total = total + ponto\nprint(total)\n';

function fulfillJson(route: Route, status: number, body: unknown) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    headers: {
      'access-control-allow-origin': route.request().headers().origin ?? '*',
      'access-control-allow-credentials': 'true',
    },
    body: JSON.stringify(body),
  });
}

function execution(overrides: Record<string, unknown>) {
  return { status: 'passed', kind: 'passed', durationMs: 37, stdout: '', stderr: '', ...overrides };
}

async function mockSandbox(page: Page, respond: (code: string) => { status?: number; body: unknown }) {
  const requests: unknown[] = [];
  await page.route('**/auth/refresh', (route) => fulfillJson(route, 401, { message: 'Unauthorized' }));
  await page.route('**/submissions/playground', (route) => {
    const payload = route.request().postDataJSON() as { code: string };
    requests.push(payload);
    const response = respond(payload.code);
    return fulfillJson(route, response.status ?? 200, response.body);
  });
  return requests;
}

test('a leitura guiada sincroniza a figura e a página abre sem chamar a API', async ({ page }) => {
  const apiRequests: string[] = [];
  page.on('request', (request) => {
    if (/\/(submissions|auth|courses|admin)\//.test(new URL(request.url()).pathname)) apiRequests.push(request.url());
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/prototype/aula-viva');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Repita sem copiar e colar');

  const figure = page.getByRole('complementary', { name: 'Visualização do trecho em leitura' });
  await expect(figure).toBeVisible();
  await page.getByRole('heading', { name: 'O corpo: o que se repete' }).evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await expect(figure).toContainText('0 + 12 = 12');
  await expect(figure).toContainText('linha 4');
  await page.getByRole('heading', { name: 'Uma única saída' }).evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await expect(figure).toContainText('print(total) mostra 25 na tela.');

  const anatomy = page.getByRole('group', { name: 'Partes da linha do for e do corpo do laço' });
  await anatomy.getByRole('button', { name: /Dois-pontos/ }).click();
  await expect(page.getByText('Sem ele, o Python acusa SyntaxError.', { exact: false })).toBeVisible();
  expect(apiRequests).toEqual([]);
});

test('o exemplo explorável recalcula a simulação e comenta o palpite', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/prototype/aula-viva');
  const explore = page.locator('#explore');
  await expect(explore.locator('canvas')).toBeVisible();

  await explore.getByRole('button', { name: 'Aumentar o 1º preço (12)' }).click();
  await expect(explore.getByText('precos = [13, 8, 5]')).toBeVisible();
  await explore.getByLabel('Seu palpite').fill('5');
  await explore.getByRole('button', { name: 'Conferir palpite' }).click();
  await expect(explore.getByText('Esse é o último valor que preco recebe.', { exact: false })).toBeVisible();
  await explore.getByLabel('Seu palpite').fill('26');
  await explore.getByRole('button', { name: 'Conferir palpite' }).click();
  await expect(explore.getByText('Isso: 0 + 13 + 8 + 5 = 26.', { exact: false })).toBeVisible();

  for (let step = 0; step < 4; step++) await explore.getByRole('button', { name: 'Avançar' }).click();
  await expect(explore.getByText('Volta 1: total passa a valer 13')).toBeVisible();
  await expect(explore.getByText('0 + 13 = 13')).toBeVisible();

  for (const label of [/Remover o 1º preço/, /Remover o 1º preço/, /Remover o 1º preço/]) {
    await explore.getByRole('button', { name: label }).click();
  }
  await expect(explore.getByText('precos = []')).toBeVisible();
  await explore.getByRole('slider').fill('4');
  await expect(explore.getByText('print(total) mostra 0 na tela.')).toBeVisible();
  await explore.getByRole('button', { name: '← Voltar' }).click();
  await expect(explore.getByText('o corpo do laço não é executado nenhuma vez', { exact: false })).toBeVisible();
});

test('a aula e os exercícios ficam em páginas separadas com navegação de volta', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/prototype/aula-viva');
  await expect(page.getByRole('textbox', { name: 'Código do exercício 1' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Ir para os exercícios' }).click();
  await expect(page).toHaveURL(/\/prototype\/aula-viva\/exercicios$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pratique laços for');
  await expect(page.getByRole('textbox', { name: 'Código do exercício 1' })).toBeVisible();
  await expect(page.getByText('Ao sair desta página, suas alterações serão perdidas.', { exact: false })).toBeVisible();
  await page.getByRole('main').getByRole('link', { name: 'Voltar à aula' }).click();
  await expect(page).toHaveURL(/\/prototype\/aula-viva$/);
  await expect(page.locator('#explore')).toBeVisible();
});

test('os exercícios enviam o código ao sandbox e explicam cada resultado', async ({ page }) => {
  let mode: 'run' | 'error' | 'unavailable' | 'unauthenticated' = 'run';
  const requests = await mockSandbox(page, (code) => {
    if (mode === 'unauthenticated') return { status: 401, body: { message: 'Unauthorized' } };
    if (mode === 'unavailable') {
      return { body: execution({ status: 'error', kind: 'sandbox_unavailable', errorMessage: 'A fila de execução está cheia. Tente novamente mais tarde.' }) };
    }
    if (mode === 'error') {
      return { body: execution({ status: 'failed', kind: 'runtime_error', stderr: 'Traceback (most recent call last):\n  File "main.py", line 4, in <module>\nNameError: name \'pontoo\' is not defined\n' }) };
    }
    return { body: execution({ stdout: code.includes('for ') ? '60\n' : '0\n' }) };
  });
  await page.goto('/prototype/aula-viva/exercicios');
  const exercise = page.getByRole('region', { name: 'Some os pontos das fases' });
  const editor = exercise.getByRole('textbox', { name: 'Código do exercício 1' });
  const run = exercise.getByRole('button', { name: 'Executar no sandbox' });
  const result = exercise.getByRole('status');

  await run.click();
  await expect(result).toContainText('A saída ainda não é a esperada.');
  await expect(result).toContainText('total continuou em 0.');
  expect(requests[0]).toMatchObject({ language: 'python', stdin: '' });

  await editor.fill('for ponto in pontos:');
  await editor.press('Enter');
  await editor.pressSequentially('total = total + ponto');
  await expect(editor).toHaveValue('for ponto in pontos:\n    total = total + ponto');
  await editor.press('Tab');
  await expect(editor).toHaveValue('for ponto in pontos:\n    total = total + ponto    ');
  await editor.press('Escape');
  await editor.press('Tab');
  await expect(editor).not.toBeFocused();

  await editor.fill(LOOP_SOLUTION);
  await editor.press('Control+Enter');
  await expect(result).toContainText('Saída correta, e com um laço.');
  await expect(result).toContainText('Executado no sandbox em 37 ms.');
  expect(requests.at(-1)).toEqual({ language: 'python', code: LOOP_SOLUTION, stdin: '' });

  mode = 'error';
  await run.click();
  await expect(result).toContainText('NameError na linha 4');
  await expect(result).toContainText("name 'pontoo' is not defined");

  mode = 'unavailable';
  await run.click();
  await expect(result).toContainText('O sandbox está indisponível agora.');
  await expect(result).toContainText('Seu código não foi executado e nada foi avaliado.');
  await expect(result).not.toContainText('SAÍDA DO SEU PROGRAMA');

  mode = 'unauthenticated';
  await run.click();
  await expect(result).toContainText('Entre na sua conta para executar.');
  await expect(result.getByRole('link', { name: 'Entrar na plataforma' })).toHaveAttribute('href', '/login');

  await exercise.getByRole('button', { name: 'Preciso de uma dica' }).click();
  await expect(exercise.getByText('Que linha pede ao Python para passar por cada item de pontos?', { exact: false })).toBeVisible();
  await expect(exercise.getByText('O corpo do laço fica na linha de baixo', { exact: false })).toHaveCount(0);
});

test('em telas estreitas e sem WebGL a aula continua completa', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null;
        return Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/prototype/aula-viva');
  await expect(page.getByRole('complementary', { name: 'Visualização do trecho em leitura' })).toBeHidden();
  await expect(page.locator('#entenda article').first().getByText('precos = [12, 8, 5]')).toBeVisible();

  const explore = page.locator('#explore');
  await expect(explore.getByText('Bancada 3D indisponível neste dispositivo.', { exact: false })).toBeVisible();
  for (let step = 0; step < 3; step++) await explore.getByRole('button', { name: 'Avançar' }).click();
  await expect(explore.getByRole('list', { name: 'Itens da lista precos' }).getByText('preco', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
