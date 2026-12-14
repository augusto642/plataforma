import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { JobLearning } from '../../lib/talent';
import { JobLearningContent } from './JobLearningDetails';

const result: JobLearning = {
  job: {
    id: 'job', title: 'Desenvolvedor', skills: ['git'], level: 'junior', source: 'aggregated',
    externalUrl: null, company: null, postedAt: '2026-01-02T00:00:00Z', expiresAt: '2099-01-01T00:00:00Z',
  },
  requirementsTruncated: false, activitiesTruncated: false, evidenceTruncated: false,
  requirements: [{
    skill: 'git', evidence: 'no_passed', evidenceLevels: [],
    activities: [{ id: 'activity', courseId: 'course', title: 'Git básico', kind: 'activity', state: 'not_started', courseLevel: 'junior', levelFit: 'same' }],
    projects: [{ id: 'project', courseId: 'course', title: 'Projeto Git', kind: 'project', state: 'passed', courseLevel: 'unclassified', levelFit: 'unknown' }],
  }],
};

describe('práticas por vaga', () => {
  it('mostra fonte ausente, evidência, estados e links para práticas', () => {
    const html = renderToStaticMarkup(React.createElement(JobLearningContent, { result }));
    expect(html).toContain('Link da fonte não disponível');
    expect(html).toContain('Nenhuma aprovação com tag correspondente');
    expect(html).toContain('/ide?course=course&amp;activity=activity');
    expect(html).toContain('não iniciada');
    expect(html).toContain('Próximo passo');
    expect(html).toContain('Projeto: Projeto Git');
    expect(html).toContain('aprovada');
    expect(html).toContain('não comprova domínio');
    expect(html).toContain('curso: júnior');
  });

  it('informa histórico incompleto, limites e link da fonte', () => {
    const html = renderToStaticMarkup(React.createElement(JobLearningContent, { result: {
      ...result,
      job: { ...result.job, externalUrl: 'https://example.com/vaga' },
      evidenceTruncated: true,
      requirements: [{ ...result.requirements[0], evidence: 'unknown', activities: [], projects: [] }],
    } }));
    expect(html).toContain('href="https://example.com/vaga"');
    expect(html).toContain('Não foi possível verificar todo o histórico');
    expect(html).toContain('A busca foi limitada');
    expect(html).toContain('Nenhuma prática relacionada disponível');
  });

  it('não mostra links de fonte inseguros', () => {
    const html = renderToStaticMarkup(React.createElement(JobLearningContent, { result: {
      ...result, job: { ...result.job, externalUrl: 'javascript:alert(1)' }, requirementsTruncated: true,
    } }));
    expect(html).not.toContain('javascript:');
    expect(html).toContain('Link da fonte não disponível');
    expect(html).toContain('A busca foi limitada');
  });

  it('não sugere como próximo passo uma prática aprovada ou em avaliação', () => {
    const html = renderToStaticMarkup(React.createElement(JobLearningContent, { result: {
      ...result,
      requirements: [{ ...result.requirements[0], activities: [
        { ...result.requirements[0].activities[0], state: 'evaluating' },
      ] }],
    } }));
    expect(html).not.toContain('Próximo passo');
    expect(html).toContain('em avaliação');
  });
});
