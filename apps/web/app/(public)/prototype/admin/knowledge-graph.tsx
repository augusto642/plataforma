'use client';

import React, { useId, useState } from 'react';
import { MaterialIcon } from '../../../components/MaterialIcon';

type GraphNote = { id: string; title: string; body: string };
type Point = { x: number; y: number };
type Edge = { from: GraphNote; to: GraphNote };

const normalize = (value: string) => value.trim().toLocaleLowerCase('pt-BR');

function graphData(notes: GraphNote[]) {
  const byTitle = new Map(notes.map((note) => [normalize(note.title), note]));
  const edges: Edge[] = [];
  const missing: { from: GraphNote; title: string }[] = [];
  for (const note of notes) {
    const seen = new Set<string>();
    for (const match of note.body.matchAll(/\[\[([^\]\n]+)\]\]/g)) {
      const title = match[1].trim();
      const key = normalize(title);
      if (seen.has(key)) continue;
      seen.add(key);
      const target = byTitle.get(key);
      if (target) edges.push({ from: note, to: target });
      else missing.push({ from: note, title });
    }
  }
  return { edges, missing };
}

function edgePath(from: Point, to: Point, self: boolean) {
  if (self) return `M ${from.x + 17} ${from.y - 18} C ${from.x + 75} ${from.y - 65}, ${from.x + 75} ${from.y + 65}, ${from.x + 17} ${from.y + 18}`;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  const ux = dx / distance;
  const uy = dy / distance;
  const start = { x: from.x + ux * 26, y: from.y + uy * 26 };
  const end = { x: to.x - ux * 30, y: to.y - uy * 30 };
  const curve = Math.min(34, distance * 0.13);
  const middle = { x: (start.x + end.x) / 2 - uy * curve, y: (start.y + end.y) / 2 + ux * curve };
  return `M ${start.x} ${start.y} Q ${middle.x} ${middle.y} ${end.x} ${end.y}`;
}

