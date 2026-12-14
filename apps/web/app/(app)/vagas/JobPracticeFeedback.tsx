'use client';

import { useState } from 'react';
import { apiFetch } from '../../lib/apiClient';

export function JobPracticeFeedback({ jobId, activityId, skill }: { jobId: string; activityId: string; skill: string }) {
  const [busy, setBusy] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const [error, setError] = useState(false);
  async function submit(helpful: boolean) {
    if (busy || recorded) return;
    setBusy(true);
    setError(false);
    try {
      const response = await apiFetch(`/talent/job-learning/${encodeURIComponent(jobId)}/feedback`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activityId, skill, helpful }),
      });
      if (!response.ok) throw new Error('feedback unavailable');
      setRecorded(true);
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  if (skill.length > 1000) return <p>Feedback indisponível para este requisito extenso.</p>;
  return <div className="pl-3 text-xs text-zinc-400">
    {recorded ? <p role="status">Feedback registrado.</p> : <p>
      Esta prática ajuda neste requisito?{' '}
      <button type="button" className="underline disabled:opacity-50" disabled={busy} onClick={() => void submit(true)}>Sim</button>
      {' · '}
      <button type="button" className="underline disabled:opacity-50" disabled={busy} onClick={() => void submit(false)}>Não</button>
    </p>}
    {error && <p role="alert">Não foi possível registrar o feedback.</p>}
  </div>;
}
