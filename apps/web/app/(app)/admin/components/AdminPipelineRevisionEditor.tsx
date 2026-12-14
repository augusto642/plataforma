'use client';

import React from 'react';

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function parseEditableSnapshot(value: string): (JsonObject & { activities: JsonObject[] }) | null {
  try {
    const snapshot: unknown = JSON.parse(value);
    if (!isObject(snapshot) || !Array.isArray(snapshot.activities) || !snapshot.activities.every(isObject)) return null;
    return { ...snapshot, activities: snapshot.activities };
  } catch {
    return null;
  }
}

export function updateEditableActivity(value: string, index: number, field: string, next: string): string {
  const snapshot = parseEditableSnapshot(value);
  if (!snapshot || index < 0 || index >= snapshot.activities.length || !fields.some(([name]) => name === field)) return value;
  const activities = snapshot.activities.map((activity, position) => position === index ? { ...activity, [field]: next } : activity);
  return JSON.stringify({ ...snapshot, activities }, null, 2);
}

function updateNegativeSolutions(value: string, index: number, solutions: string[]) {
  const snapshot = parseEditableSnapshot(value);
  if (!snapshot) return value;
  const activities = snapshot.activities.map((activity, position) => position === index ? { ...activity, negativeSolutions: solutions } : activity);
  return JSON.stringify({ ...snapshot, activities }, null, 2);
}

export function updatePersonalizedGuidance(value: string, index: number, guidanceIndex: number, text: string): string {
  const snapshot = parseEditableSnapshot(value);
  if (!snapshot) return value;
  const activity = snapshot.activities[index];
  if (!activity || !isObject(activity.lessonPayload) || !Array.isArray(activity.lessonPayload.personalizedGuidance)) return value;
  const variants = activity.lessonPayload.personalizedGuidance;
  if (!isObject(variants[guidanceIndex])) return value;
  const guidance = variants.map((item, position) => position === guidanceIndex && isObject(item) ? { ...item, text } : item);
  const activities = snapshot.activities.map((item, position) => position === index
    ? { ...item, lessonPayload: { ...activity.lessonPayload as JsonObject, personalizedGuidance: guidance } } : item);
  return JSON.stringify({ ...snapshot, activities }, null, 2);
}

export function updateInteractiveLesson(value: string, index: number, lesson: JsonObject): string {
  const snapshot = parseEditableSnapshot(value);
  const activity = snapshot?.activities[index];
  if (!snapshot || !activity || !isObject(activity.lessonPayload)) return value;
  const activities = snapshot.activities.map((item, position) => position === index
    ? { ...item, lessonPayload: { ...activity.lessonPayload as JsonObject, interactiveLesson: lesson } } : item);
  return JSON.stringify({ ...snapshot, activities }, null, 2);
}

