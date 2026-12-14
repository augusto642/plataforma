import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AdminUsersTab } from '../components/AdminUsersTab';
import type { AdminUserRow } from '../types';

const user: AdminUserRow = {
  id: '1', name: 'Pessoa', email: 'pessoa@example.test', role: 'student', plan: 'free',
  xp: 0, level: 1, streakDays: 0, talentVisible: false, giteaUserId: null,
  lastActiveAt: null, createdAt: '2026-01-01', updatedAt: '2026-01-01',
  enrollmentsCount: 0, submissionsCount: 0, instructedCoursesCount: 0, badgesCount: 0,
};

const props = {
  users: [user], total: 101, usersError: null, loading: false, page: 2, totalPages: 2,
  roleFilter: 'student' as const, search: 'Pessoa', mutatingId: null,
  onSearch: vi.fn(), onRoleFilter: vi.fn(), onPage: vi.fn(),
  onUpdateRole: vi.fn(), onUpdatePlan: vi.fn(), onCreateInstructor: vi.fn(),
};

describe('gestão de usuários', () => {
  it('exibe resultados e paginação retornados pelo servidor', () => {
    const html = renderToString(React.createElement(AdminUsersTab, props));
    expect(html).toContain('Pessoa');
    expect(html.replace(/<!-- -->/g, '')).toContain('Página 2 de 2');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('Buscar usuários');
  });

  it('não mostra resultados antigos durante carregamento ou erro', () => {
    expect(renderToString(React.createElement(AdminUsersTab, { ...props, loading: true }))).toContain('Carregando usuários');
    const html = renderToString(React.createElement(AdminUsersTab, { ...props, usersError: 'Falha' }));
    expect(html).toContain('Não foi possível carregar os usuários');
    expect(html).not.toContain('pessoa@example.test');
  });
});
