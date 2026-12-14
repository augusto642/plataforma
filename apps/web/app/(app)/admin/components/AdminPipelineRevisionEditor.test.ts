import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AdminPipelineRevisionEditor, parseEditableSnapshot, updateEditableActivity, updatePersonalizedGuidance, updateInteractiveLesson } from './AdminPipelineRevisionEditor';

describe('edição estruturada de revisão', () => {
  const original = JSON.stringify({
    title: 'Etapa', segmentVersion: 2, trackSlug: 'python',
    activities: [{ slug: 'ex', title: 'Exercício', description: 'Original', lessonPayload: { activityKind: 'exercise', contentOrigin: 'llm-generated-draft' } }],
  });
  it('edita a atividade sem descartar campos e proveniência', () => {
    const updated = parseEditableSnapshot(updateEditableActivity(original, 0, 'description', 'Revisado'));
    expect(updated).toMatchObject({ segmentVersion: 2, trackSlug: 'python', activities: [
      { slug: 'ex', description: 'Revisado', lessonPayload: { contentOrigin: 'llm-generated-draft' } },
    ] });
  });
  it('indica JSON inválido sem sobrescrevê-lo', () => {
    const value = '{invalid';
    expect(updateEditableActivity(value, 0, 'title', 'teste')).toBe(value);
    expect(renderToStaticMarkup(React.createElement(AdminPipelineRevisionEditor, { value, onChange: () => undefined }))).toContain('JSON atual é inválido');
  });
  it('edita a orientação sem alterar seu público ou a proveniência', () => {
    const snapshot = JSON.parse(original);
    snapshot.activities[0].lessonPayload.personalizedGuidance = [{ level: 'junior', careerGoals: ['backend'], text: 'Original' }];
    const updated = parseEditableSnapshot(updatePersonalizedGuidance(JSON.stringify(snapshot), 0, 0, 'Revisado'));
    expect(updated).toMatchObject({ activities: [{ lessonPayload: { contentOrigin: 'llm-generated-draft',
      personalizedGuidance: [{ level: 'junior', careerGoals: ['backend'], text: 'Revisado' }] } }] });
  });
  it('revisa a aula interativa sem perder o restante da atividade', () => {
    const lesson = { sections: [{ title: 'Novo' }], example: { code: '' } };
    const updated = parseEditableSnapshot(updateInteractiveLesson(original, 0, lesson));
    expect(updated).toMatchObject({ activities: [{ description: 'Original', lessonPayload: {
      contentOrigin: 'llm-generated-draft', interactiveLesson: lesson,
    } }] });
  });
  it('oferece criação e revisão de visualização sem modificar o conteúdo da aula', () => {
    const snapshot = JSON.parse(original);
    const lesson = {
      sections: [{ title: 'Conceito', content: 'Explicação', question: { prompt: 'Qual?', options: ['A', 'B'], correctIndex: 0, explanation: 'Veja.' } }],
      example: { code: 'print(1)', stdin: '', expectedOutput: '1' },
    };
    snapshot.activities[0].lessonPayload.interactiveLesson = lesson;
    const withoutVisual = JSON.stringify(snapshot);
    expect(renderToStaticMarkup(React.createElement(AdminPipelineRevisionEditor, { value: withoutVisual, onChange: () => undefined }))).toContain('Adicionar visualização 3D');
    const visual = { type: 'concept-flow', title: 'Etapas', objects: ['Entrada', 'Saída'],
      steps: [{ title: 'Entrada', description: 'Recebe.', activeObject: 0 }, { title: 'Saída', description: 'Mostra.', activeObject: 1 }] };
    const updated = updateInteractiveLesson(withoutVisual, 0, { ...lesson, visual });
    expect(parseEditableSnapshot(updated)).toMatchObject({ activities: [{ description: 'Original', lessonPayload: { interactiveLesson: { ...lesson, visual } } }] });
    const html = renderToStaticMarkup(React.createElement(AdminPipelineRevisionEditor, { value: updated, onChange: () => undefined }));
    expect(html).toContain('Revisão da visualização');
    expect(html).toContain('Entrada');
    expect(html).toContain('Objeto destacado');
  });
});
