import React from 'react';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MinhaTrilhaPage from './page';

const state = vi.hoisted(() => ({
  user: { id: 'user-1' } as { id: string } | null,
  authLoading: false,
  progress: { data: undefined as unknown, isLoading: false, isError: false, refetch: vi.fn() },
  knowledgeMap: { data: undefined as unknown, isError: false, refetch: vi.fn() },
}));

vi.mock('../../hooks/useCoursesQuery', () => ({
  useMyProgressQuery: () => state.progress,
  useKnowledgeMapQuery: () => state.knowledgeMap,
}));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: state.user, isLoading: state.authLoading }) }));
vi.mock('../../context/SidebarContext', () => ({ useSidebar: () => ({ isCollapsed: false }) }));
vi.mock('../../components/StudentSidebar', () => ({ StudentSidebar: () => null }));
vi.mock('../../components/StudentHeader', () => ({ StudentHeader: () => null }));
vi.mock('../ide/components/KnowledgeContext', () => ({
  KnowledgeContext: ({ topics, title }: { topics: string[]; title: string }) =>
    React.createElement('div', null, `${title}: ${topics.join(',')}`),
}));

const empty = { xp: 0, level: 1, streakDays: 0, averageScore: 0, totalSubmissionsCount: 0, coursesProgress: [] };
const render = () => renderToString(React.createElement(MinhaTrilhaPage));

describe('minha jornada', () => {
  beforeEach(() => {
    state.user = { id: 'user-1' };
    state.authLoading = false;
    state.progress = { data: empty, isLoading: false, isError: false, refetch: vi.fn() };
    state.knowledgeMap = { data: undefined, isError: false, refetch: vi.fn() };
  });

  it('exibe progresso e métricas dos cursos matriculados', () => {
    state.progress.data = {
      ...empty, xp: 300, streakDays: 2, totalSubmissionsCount: 1, averageScore: 75,
      coursesProgress: [{ courseId: '1', courseTitle: 'Python', slug: 'python', totalActivities: 4, completedActivities: 3, progressPercent: 75 }],
    };
    const html = render();
    expect(html.replace(/<!-- -->/g, '')).toContain('3 de 4 atividades');
    expect(html).toContain('aria-valuenow="75"');
    expect(html).toContain('Nota média das submissões');
    expect(html).toContain('href="/courses/python"');
    expect(html).toContain('não representa o progresso de uma trilha específica');
  });

  it('exibe estado vazio e não inventa nota ou percentual', () => {
    const html = render();
    expect(html).toContain('Você ainda não está matriculado');
    expect(html).toContain('Sem envios');
    expect(html).not.toContain('role="progressbar"');
  });

  it('distingue falha de API, dados inválidos e falta de autenticação', () => {
    state.progress.isError = true;
    expect(render()).toContain('Não foi possível carregar seu progresso');
    state.progress.isError = false;
    state.progress.data = {};
    expect(render()).toContain('Não foi possível carregar seu progresso');
    state.user = null;
    expect(render()).toContain('Entre para acompanhar sua jornada');
  });

  it('informa carregamento e não atribui nota quando faltam notas', () => {
    state.progress.isLoading = true;
    expect(render()).toContain('Carregando seu progresso');
    state.progress.isLoading = false;
    state.progress.data = { ...empty, totalSubmissionsCount: 1 };
    expect(render()).toContain('0% ou sem notas');
  });

  it('apresenta mapa derivado e atalho para revisão vencida', () => {
    state.knowledgeMap.data = {
      skills: [{ skillTag: 'funcoes', title: 'Funções', mastery: 0.6, attempts: 5, weakSpot: false }],
      reviews: {
        total: 1,
        items: [{
          activityId: 'activity-1', activityTitle: 'Revisar funções', courseId: 'course-1',
          courseTitle: 'Python', dueAt: '2026-12-10T12:00:00.000Z', intervalDays: 3,
        }],
      },
    };
    const html = render();
    expect(html).toContain('Mapa de conhecimento');
    expect(html).toContain('Funções');
    expect(html).toContain('Em desenvolvimento');
    expect(html).toContain('href="/ide?course=course-1&amp;activity=activity-1"');
  });

  it('relaciona conhecimento apenas a conceitos frágeis com tentativas', () => {
    state.knowledgeMap.data = {
      skills: [
        { skillTag: 'funcoes', title: 'Funções', mastery: 0.3, attempts: 4, weakSpot: true },
        { skillTag: 'listas', title: 'Listas', mastery: 0.8, attempts: 4, weakSpot: false },
        { skillTag: 'loops', title: 'Laços', mastery: null, attempts: 0, weakSpot: true },
      ],
      reviews: { total: 0, items: [] },
    };
    const html = render();
    expect(html).toContain('Conhecimento para reforçar: funcoes');
    expect(html).not.toContain('Conhecimento para reforçar: funcoes,listas');
  });
});
