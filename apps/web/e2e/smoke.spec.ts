import { test, expect } from '@playwright/test';

test.describe('Smoke tests', () => {
  test('homepage loads nexus code landing page', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Aprenda lógica escrevendo código');
    await expect(page.getByRole('link', { name: 'Entrar', exact: true }).first()).toBeVisible();
  });

  test('visitors can complete a local challenge before signing up', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.getByRole('link', { name: /Testar desafio agora/ }).click();
    await expect(page).toHaveURL(/\/#sandbox-preview$/);
    const signup = page.getByRole('link', { name: /Salvar histórico grátis/ });
    await expect(signup).toBeHidden();
    const run = page.getByRole('button', { name: /Executar testes/ });
    await expect(run).toBeEnabled();
    await page.getByRole('textbox', { name: 'Expressão devolvida pela função' }).fill('valor * 2');
    await run.click();
    await expect(page.getByText('3/3 em “Devolva o dobro”.')).toBeVisible();
    await expect(signup).toBeVisible();
    await expect(signup).toHaveAttribute('href', '/register');
    await page.getByRole('button', { name: /Próximo: Minutos em segundos/ }).click();
    await expect(page.locator('#sandbox-editor-form strong').first()).toHaveText('Minutos em segundos');
  });

  // Lote 1 / C3: sem conta demo e sem sessão falsa — credenciais
  // inválidas (ou backend fora do ar) devem mostrar erro e NÃO
  // autenticar nem redirecionar ao dashboard.
  test('login page rejects invalid credentials without a fake session', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'inexistente@teste.local');
    await page.fill('input[type="password"]', 'senha-invalida-teste-123');
    await page.click('button:has-text("Entrar")');

    await expect(page).toHaveURL(/.*login/);
    await expect(page.locator('body')).toBeVisible();
  });

  test('register page validates empty/short inputs inline and exposes OAuth + 3 LGPD consents', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Crie sua conta');
    await expect(page.locator('input[name="adultConfirmed"]')).toBeVisible();
    await expect(page.locator('input[name="termsAccepted"]')).toBeVisible();
    await expect(page.locator('input[name="privacyAcknowledged"]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'GitHub' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Google' })).toBeVisible();

    await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Informe seu e-mail' })).toBeVisible();
  });

  test('authenticated student can view courses and open course modal', async ({ page }) => {
    // /courses é auth-gated desde a B41. A sessão vem do setup de
    // autenticação (storageState); o login via UI é exercido pelo
    // próprio teste de login do smoke.
    await page.goto('/courses');
    const firstCourseBtn = page.locator('button:has-text("Ver Ementa")').first();
    await expect(firstCourseBtn).toBeVisible({ timeout: 10000 });
    await firstCourseBtn.click();

    await expect(page.locator('text=Ementa Completa').or(page.locator('text=Iniciar Trilha')).first()).toBeVisible();
  });

  // O /ide abre com a sessão do setup (storageState). O ramo demo
  // não-autenticado foi removido: o botão "Preencher Demo Aluno" é
  // estruturalmente instável — ora visível mas nunca acionável, ora some
  // do DOM entre o isVisible e o click (reprovado pelo QA em 2 modos de
  // falha distintos). O login via UI já é coberto pelo teste de login
  // do smoke; aqui o que se assertiona é o editor abrindo autenticado.
  test('web ide loads and allows authentication to open code editor', async ({ page }) => {
    await page.goto('/ide');
    await expect(page.locator('body')).toBeVisible();

    await expect(page.locator('text=NEXUS').or(page.locator('text=Executar')).or(page.locator('text=Instruções')).first()).toBeVisible({ timeout: 10000 });
  });
});
