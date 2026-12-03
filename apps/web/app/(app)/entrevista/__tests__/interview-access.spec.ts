import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ user: null as null | { id: string }, isLoading: false }));
vi.mock('../../../context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../../../context/SidebarContext', () => ({ useSidebar: () => ({ isCollapsed: false }) }));
vi.mock('../../../components/StudentSidebar', () => ({ StudentSidebar: () => null }));
vi.mock('../../../components/StudentHeader', () => ({ StudentHeader: () => null }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

import EntrevistaPage from '../page';

describe('acesso ao simulador', () => {
  beforeEach(() => {
    auth.user = null;
    auth.isLoading = false;
  });

  it('oferece login sem exibir criação de sessão ao visitante', () => {
    const html = renderToStaticMarkup(React.createElement(EntrevistaPage));
    expect(html).toContain('Entre para treinar entrevistas');
    expect(html).toContain('href="/login"');
    expect(html).not.toContain('Começar Entrevista Agora');
  });

  it('mantém o carregamento enquanto a autenticação está pendente', () => {
    auth.isLoading = true;
    const html = renderToStaticMarkup(React.createElement(EntrevistaPage));
    expect(html).toContain('Carregando entrevistas');
    expect(html).not.toContain('Entre para treinar entrevistas');
  });
});
