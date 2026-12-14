import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PersonalizedPlanContent } from './PersonalizedPlan';

describe('plano personalizado', () => {
  const common = { objective: { careerGoals: ['fullstack'], primaryTechnology: 'python' }, catalog: [], tracksTruncated: false };
  it('shows the next accessible course activity, project and due reviews', () => {
    const html = renderToStaticMarkup(React.createElement(PersonalizedPlanContent, { plan: {
      status: 'ready', ...common, selectedTrack: { slug: 'backend', title: 'Backend' },
      courses: [
        { id: 'course', slug: 'python', title: 'Python', level: 'beginner', access: 'accessible', enrolled: true, truncated: false, steps: [
          { id: 'done', title: 'Primeira', kind: 'activity', topics: [], state: 'passed' },
        ] },
        { id: 'course2', slug: 'api', title: 'APIs', level: 'junior', access: 'accessible', enrolled: true, truncated: false, steps: [
          { id: 'next', title: 'Projeto API', kind: 'project', topics: ['loops'], state: 'attempted' },
        ] },
      ], coursesTruncated: false, next: { kind: 'activity', courseId: 'course2', activityId: 'next' },
      reviews: [{ courseId: 'course', activityId: 'done', title: 'Primeira', dueAt: '2026-01-01T12:00:00Z' }],
    } }));
    expect(html).toContain('Trilha escolhida:');
    expect(html).toContain('/ide?course=course2&amp;activity=next');
    expect(html).toContain('Tentativa não aprovada');
    expect(html).toContain('Projeto final');
    expect(html).toContain('Revisões vencidas');
    expect(html).toContain('/ide?course=course&amp;activity=done');
    expect(html).toContain('aprovação não comprova domínio');
    expect(html).toContain('Níveis da jornada');
    expect(html).toContain('Iniciante: 1 curso');
    expect(html).toContain('Júnior: 1 curso');
    expect(html).toContain('Pleno: nenhum curso classificado');
    expect(html).toContain('não bloqueia o acesso');
  });

  it('links to enrollment without exposing private steps', () => {
    const html = renderToStaticMarkup(React.createElement(PersonalizedPlanContent, { plan: {
      status: 'ready', ...common, selectedTrack: { slug: 'backend', title: 'Backend' },
      courses: [{ id: 'course', slug: 'python', title: 'Python', access: 'enrollment_required' }],
      coursesTruncated: false, next: { kind: 'enrollment', courseId: 'course' }, reviews: [],
    } }));
    expect(html).toContain('necessária matrícula');
    expect(html).toContain('/courses/python');
    expect(html).not.toContain('/ide?');
  });

  it('does not claim completion for a truncated course', () => {
    const html = renderToStaticMarkup(React.createElement(PersonalizedPlanContent, { plan: {
      status: 'ready', ...common, selectedTrack: null,
      courses: [{ id: 'course', slug: 'python', title: 'Python', access: 'accessible', enrolled: true,
        steps: [{ id: 'done', title: 'Atividade', kind: 'activity', topics: [], state: 'passed' }], truncated: true }],
      coursesTruncated: false, next: { kind: 'truncated', courseId: 'course' }, reviews: [],
    } }));
    expect(html).toContain('para ver as demais');
    expect(html).not.toContain('As atividades exibidas dos cursos disponíveis têm aprovação registrada');
  });

  it('shows a profile-matched practice without replacing the next activity', () => {
    const html = renderToStaticMarkup(React.createElement(PersonalizedPlanContent, { plan: {
      status: 'ready', ...common, selectedTrack: null,
      courses: [{ id: 'course', slug: 'python', title: 'Python', access: 'accessible', enrolled: true, truncated: false,
        steps: [{ id: 'next', title: 'Próxima', kind: 'activity', topics: [], state: 'not_started' }] }],
      coursesTruncated: false, next: { kind: 'activity', courseId: 'course', activityId: 'next' }, reviews: [],
      profilePractice: { courseId: 'course', activityId: 'practice', title: 'Prática', technology: 'python', level: 'junior', levelMatches: true },
    } }));
    expect(html).toContain('Próxima sugestão:');
    expect(html).toContain('Prática adicional para sua tecnologia');
    expect(html).toContain('ao nível declarado');
    expect(html).toContain('/ide?course=course&amp;activity=practice');
    expect(html).toContain('não substitui a ordem do curso');
  });
});
