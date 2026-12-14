import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { adminModules, isAdminTab } from '../navigation';
import { AdminControlCenter } from '../components/AdminControlCenter';
import { AdminSidebar } from '../components/AdminSidebar';

vi.mock('../../../context/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('../../../components/Logo', () => ({ default: () => null }));

describe('central administrativa', () => {
  it('disponibiliza as áreas de gestão sem misturar certificados com auditoria', () => {
    const html = renderToString(React.createElement(AdminControlCenter, { onNavigate: vi.fn() }));
    for (const entry of adminModules.filter((entry) => entry.id !== 'overview')) expect(html).toContain(entry.label.replace('&', '&amp;'));
    expect(isAdminTab('organizations')).toBe(true);
    expect(isAdminTab('unknown')).toBe(false);
  });

  it('mantém menu rolável e identifica a área selecionada', () => {
    const html = renderToString(React.createElement(AdminSidebar, {
      currentTab: 'certificates', onSelectTab: vi.fn(), usersCount: 0, coursesCount: 0, instructorsCount: 0,
      mobileOpen: false, onCloseMobile: vi.fn(),
    }));
    expect(html).toContain('overflow-y-auto');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('Mensagens de contato');
  });
});
