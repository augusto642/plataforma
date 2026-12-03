import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { StudentHeader } from './StudentHeader';
import { StudentSidebar } from './StudentSidebar';

const session = vi.hoisted(() => ({
  user: null as null | { name: string; xp: number; level: number; streakDays: number; plan: string },
  isCollapsed: false,
}));

vi.mock('../context/AuthContext', () => ({ useAuth: () => session }));
vi.mock('../context/SidebarContext', () => ({
  useSidebar: () => ({ toggleMobileOpen: vi.fn(), toggleCollapsed: vi.fn(), isCollapsed: session.isCollapsed, isMobileOpen: false, closeMobile: vi.fn() }),
}));
vi.mock('next/navigation', () => ({ usePathname: () => '/profile', useRouter: () => ({ replace: vi.fn() }) }));

describe('identidade no cabeçalho', () => {
  it('usa apenas o nome e as iniciais da conta atual ao trocar de usuário', () => {
    session.user = { name: 'Maria Silva', xp: 20, level: 2, streakDays: 1, plan: 'free' };
    const first = renderToStaticMarkup(React.createElement(StudentHeader));
    expect(first).toContain('Maria Silva');
    expect(first).toContain('>MS<');

    session.user = { name: 'João Lima', xp: 50, level: 3, streakDays: 2, plan: 'pro' };
    const second = renderToStaticMarkup(React.createElement(StudentHeader));
    expect(second).toContain('João Lima');
    expect(second).toContain('>JL<');
    expect(second).not.toContain('Maria Silva');
    expect(second).not.toContain('<img');
    expect(second).not.toContain('unsplash.com');
  });

  it('não mostra nome nem avatar de outra conta sem sessão', () => {
    session.user = null;
    const html = renderToStaticMarkup(React.createElement(StudentHeader));
    expect(html).not.toContain('João Lima');
    expect(html).not.toContain('Aluno Dev');
    expect(html).not.toContain('href="/profile"');
    expect(html).not.toContain('<img');
  });

  it('mantém a identidade da sessão na navegação expandida e retraída', () => {
    session.user = { name: 'Maria Silva', xp: 20, level: 2, streakDays: 1, plan: 'free' };
    session.isCollapsed = false;
    const expanded = renderToStaticMarkup(React.createElement(StudentSidebar));
    expect(expanded).toContain('Maria Silva');
    expect(expanded).toContain('>MS<');
    expect(expanded).not.toContain('unsplash.com');
    expect(expanded).not.toContain('>PRO<');
    session.user = { name: 'João Lima', xp: 50, level: 3, streakDays: 2, plan: 'pro' };
    session.isCollapsed = true;
    const collapsed = renderToStaticMarkup(React.createElement(StudentSidebar));
    expect(collapsed).toContain('João Lima');
    expect(collapsed).toContain('>JL<');
    expect(collapsed).not.toContain('Maria Silva');
  });
});
