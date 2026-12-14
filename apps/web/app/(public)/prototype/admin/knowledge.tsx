'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { MaterialIcon } from '../../../components/MaterialIcon';
import { KnowledgeGraph } from './knowledge-graph';

type NoteStatus = 'Rascunho' | 'Em revisão' | 'Organizada';
type Note = { id: string; title: string; body: string; status: NoteStatus; favorite: boolean };

const initialNotes: Note[] = [
  { id: '1', title: 'Fundamentos de Python', status: 'Organizada', favorite: true, body: '# Fundamentos de Python\nUma visão geral para organizar o estudo de programação.\n\n## Por onde começar\n- Entenda valores, variáveis e tipos.\n- Pratique com [[Funções em Python]].\n- Revise [[Estruturas de repetição]].\n\n#python #fundamentos' },
  { id: '2', title: 'Funções em Python', status: 'Em revisão', favorite: false, body: '# Funções em Python\nFunções agrupam instruções para reutilização.\n\n## Pontos para revisar\n- Parâmetros e valores de retorno.\n- Escopo e legibilidade.\n- Relacione este conteúdo a [[Fundamentos de Python]].\n\n#python #funções' },
  { id: '3', title: 'Estruturas de repetição', status: 'Rascunho', favorite: false, body: '# Estruturas de repetição\nRegistre exemplos de laços e suas condições de parada.\n\n## Conexões\n- Retorne a [[Fundamentos de Python]].\n- Relacione com [[Funções em Python]].\n\n#python #prática' },
];

