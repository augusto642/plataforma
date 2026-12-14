import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { InteractiveLesson } from './InteractiveLesson';

const interactiveLesson = {
  sections: ['Conceito', 'Prática'].map((title) => ({ title, content: 'Explicação',
    question: { prompt: 'Qual?', options: ['Sim', 'Não'], correctIndex: 0, explanation: 'Veja o conceito.' } })),
  example: { code: 'print(1)', stdin: '', expectedOutput: '1' },
};

describe('aula interativa', () => {
  it('apresenta a primeira etapa, as opções e o exemplo como prática sem nota', () => {
    const html = renderToStaticMarkup(React.createElement(InteractiveLesson, { activityId: 'id', payload: { interactiveLesson } }));
    expect(html).toContain('Etapa 1 de 2');
    expect(html).toContain('Qual?');
    expect(html).toContain('print(1)');
    expect(html).toContain('não valem nota nem XP');
  });
  it('mantém aulas antigas sem interface interativa e sinaliza dados inválidos', () => {
    expect(renderToStaticMarkup(React.createElement(InteractiveLesson, { activityId: 'id', payload: {} }))).toBe('');
    expect(renderToStaticMarkup(React.createElement(InteractiveLesson, { activityId: 'id', payload: { interactiveLesson: {} } }))).toContain('Não foi possível carregar');
  });
});
