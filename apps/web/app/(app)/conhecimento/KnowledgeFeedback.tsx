'use client';

import { useState } from 'react';
import { apiFetch } from '../../lib/apiClient';

export function KnowledgeFeedback({ kind }: { kind: 'search' | 'recommendation' | 'job_recommendation' }) {
  const [busy, setBusy] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const [error, setError] = useState(false);
  async function submit(helpful: boolean) {
    if (busy || recorded) return;
    setBusy(true);
    setError(false);
    try {
      const response = await apiFetch('/knowledge/feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, helpful }),
      });
      if (!response.ok) throw new Error('feedback unavailable');
      setRecorded(true);
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  return <div className="space-y-2 rounded border border-zinc-700 p-3 text-sm text-zinc-300">
    <p>Isso foi útil? A resposta é opcional; não salvamos sua busca, código ou identidade neste registro.</p>
    {!recorded && <div className="flex gap-4">
      <button type="button" className="text-purple-300 underline disabled:opacity-50" disabled={busy} onClick={() => void submit(true)}>Sim</button>
      <button type="button" className="text-purple-300 underline disabled:opacity-50" disabled={busy} onClick={() => void submit(false)}>Não</button>
    </div>}
    {recorded && <p role="status">Obrigado pelo feedback.</p>}
    {error && <p role="alert">Não foi possível registrar o feedback.</p>}
  </div>;
}