const panel = 'rounded-2xl border border-[#303040] bg-[#14151f]';
const button = 'inline-flex items-center justify-center gap-2 rounded-lg border border-[#393849] px-3 py-2 text-xs font-semibold text-[#d3d4df] transition-colors hover:border-[#9b80f0] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#bdaaff]';
const field = 'w-full rounded-lg border border-[#393849] bg-[#10111a] px-3 py-2 text-sm text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#bdaaff]';
const normalize = (value: string) => value.trim().toLocaleLowerCase('pt-BR');
const linkedTitles = (body: string) => Array.from(body.matchAll(/\[\[([^\]\n]+)\]\]/g), (match) => normalize(match[1]));
const noteTags = (body: string) => Array.from(new Set(Array.from(body.matchAll(/(?:^|\s)#([\p{L}\p{N}_-]+)/gu), (match) => match[1].toLocaleLowerCase('pt-BR'))));

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <MaterialIcon name={name} className={`text-[18px] ${className}`} />;
}

function NotePreview({ body, notes, openNote }: { body: string; notes: Note[]; openNote: (note: Note) => void }) {
  function inline(text: string) {
    return text.split(/(\[\[[^\]\n]+\]\])/g).map((part, index) => {
      if (!part.startsWith('[[') || !part.endsWith(']]')) return <React.Fragment key={index}>{part}</React.Fragment>;
      const title = part.slice(2, -2);
      const target = notes.find((note) => normalize(note.title) === normalize(title));
      return target
        ? <button type="button" key={index} onClick={() => openNote(target)} className="font-semibold text-[#c5b5ff] underline decoration-[#8257e5] underline-offset-4 hover:text-white">{title}</button>
        : <span key={index} className="text-[#e7b778]" title="Nota não encontrada">{part}</span>;
    });
  }
  return <div className="space-y-3 break-words text-sm leading-7 text-[#c5c6d3]">
    {body.split('\n').map((line, index) => {
      if (line.startsWith('## ')) return <h3 key={index} className="pt-3 text-lg font-semibold text-white">{inline(line.slice(3))}</h3>;
      if (line.startsWith('# ')) return <h2 key={index} className="pt-1 text-2xl font-semibold tracking-tight text-white">{inline(line.slice(2))}</h2>;
      if (line.startsWith('- ')) return <p key={index} className="flex gap-2"><span aria-hidden="true" className="text-[#a894f3]">•</span><span>{inline(line.slice(2))}</span></p>;
      return line.trim() ? <p key={index}>{inline(line)}</p> : <div key={index} aria-hidden="true" className="h-1" />;
    })}
    {!body.trim() && <p className="text-[#a3a4b4]">Esta nota ainda não tem conteúdo.</p>}
  </div>;
}

export function PrototypeKnowledge() {
  const [notes, setNotes] = useState(initialNotes);
  const [selectedId, setSelectedId] = useState('1');
  const [titleDraft, setTitleDraft] = useState(initialNotes[0].title);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'Todas' | 'Favoritas'>('Todas');
  const [tag, setTag] = useState('');
  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const nextId = useRef(4);
  const selected = notes.find((note) => note.id === selectedId)!;
  const allTags = Array.from(new Set(notes.flatMap((note) => noteTags(note.body)))).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const filtered = notes.filter((note) => {
    const term = normalize(search);
    return normalize(`${note.title} ${note.body}`).includes(term)
      && (filter === 'Todas' || note.favorite)
      && (!tag || noteTags(note.body).includes(tag));
  });
  const backlinks = notes.filter((note) => note.id !== selected.id && linkedTitles(note.body).includes(normalize(selected.title)));
  const links = Array.from(new Set(linkedTitles(selected.body)));
  const wordCount = selected.body.trim() ? selected.body.trim().split(/\s+/).length : 0;

  function openNote(note: Note) {
    setSelectedId(note.id);
    setTitleDraft(note.title);
    setMode('preview');
    setNotice('');
    setError('');
  }
  function updateSelected(changes: Partial<Pick<Note, 'title' | 'body' | 'status' | 'favorite'>>) {
    setNotes((current) => current.map((note) => note.id === selectedId ? { ...note, ...changes } : note));
  }
  function createNote() {
    let title = 'Nova nota';
    let suffix = 2;
    while (notes.some((note) => normalize(note.title) === normalize(title))) title = `Nova nota ${suffix++}`;
    const note: Note = { id: String(nextId.current++), title, body: '', status: 'Rascunho', favorite: false };
    setNotes((current) => [...current, note]);
    setSearch('');
    setFilter('Todas');
    setTag('');
    setSelectedId(note.id);
    setTitleDraft(note.title);
    setMode('edit');
    setError('');
    setNotice('Nota criada somente nesta demonstração.');
  }
  function renameNote(event: React.FormEvent) {
    event.preventDefault();
    const title = titleDraft.trim();
    if (!title) { setError('Informe um título para a nota.'); return; }
    if (notes.some((note) => note.id !== selectedId && normalize(note.title) === normalize(title))) { setError('Já existe uma nota com esse título na demonstração.'); return; }
    updateSelected({ title });
    setTitleDraft(title);
    setError('');
    setNotice('Título atualizado somente na demonstração. Links com o título anterior não são alterados.');
  }

  return <div>
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#bdaaff]"><Icon name="auto_stories" />Inteligência / Biblioteca</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">Conhecimento (KMS)</h1><p className="mt-2 text-sm text-[#a3a4b4]">Um espaço para explorar notas, temas e conexões.</p></div><button type="button" onClick={createNote} className="inline-flex items-center gap-2 rounded-xl bg-[#8257e5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#996dff]"><Icon name="add" />Nova nota</button></div>
    <p className="mb-5 flex items-start gap-2 rounded-xl border border-[#574a79] bg-[#211b30] p-4 text-sm leading-relaxed text-[#d6cbff]"><Icon name="science" className="shrink-0" /><span>Demonstração com notas fictícias: edições ficam apenas nesta tela e desaparecem ao recarregar ou trocar de módulo. Nenhuma alteração, revisão ou aprovação é enviada ao KMS.</span></p>
    {notice && <p role="status" className="mb-4 rounded-xl border border-[#305a47] bg-[#143026] p-3 text-sm text-[#a8e7c2]">{notice}</p>}
    <KnowledgeGraph notes={notes} selectedId={selectedId} onSelect={(id) => { const note = notes.find((item) => item.id === id); if (note) openNote(note); }} />
    <div className={`${panel} overflow-hidden md:grid md:grid-cols-[200px_minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)_200px] xl:grid-cols-[250px_minmax(0,1fr)_230px]`}>
      <section aria-label="Registros de Conhecimento (KMS)" className="min-w-0 border-b border-[#303040] bg-[#191923] p-4 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between gap-2"><div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a894f3]">Explorador</p><h2 className="mt-1 text-sm font-semibold text-white">Biblioteca de exemplo</h2></div><span className="rounded-lg bg-[#8257e5]/15 px-2 py-1 text-xs text-[#c5b5ff]">{notes.length}</span></div>
        <label className="mt-4 block text-xs text-[#b3b4c4]">Buscar notas<input type="search" className={`${field} mt-2`} placeholder="Título, conteúdo ou #tag" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <div role="group" aria-label="Filtro de notas" className="mt-3 flex gap-2">{(['Todas', 'Favoritas'] as const).map((value) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${filter === value ? 'bg-[#8257e5]/25 text-[#e1d8ff]' : 'text-[#a3a4b4] hover:text-white'}`}>{value}</button>)}</div>
        <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-[#a3a4b4]"><Icon name="folder" className="text-[#a894f3]" />Notas de exemplo <span className="ml-auto">{filtered.length}</span></div>
        <div className="mt-2 space-y-1">{filtered.map((note) => <button type="button" key={note.id} aria-current={note.id === selectedId ? 'page' : undefined} onClick={() => openNote(note)} className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${note.id === selectedId ? 'bg-[#8257e5]/20 text-white' : 'text-[#b3b4c4] hover:bg-[#252433] hover:text-white'}`}><Icon name="description" className="shrink-0 text-[#a894f3]" /><span className="min-w-0 flex-1 break-words">{note.title}</span>{note.favorite && <Icon name="star" className="shrink-0 text-[#ffca7b]" />}</button>)}</div>
        {filtered.length === 0 && <div className="mt-3 text-xs leading-relaxed text-[#a3a4b4]"><p role="status">Nenhuma nota encontrada.</p><button type="button" onClick={() => { setSearch(''); setFilter('Todas'); setTag(''); }} className="mt-2 text-[#c5b5ff] underline">Limpar filtros</button></div>}
        <div className="mt-6 border-t border-[#303040] pt-4"><p className="flex items-center gap-2 text-xs font-semibold text-[#a3a4b4]"><Icon name="sell" className="text-[#72dfbb]" />Tags de exemplo</p><div className="mt-3 flex flex-wrap gap-2">{allTags.map((value) => <button type="button" key={value} aria-pressed={tag === value} onClick={() => setTag(tag === value ? '' : value)} className={`rounded-full border px-2 py-1 text-xs ${tag === value ? 'border-[#8257e5] bg-[#8257e5]/20 text-white' : 'border-[#3c3b4a] text-[#b3b4c4] hover:text-white'}`}>#{value}</button>)}{allTags.length === 0 && <p className="text-xs text-[#a3a4b4]">Nenhuma tag nas notas.</p>}</div></div>
      </section>
      <section aria-label="Nota selecionada" className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#303040] px-5 py-4"><p className="flex min-w-0 items-center gap-2 text-xs text-[#a3a4b4]"><Icon name="description" className="shrink-0 text-[#bdaaff]" /><span className="break-all">Biblioteca / {selected.title}</span></p><button type="button" onClick={() => updateSelected({ favorite: !selected.favorite })} aria-pressed={selected.favorite} aria-label={selected.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'} className={button}><Icon name="star" className={selected.favorite ? 'text-[#ffca7b]' : ''} />{selected.favorite ? 'Favorita' : 'Favoritar'}</button></div>
        <div className="p-5 sm:p-7">
          <form onSubmit={renameNote} className="flex flex-wrap items-end gap-2"><label className="min-w-[180px] flex-1 text-xs text-[#a3a4b4]">Título da nota<input value={titleDraft} maxLength={100} onChange={(event) => { setTitleDraft(event.target.value); setError(''); }} className={`${field} mt-2`} /></label><button type="submit" className={button}>Atualizar título</button></form>
          {error && <p role="alert" className="mt-2 text-sm text-[#fca5a5]">{error}</p>}
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4"><label className="text-xs text-[#a3a4b4]">Organização demonstrativa<select value={selected.status} onChange={(event) => updateSelected({ status: event.target.value as NoteStatus })} className={`${field} mt-2`}><option>Rascunho</option><option>Em revisão</option><option>Organizada</option></select></label><div role="group" aria-label="Modo da nota" className="flex gap-1 rounded-lg bg-[#20202e] p-1">{([['preview', 'Visualizar', 'visibility'], ['edit', 'Editar', 'edit']] as const).map(([value, label, icon]) => <button type="button" key={value} onClick={() => setMode(value)} aria-pressed={mode === value} className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold ${mode === value ? 'bg-[#443567] text-white' : 'text-[#a3a4b4] hover:text-white'}`}><Icon name={icon} className="text-[16px]" />{label}</button>)}</div></div>
          <div className="mt-6 min-h-[310px] rounded-xl border border-[#303040] bg-[#10111a] p-5 sm:p-6">{mode === 'edit' ? <label className="block text-xs text-[#a3a4b4]">Conteúdo demonstrativo<textarea value={selected.body} onChange={(event) => updateSelected({ body: event.target.value })} className="mt-3 min-h-[310px] w-full resize-y bg-transparent font-mono text-sm leading-7 text-[#e0dfe9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#bdaaff]" placeholder="Escreva sua nota. Use [[Título da nota]] para criar conexões e #tags para organizar." /></label> : <NotePreview body={selected.body} notes={notes} openNote={openNote} />}</div>
          <p className="mt-3 text-xs leading-relaxed text-[#9698aa]">{wordCount} palavras · Prévia aceita títulos, listas e links [[nome da nota]]. Alterações são locais.</p>
        </div>
      </section>
      <aside aria-label="Conexões da nota" className="min-w-0 border-t border-[#303040] bg-[#191923] p-4 md:col-span-2 lg:col-span-1 lg:border-l lg:border-t-0"><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#bdaaff]"><Icon name="link" />Conexões</p><p className="mt-2 text-xs leading-relaxed text-[#a3a4b4]">Relações calculadas a partir das notas de exemplo.</p>
        <div className="mt-5 rounded-xl border border-[#383646] bg-[#14151f] p-3"><p className="text-xs text-[#a3a4b4]">Links nesta nota</p><p className="mt-1 text-2xl font-semibold text-white">{links.length}</p></div>
        <div className="mt-5"><h2 className="text-sm font-semibold text-white">Referências a esta nota <span className="text-[#a3a4b4]">({backlinks.length})</span></h2>{backlinks.length ? <ul className="mt-3 space-y-2">{backlinks.map((note) => <li key={note.id}><button type="button" onClick={() => openNote(note)} className="flex w-full items-start gap-2 rounded-lg bg-[#242331] p-2 text-left text-xs text-[#d3c8ff] hover:bg-[#302a43]"><Icon name="description" className="shrink-0 text-[16px]" /><span className="break-words">{note.title}</span></button></li>)}</ul> : <p className="mt-3 text-xs leading-relaxed text-[#a3a4b4]">Nenhuma outra nota aponta para esta.</p>}</div>
        <div className="mt-6 rounded-xl border border-[#3b3650] bg-[#211d30] p-3 text-xs leading-relaxed text-[#cbbfe9]"><p className="font-semibold text-white">Conecte ideias</p><p className="mt-1">No editor, escreva [[Título da nota]] para criar um link. Títulos alterados não atualizam links antigos.</p></div>
      </aside>
    </div>
    <p className="mt-5 text-sm text-[#a3a4b4]">Para a curadoria real, <Link href="/admin#knowledge" className="font-semibold text-[#c5b5ff] hover:text-white">abra Conhecimento no painel real →</Link></p>
  </div>;
}
