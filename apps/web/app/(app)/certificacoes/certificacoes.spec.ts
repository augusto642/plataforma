import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import CertificacoesPage from './page';
import { makeDomainScores } from './scores';
import { MinhasCertificacoesView, certificateKindLabel, type StudentCertificate } from './minhas-certificacoes';
import { MinhasMedalhasView, type StudentBadge } from './minhas-medalhas';

describe('registro de resultados por domínio', () => {
  it('envia os números informados, inclusive zero acertos', () => {
    expect(makeDomainScores(['A', 'B'], {
      A: { correct: '0', total: '4' },
      B: { correct: '3', total: '5' },
    })).toEqual({ scores: { A: { correct: 0, total: 4 }, B: { correct: 3, total: 5 } } });
  });

  it('não interpreta campos vazios como zero', () => {
    expect(makeDomainScores(['A'], { A: { correct: '', total: '4' } })).toHaveProperty('error');
    expect(makeDomainScores(['A'], { A: { correct: '0', total: '' } })).toHaveProperty('error');
  });

  it.each([
    ['-1', '4'], ['5', '4'], ['1', '0'], ['1.5', '4'], ['1', '2.5'],
  ])('rejeita acertos %s e total %s inválidos', (correct, total) => {
    expect(makeDomainScores(['A'], { A: { correct, total } })).toHaveProperty('error');
  });

  it('exige ao menos um domínio', () => {
    expect(makeDomainScores([], {})).toHaveProperty('error');
  });
});

describe('página de certificações', () => {
  it('apresenta carregamento e esclarece o escopo do relatório', () => {
    const html = renderToStaticMarkup(React.createElement(CertificacoesPage));
    expect(html).toContain('Carregando exames');
    expect(html).toContain('Carregando tentativas');
    expect(html).toContain('Carregando certificados');
    expect(html).toContain('Carregando medalhas');
    expect(html).toContain('Esta página não aplica o simulado');
    expect(html).toContain('não garante aprovação');
    expect(html).not.toContain('Alexandre');
    expect(html).not.toContain('Open Badges');
  });
});

const certificate: StudentCertificate = {
  id: 'c1',
  code: 'ABC123',
  kind: 'module',
  refId: 'course-1',
  title: 'Lógica de programação',
  issuedAt: '2026-03-10T12:00:00.000Z',
  revokedAt: null,
};

describe('meus certificados', () => {
  it('rotula o tipo, a data, o código e o link de verificação', () => {
    const html = renderToStaticMarkup(React.createElement(MinhasCertificacoesView, {
      state: 'ready',
      certificates: [certificate],
      verificationBase: 'https://app.example.com/',
      onRetry: () => {},
    }));
    expect(html).toContain('Módulo');
    expect(html).toContain('Lógica de programação');
    expect(html).toContain('Código ABC123');
    expect(html).toContain('href="https://app.example.com/certificados/ABC123"');
  });

  it('mostra estado vazio quando não há certificados', () => {
    const html = renderToStaticMarkup(React.createElement(MinhasCertificacoesView, {
      state: 'ready',
      certificates: [],
      verificationBase: '',
      onRetry: () => {},
    }));
    expect(html).toContain('Você ainda não tem certificados emitidos.');
  });

  it('oferece nova tentativa quando a carga falha', () => {
    const html = renderToStaticMarkup(React.createElement(MinhasCertificacoesView, {
      state: 'error',
      certificates: [],
      verificationBase: '',
      onRetry: () => {},
    }));
    expect(html).toContain('Não foi possível carregar seus certificados.');
    expect(html).toContain('Tentar novamente');
  });

  it('usa rótulo genérico para tipos desconhecidos', () => {
    expect(certificateKindLabel('track')).toBe('Trilha');
    expect(certificateKindLabel('unknown')).toBe('Certificado');
  });
});

const badge: StudentBadge = {
  id: 'b1',
  badgeCode: 'first-steps',
  title: 'Primeiros passos',
  description: 'Concluiu a primeira atividade.',
  icon: '🏁',
  unlockedAt: '2026-03-10T12:00:00.000Z',
};

describe('minhas medalhas', () => {
  it('lista medalhas reais com título, descrição e data de desbloqueio', () => {
    const html = renderToStaticMarkup(React.createElement(MinhasMedalhasView, {
      state: 'ready',
      badges: [badge],
      onRetry: () => {},
    }));
    expect(html).toContain('Primeiros passos');
    expect(html).toContain('Concluiu a primeira atividade.');
    expect(html).toContain('Desbloqueada em 10/03/2026');
    expect(html).toContain('🏁');
    expect(html).not.toContain('/badges/');
  });

  it('mostra estado vazio quando não há medalhas', () => {
    const html = renderToStaticMarkup(React.createElement(MinhasMedalhasView, {
      state: 'ready',
      badges: [],
      onRetry: () => {},
    }));
    expect(html).toContain('Você ainda não desbloqueou medalhas.');
  });

  it('oferece nova tentativa quando a carga falha', () => {
    const html = renderToStaticMarkup(React.createElement(MinhasMedalhasView, {
      state: 'error',
      badges: [],
      onRetry: () => {},
    }));
    expect(html).toContain('Não foi possível carregar suas medalhas.');
    expect(html).toContain('Tentar novamente');
  });
});
