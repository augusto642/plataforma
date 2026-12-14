'use client';

import React, { useState } from 'react';
import { adminButton, adminField, adminRequest } from './admin-api';

interface Repository {
  fullName: string; url: string; description?: string; stars: number; language?: string;
  updatedAt: string; archived?: boolean; license?: { spdxId: string; name: string };
}

export function AdminRepositoryResearch({ onSelected }: { onSelected: () => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Repository[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  async function search(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError(null); setNotice(null); setResults(null);
    try {
      const repos = await adminRequest<Repository[]>(`/admin/knowledge/repository-search?query=${encodeURIComponent(query.trim())}`);
      setResults(repos);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pesquisa indisponível.');
    } finally { setBusy(false); }
  }
  async function select(repo: Repository) {
    setBusy(true); setError(null); setNotice(null);
    try {
      await adminRequest('/admin/knowledge/references', 'POST', {
        kind: 'repository', title: repo.fullName, url: repo.url,
        author: repo.fullName.split('/')[0], license: repo.license?.spdxId,
      });
      setNotice('Referência adicionada como pendente. Revise e publique o link antes de criar um projeto.');
      onSelected();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível selecionar a referência.');
    } finally { setBusy(false); }
  }
  return <div className="space-y-2 border-t border-zinc-700 pt-4">
    <h4 className="font-semibold text-white">Pesquisar repositórios públicos</h4>
    <p className="text-xs text-zinc-400">A busca envia o texto digitado ao GitHub. Estrelas, licença declarada e linguagens são metadados, não avaliação pedagógica ou autorização para copiar conteúdo.</p>
    <form onSubmit={search} className="flex flex-wrap gap-2">
      <label className="min-w-52 flex-1 text-xs text-zinc-400">Tema da pesquisa
        <input required maxLength={120} className={adminField} value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <button className={`${adminButton} self-end`} disabled={busy || !query.trim()}>Pesquisar</button>
    </form>
    {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
    {notice && <p role="status" className="text-xs text-emerald-300">{notice}</p>}
    {results && !results.length && <p className="text-xs text-zinc-400">Nenhum repositório público encontrado nesta busca.</p>}
    {results?.map((repo) => <article key={repo.url} className="space-y-1 rounded border border-zinc-700 p-3 text-xs text-zinc-300">
      <strong>{repo.fullName}</strong> · {repo.stars} estrelas · {repo.archived ? 'arquivado' : 'estado não informado ou não arquivado'}
      <p>{repo.description || 'Sem descrição.'}</p>
      <p>Linguagem: {repo.language || 'não informada'} · Licença declarada: {repo.license?.spdxId || 'não informada'} · Atualizado: {repo.updatedAt}</p>
      <a href={repo.url} target="_blank" rel="noopener noreferrer" className="break-all text-emerald-300 underline">{repo.url}</a>
      <button type="button" className={`${adminButton} ml-3`} disabled={busy} onClick={() => void select(repo)}>Selecionar para revisão</button>
    </article>)}
  </div>;
}
