import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  apiFetch: vi.fn(),
  auth: { user: { id: 'u1' } as null | { id: string }, refreshSession: vi.fn() },
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock('../../lib/apiClient', () => ({ apiFetch: mocks.apiFetch }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => mocks.auth }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
  useSearchParams: () => ({
    get: (key: string) => (key === 'area' ? 'backend' : key === 'ritmo' ? '10h' : null),
  }),
}));
vi.mock('next/image', () => ({
  default: (props: { alt: string }) => React.createElement('img', { alt: props.alt }),
}));
vi.mock('next/link', () => ({
  default: (props: { href: string; children: React.ReactNode }) =>
    React.createElement('a', { href: props.href }, props.children),
}));

import { loadRegistrationChallenge, submitLevelExplanation } from './diagnosticClient';
import DiagnosticoNivelPage from './page';

describe('diagnosticClient', () => {
  beforeEach(() => {
    mocks.apiFetch.mockReset();
  });

  it('carrega desafio real da API usando token de elegibilidade', async () => {
    mocks.apiFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ token: 'age-tok' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'reg-python-v1',
          language: 'python',
          languageLabel: 'Python',
          title: 'Filtrar ativos',
          prompt: 'Explique a função.',
          codeSnippet: 'def f(): pass',
          hint: 'Observe o retorno.',
        }),
      });

    const { challenge, token } = await loadRegistrationChallenge(true, 'python');
    expect(token).toBe('age-tok');
    expect(challenge.id).toBe('reg-python-v1');
    expect(challenge.code).toBe('def f(): pass');
    expect(mocks.apiFetch).toHaveBeenNthCalledWith(
      2,
      '/auth/registration-challenge?programmed=true&language=python',
      { headers: { 'x-age-eligibility-token': 'age-tok' } },
    );
  });

  it('usa fallback local quando a API falha ao avaliar explicação', async () => {
    mocks.apiFetch.mockRejectedValueOnce(new Error('offline'));
    const res = await submitLevelExplanation({
      hasProgrammedBefore: true,
      language: 'javascript',
      challengeId: 'reg-javascript-v1',
      explanation: 'A função percorre a lista com filter, verifica condição e retorna o resultado.',
      cachedToken: 'age-tok',
    });
    expect(res.source).toBe('heuristic');
    expect(['Iniciante', 'Júnior', 'Pleno', 'Sênior']).toContain(res.level);
  });

  it('preserva proveniência llm quando a API retorna avaliação por IA', async () => {
    mocks.apiFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        detectedLevel: 'mid',
        feedback: 'Boa leitura do fluxo e casos de borda.',
        detectedConcepts: ['Filtragem', 'Casos de borda'],
        source: 'llm',
      }),
    });
    const res = await submitLevelExplanation({
      hasProgrammedBefore: true,
      language: 'javascript',
      challengeId: 'reg-javascript-v1',
      explanation: 'Filtra usuários ativos e remove duplicados.',
      cachedToken: 'age-tok',
    });
    expect(res.source).toBe('llm');
    expect(res.experienceLevel).toBe('mid');
    expect(res.level).toBe('Pleno');
  });
});

describe('DiagnosticoNivelPage', () => {
  it('renderiza o passo inicial de produção sem aviso de protótipo', () => {
    const html = renderToStaticMarkup(React.createElement(DiagnosticoNivelPage));
    expect(html).toContain('Você já programou antes?');
    expect(html).toContain('Não, nunca programei');
    expect(html).toContain('Sim, já programei');
    expect(html).toContain('aria-label="Etapas do diagnóstico"');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).not.toContain('Protótipo visual isolado');
  });
});
