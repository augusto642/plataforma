'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { API_BASE, apiFetch } from '../../../lib/apiClient';
import { courseLevelLabels, parseAdminCatalogTracks, type AdminCatalogTrack, type CourseLevel } from '../../../lib/catalogTracks';
import type { AdminCourseRow } from '../types';

const fieldClass = 'mt-1 w-full rounded-lg border border-[#27272A] bg-[#09090A] px-3 py-2 text-sm text-white';
const buttonClass = 'rounded-lg border border-[#3F3F46] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50';

export function AdminTracks({ courses, coursesError }: { courses: AdminCourseRow[]; coursesError: string | null }) {
  const [tracks, setTracks] = useState<AdminCatalogTrack[] | null>(null);
  const [editing, setEditing] = useState<AdminCatalogTrack | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [levels, setLevels] = useState<Record<string, CourseLevel | null>>({});
  const [published, setPublished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await apiFetch(`${API_BASE}/catalog-tracks/admin`);
      if (!response.ok) throw new Error(`Não foi possível carregar as trilhas (HTTP ${response.status}).`);
      const data = parseAdminCatalogTracks(await response.json());
      if (!data) throw new Error('Resposta inválida ao carregar trilhas.');
      setTracks(data); setLoadError(null); setNotice(null);
      return true;
    } catch (err) {
      setTracks(null);
      setLoadError(err instanceof Error ? err.message : 'Não foi possível carregar as trilhas.');
      return false;
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const reset = () => {
    setEditing(null); setTitle(''); setSlug(''); setDescription(''); setSelected([]); setLevels({}); setPublished(false);
  };
  const edit = (track: AdminCatalogTrack) => {
    setEditing(track); setTitle(track.title); setSlug(track.slug); setDescription(track.description);
    setSelected(track.courses.map((course) => course.id));
    setLevels(Object.fromEntries(track.courses.map((course) => [course.id, course.level])));
    setPublished(track.published);
    setError(null); setNotice(null);
  };
  const move = (index: number, direction: number) => {
    setSelected((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError(null); setNotice(null);
    try {
      const response = await apiFetch(`${API_BASE}/catalog-tracks/admin${editing ? `/${editing.id}` : ''}`, {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title, description, courseIds: selected, courseLevels: selected.map((id) => levels[id] ?? null), published: editing ? published : false,
          ...(editing ? { version: editing.version } : { slug }),
        }),
      });
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        const message = body && typeof body === 'object' && 'message' in body && typeof body.message === 'string' ? body.message : `HTTP ${response.status}`;
        throw new Error(message);
      }
      reset();
      const reloaded = await load();
      setNotice(reloaded ? 'Trilha salva.' : 'Trilha salva, mas a lista não foi atualizada. Tente carregá-la novamente.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar a trilha.');
    } finally {
      setBusy(false);
    }
  };
  const availableCourses = courses.filter((course) => !course.isPublicLibrary);

  return (
    <section className="space-y-4 rounded-xl border border-[#27272A] bg-[#121217] p-4" aria-labelledby="admin-tracks">
      <div>
        <h3 id="admin-tracks" className="text-lg font-semibold text-white">Trilhas de cursos</h3>
        <p className="mt-1 text-xs text-zinc-400">Crie um rascunho, ordene os cursos e publique após revisão. Para publicar são necessários pelo menos dois cursos.</p>
      </div>
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
      {notice && <p role="status" className="text-xs text-emerald-300">{notice}</p>}
      {loadError ? <div role="alert" className="text-xs text-rose-300">{loadError} <button type="button" className={buttonClass} onClick={() => void load()}>Tentar novamente</button></div>
        : tracks === null ? <p className="text-xs text-zinc-400">Carregando trilhas...</p> : tracks.length === 0 ? <p className="text-xs text-zinc-400">Nenhuma trilha criada.</p> : (
        <ul className="space-y-2">
          {tracks.map((track) => (
            <li key={track.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#27272A] p-3 text-xs text-zinc-300">
              <span>{track.title} · {track.published ? 'Publicada' : 'Rascunho'} · {track.courses.length} cursos</span>
              <button type="button" className={buttonClass} onClick={() => edit(track)}>Editar</button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="space-y-3">
        <h4 className="text-sm font-semibold text-white">{editing ? `Editar ${editing.title}` : 'Nova trilha'}</h4>
        <label className="block text-xs text-zinc-300">Título<input className={fieldClass} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} /></label>
        {!editing && <label className="block text-xs text-zinc-300">Slug<input className={fieldClass} value={slug} onChange={(e) => setSlug(e.target.value)} required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" /></label>}
        <label className="block text-xs text-zinc-300">Descrição<textarea className={fieldClass} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} rows={3} /></label>
        <fieldset disabled={Boolean(coursesError)} className="space-y-2">
          <legend className="text-xs text-zinc-300">Cursos, na ordem selecionada</legend>
          {coursesError ? <p className="text-xs text-rose-300">Não foi possível carregar os cursos; tente novamente antes de salvar.</p> : availableCourses.map((course) => (
            <label key={course.id} className="flex items-center gap-2 text-xs text-zinc-300">
              <input type="checkbox" checked={selected.includes(course.id)} onChange={(e) => setSelected((current) => e.target.checked ? [...current, course.id] : current.filter((id) => id !== course.id))} />
              {course.title}
            </label>
          ))}
        </fieldset>
        <ol className="space-y-2">
          {selected.map((id, index) => (
            <li key={id} className="flex items-center gap-2 text-xs text-zinc-300">
              <span className="flex-1">{index + 1}. {availableCourses.find((course) => course.id === id)?.title ?? 'Curso indisponível'}</span>
              <select aria-label={`Nível do curso ${index + 1}`} className={fieldClass} value={levels[id] ?? ''} onChange={(e) => {
                const value = e.target.value;
                if (value === '' || value === 'beginner' || value === 'junior' || value === 'mid') {
                  setLevels((current) => ({ ...current, [id]: value || null }));
                }
              }}>
                <option value="">Não classificado</option>
                {Object.entries(courseLevelLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <button type="button" className={buttonClass} disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Subir curso ${index + 1}`}>↑</button>
              <button type="button" className={buttonClass} disabled={index === selected.length - 1} onClick={() => move(index, 1)} aria-label={`Descer curso ${index + 1}`}>↓</button>
            </li>
          ))}
        </ol>
        <p className="text-xs text-zinc-400">Classifique os cursos em ordem: iniciante, júnior e pleno. A classificação orienta, mas não bloqueia o acesso; projetos finais seguem seus cursos.</p>
        {editing && <label className="flex items-center gap-2 text-xs text-zinc-300"><input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Publicar trilha</label>}
        <div className="flex gap-2">
          <button type="submit" className={buttonClass} disabled={busy || Boolean(coursesError) || tracks === null}>{busy ? 'Salvando...' : editing ? 'Salvar alterações' : 'Criar rascunho'}</button>
          {editing && <button type="button" className={buttonClass} onClick={reset}>Cancelar</button>}
        </div>
      </form>
    </section>
  );
}
