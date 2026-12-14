'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/apiClient';

type Status = { configured: false } | {
  configured: true;
  lastCycle: { status: string; phase: string; updatedAt: string } | null;
  total: number;
  files: Array<{ id: string; name: string; registryStatus: string; lastStatus: string | null; stage: string | null; updatedAt: string | null; lessonId: string | null; changedSinceLastAttempt: boolean; canCompare: boolean }>;
};
type Comparison = { previous: { id: string; summary: string; reviewStatus: string }; current: { id: string; summary: string; reviewStatus: string } };
type PublishedComparison = { current: { id: string; summary: string }; published: Array<{ slug: string; title: string; version: number; summary: string }>; truncated: boolean };

export function AdminKnowledgeIngestion() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState(false);
  const [comparison, setComparison] = useState<{ fileId: string; data: Comparison } | null>(null);
  const [comparisonError, setComparisonError] = useState('');
  const [published, setPublished] = useState<{ fileId: string; data: PublishedComparison } | null>(null);
  const load = useCallback(async () => {
    const response = await apiFetch('/admin/knowledge/ingestion', { cache: 'no-store' });
    if (!response.ok) throw new Error('unavailable');
    setStatus(await response.json() as Status);
    setError(false);
  }, []);
  useEffect(() => { void load().catch(() => setError(true)); }, [load]);
  async function compare(id: string) {
    setComparison(null);
    setComparisonError('');
    try {
      const response = await apiFetch(`/admin/knowledge/ingestion/compare?id=${encodeURIComponent(id)}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Não foi possível comparar as versões.');
      setComparison({ fileId: id, data: await response.json() as Comparison });
    } catch (err) {
      setComparisonError(err instanceof Error ? err.message : 'Comparação indisponível.');
    }
  }
  async function comparePublished(id: string) {
    setPublished(null);
    setComparisonError('');
    try {
      const response = await apiFetch(`/admin/knowledge/ingestion/published?id=${encodeURIComponent(id)}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Não foi possível consultar os conteúdos publicados.');
      setPublished({ fileId: id, data: await response.json() as PublishedComparison });
    } catch (err) {
      setComparisonError(err instanceof Error ? err.message : 'Comparação indisponível.');
    }
  }
  return <section className="space-y-3 rounded-2xl border border-[#27272A] bg-[#121217] p-6 text-sm text-zinc-300">
    <h3 className="font-bold text-white">Ingestão do Drive</h3>
    <p className="text-xs text-zinc-400">O painel mostra os arquivos de estado compartilhados; o último registro não confirma que o processo continua ativo.</p>
    <button type="button" className="text-purple-300 underline" onClick={() => void load().catch(() => setError(true))}>Atualizar estado</button>
    {error && <p role="alert">Não foi possível carregar o estado da ingestão.</p>}
    {comparisonError && <p role="alert">{comparisonError}</p>}
    {!status && !error && <p role="status">Carregando…</p>}
    {status?.configured === false && <p>Configure os diretórios compartilhados de conteúdo e estado para visualizar o processamento.</p>}
    {status?.configured === true && <>
      <p>Último ciclo: {status.lastCycle ? `${status.lastCycle.status} · ${status.lastCycle.phase} · ${status.lastCycle.updatedAt}` : 'nenhum registro'}.</p>
      <p className="text-xs">Falhas autorizadas podem ser tentadas novamente nos ciclos seguintes. Configure e execute o worker para iniciar os ciclos.</p>
      {status.files.length === 0 && <p>Nenhum arquivo registrado.</p>}
      <ul className="space-y-2">{status.files.map((file) => <li key={file.id} className="rounded border border-zinc-800 p-2">
        <p>{file.name} · registro: {file.registryStatus}</p>
        <p className="text-xs text-zinc-400">Última tentativa: {file.lastStatus || 'nenhuma'}{file.stage ? ` · etapa ${file.stage}` : ''}{file.updatedAt ? ` · ${file.updatedAt}` : ''}{file.lessonId ? ` · rascunho ${file.lessonId}` : ''}</p>
        {file.changedSinceLastAttempt && <p className="text-xs text-amber-300">A fonte mudou desde a última tentativa. Revise a nova versão antes de atualizar o conteúdo publicado.</p>}
        {file.canCompare && <button type="button" className="mt-1 text-xs text-purple-300 underline" onClick={() => void compare(file.id)}>Comparar versões processadas</button>}
        {file.lastStatus === 'completed' && <button type="button" className="ml-3 mt-1 text-xs text-purple-300 underline" onClick={() => void comparePublished(file.id)}>Comparar com publicações vinculadas</button>}
        {comparison?.fileId === file.id && <div className="mt-2 grid gap-2 md:grid-cols-2">
          {[comparison.data.previous, comparison.data.current].map((version, index) => <article key={version.id} className="rounded border border-zinc-700 p-2 text-xs">
            <p className="font-bold">{index === 0 ? 'Versão anterior' : 'Versão recente'} · {version.reviewStatus}</p>
            <p className="break-all text-zinc-400">{version.id}</p>
            <p className="whitespace-pre-wrap">{version.summary}</p>
          </article>)}
          <p className="text-xs text-zinc-400 md:col-span-2">São versões processadas da fonte. A versão publicada no KMS pode ser diferente; confira-a na revisão de entradas.</p>
        </div>}
        {published?.fileId === file.id && <div className="mt-2 space-y-2 text-xs">
          <p>Último resumo processado: {published.data.current.summary}</p>
          {published.data.published.length === 0 && <p>Nenhuma publicação ativa encontrada com esta origem registrada.</p>}
          {published.data.published.map((entry) => <article key={entry.slug} className="rounded border border-zinc-700 p-2">
            <p className="font-bold">{entry.title} · versão publicada {entry.version}</p>
            <p className="whitespace-pre-wrap">{entry.summary}</p>
          </article>)}
          {published.data.truncated && <p>Mostrando as primeiras 100 publicações vinculadas.</p>}
          <p className="text-zinc-400">O vínculo depende da origem registrada no KMS. Um resumo publicado pode combinar várias fontes; nada é atualizado automaticamente.</p>
        </div>}
      </li>)}</ul>
      {status.total > status.files.length && <p>Mostrando {status.files.length} de {status.total} arquivos; falhas aparecem primeiro.</p>}
    </>}
  </section>;
}
