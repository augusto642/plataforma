'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { adminModules } from '../../../(app)/admin/navigation';
import type { AdminTab } from '../../../(app)/admin/types';
import { MaterialIcon } from '../../../components/MaterialIcon';
import Logo from '../../../components/Logo';

type ModuleId = Exclude<AdminTab, 'overview'>;
type Example = { id: string; title: string; detail: string; status: string; preview?: string; value?: number };
type ModuleConfig = { icon: string; create?: string; actions: string[]; examples: Example[] };

export const moduleIcons: Record<AdminTab, string> = {
  overview: 'dashboard', users: 'group', instructors: 'school', organizations: 'groups',
  courses: 'menu_book', activities: 'code', tracks: 'map', certificates: 'verified',
  community: 'forum', contacts: 'mail', billing: 'payments', funnel: 'query_stats',
  aiRooms: 'smart_toy', knowledge: 'auto_stories', system: 'monitor_heart', audit: 'history',
};

const row = (id: string, title: string, detail: string, status: string, preview?: string): Example => ({ id, title, detail, status, preview });
const funnelRow = (id: string, title: string, value: number, status: string): Example => ({
  ...row(id, title, `${value.toLocaleString('pt-BR')} no período ilustrativo`, status),
  value,
});
const configs: Record<ModuleId, ModuleConfig> = {
  users: { icon: 'group', create: 'Cadastrar instrutor', actions: ['Alterar papel', 'Alterar plano'], examples: [
    row('1', 'Marina Costa', 'marina@example.test · Aluno · Plano gratuito', 'Ativo'),
    row('2', 'Rafael Oliveira', 'rafael@example.test · Aluno · Plano Pro', 'Ativo'),
    row('3', 'Lia Santos', 'lia@example.test · Instrutora · Plano gratuito', 'Ativo'),
  ] },
  instructors: { icon: 'school', create: 'Cadastrar instrutor', actions: ['Consultar cursos'], examples: [
    row('1', 'Lia Santos', 'lia@example.test · 2 cursos vinculados', 'Instrutora'),
    row('2', 'Pedro Alves', 'pedro@example.test · 1 curso vinculado', 'Instrutor'),
  ] },
  organizations: { icon: 'groups', create: 'Criar organização', actions: ['Editar organização', 'Gerenciar membros'], examples: [
    row('1', 'Equipe Horizonte', '12 membros · 20 licenças', 'Ativa'),
    row('2', 'Escola Exemplo', '6 membros · 10 licenças', 'Ativa'),
  ] },
  courses: { icon: 'menu_book', create: 'Criar curso', actions: ['Editar curso', 'Excluir curso'], examples: [
    row('1', 'Fundamentos de Python', '24 atividades · 128 matrículas', 'Publicado'),
    row('2', 'Lógica de programação', '18 atividades · 94 matrículas', 'Publicado'),
    row('3', 'JavaScript inicial', '20 atividades · 72 matrículas', 'Publicado'),
  ] },
  activities: { icon: 'code', create: 'Criar atividade', actions: ['Editar atividade', 'Excluir atividade'], examples: [
    row('1', 'Variáveis e tipos', 'Fundamentos de Python · Python', 'Cadastrada'),
    row('2', 'Primeira função', 'Fundamentos de Python · Python', 'Cadastrada'),
  ] },
  tracks: { icon: 'map', create: 'Criar trilha', actions: ['Editar trilha', 'Ordenar cursos', 'Publicar trilha'], examples: [
    row('1', 'Python do zero', '3 cursos · 24 atividades', 'Rascunho'),
    row('2', 'Fundamentos de programação', '2 cursos · 18 atividades', 'Publicada'),
  ] },
  certificates: { icon: 'verified', actions: ['Revogar certificado'], examples: [
    row('1', 'Fundamentos de programação', 'Camila Souza · certificado de módulo', 'Emitido'),
    row('2', 'Lógica de programação', 'Marina Costa · certificado de módulo', 'Emitido'),
  ] },
  community: { icon: 'forum', actions: ['Ocultar publicação', 'Dispensar denúncia'], examples: [
    row('1', 'Publicação sinalizada', 'Denúncia aguardando análise · comunidade', 'Pendente', 'Conteúdo de exemplo sinalizado para revisão pela equipe de moderação.'),
    row('2', 'Comentário sinalizado', 'Denúncia aguardando análise · comunidade', 'Pendente', 'Comentário fictício aguardando análise de uma denúncia.'),
  ] },
  contacts: { icon: 'mail', actions: ['Ler mensagem'], examples: [
    row('1', 'Informações sobre equipes', 'contato@example.test · Solicitação de informações', 'Recebida', 'Olá! Gostaria de conhecer as opções da plataforma para uma equipe de estudos.'),
    row('2', 'Dúvida sobre uma trilha', 'aluno@example.test · Pergunta sobre conteúdo', 'Recebida', 'Olá! Como posso escolher uma trilha para começar a estudar programação?'),
  ] },
  billing: { icon: 'payments', actions: ['Consultar assinatura'], examples: [
    row('1', 'Plano Pro', 'marina@example.test · Assinatura de exemplo', 'Ativa', 'Assinatura fictícia apresentada apenas para explorar a consulta.'),
    row('2', 'Plano Career', 'rafael@example.test · Assinatura de exemplo', 'Pendente', 'Situação fictícia; nenhuma cobrança ou pagamento é processado nesta tela.'),
  ] },
  funnel: { icon: 'query_stats', actions: ['Consultar etapa'], examples: [
    funnelRow('1', 'Visitas ao cadastro', 1000, 'Visitas'),
    funnelRow('2', 'Cadastros iniciados', 420, 'Cadastro'),
    funnelRow('3', 'Matrículas', 180, 'Matrícula'),
  ] },
  aiRooms: { icon: 'smart_toy', create: 'Criar sala', actions: ['Editar sala'], examples: [
    row('1', 'Tutoria de programação', 'Sala especializada em fundamentos', 'Ativa'),
    row('2', 'Orientação de estudos', 'Sala especializada em planejamento', 'Ativa'),
  ] },
  knowledge: { icon: 'auto_stories', create: 'Adicionar conhecimento', actions: ['Ver revisão', 'Importar rascunho', 'Aprovar segmento'], examples: [
    row('1', 'Funções em Python', 'Trilha Python · segmento v1', 'Rascunho'),
    row('2', 'Estruturas de repetição', 'Trilha Python · segmento v2', 'Em revisão'),
  ] },
  system: { icon: 'monitor_heart', actions: ['Ver diagnóstico'], examples: [
    row('1', 'API e banco de dados', 'Disponibilidade da aplicação e persistência', 'Operacional', 'Este estado é ilustrativo; nenhuma verificação de conectividade foi executada.'),
    row('2', 'Executor de código', 'Diagnóstico de conectividade do sandbox', 'Atenção', 'Este alerta é ilustrativo; a demonstração não consulta nem executa o sandbox.'),
    row('3', 'Filas de processamento', 'Estado de execução dos trabalhos', 'Operacional', 'Este estado é ilustrativo; a demonstração não consulta as filas reais.'),
  ] },
  audit: { icon: 'history', actions: ['Ver detalhes'], examples: [
    row('1', 'Atualização de papel', 'Evento administrativo de exemplo', 'Registrado', 'Exemplo fictício de alteração de papel, sem usuário, data ou identificador real.'),
    row('2', 'Controle de fila', 'Evento operacional de exemplo', 'Registrado', 'Exemplo fictício de operação em fila, sem execução ou registro real.'),
  ] },
};

