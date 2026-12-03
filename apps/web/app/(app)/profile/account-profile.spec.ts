import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import ProfilePage from './page';
import PublicProfilePage from './[username]/page';
import { ProfileTab as SettingsProfileTab } from '../settings/components/ProfileTab';

const auth = vi.hoisted(() => ({
  user: null as null | { id: string; name: string; nickname: string; xp: number },
  isLoading: false,
  refreshSession: vi.fn(),
}));

vi.mock('../../context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../../context/SidebarContext', () => ({ useSidebar: () => ({ isCollapsed: false }) }));
vi.mock('../../components/StudentSidebar', () => ({ StudentSidebar: () => null }));
vi.mock('../../components/StudentHeader', () => ({ StudentHeader: () => null }));

describe('perfil da conta', () => {
  it('exibe carregamento e não apresenta identidade ilustrativa', () => {
    auth.isLoading = true;
    auth.user = null;
    const html = renderToStaticMarkup(React.createElement(ProfilePage));
    expect(html).toContain('Carregando seu perfil');
    expect(html).not.toContain('Alexandre');
  });

  it('exibe estado sem sessão e ação para tentar novamente', () => {
    auth.isLoading = false;
    auth.user = null;
    const html = renderToStaticMarkup(React.createElement(ProfilePage));
    expect(html).toContain('Não foi possível identificar sua conta');
    expect(html).toContain('Tentar novamente');
  });

  it('usa a identidade da sessão sem oferecer compartilhamento fictício', () => {
    auth.isLoading = false;
    auth.user = { id: 'student-1', name: 'Maria', nickname: 'maria', xp: 42 };
    const html = renderToStaticMarkup(React.createElement(ProfilePage));
    expect(html).toContain('Maria');
    expect(html).toContain('@maria');
    expect(html).toContain('42');
    expect(html).toContain('Carregando projetos e conquistas');
    expect(html).not.toContain('Compartilhar Perfil');
    expect(html).not.toContain('Alexandre');
  });

  it('não expõe um perfil público simulado', () => {
    const html = renderToStaticMarkup(React.createElement(PublicProfilePage));
    expect(html).toContain('Perfil público indisponível');
    expect(html).not.toContain('Alexandre');
    expect(html).not.toContain('Certificados Oficiais');
  });

  it('renderiza as configurações sem sessão antes da hidratação', () => {
    auth.user = null;
    auth.isLoading = true;
    const html = renderToStaticMarkup(React.createElement(SettingsProfileTab, { onNotify: vi.fn() }));
    expect(html).toContain('Consultando os dados reais');
  });
});
