import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CoverageResults, FeedbackResults } from '../components/AdminJobLearningQuality';

describe('qualidade de recomendações por vaga', () => {
  it('identifica vagas e amostras e sinaliza cobertura incompleta', () => {
    const html = renderToStaticMarkup(React.createElement(CoverageResults, { coverage: {
      jobsTruncated: false, activitiesTruncated: true,
      jobs: [{ id: 'j', title: 'Dev', level: 'junior', requirementsTruncated: false, requirements: [
        { skill: 'git', activities: 1, projects: 0, samples: [{ id: 'a', title: 'Git', courseTitle: 'Curso', kind: 'activity' }] },
      ] }],
    } }));
    expect(html).toContain('contagens podem estar incompletas');
    expect(html).toContain('git: 1 atividades');
    expect(html).toContain('Atividade: Git');
    expect(html).toContain('curso: Curso');
  });

  it('identifica prática e vaga do feedback, sem alegar representatividade', () => {
    const html = renderToStaticMarkup(React.createElement(FeedbackResults, { feedback: {
      windowDays: 30, minimumResponses: 3, truncated: false, recommendations: [{
        jobId: 'j', activityId: 'a', jobTitle: 'Dev', activityTitle: 'Git', skill: 'git', helpful: 2, notHelpful: 1,
      }],
    } }));
    expect(html).toContain('Dev · git · Git: 2 úteis · 1 não úteis');
    expect(html).toContain('Votos podem repetir');
    expect(html).toContain('pelo menos 3 respostas');
  });
});