const panel = 'rounded-2xl border border-[#292a38] bg-[#14151f]';
const button = 'inline-flex items-center justify-center gap-2 rounded-xl border border-[#353645] px-3 py-2 text-sm font-medium text-[#d3d4df] transition hover:border-[#8d72eb] hover:text-white';
const field = 'mt-2 w-full rounded-xl border border-[#353645] bg-[#10111a] px-3 py-2.5 text-sm text-white';
const enhancedModules: Partial<Record<ModuleId, { summary: string; tone: string }>> = {
  organizations: { summary: 'Organize equipes e acompanhe seus membros e licenças de exemplo.', tone: 'bg-[#04d361]/10 text-[#83eab1]' },
  courses: { summary: 'Explore o catálogo e organize conteúdos para a jornada de aprendizagem.', tone: 'bg-[#8257e5]/15 text-[#c5b5ff]' },
  activities: { summary: 'Acompanhe as atividades que compõem a prática de programação.', tone: 'bg-[#00e5ff]/10 text-[#91eaf2]' },
  tracks: { summary: 'Organize percursos e acompanhe o estado das trilhas de aprendizagem.', tone: 'bg-[#ffa116]/10 text-[#ffcc7b]' },
  certificates: { summary: 'Consulte os certificados emitidos e sua situação.', tone: 'bg-[#04d361]/10 text-[#83eab1]' },
  community: { summary: 'Revise publicações sinalizadas e explore opções de moderação.', tone: 'bg-[#ffa116]/10 text-[#ffcc7b]' },
  contacts: { summary: 'Consulte mensagens recebidas pelo formulário de contato.', tone: 'bg-[#00e5ff]/10 text-[#91eaf2]' },
  billing: { summary: 'Acompanhe exemplos de assinaturas e suas situações.', tone: 'bg-[#04d361]/10 text-[#83eab1]' },
  funnel: { summary: 'Explore a evolução ilustrativa entre as etapas da jornada.', tone: 'bg-[#8257e5]/15 text-[#c5b5ff]' },
  aiRooms: { summary: 'Organize salas de tutoria e suas configurações demonstrativas.', tone: 'bg-[#00e5ff]/10 text-[#91eaf2]' },
  system: { summary: 'Visualize exemplos de disponibilidade dos serviços.', tone: 'bg-[#04d361]/10 text-[#83eab1]' },
  audit: { summary: 'Explore exemplos de eventos administrativos e operacionais.', tone: 'bg-[#ffa116]/10 text-[#ffcc7b]' },
};
const actionIcons: Record<string, string> = {
  'Editar organização': 'edit', 'Gerenciar membros': 'group',
  'Editar curso': 'edit', 'Excluir curso': 'delete',
  'Editar atividade': 'edit', 'Excluir atividade': 'delete',
  'Editar trilha': 'edit', 'Ordenar cursos': 'menu_book', 'Publicar trilha': 'publish',
  'Revogar certificado': 'block',
  'Ocultar publicação': 'visibility_off', 'Dispensar denúncia': 'check_circle',
  'Ler mensagem': 'mail', 'Consultar assinatura': 'payments', 'Consultar etapa': 'query_stats',
  'Editar sala': 'edit', 'Ver diagnóstico': 'monitor_heart', 'Ver detalhes': 'history',
};

