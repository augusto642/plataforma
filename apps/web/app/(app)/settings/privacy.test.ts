import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearAccountData, deleteAccount, exportAccountData } from './privacy';

function storage(initial: Record<string, string>): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, value); },
    removeItem: (key) => { data.delete(key); },
    key: (index) => Array.from(data.keys())[index] ?? null,
  };
}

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

  it('orienta transferência de cursos quando a API impede exclusão', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 409 })));
    await expect(deleteAccount()).rejects.toThrow('Transfira a propriedade dos cursos');
  });

  it('remove somente revisões e rascunhos da conta excluída', () => {
    const local = storage({ 'nexus_review_cache:u1': 'privado', 'nexus_review_queue:u1': 'fila', 'nexus_review_queue:u2': 'outra conta', 'nexus_review_queue': 'sem dono' });
    const session = storage({ 'nexus-ide-draft:u1:a': 'código', 'nexus-project-draft:u1:p': 'projeto', 'nexus-ide-draft:u2:a': 'outro código' });
    vi.stubGlobal('localStorage', local);
    vi.stubGlobal('sessionStorage', session);
    clearAccountData('u1');
    expect(local.getItem('nexus_review_cache:u1')).toBeNull();
    expect(local.getItem('nexus_review_queue:u1')).toBeNull();
    expect(local.getItem('nexus_review_queue:u2')).toBe('outra conta');
    expect(local.getItem('nexus_review_queue')).toBe('sem dono');
    expect(session.getItem('nexus-ide-draft:u1:a')).toBeNull();
    expect(session.getItem('nexus-project-draft:u1:p')).toBeNull();
    expect(session.getItem('nexus-ide-draft:u2:a')).toBe('outro código');
  });
});
