'use client';

import React, { useState } from 'react';
import type { AdminCourseRow } from '../types';
import { AdminFeedback, AdminQueryState, adminButton, adminCard, adminField, adminRequest, useAdminAction, useAdminQuery } from './admin-api';

interface ActivityForm {
  title: string; slug: string; description: string; instructions: string;
  language: string; initialCode: string; testCode: string; hiddenTests: string; referenceSolution: string;
  timeLimitMs: number; memoryLimitMb: number; order: number;
}
interface Activity extends ActivityForm { id: string; conceptTags: string[] }
const emptyForm: ActivityForm = {
  title: '', slug: '', description: '', instructions: '', language: 'javascript', initialCode: '',
  testCode: '', hiddenTests: '', referenceSolution: '', timeLimitMs: 5000, memoryLimitMb: 256, order: 0,
};
const textFields = [
  { key: 'description', label: 'Descrição', max: 20000, required: true },
  { key: 'instructions', label: 'Instruções', max: 50000, required: false },
  { key: 'initialCode', label: 'Código inicial', max: 200000, required: true },
  { key: 'testCode', label: 'Testes públicos', max: 200000, required: false },
  { key: 'hiddenTests', label: 'Testes ocultos (somente equipe)', max: 200000, required: false },
  { key: 'referenceSolution', label: 'Solução de referência (somente equipe)', max: 200000, required: false },
] as const;

export function AdminActivitiesTab({ courses, coursesError }: { courses: AdminCourseRow[]; coursesError: string | null }) {
  const [courseId, setCourseId] = useState('');
  return <section className="space-y-5">
    <h2 className="text-xl font-bold text-white">Atividades e desafios</h2>
    <p className="text-sm text-zinc-400">Gerencie enunciados, código inicial, testes, linguagem e limites do executor. Salvar conteúdo não executa código; a execução permanece exclusiva do sandbox.</p>
    {coursesError ? <p role="alert" className="text-sm text-rose-300">{coursesError}</p> : <label className="block text-xs text-zinc-300">Curso das atividades
      <select className={adminField} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
        <option value="">Selecione um curso</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
      </select>
    </label>}
    {courseId && !coursesError && <ActivityEditor key={courseId} courseId={courseId} />}
  </section>;
}

function ActivityEditor({ courseId }: { courseId: string }) {
  const query = useAdminQuery<Activity[]>(`/activities?courseId=${encodeURIComponent(courseId)}`);
  const action = useAdminAction();
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<ActivityForm>(emptyForm);
  const [tags, setTags] = useState('');
  const reset = () => { setEditing(null); setForm(emptyForm); setTags(''); };
  const setText = (key: keyof ActivityForm, value: string) => setForm((current) => ({ ...current, [key]: value }));
  return <div className="space-y-5">
    <AdminFeedback action={action} /><AdminQueryState query={query} />
    {!query.isError && query.data?.length === 0 && <p className={adminCard}>Nenhuma atividade neste curso.</p>}
    {!query.isError && query.data?.map((activity) => <article key={activity.id} className={`${adminCard} flex flex-wrap items-center justify-between gap-3`}>
      <div><h3 className="font-semibold">{activity.title}</h3><p className="text-xs text-zinc-400">{activity.language} · Ordem {activity.order}</p></div>
      <div className="flex gap-2"><button type="button" className={adminButton} disabled={action.busy} onClick={() => {
        setEditing(activity.id);
        setForm({
          title: activity.title, slug: activity.slug, description: activity.description, language: activity.language,
          instructions: activity.instructions ?? '', initialCode: activity.initialCode, testCode: activity.testCode ?? '',
          hiddenTests: activity.hiddenTests ?? '', referenceSolution: activity.referenceSolution ?? '',
          timeLimitMs: activity.timeLimitMs, memoryLimitMb: activity.memoryLimitMb, order: activity.order,
        });
        setTags(activity.conceptTags.join(', '));
      }}>Editar atividade</button>
      <button type="button" className={adminButton} disabled={action.busy} onClick={async () => {
        if (!window.confirm(`Excluir "${activity.title}"? Submissões e progresso vinculados podem ser removidos. Esta ação não pode ser desfeita.`)) return;
        if (await action.run(() => adminRequest(`/activities/${activity.id}`, 'DELETE'), 'Atividade excluída.', query.refetch) && editing === activity.id) reset();
      }}>Excluir atividade</button></div>
    </article>)}
    <form className={`${adminCard} space-y-4`} onSubmit={async (event) => {
      event.preventDefault();
      const conceptTags = tags.split(',').map((tag) => tag.trim()).filter(Boolean);
      if (await action.run(() => adminRequest(editing ? `/activities/${editing}` : '/activities', editing ? 'PATCH' : 'POST',
        { ...form, conceptTags, ...(!editing ? { courseId } : {}) }), editing ? 'Atividade atualizada.' : 'Atividade criada.', query.refetch)) reset();
    }}>
      <h3 className="font-semibold">{editing ? 'Editar atividade selecionada' : 'Nova atividade'}</h3>
      <fieldset disabled={action.busy} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs text-zinc-300">Título da atividade<input required maxLength={200} className={adminField} value={form.title} onChange={(e) => setText('title', e.target.value)} /></label>
          <label className="text-xs text-zinc-300">Slug da atividade<input required maxLength={100} pattern="[a-z0-9-]+" className={adminField} value={form.slug} onChange={(e) => setText('slug', e.target.value)} /></label>
          <label className="text-xs text-zinc-300">Linguagem<select className={adminField} value={form.language} onChange={(e) => setText('language', e.target.value)}>
            {['javascript', 'typescript', 'python', 'java', 'portugol'].map((language) => <option key={language} value={language}>{language}</option>)}
          </select></label>
          <label className="text-xs text-zinc-300">Ordem<input required type="number" step={1} className={adminField} value={form.order} onChange={(e) => setForm({ ...form, order: e.target.valueAsNumber })} /></label>
          <label className="text-xs text-zinc-300">Tempo máximo (ms)<input required type="number" min={500} max={60000} className={adminField} value={form.timeLimitMs} onChange={(e) => setForm({ ...form, timeLimitMs: e.target.valueAsNumber })} /></label>
          <label className="text-xs text-zinc-300">Memória máxima (MB)<input required type="number" min={64} max={1024} className={adminField} value={form.memoryLimitMb} onChange={(e) => setForm({ ...form, memoryLimitMb: e.target.valueAsNumber })} /></label>
        </div>
        {textFields.map(({ key, label, max, required }) => <label key={key} className="block text-xs text-zinc-300">{label}
          <textarea required={required} maxLength={max} rows={key === 'description' || key === 'instructions' ? 3 : 5} spellCheck={false} className={`${adminField} font-mono`} value={form[key]} onChange={(e) => setText(key, e.target.value)} />
        </label>)}
        <label className="block text-xs text-zinc-300">Conceitos (até 6, separados por vírgula)<input className={adminField} value={tags} onChange={(e) => setTags(e.target.value)} /></label>
        <div className="flex gap-2"><button className={adminButton}>{action.busy ? 'Salvando...' : editing ? 'Salvar atividade' : 'Criar atividade'}</button>
          {editing && <button type="button" className={adminButton} onClick={reset}>Cancelar edição</button>}</div>
      </fieldset>
    </form>
  </div>;
}
