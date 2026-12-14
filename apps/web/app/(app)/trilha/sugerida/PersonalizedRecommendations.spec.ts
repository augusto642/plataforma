import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RecommendationResults } from './PersonalizedRecommendations';

describe('recomendações da trilha', () => {
  it('identifica ausência de sinais sem inventar sugestões', () => {
    const html = renderToStaticMarkup(React.createElement(RecommendationResults, {
      result: { status: 'no_market_evidence', objective: null, recommendations: [] },
    }));
    expect(html).toContain('Não há sinais de vagas disponíveis');
    expect(html).not.toContain('Projetos finais nos seus cursos');
  });

  it('separa pesquisa, histórico ausente, projeto acessível e repositório de consulta', () => {
    const html = renderToStaticMarkup(React.createElement(RecommendationResults, {
      result: {
        status: 'ready',
        objective: { careerGoals: ['fullstack'], primaryTechnology: 'python' },
        recommendations: [{
          signal: { skill: 'Python', mentions: 2, sampleSize: 5, sources: ['fonte'], sourceUrls: [], collectedAt: '2025-01-01' },
          topics: ['funcoes'],
          progress: [{ topic: 'funcoes', title: 'Funções', attempts: 0, lastSeen: null, weakSpot: false }],
          practice: null, practiceUnavailableReason: 'Prática não disponível.',
          lessons: [], entries: [],
          projects: [{ id: 'p', courseId: 'c', title: 'Projeto final' }],
          repositories: [{ id: 'r', title: 'Referência', url: 'https://example.com', author: 'Autora', license: 'MIT', topics: ['funcoes'] }],
        }],
      },
    }));
    expect(html).toContain('2 de 5 documentos');
    expect(html).toContain('sem submissões avaliadas');
    expect(html).toContain('/ide?course=c&amp;activity=p');
    expect(html).toContain('Repositórios revisados para consulta');
    expect(html).toContain('licença: MIT');
    expect(html).not.toContain('2 de 5 anúncios');
  });
});
