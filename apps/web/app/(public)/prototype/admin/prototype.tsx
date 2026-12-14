'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Logo from '../../../components/Logo';
import { MaterialIcon } from '../../../components/MaterialIcon';
import { adminModules } from '../../../(app)/admin/navigation';
import type { AdminTab } from '../../../(app)/admin/types';
import { moduleIcons, PrototypeModule } from './modules';
import { PrototypeUsers } from './users';
import { PrototypeInstructors } from './instructors';
import { PrototypeKnowledge } from './knowledge';

type Period = '7 dias' | '30 dias' | '90 dias';
type Section = AdminTab;

const periods: Record<Period, { labels: string[]; active: number[]; submissions: number[]; approval: string }> = {
  '7 dias': { labels: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'], active: [58, 72, 65, 84, 76, 52, 68], submissions: [23, 31, 28, 40, 35, 18, 30], approval: '76%' },
  '30 dias': { labels: ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'], active: [125, 162, 146, 193], submissions: [87, 112, 96, 133], approval: '78%' },
  '90 dias': { labels: ['Mês 1', 'Mês 2', 'Mês 3'], active: [356, 421, 487], submissions: [214, 268, 317], approval: '74%' },
};

const people = [
  { name: 'Marina Costa', email: 'marina@example.test', track: 'Fundamentos de Python', progress: 68, status: 'Em andamento' },
  { name: 'Rafael Oliveira', email: 'rafael@example.test', track: 'Lógica de programação', progress: 42, status: 'Em andamento' },
  { name: 'Camila Souza', email: 'camila@example.test', track: 'Fundamentos de Python', progress: 100, status: 'Concluída' },
  { name: 'Lucas Ferreira', email: 'lucas@example.test', track: 'JavaScript inicial', progress: 15, status: 'Em andamento' },
];

const panel = 'rounded-2xl border border-[#292b3a] bg-[#14151f]';
const button = 'inline-flex items-center justify-center gap-2 rounded-xl border border-[#353645] px-3.5 py-2.5 text-sm font-medium text-[#d3d4df] transition hover:border-[#8257e5] hover:text-white';
const number = (value: number) => value.toLocaleString('pt-BR');

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <MaterialIcon name={name} className={`text-[20px] ${className}`} />;
}

function Metric({ label, value, note, icon, tone, accent, visual }: {
  label: string;
  value: string;
  note: string;
  icon: string;
  tone: string;
  accent: string;
  visual: { type: 'people' } | { type: 'bars'; labels: string[]; values: number[] } | { type: 'ring'; percent: number };
}) {
  return (
    <article className={`${panel} relative overflow-hidden p-5 transition-colors hover:border-[#55457d]`} style={{ backgroundImage: `radial-gradient(circle at 100% 0, ${accent}1c, transparent 54%)` }}>
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5" style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }} />
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon name={icon} /></span>
          <p className="text-sm font-medium text-[#d3d4df]">{label}</p>
        </div>
      </div>
      <div className="mt-5 flex min-h-[58px] items-center justify-between gap-3">
        <p className="text-[30px] font-semibold leading-none tracking-tight text-white">{value}</p>
        {visual.type === 'people' && <div aria-hidden="true" className="flex -space-x-2">
          {['group', 'school', 'code'].map((name, index) => <span key={name} className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#14151f] ${['bg-[#3c2b64] text-[#c6b6ff]', 'bg-[#174435] text-[#84e7ad]', 'bg-[#143944] text-[#89e7f2]'][index]}`}><Icon name={name} className="text-[17px]" /></span>)}
        </div>}
        {visual.type === 'bars' && <div role="img" aria-label={`${label} por intervalo: ${visual.labels.map((item, index) => `${item} ${number(visual.values[index])}`).join(', ')}`} className="flex h-12 w-24 shrink-0 items-end gap-1">
          {visual.values.map((item, index) => <span key={visual.labels[index]} className="min-w-0 flex-1 rounded-t-sm" style={{ height: `${Math.max(8, item / Math.max(...visual.values) * 100)}%`, backgroundColor: accent, opacity: index === visual.values.length - 1 ? 1 : 0.45 }} />)}
        </div>}
        {visual.type === 'ring' && <div role="img" aria-label={`Taxa de aprovação: ${visual.percent}%`} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(${accent} ${visual.percent}%, #30303a 0)` }}><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#181820]"><Icon name="check" className="text-[18px] text-[#ffcc7b]" /></span></div>}
      </div>
      <p className="mt-3 min-h-[32px] text-xs leading-relaxed text-[#b3b4c4]">{note}</p>
    </article>
  );
}

function ActivityChart({ period }: { period: Period }) {
  const data = periods[period];
  const [series, setSeries] = useState<'both' | 'active' | 'submissions'>('both');
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const showActive = series !== 'submissions';
  const showSubmissions = series !== 'active';
  const max = Math.max(...(showActive ? data.active : []), ...(showSubmissions ? data.submissions : []));
  const step = Math.max(1, Math.ceil(max / 40) * 10);
  const scaleMax = step * 4;
  const selectedIndex = selectedLabel !== null && data.labels.includes(selectedLabel) ? data.labels.indexOf(selectedLabel) : data.labels.length - 1;
  return (
    <section className={`${panel} p-5 sm:p-6`} aria-labelledby="activity-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#bdaaff]"><Icon name="query_stats" className="text-[17px]" />Aprendizagem</p>
          <h2 id="activity-title" className="mt-2 text-lg font-semibold text-white">Atividade na plataforma</h2>
          <p className="mt-1 text-sm text-[#9698aa]">Compare os intervalos dos últimos {period}. Dados demonstrativos.</p>
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-[#b3b4c4]">
          <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#996dff]" />Pessoas ativas</span>
          <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#04d361]" />Envios de código</span>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Séries do gráfico">
        {([
          { id: 'both', label: 'Ambos' },
          { id: 'active', label: 'Pessoas ativas' },
          { id: 'submissions', label: 'Envios' },
        ] as const).map((option) => <button key={option.id} type="button" aria-pressed={series === option.id} onClick={() => setSeries(option.id)} className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${series === option.id ? 'border-[#8257e5]/60 bg-[#8257e5]/15 text-[#e2d9ff]' : 'border-[#343542] text-[#aaaaba] hover:text-white'}`}>{option.label}</button>)}
      </div>
      <div className="mt-6 flex h-52 gap-3">
        <div aria-hidden="true" className="flex h-full w-9 shrink-0 flex-col justify-between pb-1 text-right text-[11px] tabular-nums text-[#9698aa]">
          {[4, 3, 2, 1, 0].map((tick) => <span key={tick}>{number(step * tick)}</span>)}
        </div>
        <div className="relative min-w-0 flex-1">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col justify-between">{[4, 3, 2, 1, 0].map((tick) => <span key={tick} className="border-t border-[#343441]" />)}</div>
          <div className="relative flex h-full gap-1 px-1 sm:gap-3">
            {data.labels.map((label, index) => <button key={label} type="button" aria-pressed={selectedIndex === index} aria-label={`${label}: ${number(data.active[index])} pessoas ativas e ${number(data.submissions[index])} envios`} onClick={() => setSelectedLabel(label)} className={`flex h-full min-w-0 flex-1 items-end justify-center gap-1 rounded-t-lg px-1 pt-1 transition-colors ${selectedIndex === index ? 'bg-[#8257e5]/10' : 'hover:bg-white/[0.03]'}`}>
              {showActive && <span aria-hidden="true" className="w-full max-w-[25px] rounded-t-md bg-[#996dff]" style={{ height: `${data.active[index] / scaleMax * 100}%` }} />}
              {showSubmissions && <span aria-hidden="true" className="w-full max-w-[25px] rounded-t-md bg-[#04d361]" style={{ height: `${data.submissions[index] / scaleMax * 100}%` }} />}
            </button>)}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="mt-3 flex gap-3 pl-12 text-center text-xs text-[#a2a3b2]">
        {data.labels.map((label) => <span key={label} className="min-w-0 flex-1">{label}</span>)}
      </div>
      <div aria-live="polite" className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-[#353346] bg-[#1a1928] px-4 py-3">
        <p className="mr-auto text-xs font-semibold text-[#e0d9fa]">{data.labels[selectedIndex]} <span className="font-normal text-[#a3a4b4]">· intervalo selecionado</span></p>
        {showActive && <p className="text-xs text-[#b3b4c4]"><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[#996dff]" />Pessoas ativas <strong className="ml-1 text-sm text-white">{number(data.active[selectedIndex])}</strong></p>}
        {showSubmissions && <p className="text-xs text-[#b3b4c4]"><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[#04d361]" />Envios <strong className="ml-1 text-sm text-white">{number(data.submissions[selectedIndex])}</strong></p>}
      </div>
      <details className="mt-5 text-xs text-[#b3b4c4]">
        <summary className="cursor-pointer font-medium text-[#c5b5ff]">Ver valores do gráfico</summary>
        <ul className="mt-3 space-y-2">
          {data.labels.map((label, index) => <li key={label}>{label}: {number(data.active[index])} pessoas ativas · {number(data.submissions[index])} envios</li>)}
        </ul>
      </details>
      <p className="mt-4 text-xs leading-relaxed text-[#9698aa]">Pessoas ativas são contagens por intervalo; a mesma pessoa pode aparecer em mais de um intervalo.</p>
    </section>
  );
}

function PeopleTable({ search, setSearch }: { search: string; setSearch: (value: string) => void }) {
  const filtered = people.filter((person) => `${person.name} ${person.email} ${person.track}`.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')));
  return (
    <section className={`${panel} overflow-hidden`} aria-labelledby="people-title">
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div><h2 id="people-title" className="text-lg font-semibold text-white">Acompanhamento de alunos</h2><p className="mt-1 text-sm text-[#9698aa]">Uma amostra da jornada de aprendizagem.</p></div>
        <label className="relative block w-full sm:w-64">
          <span className="sr-only">Buscar alunos ou trilhas</span>
          <Icon name="search" className="pointer-events-none absolute left-3 top-2.5 text-[#9698aa]" />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar aluno ou trilha" className="w-full rounded-xl border border-[#353645] bg-[#10111a] py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-[#858798]" />
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="border-y border-[#292a38] bg-[#191a25] text-xs text-[#a2a3b3]"><tr><th scope="col" className="px-6 py-3 font-medium">Aluno</th><th scope="col" className="px-4 py-3 font-medium">Trilha</th><th scope="col" className="px-4 py-3 font-medium">Progresso</th><th scope="col" className="px-6 py-3 font-medium">Situação</th></tr></thead>
          <tbody className="divide-y divide-[#292a38]">
            {filtered.map((person) => <tr key={person.email} className="text-[#c5c6d1]">
              <td className="px-6 py-4"><div className="font-medium text-white">{person.name}</div><div className="mt-1 text-xs text-[#9698aa]">{person.email}</div></td>
              <td className="px-4 py-4">{person.track}</td>
              <td className="px-4 py-4"><div className="flex items-center gap-3"><div className="h-1.5 w-20 rounded-full bg-[#323340]" aria-hidden="true"><div className="h-full rounded-full bg-[#a78bfa]" style={{ width: `${person.progress}%` }} /></div><span>{person.progress}%</span></div></td>
              <td className="px-6 py-4"><span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs ${person.status === 'Concluída' ? 'bg-[#12372c] text-[#72e1ad]' : 'bg-[#29243c] text-[#c5b5ff]'}`}>{person.status}</span></td>
            </tr>)}
          </tbody>
        </table>
      </div>
      {filtered.length === 0 && <p role="status" className="p-6 text-sm text-[#b3b4c4]">Nenhum aluno encontrado para esta busca.</p>}
      <p className="border-t border-[#292a38] px-6 py-3 text-xs text-[#9698aa]">{filtered.length} de {people.length} registros demonstrativos</p>
    </section>
  );
}

export function AdminPrototype() {
  const [section, setSection] = useState<Section>('overview');
  const [period, setPeriod] = useState<Period>('30 dias');
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const data = periods[period];
  const totalSubmissions = useMemo(() => data.submissions.reduce((sum, value) => sum + value, 0), [data]);
  const sectionName = adminModules.find((item) => item.id === section)?.label ?? 'Visão geral';
  const navigate = (next: Section) => { setSection(next); setMenuOpen(false); };

  return (
    <div className="min-h-screen bg-[#0c0d14] text-[#d3d4df]">
      <a href="#admin-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3 focus:text-black">Ir para o conteúdo</a>
      {menuOpen && <button type="button" aria-label="Fechar menu" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-30 bg-black/70 lg:hidden" />}
      <aside id="prototype-admin-menu" className={`fixed inset-y-0 left-0 z-40 w-[250px] flex-col border-r border-[#292a38] bg-[#10111a] lg:flex ${menuOpen ? 'flex' : 'hidden'}`}>
        <div className="flex h-20 shrink-0 items-center gap-3 border-b border-[#292a38] px-5">
          <Logo size="sm" href="/prototype/admin" />
          <span className="rounded-md border border-[#8257e5]/40 bg-[#8257e5]/10 px-1.5 py-1 text-[9px] font-bold tracking-wider text-[#c5b5ff]">ADMIN</span>
          <button type="button" onClick={() => setMenuOpen(false)} aria-label="Fechar menu" className="ml-auto lg:hidden"><Icon name="close" /></button>
        </div>
        <nav aria-label="Navegação do protótipo" className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          <div className="space-y-1">
            {adminModules.map((item, index) => <React.Fragment key={item.id}>
              {(index === 0 || adminModules[index - 1].group !== item.group) && <p className="px-3 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9698aa]">{item.group}</p>}
              <button type="button" aria-current={section === item.id ? 'page' : undefined} onClick={() => navigate(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${section === item.id ? 'bg-[#8257e5]/15 text-[#e2d9ff] shadow-[inset_3px_0_0_#8257e5]' : 'text-[#a6a7b7] hover:bg-[#1d1e2a] hover:text-white'}`}><Icon name={moduleIcons[item.id]} className={section === item.id ? 'text-[#b69bff]' : ''} />{item.label}</button>
            </React.Fragment>)}
          </div>
        </nav>
        <div className="m-4 shrink-0 rounded-xl border border-[#353047] bg-[#201b30] p-4">
          <p className="text-sm font-semibold text-[#e2d9ff]">Ambiente de demonstração</p>
          <p className="mt-2 text-xs leading-relaxed text-[#b0a7c8]">Dados fictícios. Nenhuma alteração é salva ou enviada à plataforma.</p>
          <Link href="/admin" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#cbbcff] hover:text-white">Ir para o painel real <Icon name="arrow_forward" className="text-[16px]" /></Link>
        </div>
      </aside>
      <div className="lg:pl-[250px]">
        <header className="flex min-h-16 items-center justify-between gap-4 border-b border-[#292a38] bg-[#10111a] px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button type="button" aria-label="Abrir menu" aria-controls="prototype-admin-menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className="rounded-lg p-2 text-white lg:hidden"><Icon name="menu" /></button>
            <div className="lg:hidden"><Logo size="sm" href="/prototype/admin" /></div>
            <span className="hidden truncate text-sm text-[#9698aa] sm:inline">Administração <span className="mx-2 text-[#555767]">/</span> <span className="text-[#e7e7ef]">{sectionName}</span></span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#574a79] bg-[#29213f] px-3 py-1.5 text-xs font-semibold text-[#d6cbff]"><Icon name="science" className="text-[16px]" />Protótipo · dados fictícios</span>
        </header>
        <main id="admin-content" className="mx-auto max-w-[1500px] px-4 py-8 sm:px-8 lg:px-10">
          {section === 'overview' && <>
            <div className="relative mb-8 overflow-hidden rounded-2xl border border-[#8257e5]/25 bg-[#161322] px-5 py-6 sm:px-7 sm:py-7">
              <Image src="/nexus-home/universo-nexus.svg" alt="" fill sizes="(max-width: 1024px) 100vw, 75vw" className="pointer-events-none object-cover object-right opacity-25" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#161322] via-[#161322]/95 to-[#161322]/45" />
              <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 h-72 w-72 rounded-full bg-[#8257e5]/10 blur-3xl" />
              <div className="relative flex flex-wrap items-end justify-between gap-5">
                <div>
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#bbacfa]"><Icon name="dashboard" className="text-[17px]" />Central de gestão <span className="text-[#686274]">/</span> Visão geral</p>
                  <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Uma visão clara da plataforma.</h1>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#b2b1c2]">Acompanhe a aprendizagem e encontre rapidamente as ferramentas de gestão.</p>
                </div>
                <button type="button" onClick={() => navigate('users')} className="inline-flex items-center gap-2 rounded-xl bg-[#8257e5] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#996dff]"><Icon name="group" className="text-[18px]" />Gerenciar usuários <Icon name="arrow_forward" className="text-[17px]" /></button>
              </div>
            </div>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
              <div><h2 className="text-lg font-semibold text-white">Resumo da plataforma</h2><p className="mt-1 text-sm text-[#a3a4b4]">Indicadores de exemplo para o período selecionado.</p></div>
              <label className="flex items-center gap-2 text-sm text-[#b3b4c4]"><Icon name="calendar_month" className="text-[18px] text-[#a894f3]" />Período <select aria-label="Período das métricas" value={period} onChange={(event) => setPeriod(event.target.value as Period)} className="rounded-xl border border-[#353645] bg-[#191a25] px-3 py-2.5 text-sm text-white">{Object.keys(periods).map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
            </div>
            <section aria-label="Indicadores principais" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Metric label="Pessoas cadastradas" value="1.248" note="Total de contas na plataforma" icon="group" tone="bg-[#8257e5]/15 text-[#bdaaff]" accent="#996dff" visual={{ type: 'people' }} />
              <Metric label="Atividade no período" value={number(data.active.reduce((sum, value) => sum + value, 0))} note="Soma das pessoas ativas por intervalo" icon="trending_up" tone="bg-[#04d361]/10 text-[#68e9a1]" accent="#04d361" visual={{ type: 'bars', labels: data.labels, values: data.active }} />
              <Metric label="Envios de código" value={number(totalSubmissions)} note={`Total de envios nos últimos ${period}`} icon="terminal" tone="bg-[#00e5ff]/10 text-[#7ce8f4]" accent="#00e5ff" visual={{ type: 'bars', labels: data.labels, values: data.submissions }} />
              <Metric label="Taxa de aprovação" value={data.approval} note={`Envios aprovados nos últimos ${period}`} icon="check_circle" tone="bg-[#ffa116]/10 text-[#ffcc7b]" accent="#ffa116" visual={{ type: 'ring', percent: Number.parseInt(data.approval, 10) }} />
            </section>
            <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(280px,1fr)]">
              <ActivityChart period={period} />
              <section className={`${panel} p-5 sm:p-6`} aria-labelledby="operations-title">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#bdaaff]"><Icon name="monitor_heart" className="text-[17px]" />Operação</p>
                <h2 id="operations-title" className="mt-2 text-lg font-semibold text-white">Saúde dos serviços</h2>
                <p className="mt-1 text-sm text-[#9698aa]">Estado ilustrativo dos componentes.</p>
                <ul className="mt-5 space-y-2">
                  {[['API da plataforma', 'Operacional', 'terminal'], ['Banco de dados', 'Operacional', 'database'], ['Executor de código', 'Atenção', 'code'], ['Filas de processamento', 'Operacional', 'history']].map(([name, status, icon]) => <li key={name} className="flex items-center justify-between gap-3 rounded-xl bg-[#1a1b27] px-3 py-2.5 text-sm"><span className="flex items-center gap-2.5"><Icon name={icon} className="text-[18px] text-[#b6a4f5]" />{name}</span><span className={`flex items-center gap-1.5 text-xs ${status === 'Operacional' ? 'text-[#6de4ae]' : 'text-[#ffca7b]'}`}><Icon name={status === 'Operacional' ? 'check_circle' : 'warning'} className="text-[15px]" />{status}</span></li>)}
                </ul>
                <button type="button" onClick={() => navigate('system')} className={`${button} mt-7 w-full`}>Explorar operação <Icon name="arrow_forward" className="text-[16px]" /></button>
              </section>
            </div>
            <section aria-labelledby="quick-actions-title" className="mt-8">
              <div className="mb-4"><h2 id="quick-actions-title" className="text-lg font-semibold text-white">Acesso rápido</h2><p className="mt-1 text-sm text-[#a3a4b4]">Explore algumas áreas da demonstração.</p></div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {([
                  { id: 'courses', title: 'Cursos e desafios', detail: 'Veja os conteúdos do catálogo', icon: 'menu_book', color: 'text-[#bdaaff] bg-[#8257e5]/15' },
                  { id: 'tracks', title: 'Trilhas', detail: 'Explore a organização das trilhas', icon: 'map', color: 'text-[#68e9a1] bg-[#04d361]/10' },
                  { id: 'knowledge', title: 'Conhecimento', detail: 'Acesse revisão e curadoria', icon: 'auto_stories', color: 'text-[#7ce8f4] bg-[#00e5ff]/10' },
                  { id: 'audit', title: 'Auditoria', detail: 'Consulte os eventos de exemplo', icon: 'history', color: 'text-[#ffcc7b] bg-[#ffa116]/10' },
                ] as const).map((item) => <button key={item.id} type="button" onClick={() => navigate(item.id)} className={`${panel} group flex items-start gap-3 p-4 text-left transition-colors hover:border-[#8257e5]/70`}>
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.color}`}><Icon name={item.icon} /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-white">{item.title}</span><span className="mt-1 block text-xs leading-relaxed text-[#a3a4b4]">{item.detail}</span></span>
                  <Icon name="arrow_forward" className="text-[16px] text-[#818291] transition-colors group-hover:text-[#bdaaff]" />
                </button>)}
              </div>
            </section>
            <div className="mt-8"><PeopleTable search={search} setSearch={setSearch} /></div>
          </>}
          {section === 'users' && <PrototypeUsers />}
          {section === 'instructors' && <PrototypeInstructors />}
          {section === 'knowledge' && <PrototypeKnowledge />}
          {section !== 'overview' && section !== 'users' && section !== 'instructors' && section !== 'knowledge' && <PrototypeModule key={section} id={section} />}
        </main>
      </div>
    </div>
  );
}