function InteractiveLessonEditor({ lesson, onChange }: { lesson: JsonObject; onChange: (lesson: JsonObject) => void }) {
  if (!Array.isArray(lesson.sections) || !isObject(lesson.example)) {
    return <p role="alert">A estrutura da aula interativa é inválida; corrija-a na edição avançada.</p>;
  }
  const sections: unknown[] = lesson.sections;
  const example = lesson.example;
  const visual = isObject(lesson.visual) ? lesson.visual : null;
  const updateSection = (index: number, patch: JsonObject) => onChange({ ...lesson,
    sections: sections.map((entry, position) => position === index && isObject(entry) ? { ...entry, ...patch } : entry) });
  const field = (label: string, value: unknown, update: (next: string) => void) =>
    <label className="block text-xs text-zinc-300">{label}
      <textarea className="mt-1 w-full rounded border border-zinc-700 bg-zinc-900 p-2 text-white" rows={3}
        value={typeof value === 'string' ? value : ''} onChange={(event) => update(event.target.value)} />
    </label>;
  return <section className="space-y-3 rounded border border-zinc-700 p-3">
    <h3 className="text-sm font-semibold text-white">Aula interativa</h3>
    <p className="text-xs text-zinc-300">Revise as perguntas e a saída do exemplo. As respostas são públicas e formativas.</p>
    {sections.map((entry, index) => {
      if (!isObject(entry) || !isObject(entry.question) || !Array.isArray(entry.question.options)) {
        return <p role="alert" key={index}>Etapa inválida; corrija-a na edição avançada.</p>;
      }
      const question = entry.question;
      const options = entry.question.options;
      const updateQuestion = (patch: JsonObject) => updateSection(index, { question: { ...question, ...patch } });
      return <div key={index} className="space-y-2 rounded border border-zinc-700 p-3">
        <h4 className="text-sm text-white">Etapa {index + 1}</h4>
        {field('Título da etapa', entry.title, (text) => updateSection(index, { title: text }))}
        {field('Explicação', entry.content, (text) => updateSection(index, { content: text }))}
        {field('Pergunta', question.prompt, (text) => updateQuestion({ prompt: text }))}
        {options.map((option, optionIndex) => <React.Fragment key={optionIndex}>
          {field(`Opção ${optionIndex + 1}`, option, (text) => updateQuestion({ options: options.map((item, i) => i === optionIndex ? text : item) }))}
        </React.Fragment>)}
        <label className="block text-xs text-zinc-300">Resposta correta
          <select className="mt-1 w-full rounded border border-zinc-700 bg-zinc-900 p-2 text-white" value={typeof question.correctIndex === 'number' ? question.correctIndex : ''}
            onChange={(event) => updateQuestion({ correctIndex: Number(event.target.value) })}>
            {options.map((_, optionIndex) => <option key={optionIndex} value={optionIndex}>Opção {optionIndex + 1}</option>)}
          </select>
        </label>
        {field('Feedback', question.explanation, (text) => updateQuestion({ explanation: text }))}
      </div>;
    })}
    {field('Código do exemplo', example.code, (text) => onChange({ ...lesson, example: { ...example, code: text } }))}
    {field('Entrada do exemplo', example.stdin, (text) => onChange({ ...lesson, example: { ...example, stdin: text } }))}
    {field('Saída esperada', example.expectedOutput, (text) => onChange({ ...lesson, example: { ...example, expectedOutput: text } }))}
    {lesson.visual === undefined && <button type="button" className="rounded border border-violet-500 px-3 py-2 text-xs text-white"
      onClick={() => onChange({ ...lesson, visual: { type: 'concept-flow', title: '', objects: ['', ''],
        steps: [{ title: '', description: '', activeObject: 0 }, { title: '', description: '', activeObject: 1 }] } })}>
      Adicionar visualização 3D
    </button>}
    {lesson.visual !== undefined && (!visual || !Array.isArray(visual.objects) || !Array.isArray(visual.steps)) &&
      <p role="alert">Visualização inválida; corrija-a na edição avançada.</p>}
    {visual && Array.isArray(visual.objects) && Array.isArray(visual.steps) && (() => {
      const objects = visual.objects as unknown[];
      const steps = visual.steps as unknown[];
      const updateVisual = (patch: JsonObject) => onChange({ ...lesson, visual: { ...visual, ...patch } });
      return <section className="space-y-3 rounded border border-violet-500 p-3" aria-label="Revisão da visualização">
        <h4 className="font-semibold text-white">Visualização conceitual 3D</h4>
        <p className="text-xs text-zinc-300">Confira se cada descrição e objeto representam corretamente a aula. A cena destaca objetos; não executa código.</p>
        {field('Título da visualização', visual.title, (text) => updateVisual({ title: text }))}
        {objects.map((object, index) => <React.Fragment key={index}>
          {field(`Objeto ${index + 1}`, object, (text) => updateVisual({ objects: objects.map((item, position) => position === index ? text : item) }))}
        </React.Fragment>)}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="rounded border border-zinc-600 px-2 py-1 text-xs text-white disabled:opacity-40"
            disabled={objects.length >= 5} onClick={() => updateVisual({ objects: [...objects, ''] })}>Adicionar objeto</button>
          <button type="button" className="rounded border border-zinc-600 px-2 py-1 text-xs text-white disabled:opacity-40"
            disabled={objects.length <= 2 || steps.some((item) => isObject(item) && item.activeObject === objects.length - 1)}
            onClick={() => updateVisual({ objects: objects.slice(0, -1) })}>Remover último objeto</button>
        </div>
        {steps.map((step, index) => {
          if (!isObject(step)) return <p role="alert" key={index}>Etapa visual inválida; corrija-a na edição avançada.</p>;
          const updateStep = (patch: JsonObject) => updateVisual({ steps: steps.map((item, position) => position === index ? { ...step, ...patch } : item) });
          return <div key={index} className="space-y-2 rounded border border-zinc-700 p-3">
            {field(`Título visual ${index + 1}`, step.title, (text) => updateStep({ title: text }))}
            {field(`Explicação visual ${index + 1}`, step.description, (text) => updateStep({ description: text }))}
            <label className="block text-xs text-zinc-300">Objeto destacado
              <select className="mt-1 w-full rounded border border-zinc-700 bg-zinc-900 p-2 text-white" value={typeof step.activeObject === 'number' ? step.activeObject : ''}
                onChange={(event) => updateStep({ activeObject: Number(event.target.value) })}>
                {objects.map((object, objectIndex) => <option key={objectIndex} value={objectIndex}>{typeof object === 'string' ? object : `Objeto ${objectIndex + 1}`}</option>)}
              </select>
            </label>
          </div>;
        })}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="rounded border border-zinc-600 px-2 py-1 text-xs text-white disabled:opacity-40"
            disabled={steps.length >= 8} onClick={() => updateVisual({ steps: [...steps, { title: '', description: '', activeObject: 0 }] })}>Adicionar passo visual</button>
          <button type="button" className="rounded border border-zinc-600 px-2 py-1 text-xs text-white disabled:opacity-40"
            disabled={steps.length <= 2} onClick={() => updateVisual({ steps: steps.slice(0, -1) })}>Remover último passo</button>
        </div>
      </section>;
    })()}
  </section>;
}

