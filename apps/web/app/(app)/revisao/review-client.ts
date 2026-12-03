import { apiFetch } from '../../lib/apiClient';
import { reviewKeys } from './review-storage';

export type QueuedReview = {
  clientId: string;
  activityId: string;
  title: string;
  score: number;
  passed: boolean;
  createdAt: string;
};

export async function syncReviewQueue(userId: string, items: QueuedReview[], signal: AbortSignal) {
  const synced = new Set<string>();
  let error: 'session' | 'request' | null = null;
  for (const item of items) {
    try {
      const response = await apiFetch(`/activities/${encodeURIComponent(item.activityId)}/review-sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expectedUserId: userId, clientId: item.clientId, score: item.score, passed: item.passed }),
        signal,
      });
      if (signal.aborted) return null;
      if (response.ok) synced.add(item.clientId);
      else if (response.status === 401 || response.status === 409) {
        error = 'session';
        break;
      } else {
        error = 'request';
      }
    } catch {
      if (signal.aborted) return null;
      error = 'request';
      break;
    }
  }
  if (signal.aborted) return null;
  const key = reviewKeys(userId).queue;
  const current: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
  if (!Array.isArray(current)) throw new Error('Fila local inválida.');
  const remaining = current.filter((item: QueuedReview) => !synced.has(item.clientId));
  if (synced.size) localStorage.setItem(key, JSON.stringify(remaining));
  return { remaining, synced: synced.size, error };
}
