import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchAccountInterest } from './billing-interest';

afterEach(() => vi.unstubAllGlobals());

describe('interesse em plano', () => {
  it.each([new Response(null, { status: 200 }), new Response(null, { status: 204 }), new Response('null')])(
    'trata resposta vazia ou null como ausência de interesse',
    async (response) => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
      await expect(fetchAccountInterest()).resolves.toBeNull();
    },
  );

  it('mantém erros HTTP e respostas inválidas explícitos', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response('{"plan":"inventado"}'));
    vi.stubGlobal('fetch', fetch);
    await expect(fetchAccountInterest()).rejects.toThrow();
    await expect(fetchAccountInterest()).rejects.toThrow();
  });
});