const fields = [
  ['title', 'Título'], ['description', 'Aula ou enunciado'], ['instructions', 'Instruções'],
  ['initialCode', 'Código inicial'], ['testCode', 'Testes públicos'],
  ['hiddenTests', 'Testes ocultos'], ['referenceSolution', 'Solução de referência'],
] as const;

export function AdminPipelineRevisionEditor({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const snapshot = parseEditableSnapshot(value);
  if (!snapshot) return <p role="alert" className="text-xs text-rose-300">O JSON atual é inválido. Corrija-o na edição avançada para usar este formulário.</p>;
  return <div className="space-y-3">
    <label className="block text-xs text-zinc-300">Título do segmento
      <input className="mt-1 w-full rounded border border-zinc-700 bg-zinc-900 p-2 text-white" value={typeof snapshot.title === 'string' ? snapshot.title : ''}
        onChange={(event) => onChange(JSON.stringify({ ...snapshot, title: event.target.value }, null, 2))} />
    </label>
    {snapshot.activities.map((activity, index) => <details key={typeof activity.slug === 'string' ? activity.slug : index} className="rounded border border-zinc-700 p-3">
      <summary className="cursor-pointer text-sm text-white">{typeof activity.title === 'string' ? activity.title : `Atividade ${index + 1}`}</summary>
      <div className="mt-3 space-y-3">
        {fields.map(([field, label]) => <label key={field} className="block text-xs text-zinc-300">{label}
          <textarea className="mt-1 w-full rounded border border-zinc-700 bg-zinc-900 p-2 text-white" rows={field === 'title' ? 1 : 4}
            value={typeof activity[field] === 'string' ? activity[field] : ''} onChange={(event) => onChange(updateEditableActivity(value, index, field, event.target.value))} />
        </label>)}
        {Array.isArray(activity.negativeSolutions) && activity.negativeSolutions.every((code: unknown) => typeof code === 'string') &&
          activity.negativeSolutions.map((code: string, controlIndex: number) => <label key={controlIndex} className="block text-xs text-zinc-300">
            Solução incorreta para verificar testes {controlIndex + 1} (privada)
            <textarea className="mt-1 w-full rounded border border-zinc-700 bg-zinc-900 p-2 text-white" rows={4} value={code}
              onChange={(event) => {
                const controls: string[] = activity.negativeSolutions as string[];
                onChange(updateNegativeSolutions(value, index, controls.map((item, position) => position === controlIndex ? event.target.value : item)));
              }} />
          </label>)}
        {isObject(activity.lessonPayload) && Array.isArray(activity.lessonPayload.personalizedGuidance) &&
          activity.lessonPayload.personalizedGuidance.map((entry: unknown, guidanceIndex: number) => isObject(entry) && typeof entry.text === 'string' &&
            <label key={guidanceIndex} className="block text-xs text-zinc-300">
              Orientação para {typeof entry.level === 'string' ? entry.level : 'nível inválido'} · objetivos: {Array.isArray(entry.careerGoals) && entry.careerGoals.length ? entry.careerGoals.join(', ') : 'geral'}
              <textarea className="mt-1 w-full rounded border border-zinc-700 bg-zinc-900 p-2 text-white" rows={4} value={entry.text}
                onChange={(event) => onChange(updatePersonalizedGuidance(value, index, guidanceIndex, event.target.value))} />
            </label>)}
        {isObject(activity.lessonPayload) && isObject(activity.lessonPayload.interactiveLesson) &&
          <InteractiveLessonEditor lesson={activity.lessonPayload.interactiveLesson}
            onChange={(lesson) => onChange(updateInteractiveLesson(value, index, lesson))} />}
      </div>
    </details>)}
  </div>;
}
