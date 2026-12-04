import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import RevisaoPage from './page';

const auth = vi.hoisted(() => ({ user: null as { id: string } | null, isLoading: false }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => auth }));

describe('acesso offline a revisões', () => {
  it('não presume titular quando a sessão não pode ser verificada', () => {
    const html = renderToStaticMarkup(React.createElement(RevisaoPage));
    expect(html).toContain('Não foi possível verificar sua sessão');
    expect(html).toContain('sua fila continua neste navegador');
    expect(html).not.toContain('Sincronizar agora');
  });

  it('oferece cópia manual de dados antigos sem vinculá-los à conta', () => {
    auth.user = { id: 'outra-conta' };
    const html = renderToStaticMarkup(React.createElement(RevisaoPage));
    expect(html).toContain('Revisões antigas sem identificação de conta');
    expect(html).toContain('Baixar cópia dos dados antigos');
    expect(html).not.toContain('Sincronizar agora');
    auth.user = null;
  });
});
