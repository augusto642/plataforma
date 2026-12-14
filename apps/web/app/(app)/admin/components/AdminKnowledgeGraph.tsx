'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import ForceGraph2D, { type NodeObject } from 'react-force-graph-2d';
import type { KnowledgeRelation } from './KnowledgeRelationsEditor';

export interface GraphEntry {
  slug: string;
  title: string;
  topicIds: string[];
  linkedSlugs: string[];
  relations?: KnowledgeRelation[];
}

type GraphNode = NodeObject & { id: string; label: string; kind: 'entry' | 'topic'; slug?: string };
const RELATION_LABELS: Record<KnowledgeRelation['type'], string> = {
  prerequisite: 'pré-requisito de',
  explains: 'explica',
  example: 'exemplifica',
  misconception: 'contrasta com',
  assessment: 'é avaliado por',
  related: 'relacionado a',
};
const RELATION_COLORS: Record<KnowledgeRelation['type'], string> = {
  prerequisite: '#fbbf24',
  explains: '#22d3ee',
  example: '#a3e635',
  misconception: '#fb7185',
  assessment: '#f472b6',
  related: '#34d399',
};

export function AdminKnowledgeGraph({ entries, onSelect }: { entries: GraphEntry[]; onSelect: (slug: string) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const graph = useMemo(() => {
    const nodes: GraphNode[] = [];
    const topics = new Set<string>();
    const links: { source: string; target: string; kind: 'topic' | 'note'; relationType?: KnowledgeRelation['type'] }[] = [];
    const slugs = new Set(entries.map((entry) => entry.slug));
    for (const entry of entries) {
      const entryId = `entry:${entry.slug}`;
      nodes.push({ id: entryId, label: entry.title, kind: 'entry', slug: entry.slug });
      for (const topic of new Set(entry.topicIds)) {
        const topicId = `topic:${topic}`;
        if (!topics.has(topicId)) {
          topics.add(topicId);
          nodes.push({ id: topicId, label: topic, kind: 'topic' });
        }
        links.push({ source: entryId, target: topicId, kind: 'topic' });
      }
      const relations = entry.relations ?? (entry.linkedSlugs ?? []).map((slug) => ({ slug, type: 'related' as const }));
      for (const relation of relations) {
        if (slugs.has(relation.slug)) links.push({ source: entryId, target: `entry:${relation.slug}`, kind: 'note', relationType: relation.type });
      }
    }
    return { nodes, links };
  }, [entries]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div>
      <p className="mb-3 text-xs text-zinc-400">
        Entradas roxas se conectam aos tópicos azuis. As conexões diretas usam cores por tipo de relação; as linhas cinzas mostram tópicos compartilhados.
      </p>
      <div ref={containerRef} className="overflow-hidden rounded-xl border border-[#303140] bg-[#10111a]" aria-hidden="true">
        {width > 0 && (
          <ForceGraph2D
            width={width}
            height={340}
            graphData={graph}
            nodeCanvasObject={(node, ctx, scale) => {
              const item = node as GraphNode;
              if (item.x === undefined || item.y === undefined) return;
              ctx.fillStyle = item.kind === 'entry' ? '#a78bfa' : '#22d3ee';
              ctx.beginPath();
              ctx.arc(item.x, item.y, 5, 0, 2 * Math.PI);
              ctx.fill();
              if (scale < 0.65 || (item.kind === 'topic' && scale < 1.1)) return;
              ctx.font = `${Math.min(16, 12 / scale)}px sans-serif`;
              ctx.fillStyle = '#e4e4e7';
              const label = item.label.length > 36 ? `${item.label.slice(0, 35)}…` : item.label;
              ctx.fillText(label, item.x + 7, item.y + 3);
            }}
            linkColor={(link) => link.kind === 'note' && link.relationType ? RELATION_COLORS[link.relationType] : '#5b5675'}
            linkDirectionalArrowLength={(link) => link.kind === 'note' ? 4 : 0}
            linkDirectionalArrowRelPos={0.85}
            onNodeClick={(node) => { const selected = node as GraphNode; if (selected.slug) onSelect(selected.slug); }}
          />
        )}
      </div>
      <p className="mt-2 text-xs text-zinc-400">{entries.length} entradas · {graph.nodes.length - entries.length} tópicos · {graph.links.filter((link) => link.kind === 'topic').length} conexões com tópicos · {graph.links.filter((link) => link.kind === 'note').length} vínculos publicados</p>
      <section aria-label="Mapa de conhecimento em lista" className="mt-4 rounded-lg border border-[#303140] bg-[#10111a] p-3">
        <h5 className="text-xs font-semibold text-zinc-200">Versão acessível do grafo</h5>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {entries.map((entry) => (
            <li key={entry.slug} className="rounded-md border border-[#303140] p-2 text-xs">
              <button type="button" onClick={() => onSelect(entry.slug)} className="text-left font-semibold text-white underline decoration-[#a78bfa] underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#bdaaff]">
                {entry.title}
              </button>
              <p className="mt-1 text-zinc-400">Tópicos: {entry.topicIds.length ? entry.topicIds.join(', ') : 'nenhum'}</p>
              <p className="mt-1 text-zinc-400">Relações: {(entry.relations ?? entry.linkedSlugs.map((slug) => ({ slug, type: 'related' as const }))).map((relation) => `${RELATION_LABELS[relation.type]} ${relation.slug}`).join('; ') || 'nenhuma'}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
