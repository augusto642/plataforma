import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SkillPractice } from './SkillEvidence';

vi.mock('../../ide/components/KnowledgeContext', () => ({
  KnowledgeContext: ({ topics, title }: { topics: string[]; title: string }) =>
    React.createElement('p', null, `${title}: ${topics.join(',')}`),
}));
vi.mock('../../ide/components/CuratedReferences', () => ({
  CuratedReferences: ({ topics }: { topics: string[] }) => React.createElement('p', null, `Referências: ${topics.join(',')}`),
}));

describe('conhecimento relacionado à prática de mercado', () => {
  it('usa os conceitos reais da atividade e preserva o acesso à prática', () => {
    const html = renderToStaticMarkup(React.createElement(SkillPractice, {
      signal: { skill: 'Python' }, practice: {
        id: 'a', courseId: 'c', title: 'Funções', objective: 'Praticar funções',
        criterion: 'Passar nos testes', concepts: ['funcoes'],
      },
    }));
    expect(html).toContain('Conhecimento relacionado a Python: funcoes');
    expect(html).toContain('Referências: funcoes');
    expect(html).toContain('/ide?course=c&amp;activity=a');
  });
});