export function KnowledgeGraph({ notes, selectedId, onSelect }: {
  notes: GraphNote[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const markerId = `arrow-${useId().replace(/:/g, '')}`;
  const { edges, missing } = graphData(notes);
  const rows = Math.ceil(notes.length / 4);
  const height = notes.length <= 8 ? 360 : Math.max(360, rows * 130 + 100);
  const points = new Map(notes.map((note, index): [string, Point] => {
    if (notes.length === 1) return [note.id, { x: 360, y: 180 }];
    if (notes.length <= 8) {
      const angle = -Math.PI / 2 + index * 2 * Math.PI / notes.length;
      return [note.id, { x: 360 + Math.cos(angle) * 230, y: 180 + Math.sin(angle) * 105 }];
    }
    return [note.id, { x: 90 + index % 4 * 180, y: 105 + Math.floor(index / 4) * 130 }];
  }));
  const selected = notes.find((note) => note.id === selectedId);

  return <section aria-label="Grafo de conhecimento" className="mb-5 overflow-hidden rounded-2xl border border-[#39324f] bg-[#14151f]">
    <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:px-6"><div><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#bdaaff]"><MaterialIcon name="hub" className="text-[18px]" />Mapa de ideias</p><h2 className="mt-2 text-lg font-semibold text-white">Grafo de conhecimento</h2><p className="mt-1 text-sm text-[#a3a4b4]">Notas e ligações fictícias, atualizadas conforme você edita.</p></div><button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} className="rounded-lg border border-[#494058] px-3 py-2 text-xs font-semibold text-[#d3d4df] hover:border-[#a894f3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#bdaaff]">{expanded ? 'Ocultar grafo' : 'Mostrar grafo'}</button></div>
    {expanded && <div className="border-t border-[#303040] p-5 sm:p-6">
      <div className="flex flex-wrap gap-2 text-xs text-[#c5b5ff]"><span className="rounded-full bg-[#8257e5]/15 px-3 py-1.5">{notes.length} {notes.length === 1 ? 'nota' : 'notas'}</span><span className="rounded-full bg-[#00e5ff]/10 px-3 py-1.5 text-[#91eaf2]">{edges.length} {edges.length === 1 ? 'ligação' : 'ligações'}</span><span className="rounded-full bg-[#ffa116]/10 px-3 py-1.5 text-[#ffcc7b]">{missing.length} {missing.length === 1 ? 'link' : 'links'} sem destino</span></div>
      <div className="mt-4 overflow-x-auto rounded-xl border border-[#302b40] bg-[#0e0e17]" style={{ backgroundImage: 'radial-gradient(#393046 1px, transparent 1px)', backgroundSize: '22px 22px' }}>
        <svg viewBox={`0 0 720 ${height}`} role="group" aria-label="Mapa interativo de notas" className="mx-auto block w-full min-w-[520px] max-w-[900px]">
          <defs><marker id={markerId} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M 0 0 L 7 3.5 L 0 7 z" fill="#bba7f8" /></marker></defs>
          {edges.map(({ from, to }) => <path key={`${from.id}:${to.id}`} d={edgePath(points.get(from.id)!, points.get(to.id)!, from.id === to.id)} fill="none" stroke={from.id === selectedId || to.id === selectedId ? '#bba7f8' : '#655b7a'} strokeWidth={from.id === selectedId || to.id === selectedId ? 2 : 1.5} markerEnd={`url(#${markerId})`} />)}
          {notes.map((note) => {
            const point = points.get(note.id)!;
            const active = note.id === selectedId;
            const shortTitle = note.title.length > 23 ? `${note.title.slice(0, 22)}…` : note.title;
            const labelWidth = Math.min(190, Math.max(50, shortTitle.length * 7.5 + 16));
            return <g key={note.id} role="button" tabIndex={0} aria-label={`Abrir nota ${note.title}`} aria-pressed={active} onClick={() => onSelect(note.id)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(note.id); } }} className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
              <title>{note.title}</title>
              <circle cx={point.x} cy={point.y} r="25" fill={active ? '#8257e5' : '#27223a'} stroke={active ? '#d2c3ff' : '#9485bc'} strokeWidth={active ? 3 : 1.5} />
              <circle cx={point.x} cy={point.y} r="6" fill={active ? '#ffffff' : '#bdaaff'} />
              <rect x={point.x - labelWidth / 2} y={point.y + 31} width={labelWidth} height="21" rx="5" fill="#0e0e17" />
              <text x={point.x} y={point.y + 46} textAnchor="middle" fill={active ? '#ffffff' : '#c5c6d3'} fontSize="13" fontWeight={active ? 700 : 500}>{shortTitle}</text>
            </g>;
          })}
        </svg>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-[#a3a4b4]">As setas vão da nota de origem para a referenciada. Selecione um nó para abrir a nota. O grafo inclui todas as notas, independentemente dos filtros.</p>
      <p className="mt-2 text-xs text-[#c5b5ff]">Nota selecionada: {selected?.title}</p>
      <details className="mt-4 rounded-xl border border-[#393849] bg-[#191923] p-3 text-sm text-[#d3d4df]"><summary className="cursor-pointer font-semibold">Ver lista de ligações e links sem destino</summary>
        {edges.length ? <ul className="mt-3 space-y-2">{edges.map(({ from, to }) => <li key={`${from.id}:${to.id}`} className="break-words text-xs"><span>{from.title}</span> <span aria-label="aponta para" className="text-[#bdaaff]">→</span> <span>{to.title}</span></li>)}</ul> : <p className="mt-3 text-xs text-[#a3a4b4]">Nenhuma ligação entre notas.</p>}
        {missing.length > 0 && <><p className="mt-4 text-xs font-semibold text-[#ffcc7b]">Links sem destino</p><ul className="mt-2 space-y-1">{missing.map(({ from, title }) => <li key={`${from.id}:${title}`} className="break-words text-xs text-[#b3b4c4]">{from.title} → [[{title}]]</li>)}</ul></>}
      </details>
    </div>}
  </section>;
}
