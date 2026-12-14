import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { InstructionsPanel } from './InstructionsPanel';

describe('InstructionsPanel', () => {
  it('mantém o enunciado e exibe a orientação complementar selecionada', () => {
    const html = renderToStaticMarkup(React.createElement(InstructionsPanel, { title: 'Atividade', description: 'Enunciado original', personalizedGuidance: 'Comece pelas entradas.' }));
    expect(html).toContain('Enunciado original');
    expect(html).toContain('Orientação para seu perfil');
    expect(html).toContain('Comece pelas entradas.');
  });

  it('não mostra orientação quando não há variante correspondente', () => {
    const html = renderToStaticMarkup(React.createElement(InstructionsPanel, { title: 'Atividade', description: 'Enunciado original' }));
    expect(html).not.toContain('Orientação para seu perfil');
  });
});
