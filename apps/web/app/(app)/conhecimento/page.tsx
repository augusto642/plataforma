'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { StudentSidebar } from '../../components/StudentSidebar';
import { apiFetch } from '../../lib/apiClient';
import { KnowledgeFeedback } from './KnowledgeFeedback';

type Item = { id?: string; slug?: string; title: string; summary: string; courseName?: string; topics: string[]; difficulty?: string; version?: number; lessonId?: string | null };
type Results = { lessons: Item[]; entries: Item[]; entriesExcludedByLevel: boolean };
const levels: Record<string, string> = { beginner: 'Iniciante', intermediate: 'Intermediário', advanced: 'Avançado' };

export default function ConhecimentoPage() {
  return <Suspense fallback={<p role="status">Carregando…</p>}><KnowledgePageContent /></Suspense>;
}

function KnowledgePageContent() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState('');
  const [results, setResults] = useState<Results | null>(null);
  const [detail, setDetail] = useState<Item | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchRevision, setSearchRevision] = useState(0);

  useEffect(() => {
    const kind = searchParams.get('tipo');
    const id = searchParams.get('id');
    if (!id || (kind !== 'lesson' && kind !== 'entry')) return;
    let active = true;
    setDetail(null);
    setError('');
    setLoading(true);
    void apiFetch(`/knowledge/${kind}?${kind === 'lesson' ? 'id' : 'slug'}=${encodeURIComponent(id)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Conteúdo indisponível ou não encontrado.');
        return response.json() as Promise<Item>;
      })
      .then((item) => { if (active) setDetail(item); })
      .catch((err: Error) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [searchParams]);

  async function search(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setDetail(null);
    setResults(null);
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (topic.trim()) params.set('topics', topic.trim());
    if (level) params.set('level', level);
    if (!query.trim() && !topic.trim()) { setError('Informe palavras ou um assunto.'); return; }
    setLoading(true);
    try {
      const response = await apiFetch(`/knowledge/search?${params}`);
      if (!response.ok) throw new Error('Não foi possível buscar. Use um assunto válido, como funcoes.');
      setResults(await response.json() as Results);
      setSearchRevision((value) => value + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Busca indisponível.');
    } finally { setLoading(false); }
  }

  return <div className="min-h-screen bg-dark-surface text-dark-on-surface">
    <StudentSidebar />
    <main className="mx-auto max-w-4xl space-y-6 p-6 lg:pl-64">
      <h1 className="text-2xl font-bold text-white">Base de conhecimento</h1>
      <p className="text-sm text-zinc-400">Pesquise resumos de conteúdos aprovados. Os identificadores mostram a origem registrada; não indicam uma licença de reutilização.</p>
      <form onSubmit={search} className="space-y-3 rounded-xl border border-zinc-700 p-4">
        <label className="block">Palavras de busca
          <input value={query} onChange={(event) => setQuery(event.target.value)} maxLength={200} className="mt-1 block w-full rounded bg-zinc-900 p-2 text-white" />
        </label>
        <label className="block">Identificador do assunto (opcional)
          <input value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="Ex.: funcoes" maxLength={64} className="mt-1 block w-full rounded bg-zinc-900 p-2 text-white" />
        </label>
        <label className="block">Nível
          <select value={level} onChange={(event) => setLevel(event.target.value)} className="mt-1 block w-full rounded bg-zinc-900 p-2 text-white">
            <option value="">Todos</option>
            {Object.entries(levels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <button disabled={loading} className="rounded bg-[#8257E5] px-4 py-2 text-white disabled:opacity-50">Buscar</button>
      </form>
      {loading && <p role="status">Carregando…</p>}
      {error && <p role="alert" className="text-rose-300">{error}</p>}
      {detail && <article className="space-y-2 rounded-xl border border-zinc-700 p-4">
        <h2 className="text-lg font-bold">{detail.title}</h2>
        <p className="text-xs text-zinc-400">Origem registrada: {detail.courseName || 'base de conhecimento'} · {detail.id || detail.slug}{detail.version ? ` · versão ${detail.version}` : ''}</p>
        <p className="whitespace-pre-wrap">{detail.summary}</p>
        {detail.lessonId && <Link className="text-purple-300 underline" href={`/conhecimento?tipo=lesson&id=${encodeURIComponent(detail.lessonId)}`}>Ver lição de origem</Link>}
      </article>}
      {results && <section className="space-y-4">
        <h2 className="font-bold">Resultados</h2>
        {results.entriesExcludedByLevel && <p className="text-sm text-zinc-400">Entradas sem nível cadastrado não aparecem neste filtro.</p>}
        {!results.lessons.length && !results.entries.length && <p>Nenhum resultado encontrado.</p>}
        {[...results.lessons, ...results.entries].map((item) => <article key={item.id ? `lesson:${item.id}` : `entry:${item.slug}`} className="rounded-xl border border-zinc-700 p-4">
          <Link className="font-bold text-purple-300 underline" href={`/conhecimento?tipo=${item.id ? 'lesson' : 'entry'}&id=${encodeURIComponent(item.id ?? item.slug ?? '')}`}>{item.title}</Link>
          <p className="text-xs text-zinc-400">{item.courseName || 'Base de conhecimento'} · {item.id || item.slug}{item.difficulty ? ` · ${levels[item.difficulty] ?? item.difficulty}` : ''}</p>
          <p className="mt-2 whitespace-pre-wrap">{item.summary}</p>
        </article>)}
        <p className="text-xs text-zinc-400">Até 20 lições e 20 entradas por busca.</p>
        <KnowledgeFeedback key={searchRevision} kind="search" />
      </section>}
    </main>
  </div>;
}
