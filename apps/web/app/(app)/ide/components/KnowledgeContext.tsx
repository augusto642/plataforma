'use client';

import { useEffect, useState } from 'react';
import { API_BASE, apiFetch } from '../../../lib/apiClient';
import Link from 'next/link';

interface KnowledgeContextData {
  lessons: Array<{ id: string; title: string; courseName: string; summary: string }>;
  entries: Array<{ slug: string; title: string; version: number; summary: string }>;
}

export function KnowledgeContext({ topics, title = 'Conhecimento para esta atividade' }: { topics: string[]; title?: string }) {
  const [result, setResult] = useState<{ query: string; data: KnowledgeContextData } | null>(null);
  const [errorQuery, setErrorQuery] = useState<string | null>(null);
  const query = [...new Set(topics.filter((topic) => /^[a-z0-9][a-z0-9_-]{0,63}$/.test(topic)))].slice(0, 20).sort().join(',');

  useEffect(() => {
    let active = true;
    setResult(null);
    setErrorQuery(null);
    if (!query) return () => { active = false; };
    void apiFetch(`${API_BASE}/knowledge/context?topics=${encodeURIComponent(query)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Falha ao carregar conhecimento');
        return response.json() as Promise<KnowledgeContextData>;
      })
      .then((data) => { if (active) setResult({ query, data }); })
      .catch(() => { if (active) setErrorQuery(query); });
    return () => { active = false; };
  }, [query]);

  if (query && errorQuery === query) return <p role="status" className="px-6 pb-4 text-xs text-amber-300">Conhecimento indisponível no momento.</p>;
  const context = result?.query === query ? result.data : null;
  if (!context || (!context.lessons.length && !context.entries.length)) return null;
  return (
    <section className="px-6 pb-6 text-sm text-[#bdcbc3]" aria-label={title}>
      <h2 className="font-semibold text-[#c1e8ca]">{title}</h2>
      <ul className="mt-2 space-y-3">
        {context.lessons.map((lesson) => (
          <li key={`lesson:${lesson.id}`}>
            <Link className="font-medium underline" href={`/conhecimento?tipo=lesson&id=${encodeURIComponent(lesson.id)}`}>{lesson.title}</Link>
            <p className="text-xs text-zinc-400">{lesson.courseName} · {lesson.id}</p>
            <p className="mt-1 whitespace-pre-wrap">{lesson.summary}</p>
          </li>
        ))}
        {context.entries.map((entry) => (
          <li key={`entry:${entry.slug}`}>
            <Link className="font-medium underline" href={`/conhecimento?tipo=entry&id=${encodeURIComponent(entry.slug)}`}>{entry.title}</Link>
            <p className="text-xs text-zinc-400">Base de conhecimento · {entry.slug} · v{entry.version}</p>
            <p className="mt-1 whitespace-pre-wrap">{entry.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
