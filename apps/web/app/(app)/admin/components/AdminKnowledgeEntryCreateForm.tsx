'use client';

import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../lib/apiClient';
import { KnowledgeRelationsEditor, type KnowledgeRelation } from './KnowledgeRelationsEditor';
import { KnowledgeProvenanceEditor, normalizeKnowledgeProvenance, type KnowledgeProvenance } from './KnowledgeProvenanceEditor';

interface EntryCreateProps {
  entries: Array<{ slug: string; title: string }>;
  onCreated: (slug: string) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

export function AdminKnowledgeEntryCreateForm({ entries, onCreated, onCancel, onDirtyChange }: EntryCreateProps) {
  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState('');
  const [topics, setTopics] = useState('');
  const [summary, setSummary] = useState('');
  const [markdown, setMarkdown] = useState('');
  const [relations, setRelations] = useState<KnowledgeRelation[]>([]);
  const [provenance, setProvenance] = useState<KnowledgeProvenance>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = Boolean(slug || title || topics || summary || markdown || relations.length || Object.keys(provenance).length);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    const topicIds = [...new Set(topics.split(',').map((topic) => topic.trim()).filter(Boolean))];
    if (!slug.trim() || !title.trim() || !topicIds.length || !summary.trim() || !markdown.trim()) {
      setError('Preencha slug, título, ao menos um tópico, resumo e conteúdo.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await apiClient.post('/admin/knowledge/entries/drafts', {
        slug: slug.trim(), title: title.trim(), topicIds, summary, contentMarkdown: markdown,
        linkedSlugs: relations.map((relation) => relation.slug), relations, provenance: normalizeKnowledgeProvenance(provenance),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(typeof body?.message === 'string' ? body.message : `Não foi possível criar (HTTP ${response.status}).`);
      }
      onDirtyChange(false);
      onCreated(slug.trim());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível criar o rascunho.');
    } finally {
      setBusy(false);
    }
  };

  const fieldClass = 'mt-1 w-full rounded-lg border border-[#454057] bg-[#191a25] p-3 text-sm text-white';
  return (
    <form onSubmit={create} className="space-y-3 rounded-xl border border-[#454057] bg-[#10111a] p-4">
      <h4 className="font-semibold text-white">Nova entrada · começa como rascunho</h4>
      <p className="text-xs text-zinc-400">A entrada só aparece no conhecimento ativo após revisão e publicação. Slug: letras minúsculas, números e hífens.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-zinc-300">Slug
          <input required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={(event) => setSlug(event.target.value)} className={fieldClass} placeholder="fundamentos-python" />
        </label>
        <label className="text-xs text-zinc-300">Título
          <input required maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} className={fieldClass} />
        </label>
      </div>
      <label className="block text-xs text-zinc-300">Tópicos (separados por vírgula)
        <input required maxLength={1400} value={topics} onChange={(event) => setTopics(event.target.value)} className={fieldClass} placeholder="python, fundamentos" />
      </label>
      <label className="block text-xs text-zinc-300">Resumo usado pela tutora
        <textarea required maxLength={1200} rows={3} value={summary} onChange={(event) => setSummary(event.target.value)} className={fieldClass} />
      </label>
      <label className="block text-xs text-zinc-300">Conteúdo Markdown
        <textarea required maxLength={100000} rows={10} value={markdown} onChange={(event) => setMarkdown(event.target.value)} className={fieldClass} />
      </label>
      <KnowledgeProvenanceEditor value={provenance} onChange={setProvenance} />
      <KnowledgeRelationsEditor entries={entries} currentSlug={slug} relations={relations} onChange={setRelations} />
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="rounded-lg bg-[#8257e5] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? 'Criando…' : 'Criar rascunho'}
        </button>
        <button type="button" disabled={busy} onClick={onCancel} className="rounded-lg border border-[#454057] px-4 py-2 text-sm text-zinc-200 disabled:opacity-50">Cancelar</button>
      </div>
    </form>
  );
}
