import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RankingControls } from '../components/RankingControls';

const props = {
  mode: 'course' as const,
  onModeChange: () => {},
  courses: [{ id: 'course-1', title: 'Curso real' }],
  selectedCourseId: 'course-1',
  onCourseChange: () => {},
  enrolledCourseIds: ['course-1'],
  searchQuery: '',
  onSearchChange: () => {},
};

describe('controles do ranking', () => {
  it('identifica o escopo selecionado e o curso matriculado', () => {
    const html = renderToStaticMarkup(React.createElement(RankingControls, { ...props, totalParticipants: 2 }));
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('Curso real');
    expect(html).toContain('2 desenvolvedores ranqueados');
  });

  it('não informa contagem vazia antes do carregamento', () => {
    const html = renderToStaticMarkup(React.createElement(RankingControls, { ...props, totalParticipants: null }));
    expect(html).not.toContain('Nenhum participante');
    expect(html).not.toContain('desenvolvedores ranqueados');
  });
});
