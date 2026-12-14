import React from 'react';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TrackCatalog } from './track-catalog';

const state = vi.hoisted(() => ({
  catalog: { data: undefined as unknown, isLoading: false, isError: false, error: null as Error | null, refetch: vi.fn() },
  tracks: { data: [] as unknown, isLoading: false, isError: false, error: null as Error | null, refetch: vi.fn() },
  progress: { data: undefined as unknown, isError: false, refetch: vi.fn() },
}));

vi.mock('../../hooks/useCoursesQuery', () => ({
  usePublicCatalogQuery: () => state.catalog,
  usePublicTracksQuery: () => state.tracks,
  useMyProgressQuery: () => state.progress,
}));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'user-1' } }) }));
vi.mock('../../context/SidebarContext', () => ({ useSidebar: () => ({ isCollapsed: false }) }));
vi.mock('../../components/StudentSidebar', () => ({ StudentSidebar: () => null }));
vi.mock('../../components/StudentHeader', () => ({ StudentHeader: () => null }));

function render() {
  return renderToString(React.createElement(TrackCatalog, { onReconfirmEligibility: vi.fn() }));
}

describe('catálogo da jornada', () => {
  beforeEach(() => {
    state.catalog = { data: [], isLoading: false, isError: false, error: null, refetch: vi.fn() };
    state.tracks = { data: [], isLoading: false, isError: false, error: null, refetch: vi.fn() };
    state.progress = { data: undefined, isError: false, refetch: vi.fn() };
  });

  it('apresenta cursos reais sem chamá-los de trilhas', () => {
    state.catalog.data = [{ slug: 'python', title: 'Python', description: 'Introdução', activityCount: 1, activities: [{ title: 'Primeiros passos', language: 'python' }] }];
    const html = render();
    expect(html).toContain('Nenhuma trilha publicada no momento');
    expect(html).toContain('Cursos disponíveis');
    expect(html).toContain('href="/courses/python"');
  });

  it('exibe apenas trilhas recebidas da API', () => {
    const course = { id: '1', slug: 'python', title: 'Python', description: null, activityCount: 1 };
    state.tracks.data = [{ id: 't1', slug: 'base', title: 'Base', description: '', courses: [course, { ...course, id: '2', slug: 'javascript' }] }];
    expect(render()).toContain('href="/trilhas/base"');
    state.tracks.data = [{ id: 't1', courses: [] }];
    expect(render()).toContain('Não foi possível carregar as trilhas');
  });

  it('distingue catálogo vazio, erro e resposta inválida', () => {
    expect(render()).toContain('Nenhum curso publicado no momento');
    state.catalog.isError = true;
    expect(render()).toContain('Não foi possível carregar os cursos');
    state.catalog.isError = false;
    state.catalog.data = { unexpected: true };
    expect(render()).toContain('Não foi possível carregar os cursos');
    state.catalog.data = [{ slug: '', title: 'Curso' }];
    expect(render()).toContain('Não foi possível carregar os cursos');
    state.catalog.data = undefined;
    expect(render()).toContain('Não foi possível carregar os cursos');
  });

  it('informa o carregamento', () => {
    state.catalog.isLoading = true;
    state.catalog.data = undefined;
    expect(render()).toContain('Carregando cursos');
  });
  it('solicita nova confirmação quando a elegibilidade expira', () => {
    state.catalog.isError = true;
    state.catalog.error = new Error('AGE_ELIGIBILITY_REQUIRED');
    expect(render()).toContain('Confirmar novamente');
  });

  it('informa falha de progresso sem esconder os cursos', () => {
    state.catalog.data = [{ slug: 'python', title: 'Python', activities: [] }];
    state.progress.isError = true;
    const html = render();
    expect(html).toContain('Não foi possível carregar seu progresso');
    expect(html).toContain('href="/courses/python"');
    state.progress.isError = false;
    state.progress.data = { coursesProgress: [{ courseId: '1' }] };
    expect(render()).toContain('Não foi possível carregar seu progresso');
  });
});
