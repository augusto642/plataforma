import { GitHubRestProvider } from './github.provider';
import { YouTubeDataProvider } from './youtube.provider';

describe('credenciais de pesquisa atualizadas', () => {
  afterEach(() => jest.restoreAllMocks());

  it('consulta a credencial atual do YouTube em vez de mantê-la fixa no início', async () => {
    let key = 'first';
    const fetch = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true, json: async () => ({ items: [] }),
    } as Response);
    const provider = new YouTubeDataProvider(async () => key);
    await provider.searchVideos('python');
    key = 'second';
    await provider.searchVideos('javascript');
    expect(new URL(String(fetch.mock.calls[0][0])).searchParams.get('key')).toBe('first');
    expect(new URL(String(fetch.mock.calls[1][0])).searchParams.get('key')).toBe('second');
  });

  it('usa o token atualizado nas chamadas ao GitHub', async () => {
    let token = 'first';
    const fetch = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true, headers: new Headers(), json: async () => ({ items: [] }),
    } as Response);
    const provider = new GitHubRestProvider(async () => token);
    await provider.searchRepos('python');
    token = 'second';
    await provider.searchRepos('python');
    expect(fetch.mock.calls[0][1]?.headers).toEqual(expect.objectContaining({ Authorization: 'Bearer first' }));
    expect(fetch.mock.calls[1][1]?.headers).toEqual(expect.objectContaining({ Authorization: 'Bearer second' }));
  });

  it('busca projetos para o objetivo sem restringir Python e preserva metadados de licença', async () => {
    const fetch = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true, headers: new Headers(), json: async () => ({ items: [{
        private: false, full_name: 'org/app', stargazers_count: 120, html_url: 'https://github.com/org/app',
        updated_at: '2026-01-01T00:00:00Z', topics: ['react'], archived: false,
        default_branch: 'main', license: { spdx_id: 'MIT', name: 'MIT License' },
      }] }),
    } as Response);
    const repos = await new GitHubRestProvider(undefined).searchRepos('full stack', { minStars: 100 });
    const query = new URL(String(fetch.mock.calls[0][0])).searchParams.get('q');
    expect(query).toBe('full stack stars:>=100');
    expect(repos[0]).toEqual(expect.objectContaining({
      topics: ['react'], license: { spdxId: 'MIT', name: 'MIT License' }, archived: false, defaultBranch: 'main',
    }));
  });

  it('exclui repositórios privados e links não canônicos da busca autenticada', async () => {
    const base = { full_name: 'org/app', stargazers_count: 1, updated_at: '2026-01-01', html_url: 'https://github.com/org/app' };
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true, headers: new Headers(), json: async () => ({ items: [
        { ...base, private: false }, { ...base, private: true },
        { ...base, private: false, html_url: 'https://example.com/org/app' }, { ...base },
      ] }),
    } as Response);
    const results = await new GitHubRestProvider('token').searchRepos('python');
    expect(results).toHaveLength(1);
    expect(results[0].url).toBe('https://github.com/org/app');
  });

  it('reporta falha de conexão e impede redirecionamentos na busca', async () => {
    const fetch = jest.spyOn(global, 'fetch').mockRejectedValue(new Error('network'));
    await expect(new GitHubRestProvider().searchRepos('python')).rejects.toThrow('erro de conexão');
    expect(fetch.mock.calls[0][1]).toEqual(expect.objectContaining({ redirect: 'error', signal: expect.any(AbortSignal) }));
  });

  it('coleta detalhes públicos do vídeo sem supor permissão de uso', async () => {
    jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => ({ items: [{
        id: { videoId: 'v1' }, snippet: { title: 'Aula', channelTitle: 'Canal', channelId: 'c', publishedAt: '2026-01-01' },
      }] }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ items: [{
        id: 'v1', contentDetails: { duration: 'PT10M', caption: 'true' },
        statistics: { viewCount: '42' }, status: { license: 'youtube' },
      }] }) } as Response);
    const videos = await new YouTubeDataProvider('test-key').searchVideos('python');
    expect(videos[0]).toEqual(expect.objectContaining({ duration: 'PT10M', captionAvailable: true, viewCount: 42, license: 'youtube' }));
  });

  it('marca o YouTube indisponível quando os detalhes ficam incompletos', async () => {
    jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => ({ items: [{
        id: { videoId: 'v1' }, snippet: { title: 'Aula' },
      }] }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ items: [] }) } as Response);
    await expect(new YouTubeDataProvider('test-key').searchVideos('python')).rejects.toThrow('detalhes incompletos');
  });

  it('inspeciona estrutura pública do GitHub em um commit fixo sem usar token', async () => {
    const fetch = jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => ({
        private: false, full_name: 'org/app', default_branch: 'main', archived: false,
        license: { spdx_id: 'MIT' }, description: 'Projeto',
      }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ sha: 'a'.repeat(40) }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ TypeScript: 100 }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ([{ name: 'src', type: 'dir' }]) } as Response);
    const result = await new GitHubRestProvider('not-sent').inspectRepository('https://github.com/org/app');
    expect(result).toEqual(expect.objectContaining({
      commit: 'a'.repeat(40), license: 'MIT',
      languages: [{ name: 'TypeScript', bytes: 100 }], rootEntries: [{ name: 'src', type: 'dir' }],
    }));
    expect(fetch.mock.calls.every(([, options]) => !('Authorization' in (options?.headers as Record<string, string>)))).toBe(true);
    expect(String(fetch.mock.calls[3][0])).toContain('ref=' + 'a'.repeat(40));
  });

  it('recusa URL externa ou repositório privado antes de inspecionar conteúdo', async () => {
    const fetch = jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true, json: async () => ({ private: true }) } as Response);
    const provider = new GitHubRestProvider('token');
    await expect(provider.inspectRepository('https://github.com.evil.example/org/app')).rejects.toThrow('canônica');
    expect(fetch).not.toHaveBeenCalled();
    await expect(provider.inspectRepository('https://github.com/org/app')).rejects.toThrow('metadados públicos');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('lê somente manifesto autorizado e registra dependências conhecidas sem persistir scripts', async () => {
    const manifest = JSON.stringify({ dependencies: { react: '^18', privatepackage: '1' }, scripts: { build: 'não deve ser armazenado' } });
    const fetch = jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => ({ private: false, full_name: 'org/app', default_branch: 'main', archived: false }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ sha: 'a'.repeat(40) }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ TypeScript: 100 }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ([{ name: 'package.json', type: 'file' }]) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ encoding: 'base64', content: Buffer.from(manifest).toString('base64'), size: Buffer.byteLength(manifest) }) } as Response);
    const result = await new GitHubRestProvider().inspectRepository('https://github.com/org/app', { inspectManifest: true });
    expect(result.manifest).toEqual({ path: 'package.json', recognizedDependencies: ['react'] });
    expect(JSON.stringify(result)).not.toContain('não deve ser armazenado');
    expect(fetch).toHaveBeenCalledTimes(5);
  });

  it('inspeciona vídeo público sem baixar legendas', async () => {
    const fetch = jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true, json: async () => ({ items: [{
      id: 'abcdefghijk',
      snippet: { title: 'Aula', channelTitle: 'Canal', channelId: 'c', publishedAt: '2026-01-01', description: 'descrição', tags: ['python'] },
      contentDetails: { duration: 'PT5M', caption: 'true' }, status: { privacyStatus: 'public', embeddable: true, license: 'youtube' },
    }] }) } as Response);
    const result = await new YouTubeDataProvider('test-key').inspectVideo('https://youtu.be/abcdefghijk');
    expect(result.video.captionAvailable).toBe(true);
    expect(result.tags).toEqual(['python']);
    expect(result.note).toContain('não foram obtidas legendas');
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(result)).not.toContain('descrição');
  });
});
