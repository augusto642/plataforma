'use client';

import React, { useState } from 'react';
import { adminButton, adminField, adminRequest } from './admin-api';

export function AdminGuidedProjectForm({ candidateId }: { candidateId: string }) {
  const [form, setForm] = useState({
    title: '', objective: '', steps: '', criteria: '', level: 'beginner', levelReason: '',
    language: 'python', initialCode: '', testCode: '', hiddenTests: '', referenceSolution: '', originalContentConfirmed: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ trackSlug: string; stageSlug: string; version: number } | null>(null);
  const update = (key: keyof typeof form, value: string | boolean) => setForm((current) => ({ ...current, [key]: value }));
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError(null); setResult(null);
    try {
      const data = await adminRequest<{ trackSlug: string; stageSlug: string; version: number }>(
        `/admin/knowledge/curation-candidates/${encodeURIComponent(candidateId)}/guided-project`, 'POST', {
          ...form,
          steps: form.steps.split('\n').map((line) => line.trim()).filter(Boolean),
          criteria: form.criteria.split('\n').map((line) => line.trim()).filter(Boolean),
        },
      );
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível criar o rascunho.');
    } finally { setBusy(false); }
  }
  const fields = [
    { key: 'objective', label: 'Objetivo autoral', max: 4000, required: true },
    { key: 'steps', label: 'Etapas guiadas autorais (uma por linha, até 10)', max: 10000, required: true },
    { key: 'criteria', label: 'Critérios de conclusão (um por linha, até 10)', max: 10000, required: true },
    { key: 'levelReason', label: 'Por que o escopo é adequado a este nível?', max: 1000, required: true },
    { key: 'initialCode', label: 'Código inicial autoral', max: 100000, required: false },
    { key: 'testCode', label: 'Testes públicos autorais', max: 100000, required: true },
    { key: 'hiddenTests', label: 'Testes ocultos autorais (opcional)', max: 100000, required: false },
    { key: 'referenceSolution', label: 'Solução de referência autoral (somente equipe)', max: 100000, required: true },
  ] as const;
  return <form onSubmit={submit} className="mt-3 space-y-3 rounded border border-zinc-700 p-3 text-xs text-zinc-300">
    <h4 className="font-bold text-white">Criar projeto guiado autoral</h4>
    <p>Use a referência como consulta. Não copie código ou texto do repositório. O projeto nasce em rascunho e exige revisão e validação no Piston antes de virar curso.</p>
    <fieldset disabled={busy} className="space-y-3">
      <label className="block">Título<input className={adminField} required maxLength={200} value={form.title} onChange={(event) => update('title', event.target.value)} /></label>
      <label className="block">Nível pretendido<select className={adminField} value={form.level} onChange={(event) => update('level', event.target.value)}>
        <option value="beginner">Iniciante</option><option value="junior">Júnior</option><option value="mid">Pleno</option>
      </select></label>
      <label className="block">Linguagem<select className={adminField} value={form.language} onChange={(event) => update('language', event.target.value)}>
        {['python', 'javascript', 'typescript', 'java', 'portugol'].map((language) => <option key={language} value={language}>{language}</option>)}
      </select></label>
      {fields.map((field) => <label key={field.key} className="block">{field.label}
        <textarea className={adminField} rows={3} required={field.required} maxLength={field.max} value={form[field.key]} onChange={(event) => update(field.key, event.target.value)} />
      </label>)}
      <label className="flex gap-2"><input type="checkbox" required checked={form.originalContentConfirmed} onChange={(event) => update('originalContentConfirmed', event.target.checked)} />
        Confirmei que o enunciado, código e testes são autorais e não copiam conteúdo do repositório.</label>
      <button className={adminButton}>{busy ? 'Criando…' : 'Criar rascunho'}</button>
    </fieldset>
    {error && <p role="alert" className="text-rose-300">{error}</p>}
    {result && <p role="status" className="text-emerald-300">Rascunho v{result.version} criado. Em “Segmentos incrementais”, carregue o objetivo <code>{result.trackSlug}</code>, abra a revisão de <code>{result.stageSlug}</code> e revise antes de aprovar. Na gestão de trilhas, associe o curso a uma trilha adequada e classifique seu nível; a publicação exige ao menos dois cursos.</p>}
  </form>;
}
