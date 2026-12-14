import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ActionWalkthrough } from './ActionWalkthrough';
import { steps } from './lesson-data';

describe('conteúdo demonstrativo de Python', () => {
  it('associa as cenas às linhas e à saída do exemplo de cada etapa', () => {
    for (const step of steps) {
      expect(step.scenes[0].line).toBe(0);
      expect(step.scenes.at(-1)?.output).toBe(step.output);
      expect(step.scenes.every((scene) => scene.line >= 0 && scene.line <= step.example.split('\n').length)).toBe(true);
      expect(step.options[step.correct]).toBeDefined();
      expect(step.lineNotes).toHaveLength(step.example.split('\n').length);
      expect(step.lineNotes.every(Boolean)).toBe(true);
      expect(step.optionFeedback).toHaveLength(step.options.length);
      expect(step.optionFeedback.every((feedback, index) => index === step.correct ? feedback === null : !!feedback)).toBe(true);
    }
  });

  it('identifica a visualização como demonstração do exemplo original', () => {
    const markup = renderToStaticMarkup(React.createElement(ActionWalkthrough, { step: steps[0] }));
    expect(markup).toContain('não executa o código editado');
    expect(markup).toContain('Nenhuma ainda');
    expect(markup).toContain('Próximo passo');
  });
});
