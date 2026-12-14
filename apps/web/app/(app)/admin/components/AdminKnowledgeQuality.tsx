'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/apiClient';

type Summary = { windowDays: number; categories: Array<{ kind: 'search' | 'recommendation' | 'job_recommendation'; helpful: number; notHelpful: number }> };

export function AdminKnowledgeQuality() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    void apiFetch('/knowledge/feedback/summary', { cache: 'no-store' }).then(async (response) => {
      if (!response.ok) throw new Error('unavailable');
      return response.json() as Promise<Summary>;
    }).then((data) => { if (active) setSummary(data); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);
  return <section className="space-y-2 rounded-2xl border border-[#27272A] bg-[#121217] p-6 text-sm text-zinc-300">
    <h3 className="font-bold text-white">Feedback de conhecimento</h3>
    {error && <p role="alert">Resumo indisponível. Verifique a implantação e a migration de feedback.</p>}
    {!summary && !error && <p role="status">Carregando feedback…</p>}
    {summary && <>
      <p>Últimos {summary.windowDays} dias. Respostas voluntárias; podem incluir votos repetidos e não medem aprendizagem.</p>
      {summary.categories.map((row) => <p key={row.kind}>{row.kind === 'search' ? 'Busca' : row.kind === 'recommendation' ? 'Recomendações' : 'Práticas por vaga'}: {row.helpful} úteis · {row.notHelpful} não úteis.</p>)}
    </>}
  </section>;
}
