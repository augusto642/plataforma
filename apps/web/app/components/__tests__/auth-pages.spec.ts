import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

let mockedPathname = '/login';
let mockedOAuthError: string | null = null;

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
  usePathname: () => mockedPathname,
  useSearchParams: () => ({
    get: (key: string) => (key === 'oauth_error' ? mockedOAuthError : null),
  }),
}));

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    refreshSession: vi.fn(),
  }),
}));

vi.mock('../../lib/analytics', () => ({
  track: vi.fn(),
  trackPageview: vi.fn(),
}));

import LoginPage from '../../(app)/login/page';
import RegisterPage from '../../(app)/register/page';
import {
  isValidEmailFormat,
  validateLoginFields,
  validateRegisterFields,
} from '../auth-validation';

describe('auth-validation — validação inline de /login e /register', () => {
  it('valida formatos de e-mail corretamente', () => {
    expect(isValidEmailFormat('aluna@nexuscode.dev')).toBe(true);
    expect(isValidEmailFormat('  aluna@nexuscode.dev  ')).toBe(true);
    expect(isValidEmailFormat('')).toBe(false);
    expect(isValidEmailFormat('sem-arroba')).toBe(false);
    expect(isValidEmailFormat('a@b')).toBe(false);
  });

  it('retorna mensagens claras no cadastro quando faltam e-mail, senha curta ou qualquer aceite LGPD/18+', () => {
    const empty = validateRegisterFields({
      email: '',
      password: '',
      adultConfirmed: false,
      termsAccepted: false,
      privacyAcknowledged: false,
    });
    expect(empty.email).toContain('Informe seu e-mail');
    expect(empty.password).toContain('Crie uma senha');
    expect(empty.consent).toContain('Termos de Uso');
    expect(empty.consent).toContain('Política de Privacidade');
    expect(empty.consent).toContain('18 anos ou mais');

    const shortPwAndPartialConsent = validateRegisterFields({
      email: 'aluno@teste.dev',
      password: '123',
      adultConfirmed: false,
      termsAccepted: true,
      privacyAcknowledged: true,
    });
    expect(shortPwAndPartialConsent.email).toBeUndefined();
    expect(shortPwAndPartialConsent.password).toContain('faltam 5');
    expect(shortPwAndPartialConsent.consent).toContain('confirmação de 18 anos ou mais');
    expect(shortPwAndPartialConsent.consent).not.toContain('Termos de Uso');

    const valid = validateRegisterFields({
      email: 'aluno@teste.dev',
      password: 'segredo-seguro',
      adultConfirmed: true,
      termsAccepted: true,
      privacyAcknowledged: true,
    });
    expect(valid).toEqual({});
  });

  it('valida campos obrigatórios do login sem falhar em credenciais válidas no formato', () => {
    expect(validateLoginFields('', '')).toEqual({
      email: 'Informe o e-mail da sua conta.',
      password: 'Informe sua senha para entrar.',
    });
    expect(validateLoginFields('invalido', '1234')).toEqual({
      email: 'Informe um e-mail válido (ex.: nome@exemplo.com).',
    });
    expect(validateLoginFields('dev@teste.dev', 'senha')).toEqual({});
  });
});

describe('/login e /register — renderização SSR, skip link, OAuth e LGPD', () => {
  it('renderiza /login com skip link, e-mail/senha, OAuth real, recuperação e zero botões demo', () => {
    mockedPathname = '/login';
    mockedOAuthError = null;
    const html = renderToStaticMarkup(React.createElement(LoginPage));

    const firstAnchor = html.indexOf('<a ');
    expect(html.slice(firstAnchor, firstAnchor + 70)).toContain('href="#main-auth"');
    expect(html).toContain('id="main-auth"');
    expect(html).toContain('Entre na Nexus Code');
    expect(html).toContain('placeholder="seu.email@exemplo.com"');
    expect(html).toContain('href="/recuperar-senha"');
    expect(html).toContain('GitHub');
    expect(html).toContain('Google');
    expect(html).toContain('Privacidade');
    expect(html).not.toContain('Demo');
    expect(html).not.toContain('⚠️');
  });

  it('exibe erro honesto quando /login recebe ?oauth_error=oauth_unavailable', () => {
    mockedPathname = '/login';
    mockedOAuthError = 'oauth_unavailable';
    const html = renderToStaticMarkup(React.createElement(LoginPage));
    expect(html).toContain('role="alert"');
    expect(html).toContain('Entre com e-mail e senha');
    mockedOAuthError = null;
  });

  it('renderiza /register com skip link, medidor de senha, 3 aceites LGPD distintos e OAuth', () => {
    mockedPathname = '/register';
    const html = renderToStaticMarkup(React.createElement(RegisterPage));

    const firstAnchor = html.indexOf('<a ');
    expect(html.slice(firstAnchor, firstAnchor + 70)).toContain('href="#main-auth"');
    expect(html).toContain('id="main-auth"');
    expect(html).toContain('Crie sua conta');
    expect(html).toContain('placeholder="seu.email@exemplo.com"');
    expect(html).toContain('Use pelo menos 8 caracteres.');
    expect(html).toContain('name="adultConfirmed"');
    expect(html).toContain('name="termsAccepted"');
    expect(html).toContain('name="privacyAcknowledged"');
    expect(html).toContain('href="/politica-de-idade"');
    expect(html).toContain('href="/termos"');
    expect(html).toContain('href="/privacidade"');
    expect(html).toContain('>Criar conta<');
    expect(html).toContain('GitHub');
    expect(html).toContain('Google');
    expect(html).not.toContain('⚠️');
  });
});
