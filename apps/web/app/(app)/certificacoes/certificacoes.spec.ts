import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import CertificacoesPage from './page';
import { makeDomainScores } from './scores';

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
    expect(html).toContain('Esta página não aplica o simulado');
    expect(html).toContain('não garante aprovação');
    expect(html).not.toContain('Alexandre');
    expect(html).not.toContain('Open Badges');
  });
});
