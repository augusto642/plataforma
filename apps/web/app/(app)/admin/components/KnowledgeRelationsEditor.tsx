'use client';

import React from 'react';

export const KNOWLEDGE_RELATION_TYPES = [
  { value: 'prerequisite', label: 'Pré-requisito de' },
  { value: 'explains', label: 'Explica' },
  { value: 'example', label: 'Exemplifica' },
  { value: 'misconception', label: 'Contrasta com' },
  { value: 'assessment', label: 'Avaliado por' },
  { value: 'related', label: 'Relacionado a' },
] as const;

export type KnowledgeRelation = { slug: string; type: typeof KNOWLEDGE_RELATION_TYPES[number]['value'] };

export function KnowledgeRelationsEditor({
  entries,
  currentSlug,
  relations,
  onChange,
}: {
  entries: Array<{ slug: string; title: string }>;
  currentSlug: string;
  relations: KnowledgeRelation[];
  onChange: (relations: KnowledgeRelation[]) => void;
}) {
  const knownEntries = entries.filter((entry) => entry.slug !== currentSlug);
  const missingEntries = relations
    .filter((relation) => !knownEntries.some((entry) => entry.slug === relation.slug))
    .map((relation) => ({ slug: relation.slug, title: `${relation.slug} (não encontrada)` }));

  return (
    <fieldset className="rounded-lg border border-[#454057] p-3 text-xs text-zinc-300">
      <legend className="px-1">Relações entre conceitos ({relations.length}/100)</legend>
      <p className="mb-3 text-zinc-400">Classifique cada conexão; use “pré-requisito” apenas quando o conceito relacionado deve ser conhecido antes desta nota.</p>
      <ul className="max-h-60 space-y-2 overflow-auto">
        {[...knownEntries, ...missingEntries].map((entry) => {
          const relation = relations.find((item) => item.slug === entry.slug);
          return (
            <li key={entry.slug} className="grid gap-2 rounded-md border border-[#303140] p-2 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-center">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(relation)}
                  disabled={!relation && relations.length >= 100}
                  onChange={(event) => onChange(event.target.checked
                    ? [...relations, { slug: entry.slug, type: 'related' }]
                    : relations.filter((item) => item.slug !== entry.slug))}
                />
                <span>{entry.title} ({entry.slug})</span>
              </label>
              {relation && (
                <label className="flex items-center gap-2">
                  <span className="sr-only">Tipo da relação com {entry.title}</span>
                  <select
                    aria-label={`Tipo da relação com ${entry.title}`}
                    value={relation.type}
                    onChange={(event) => onChange(relations.map((item) => item.slug === entry.slug
                      ? { ...item, type: event.target.value as KnowledgeRelation['type'] }
                      : item))}
                    className="w-full rounded-md border border-[#454057] bg-[#191a25] p-2 text-white"
                  >
                    {KNOWLEDGE_RELATION_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                  </select>
                </label>
              )}
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
