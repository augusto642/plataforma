'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../../../lib/apiClient';

type IntegrationName = 'YOUTUBE_API_KEY' | 'GITHUB_TOKEN' | 'ADZUNA_APP_ID' | 'ADZUNA_APP_KEY' | 'TAVILY_API_KEY' | 'GOOGLE_DRIVE_CREDENTIALS';
type Status = { name: IntegrationName; configured: boolean; environmentConfigured: boolean };
const labels: Record<IntegrationName, string> = {
  YOUTUBE_API_KEY: 'YouTube Data API',
  GITHUB_TOKEN: 'Token do GitHub',
  ADZUNA_APP_ID: 'Adzuna App ID',
  ADZUNA_APP_KEY: 'Adzuna App Key',
  TAVILY_API_KEY: 'Tavily API Key',
  GOOGLE_DRIVE_CREDENTIALS: 'Google Drive · JSON da conta de serviço',
};

export function AdminKnowledgeIntegrations() {
  const [statuses, setStatuses] = useState<Status[] | null>(null);
  const [values, setValues] = useState<Partial<Record<IntegrationName, string>>>({});
  const [busy, setBusy] = useState<IntegrationName | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const response = await apiClient.get('/admin/knowledge/integration-secrets');
    if (!response.ok) throw new Error('Não foi possível carregar as integrações. Verifique a chave mestra e a migration.');
    setStatuses(await response.json() as Status[]);
  }, []);

  useEffect(() => {
    void load().catch((err: Error) => setError(err.message));
  }, [load]);

  async function save(name: IntegrationName) {
    setBusy(name);
    setError('');
    setNotice('');
    try {
      const response = await apiClient.put(`/admin/knowledge/integration-secrets/${name}`, { value: values[name] ?? '' });
      if (!response.ok) throw new Error('Não foi possível salvar a credencial.');
      setValues((current) => ({ ...current, [name]: '' }));
      setNotice('Credencial salva. Ela não será exibida novamente.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao salvar a integração.');
    } finally {
      setBusy(null);
    }
  }

  async function remove(name: IntegrationName) {
    if (!window.confirm(`Remover a credencial do painel para ${labels[name]}? A configuração por ambiente, se existir, voltará a ser usada.`)) return;
    setBusy(name);
    setError('');
    setNotice('');
    try {
      const response = await apiClient.delete(`/admin/knowledge/integration-secrets/${name}`);
      if (!response.ok) throw new Error('Não foi possível remover a credencial.');
      const result = await response.json() as { removed: boolean };
      setNotice(result.removed ? 'Credencial removida do painel.' : 'Credencial não estava mais cadastrada.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao remover a integração.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-[#27272A] bg-[#121217] p-6">
      <h3 className="text-base font-bold text-white">Integrações de pesquisa</h3>
      <p className="text-xs text-zinc-400">Credenciais criptografadas no servidor. O status indica configuração, não valida a conexão.</p>
      <p className="text-xs text-zinc-400">O Drive é usado pelos comandos de varredura e extração; compartilhe apenas as pastas da plataforma com a conta de serviço.</p>
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
      {notice && <p role="status" className="text-xs text-emerald-300">{notice}</p>}
      {statuses?.map(({ name, configured, environmentConfigured }) => (
        <div key={name} className="space-y-2">
          <label htmlFor={`integration-${name}`} className="block text-sm text-white">{labels[name]}</label>
          <p className="text-xs text-zinc-400">
            {configured ? 'Configurada no painel' : environmentConfigured ? 'Configurada no ambiente' : 'Não configurada'}
          </p>
          <div className="flex flex-wrap gap-2">
            <input id={`integration-${name}`} type="password" autoComplete="new-password" value={values[name] ?? ''}
              onChange={(event) => setValues((current) => ({ ...current, [name]: event.target.value }))}
              className="min-w-0 flex-1 rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
            <button type="button" disabled={busy !== null || !values[name]?.trim()} onClick={() => void save(name)}
              className="rounded border border-emerald-600 px-3 py-2 text-sm text-emerald-300 disabled:opacity-50">
              {busy === name ? 'Salvando...' : 'Salvar'}
            </button>
            {configured && <button type="button" disabled={busy !== null} onClick={() => void remove(name)}
              className="rounded border border-zinc-600 px-3 py-2 text-sm text-zinc-300 disabled:opacity-50">Remover</button>}
          </div>
        </div>
      ))}
    </section>
  );
}
