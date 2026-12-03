import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  nivel: 'mid' as string | null,
  area: 'fullstack' as string | null,
}));

vi.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key: string) => (key === 'nivel' ? mocks.nivel : key === 'area' ? mocks.area : null),
  }),
}));
vi.mock('next/image', () => ({
  default: (props: { alt: string }) => React.createElement('img', { alt: props.alt }),
}));
vi.mock('next/link', () => ({
  default: (props: { href: string; children: React.ReactNode }) =>
    React.createElement('a', { href: props.href }, props.children),
}));

import TrilhaIndisponivelPage from './page';
import { resolveUnavailableTrack } from './trackUnavailable';

describe('resolveUnavailableTrack', () => {
  it('resolve nível Pleno e área Full-stack com destaque âmbar', () => {
    const view = resolveUnavailableTrack('mid', 'fullstack');
    expect(view.level).toBe('mid');
    expect(view.levelLabel).toBe('Pleno');
    expect(view.areaTitle).toBe('Full-stack');
    expect(view.accent).toBe('#f59e0b');
    expect(view.headline).toContain('Full-stack');
    expect(view.headline).toContain('Pleno');
  });

  it('resolve nível Júnior e área Back-end com destaque ciano', () => {
    const view = resolveUnavailableTrack('junior', 'backend');
    expect(view.level).toBe('junior');
    expect(view.levelLabel).toBe('Júnior');
    expect(view.areaTitle).toBe('Back-end');
    expect(view.accent).toBe('#22d3ee');
    expect(view.headline).toContain('Back-end');
    expect(view.headline).toContain('Júnior');
  });

  it('usa fallback seguro quando parâmetros são ausentes ou inválidos', () => {
    const view = resolveUnavailableTrack(null, 'desconhecida');
    expect(view.level).toBe('mid');
    expect(view.areaTitle).toBe('Full-stack');
  });
});

describe('TrilhaIndisponivelPage', () => {
  it('exibe apenas a combinação preenchida no formulário sem simulador de protótipo', () => {
    mocks.nivel = 'mid';
    mocks.area = 'fullstack';
    const html = renderToStaticMarkup(React.createElement(TrilhaIndisponivelPage));
    expect(html).toContain('Full-stack · Nível Pleno');
    expect(html).toContain('Ainda não temos uma trilha avançada de Full-stack para Pleno');
    expect(html).not.toContain('Protótipo visual isolado');
    expect(html).not.toContain('Simular nível');
  });
});
