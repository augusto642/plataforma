import { afterEach, describe, expect, it, vi } from 'vitest';
import { readLegacyReviewBackup, readReviewQueue, reviewKeys } from './review-storage';

afterEach(() => vi.unstubAllGlobals());

describe('isolamento de revisões', () => {
  it('não lê a fila sem titular nem a fila de outra conta', () => {
    const items: Record<string, string> = {
      nexus_review_queue: '[{"title":"legado"}]',
      [reviewKeys('one').queue]: '[{"title":"primeira conta"}]',
      [reviewKeys('two').queue]: '[{"title":"segunda conta"}]',
    };
    vi.stubGlobal('localStorage', { getItem: (key: string) => items[key] ?? null });
    expect(readReviewQueue('one')).toEqual([{ title: 'primeira conta' }]);
    expect(readReviewQueue('two')).toEqual([{ title: 'segunda conta' }]);
    expect(readReviewQueue('three')).toEqual([]);
    expect(reviewKeys('one').cache).not.toBe(reviewKeys('two').cache);
  });

  it('preserva os dados antigos sem atribuí-los ou apagá-los ao gerar cópia', () => {
    const getItem = vi.fn((key: string) => key === 'nexus_review_queue' ? '[{"clientId":"antigo"}]' : null);
    vi.stubGlobal('localStorage', { getItem });
    expect(readLegacyReviewBackup()).toEqual({ queue: '[{"clientId":"antigo"}]', cache: null });
    expect(getItem).toHaveBeenCalledTimes(2);
  });

  it('sinaliza fila corrompida em vez de substituí-la por uma fila vazia', () => {
    vi.stubGlobal('localStorage', { getItem: () => '{inválido' });
    expect(() => readReviewQueue('one')).toThrow();
  });
});