function CertificateExample({ entry }: { entry: Example }) {
  const student = entry.detail.split(' · ')[0];
  return <div role="region" aria-label={`Certificado demonstrativo: ${entry.title}`} className="relative overflow-hidden rounded-xl border border-[#8257e5]/50 bg-[#10101c] p-1">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#8257e5]/15 via-transparent to-[#04d361]/10" />
    <div className="relative flex min-h-[260px] flex-col items-center justify-between gap-5 rounded-lg border border-[#544a72] px-4 py-5 text-center sm:px-6">
      <div className="flex w-full flex-wrap items-center justify-between gap-3"><Logo size="sm" href="" /><span className="rounded-full border border-[#b59648]/50 bg-[#4b3b1b]/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#ffdb8d]">Exemplo · sem validade</span></div>
      <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c5b5ff]">Certificado de conclusão</p><p className="mt-3 text-xs text-[#b3b4c4]">Modelo ilustrativo para</p><p className="mt-1 break-words text-xl font-semibold text-white">{student}</p><p className="mt-2 text-xs text-[#b3b4c4]">na formação de exemplo</p><p className="mt-1 break-words text-sm font-semibold text-[#9be9bd]">{entry.title}</p></div>
      <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-[#4c4560] pt-3 text-left text-[10px] text-[#b3b4c4]"><span>Documento fictício<br />Não possui código de verificação.</span><span className="flex items-center gap-1 text-[#d3c5ff]"><MaterialIcon name="workspace_premium" className="text-[22px]" />Nexus Code</span></div>
    </div>
  </div>;
}

function FunnelExample({ entries }: { entries: Example[] }) {
  const stages = entries.filter((entry): entry is Example & { value: number } => entry.value !== undefined);
  const initial = stages[0]?.value ?? 0;
  return <section aria-label="Funil ilustrativo" className={`${panel} mb-5 p-5 sm:p-6`}>
    <div className="flex items-start gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#8257e5]/15 text-[#c5b5ff]"><MaterialIcon name="query_stats" className="text-[22px]" /></span><div><h2 className="font-semibold text-white">Jornada de exemplo</h2><p className="mt-1 text-sm text-[#a3a4b4]">Contagens fictícias; barras proporcionais à primeira etapa.</p></div></div>
    <div className="mt-5 space-y-4">{stages.map((stage, index) => {
      const percent = initial > 0 ? Math.round(stage.value / initial * 1000) / 10 : 0;
      return <div key={stage.id}><div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm"><span className="font-medium text-[#d3d4df]">{stage.title}</span><span className="text-xs text-[#b3b4c4]">{stage.value.toLocaleString('pt-BR')} · {percent.toLocaleString('pt-BR')}% da etapa inicial</span></div><div aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-[#30303d]"><div className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500 ${['bg-[#996dff]', 'bg-[#00e5ff]', 'bg-[#04d361]'][index % 3]}`} style={{ width: `${Math.min(percent, 100)}%` }} /></div></div>;
    })}</div>
  </section>;
}

export function PrototypeModule({ id }: { id: ModuleId }) {
  const moduleInfo = adminModules.find((item) => item.id === id)!;
  const config = configs[id];
  const [records, setRecords] = useState<Partial<Record<ModuleId, Example[]>>>({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [action, setAction] = useState<{ label: string; record?: Example; create?: boolean } | null>(null);
  const [name, setName] = useState('');
  const [selection, setSelection] = useState('');
  const [notice, setNotice] = useState('');
  const actionRef = useRef<HTMLDivElement>(null);
  const entries = records[id] ?? config.examples;
  const enhanced = enhancedModules[id];
  const statuses = Array.from(new Set(entries.map((entry) => entry.status)));
  const filtered = entries.filter((entry) => `${entry.title} ${entry.detail} ${entry.status}`.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')) && (!enhanced || statusFilter === 'Todos' || entry.status === statusFilter));
  const summaryMetrics = id === 'funnel'
    ? entries.filter((entry): entry is Example & { value: number } => entry.value !== undefined).map((entry, index) => ({ label: entry.title, value: entry.value, icon: 'query_stats', tone: ['bg-[#8257e5]/15 text-[#c5b5ff]', 'bg-[#00e5ff]/10 text-[#91eaf2]', 'bg-[#04d361]/10 text-[#83eab1]'][index % 3] }))
    : [{ label: 'Registros de exemplo', value: entries.length, icon: config.icon, tone: enhanced?.tone ?? '' }, ...statuses.map((status, index) => ({ label: status, value: entries.filter((entry) => entry.status === status).length, icon: index % 2 === 0 ? 'check_circle' : 'history', tone: index % 2 === 0 ? 'bg-[#00e5ff]/10 text-[#91eaf2]' : 'bg-[#ffa116]/10 text-[#ffcc7b]' }))];

  useEffect(() => {
    if (action) actionRef.current?.focus();
  }, [action]);

  function closeAction() { setAction(null); setName(''); setSelection(''); }
  function openAction(label: string, record: Example) {
    setNotice('');
    setName(record.title);
    setSelection(label === 'Alterar papel' ? 'Aluno' : 'Gratuito');
    setAction({ label, record });
  }
  function simulate() {
    if (!action) return;
    if (action.create) {
      const title = name.trim();
      if (!title) return;
      setRecords((current) => ({ ...current, [id]: [...(current[id] ?? config.examples), row(`demo-${Date.now()}`, title, 'Registro criado apenas nesta demonstração', 'Simulado')] }));
      setSearch('');
      setStatusFilter('Todos');
      setNotice(`"${title}" foi adicionado somente à demonstração.`);
    } else if (action.record) {
      const label = action.label;
      const title = name.trim();
      const isEdit = label.startsWith('Editar ');
      if (isEdit && !title) return;
      const isRemove = label.startsWith('Excluir ');
      const isChange = isEdit || isRemove || label === 'Alterar papel' || label === 'Alterar plano' || ['Publicar trilha', 'Revogar certificado', 'Ocultar publicação', 'Dispensar denúncia'].includes(label);
      if (isChange) {
        setRecords((current) => {
          const previous = current[id] ?? config.examples;
          return {
            ...current,
            [id]: isRemove ? previous.filter((entry) => entry.id !== action.record!.id) : previous.map((entry) => entry.id !== action.record!.id ? entry : {
              ...entry,
              title: isEdit ? title : entry.title,
              status: label === 'Alterar papel' || label === 'Alterar plano' ? `Simulação: ${selection}` : enhanced && isEdit ? entry.status : label === 'Publicar trilha' ? 'Publicada' : label === 'Revogar certificado' ? 'Revogado' : label === 'Ocultar publicação' ? 'Ocultada' : label === 'Dispensar denúncia' ? 'Dispensada' : `Simulação: ${label}`,
            }),
          };
        });
        if (enhanced) setStatusFilter('Todos');
        setNotice(`"${label}" aplicado somente aos dados de demonstração.`);
      } else {
        setNotice(`Ação "${label}" em "${action.record.title}" explorada na demonstração. Nenhum dado foi alterado.`);
      }
    }
    closeAction();
  }

  return <div key={id}>
    <div className={enhanced ? 'relative mb-6 overflow-hidden rounded-2xl border border-[#8257e5]/25 bg-[#161322] p-5 sm:p-7' : 'mb-7 flex flex-wrap items-end justify-between gap-4'}>
      {enhanced && <><Image src="/nexus-home/universo-nexus.svg" alt="" fill sizes="(max-width: 1024px) 100vw, 75vw" className="pointer-events-none object-cover object-right opacity-20" /><div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#161322] via-[#161322]/95 to-[#161322]/50" /></>}
      <div className={enhanced ? 'relative flex flex-wrap items-end justify-between gap-5' : 'contents'}>
      <div>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#a894f3]">{enhanced && <MaterialIcon name={config.icon} className="text-[17px]" />}{moduleInfo.group}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">{moduleInfo.label}</h1>
        <p className="mt-3 text-sm text-[#a3a4b4]">{enhanced?.summary ?? moduleInfo.description}</p>
      </div>
      {config.create && <button type="button" className="inline-flex items-center gap-2 rounded-xl bg-[#8257e5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#966ff0]" onClick={() => { setNotice(''); setAction({ label: config.create!, create: true }); }}><MaterialIcon name="add" className="text-[18px]" />{config.create}</button>}
      </div>
    </div>
    <div className="mb-5 flex items-start gap-2 rounded-xl border border-[#574a79] bg-[#211b30] p-4 text-sm leading-relaxed text-[#d6cbff]">{enhanced && <MaterialIcon name="science" className="shrink-0 text-[18px]" />}<span>Ambiente de demonstração: registros e ações são ilustrativos. Alterações não são enviadas à plataforma e desaparecem ao recarregar ou trocar de módulo.</span></div>
    {enhanced && <section aria-label={`Resumo de ${moduleInfo.label}`} className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {summaryMetrics.map((item) => <article key={item.label} className={`${panel} flex items-center gap-4 p-4 motion-safe:transition motion-safe:duration-200 motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-[#675293]`}><span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.tone}`}><MaterialIcon name={item.icon} className="text-[20px]" /></span><div><p className="text-xs text-[#b3b4c4]">{item.label}</p><p className="mt-1 text-2xl font-semibold text-white">{item.value.toLocaleString('pt-BR')}</p></div></article>)}
    </section>}
    {id === 'funnel' && <FunnelExample entries={entries} />}
    {notice && <p role="status" className="mb-5 rounded-xl border border-[#305a47] bg-[#143026] p-4 text-sm text-[#a8e7c2]">{notice}</p>}
    <section className={`${panel} overflow-hidden`} aria-label={`Registros de ${moduleInfo.label}`}>
      <div className="flex flex-wrap items-end justify-between gap-4 p-5 sm:p-6">
        <div><h2 className="text-lg font-semibold text-white">Registros de exemplo</h2><p className="mt-1 text-sm text-[#9698aa]">{enhanced ? `${filtered.length} de ${entries.length} registros demonstrativos` : 'Explore as opções disponíveis neste módulo.'}</p></div>
        <label className="block w-full text-xs text-[#b3b4c4] sm:w-64">Buscar registros
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nome ou situação" className={field} />
        </label>
        {enhanced && <label className="block w-full text-xs text-[#b3b4c4] sm:w-44">Filtrar por situação<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={field}><option>Todos</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>}
      </div>
      <div className={enhanced ? 'grid gap-4 border-t border-[#292a38] bg-[#191a25] p-5 sm:p-6 lg:grid-cols-2' : 'divide-y divide-[#292a38] border-t border-[#292a38]'}>
        {filtered.map((entry) => <article key={entry.id} className={enhanced ? 'flex min-w-0 flex-col justify-between gap-5 rounded-2xl border border-[#303140] bg-[#14151f] p-5 motion-safe:transition motion-safe:duration-200 motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-[#675293]' : 'flex flex-wrap items-center justify-between gap-4 p-5 sm:px-6'}>
          <div className="flex min-w-0 items-start gap-3">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${enhanced?.tone ?? 'bg-[#29213f] text-[#c5b5ff]'}`}><MaterialIcon name={config.icon} className="text-[21px]" /></span>
            <div className="min-w-0"><h3 className="break-words font-semibold text-white">{entry.title}</h3><p className="mt-1 break-words text-sm text-[#a3a4b4]">{entry.detail}</p><p className={enhanced ? 'mt-3 inline-flex rounded-full border border-[#51456f] bg-[#29213f] px-2.5 py-1 text-xs text-[#d4c8ff]' : 'mt-2 text-xs text-[#c5b5ff]'}>{entry.status}</p></div>
          </div>
          {id === 'certificates' && <CertificateExample entry={entry} />}
          <div className="flex flex-wrap gap-2">{config.actions.map((label) => <button key={label} type="button" aria-label={`${label}: ${entry.title}`} onClick={() => openAction(label, entry)} disabled={(label === 'Revogar certificado' && entry.status === 'Revogado') || (label === 'Publicar trilha' && entry.status === 'Publicada') || (id === 'community' && entry.status !== 'Pendente')} className={`${button} disabled:cursor-not-allowed disabled:opacity-40`}>{enhanced && actionIcons[label] && <MaterialIcon name={actionIcons[label]} className="text-[17px]" />}{label}</button>)}</div>
        </article>)}
      </div>
      {filtered.length === 0 && <div className="p-6 text-center"><p role="status" className="text-sm text-[#b3b4c4]">Nenhum registro encontrado para esta busca.</p>{enhanced && <button type="button" onClick={() => { setSearch(''); setStatusFilter('Todos'); }} className={`${button} mt-4`}>Limpar filtros</button>}</div>}
      <p className="border-t border-[#292a38] px-6 py-3 text-xs text-[#9698aa]">{filtered.length} de {entries.length} registros demonstrativos</p>
    </section>
    <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-[#a3a4b4]">Precisa trabalhar com dados reais? <Link href={`/admin#${id}`} className="font-semibold text-[#c5b5ff] hover:text-white">Abrir este módulo no painel real →</Link></div>
    {action && <div ref={actionRef} tabIndex={-1} className={`${panel} mt-5 p-5 sm:p-6`} role="region" aria-label={`${action.label} — demonstração`}>
      <div className="flex items-start justify-between gap-3"><div><p className="text-xs uppercase tracking-widest text-[#a894f3]">Demonstração</p><h2 className="mt-2 text-lg font-semibold text-white">{action.label}</h2></div><button type="button" onClick={closeAction} aria-label="Fechar demonstração" className={button}>Fechar</button></div>
      {action.create ? <form onSubmit={(event) => { event.preventDefault(); simulate(); }} className="mt-5 space-y-4">
        <p className="text-sm text-[#b3b4c4]">Adicione um registro fictício para experimentar a lista. A demonstração não cria registros reais.</p>
        <label className="block text-sm text-[#d3d4df]">Nome do registro demonstrativo<input required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className={field} /></label>
        <button type="submit" className="rounded-xl bg-[#8257e5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#966ff0]">Adicionar à demonstração</button>
      </form> : <div className="mt-4 space-y-4">
        <p className="text-sm text-[#d3d4df]">{action.record?.title} · {action.record?.detail}</p>
        {action.record?.preview && <div className="rounded-xl border border-[#353645] bg-[#10111a] p-4"><p className="text-xs font-semibold uppercase tracking-wider text-[#bdaaff]">Conteúdo demonstrativo</p><p className="mt-2 text-sm leading-relaxed text-[#d3d4df]">{action.record.preview}</p></div>}
        <p className="text-sm leading-relaxed text-[#a3a4b4]">Esta opção representa uma ação do painel real. Aqui ela não executa operações, não salva alterações e não substitui as validações da plataforma.</p>
        {action.label.startsWith('Editar ') && <label className="block text-sm text-[#d3d4df]">Nome demonstrativo<input maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className={field} /></label>}
        {(action.label === 'Alterar papel' || action.label === 'Alterar plano') && <label className="block text-sm text-[#d3d4df]">{action.label === 'Alterar papel' ? 'Papel demonstrativo' : 'Plano demonstrativo'}
          <select value={selection} onChange={(event) => setSelection(event.target.value)} className={field}>
            {(action.label === 'Alterar papel' ? ['Aluno', 'Instrutor', 'Admin'] : ['Gratuito', 'Pro', 'Career']).map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>}
        <button type="button" disabled={action.label.startsWith('Editar ') && !name.trim()} onClick={simulate} className={`${button} disabled:cursor-not-allowed disabled:opacity-50`}>Concluir demonstração</button>
      </div>}
    </div>}
  </div>;
}
