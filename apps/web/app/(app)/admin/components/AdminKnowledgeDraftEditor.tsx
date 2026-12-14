'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Editor, defaultValueCtx, editorViewOptionsCtx, rootCtx } from '@milkdown/kit/core';
import { commonmark } from '@milkdown/kit/preset/commonmark';
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener';
import { getMarkdown } from '@milkdown/kit/utils';
import { Milkdown, MilkdownProvider, useEditor, useInstance } from '@milkdown/react';
import { apiClient } from '../../../lib/apiClient';
import { KnowledgeRelationsEditor, type KnowledgeRelation } from './KnowledgeRelationsEditor';
import { KnowledgeProvenanceEditor, normalizeKnowledgeProvenance, type KnowledgeProvenance } from './KnowledgeProvenanceEditor';

interface DraftProps {
  slug: string;
  expectedCurrentVersion: number;
  expectedLatestVersion: number;
  initialSummary: string;
  initialMarkdown: string;
  initialLinkedSlugs: string[];
  initialRelations?: KnowledgeRelation[];
  initialProvenance?: KnowledgeProvenance;
  entries: Array<{ slug: string; title: string }>;
  onSaved: () => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

function MarkdownEditor({ initialMarkdown, onChange }: { initialMarkdown: string; onChange: (value: string) => void }) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  useEditor((root) => Editor.make()
    .config((ctx) => {
      ctx.set(rootCtx, root);
      ctx.set(defaultValueCtx, initialMarkdown);
      ctx.update(editorViewOptionsCtx, (options) => ({
        ...options,
        attributes: { role: 'textbox', 'aria-label': 'Conteúdo da nota', 'aria-multiline': 'true' },
      }));
      ctx.get(listenerCtx).markdownUpdated((_ctx, markdown) => onChangeRef.current(markdown));
    })
    .use(commonmark)
    .use(listener));
  return <Milkdown />;
}

function DraftEditorForm(props: DraftProps) {
  const { initialSummary, initialMarkdown, initialLinkedSlugs, initialRelations, initialProvenance, onDirtyChange } = props;
  const [editorLoading, getEditor] = useInstance();
  const [summary, setSummary] = useState(initialSummary);
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const [relations, setRelations] = useState<KnowledgeRelation[]>(initialRelations
    ?? initialLinkedSlugs.map((slug) => ({ slug, type: 'related' })));
  const [provenance, setProvenance] = useState<KnowledgeProvenance>(initialProvenance ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onDirtyChange(summary !== initialSummary || markdown !== initialMarkdown
      || JSON.stringify(relations) !== JSON.stringify(initialRelations ?? initialLinkedSlugs.map((slug) => ({ slug, type: 'related' })))
      || JSON.stringify(provenance) !== JSON.stringify(initialProvenance ?? {}));
  }, [summary, markdown, relations, provenance, initialSummary, initialMarkdown, initialLinkedSlugs, initialRelations, initialProvenance, onDirtyChange]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const editor = getEditor();
    if (editorLoading || !editor) {
      setError('Aguarde o editor carregar antes de salvar.');
      return;
    }
    const currentMarkdown = editor.action(getMarkdown());
    if (!summary.trim() || !currentMarkdown.trim()) {
      setError('Preencha o resumo e o conteúdo da nota.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await apiClient.post(`/admin/knowledge/entries/${encodeURIComponent(props.slug)}/drafts`, {
        expectedCurrentVersion: props.expectedCurrentVersion,
        expectedLatestVersion: props.expectedLatestVersion,
        summary,
        contentMarkdown: currentMarkdown,
        linkedSlugs: relations.map((relation) => relation.slug),
        relations,
        provenance: normalizeKnowledgeProvenance(provenance),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        const message = body?.message;
        throw new Error(typeof message === 'string' ? message : `Não foi possível salvar (HTTP ${response.status}).`);
      }
      props.onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar o rascunho.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="mt-4 space-y-3 rounded-xl border border-[#454057] bg-[#10111a] p-4">
      <p className="text-sm font-semibold text-white">Editar rascunho</p>
      <p className="text-xs text-zinc-400">O conteúdo aprovado não será alterado até a revisão e publicação. Salve antes de sair da página.</p>
      <label className="block text-xs text-zinc-300">
        Resumo para a tutora
        <textarea value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={1200} rows={3}
          className="mt-2 w-full rounded-lg border border-[#454057] bg-[#191a25] p-3 text-sm text-white" />
      </label>
      <div className="text-xs text-zinc-300">
        <span id="knowledge-editor-label">Conteúdo da nota</span>
        <div aria-labelledby="knowledge-editor-label" onInput={() => onDirtyChange(true)} className="mt-2 min-h-40 rounded-lg border border-[#454057] bg-[#191a25] p-3 text-sm text-white [&_.ProseMirror]:min-h-32 [&_.ProseMirror]:outline-none [&_.ProseMirror_p]:my-2 [&_.ProseMirror_h1]:text-xl [&_.ProseMirror_h2]:text-lg [&_.ProseMirror_ul]:list-disc [&_.ProseMirror_ul]:pl-5 [&_.ProseMirror_ol]:list-decimal [&_.ProseMirror_ol]:pl-5">
          <MarkdownEditor initialMarkdown={props.initialMarkdown} onChange={setMarkdown} />
        </div>
        <KnowledgeRelationsEditor entries={props.entries} currentSlug={props.slug} relations={relations} onChange={setRelations} />
      </div>
      <KnowledgeProvenanceEditor value={provenance} onChange={setProvenance} />
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy || editorLoading} className="rounded-lg bg-[#8257e5] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? 'Salvando…' : 'Salvar rascunho'}
        </button>
        <button type="button" disabled={busy} onClick={props.onCancel} className="rounded-lg border border-[#454057] px-4 py-2 text-sm text-zinc-200 disabled:opacity-50">Cancelar</button>
      </div>
    </form>
  );
}

export function AdminKnowledgeDraftEditor(props: DraftProps) {
  return <MilkdownProvider><DraftEditorForm {...props} /></MilkdownProvider>;
}
