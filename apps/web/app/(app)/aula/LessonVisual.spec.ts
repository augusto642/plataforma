import { describe, expect, it } from 'vitest';
import { readInteractiveLesson, readLessonVisual } from '@plataforma/contracts';

const visual = {
  type: 'concept-flow', title: 'Entrada e saída', objects: ['Entrada', 'Saída'],
  steps: [{ title: 'Entrada', description: 'Recebe o valor.', activeObject: 0 },
    { title: 'Saída', description: 'Mostra o valor.', activeObject: 1 }],
};
const lesson = {
  sections: ['Primeira', 'Segunda'].map((title) => ({ title, content: 'Explicação',
    question: { prompt: 'Qual?', options: ['A', 'B'], correctIndex: 0, explanation: 'Veja a explicação.' } })),
  example: { code: 'print(1)', stdin: '', expectedOutput: '1' },
};

describe('contrato de visualização da aula', () => {
  it('preserva visualização válida e aceita aulas antigas sem visual', () => {
    expect(readInteractiveLesson({ ...lesson, visual })?.visual).toEqual(visual);
    expect(readInteractiveLesson(lesson)).not.toBeNull();
  });

  it('rejeita estados inválidos e objetos duplicados', () => {
    expect(readLessonVisual({ ...visual, objects: ['Entrada', ' entrada '] })).toBeNull();
    expect(readInteractiveLesson({ ...lesson, visual: { ...visual, steps: [{ ...visual.steps[0], activeObject: 2 }, visual.steps[1]] } })).toBeNull();
    expect(readLessonVisual({ ...visual, type: 'script', steps: visual.steps })).toBeNull();
  });
});
