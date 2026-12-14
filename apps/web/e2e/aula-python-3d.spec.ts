import { expect, test } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test('a visualização explica o exemplo mesmo com movimento reduzido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/prototype/aula-python');
  const scene = page.getByRole('region', { name: 'Da variável à tela' });
  await expect(scene.locator('canvas')).toBeVisible();
  await expect(scene.getByText('nome = "Ana"')).toBeVisible();
  await expect(scene.getByRole('listitem').getByText('print(nome)')).toBeVisible();
  await expect(scene.getByText('O Python consulta o valor de', { exact: false })).toBeVisible();
  await scene.getByRole('button', { name: 'Rever animação' }).click();
  await expect(scene.getByText('A tela mostra Ana; a variável continua com o mesmo valor.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('a animação mostra a consulta e pode ser reproduzida novamente', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/prototype/aula-python');
  const scene = page.getByRole('region', { name: 'Da variável à tela' });
  await scene.getByRole('button', { name: 'Rever animação' }).click();
  await expect(scene.getByText('O texto está associado à variável nome.')).toBeVisible();
  await expect(scene.getByText('print(nome) consulta o valor; ele continua associado à variável.')).toBeVisible();
  await expect(scene.getByText('A tela mostra Ana; a variável continua com o mesmo valor.')).toBeVisible();
  await scene.getByRole('button', { name: 'Rever animação' }).click();
  await expect(scene.getByText('O texto está associado à variável nome.')).toBeVisible();
});

test('a explicação continua acessível quando WebGL não está disponível', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null;
        return Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
  await page.goto('/prototype/aula-python');
  const scene = page.getByRole('region', { name: 'Da variável à tela' });
  await expect(scene.getByRole('status')).toContainText('Ilustração 3D indisponível');
  await expect(scene.getByText('O Python consulta o valor de', { exact: false })).toBeVisible();
  await expect(scene.getByRole('button', { name: 'Rever animação' })).toHaveCount(0);
});

test('a apostila comenta o exemplo e visualiza cálculo, entrada e condição', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/prototype/aula-python');
  const nav = page.getByRole('navigation', { name: 'Etapas da aula' });
  await nav.getByRole('button', { name: /Textos e números/ }).click();
  const notes = page.getByRole('region', { name: 'Código comentado do exemplo original' });
  await expect(notes.getByText('Calcula pontos + 2', { exact: false })).toBeVisible();
  await page.getByRole('textbox', { name: 'Código de exemplo editável' }).fill('pontos = 100');
  await expect(page.getByText('Disponível para o exemplo original.')).toBeVisible();
  await expect(notes.getByText('pontos = pontos + 2')).toBeVisible();
  const walkthrough = page.getByRole('region', { name: 'Visualização guiada do exemplo' });
  await walkthrough.getByRole('button', { name: 'Próximo passo' }).click();
  await walkthrough.getByRole('button', { name: 'Próximo passo' }).click();
  await expect(walkthrough.getByText('3 + 2', { exact: true })).toBeVisible();
  await expect(walkthrough.getByText('VALOR ASSOCIADO')).toBeVisible();
  await nav.getByRole('button', { name: /Recebendo uma entrada/ }).click();
  await expect(notes.getByText('input() lê a linha digitada', { exact: false })).toBeVisible();
  await expect(walkthrough.getByText('ENTRADA DE EXEMPLO')).toBeVisible();
  await nav.getByRole('button', { name: /Tomando decisões/ }).click();
  await walkthrough.getByRole('button', { name: 'Próximo passo' }).click();
  await walkthrough.getByRole('button', { name: 'Próximo passo' }).click();
  await expect(walkthrough.getByText('5 >= 5', { exact: true })).toBeVisible();
  await expect(walkthrough.getByText('Verdadeiro', { exact: true })).toBeVisible();
  await page.getByLabel('pontos = 5').fill('3');
  await expect(page.getByText('O bloco não é executado; não há saída neste exemplo.')).toBeVisible();
  await page.getByLabel('Qualquer valor esteja guardado em pontos').check();
  await expect(page.getByRole('status').filter({ hasText: 'Não basta haver um valor' })).toBeVisible();
});
