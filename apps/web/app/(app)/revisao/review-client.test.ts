import { afterEach, describe, expect, it, vi } from 'vitest';
import { syncReviewQueue, type QueuedReview } from './review-client';
import { reviewKeys } from './review-storage';

const item: QueuedReview = { activityId: 'activity', clientId: 'one', title: 'Revisão', score: 100, passed: true, createdAt: '2026-01-01' };

function installQueue(items: QueuedReview[]) {
  let raw = JSON.stringify(items);
  vi.stubGlobal('localStorage', {
    getItem: vi.fn(() => raw),
    setItem: vi.fn((_key: string, value: string) => { raw = value; }),
  });
  return () => JSON.parse(raw);
}

afterEach(() => vi.unstubAllGlobals());

describe('sincronização de revisões', () => {
  it('envia a conta esperada e preserva a fila quando o servidor detecta outra sessão', async () => {
    const readQueue = installQueue([item]);
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 409 }));
    vi.stubGlobal('fetch', fetch);
    const result = await syncReviewQueue('account-a', [item], new AbortController().signal);
    expect(result?.error).toBe('session');
    expect(readQueue()).toEqual([item]);
    const request = fetch.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(request.body))).toMatchObject({ expectedUserId: 'account-a', clientId: 'one' });
    expect(request.credentials).toBe('include');
  });

  it('remove apenas itens confirmados, preservando itens adicionados durante a sincronização', async () => {
    const later = { ...item, clientId: 'two' };
    const readQueue = installQueue([item, later]);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 200 })));
    const result = await syncReviewQueue('account-a', [item], new AbortController().signal);
    expect(result?.synced).toBe(1);
    expect(readQueue()).toEqual([later]);
    expect(localStorage.setItem).toHaveBeenCalledWith(reviewKeys('account-a').queue, JSON.stringify([later]));
  });

  it('não modifica a fila se a requisição for cancelada ou a leitura local falhar', async () => {
    const readQueue = installQueue([item]);
    const controller = new AbortController();
    vi.stubGlobal('fetch', vi.fn().mockImplementation(() => {
      controller.abort();
      return Promise.resolve(new Response(null, { status: 200 }));
    }));
    expect(await syncReviewQueue('account-a', [item], controller.signal)).toBeNull();
    expect(readQueue()).toEqual([item]);
  });
});
