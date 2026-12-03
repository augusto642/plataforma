import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import RevisaoPage from './page';

const auth = vi.hoisted(() => ({ user: null, isLoading: false }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => auth }));

describe('acesso offline a revisões', () => {
  it('não presume titular quando a sessão não pode ser verificada', () => {
    const html = renderToStaticMarkup(React.createElement(RevisaoPage));
    expect(html).toContain('Não foi possível verificar sua sessão');
    expect(html).toContain('sua fila continua neste navegador');
    expect(html).not.toContain('Sincronizar agora');
  });
});
