'use client';

import React from 'react';

export interface KnowledgeProvenance {
  sourceReference?: string;
  sourceUrl?: string;
  author?: string;
  license?: string;
}

export function normalizeKnowledgeProvenance(value: KnowledgeProvenance): KnowledgeProvenance {
  const normalized: KnowledgeProvenance = {};
  for (const key of ['sourceReference', 'sourceUrl', 'author', 'license'] as const) {
    const field = value[key]?.trim();
    if (field) normalized[key] = field;
  }
  return normalized;
}

interface KnowledgeProvenanceEditorProps {
  value: KnowledgeProvenance;
  onChange: (value: KnowledgeProvenance) => void;
}

export function KnowledgeProvenanceEditor({ value, onChange }: KnowledgeProvenanceEditorProps) {
  const fieldClass = 'mt-1 w-full rounded-lg border border-[#454057] bg-[#191a25] p-3 text-sm text-white';
  const update = (key: keyof KnowledgeProvenance, next: string) => {
    const updated = { ...value };
    updated[key] = next;
    onChange(updated);
  };

  return (
    <fieldset className="space-y-3 rounded-lg border border-[#454057] p-3">
      <legend className="px-1 text-sm font-medium text-zinc-200">Procedência e licença</legend>
      <p className="text-xs text-zinc-400">Registre a origem e os termos de uso desta versão. Não atribua licença sem confirmação.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-zinc-300">Referência da fonte
          <input maxLength={500} value={value.sourceReference ?? ''} onChange={(event) => update('sourceReference', event.target.value)} className={fieldClass} placeholder="Documento, coleção ou identificador" />
        </label>
        <label className="text-xs text-zinc-300">URL da fonte
          <input type="url" maxLength={2000} value={value.sourceUrl ?? ''} onChange={(event) => update('sourceUrl', event.target.value)} className={fieldClass} placeholder="https://..." />
        </label>
        <label className="text-xs text-zinc-300">Autoria
          <input maxLength={200} value={value.author ?? ''} onChange={(event) => update('author', event.target.value)} className={fieldClass} />
        </label>
        <label className="text-xs text-zinc-300">Licença ou base de uso
          <input maxLength={200} value={value.license ?? ''} onChange={(event) => update('license', event.target.value)} className={fieldClass} placeholder="Informe somente após verificar" />
        </label>
      </div>
    </fieldset>
  );
}
