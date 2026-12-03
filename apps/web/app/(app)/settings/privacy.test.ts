import { afterEach, describe, expect, it, vi } from 'vitest';
import { deleteAccount, exportAccountData } from './privacy';

afterEach(() => vi.unstubAllGlobals());

describe('controles LGPD', () => {
  it('exporta os dados recebidos pela API usando cookies', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ profile: { name: 'Aluno' } }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    await expect(exportAccountData()).resolves.toEqual({ profile: { name: 'Aluno' } });
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/users/me/export'), expect.objectContaining({ credentials: 'include' }));
  });

  it('envia exclusão autenticada e não trata erro como sucesso', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 503 }));
    vi.stubGlobal('fetch', fetch);
    await expect(deleteAccount()).rejects.toThrow('Não foi possível excluir');
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/users\/me$/), expect.objectContaining({ method: 'DELETE', credentials: 'include' }));
  });

  it('não exporta dados quando a API falha', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
    await expect(exportAccountData()).rejects.toThrow('Não foi possível exportar');
  });
});
