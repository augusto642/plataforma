/**
 * GitHub REST (DESIGN §3.2, B1). GITHUB_TOKEN é opcional: sem ele funciona
 * com 60 req/h; acima do limite (ou 403 de rate limit) => ProviderUnavailable
 * até a janela resetar, nunca dado parcial apresentado como completo.
 */
import { ProviderUnavailable, type RepoInspection, type RepoResearchProvider, type RepoSignal } from './providers';

export class GitHubRestProvider implements RepoResearchProvider {
  readonly id = 'github';

  constructor(private readonly token: string | undefined | (() => Promise<string | undefined>) = process.env.GITHUB_TOKEN) {}

  async searchRepos(q: string, opts?: { language?: 'python'; minStars?: number }): Promise<RepoSignal[]> {
    const query = [opts?.language ? `language:${opts.language}` : '', q, opts?.minStars ? `stars:>=${opts.minStars}` : ''].filter(Boolean).join(' ');
    const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'User-Agent': 'nexus-code-knowledge' };
    const token = typeof this.token === 'function' ? await this.token() : this.token;
    if (token) headers.Authorization = `Bearer ${token}`;
    let res: Response;
    try {
      res = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&per_page=10`, {
        headers, redirect: 'error', signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw new ProviderUnavailable('github', 'erro de conexão durante a busca');
    }
    const remaining = res.headers.get('x-ratelimit-remaining');
    if (res.status === 403 || (remaining !== null && Number(remaining) <= 0)) {
      throw new ProviderUnavailable('github', `rate limit do GitHub atingido (remaining=${remaining}) — fonte indisponível até a janela resetar`);
    }
    if (!res.ok) throw new ProviderUnavailable('github', `GitHub API retornou ${res.status}`);
    const data = await res.json() as { items?: unknown };
    if (!Array.isArray(data.items)) throw new ProviderUnavailable('github', 'resultado de busca inválido');
    type SearchRepo = {
      private?: boolean; full_name?: string; html_url?: string; description?: string | null;
      stargazers_count?: number; language?: string | null; updated_at?: string; topics?: unknown;
      license?: { spdx_id?: string; name?: string } | null; archived?: boolean; default_branch?: string;
    };
    type PublicRepo = SearchRepo & { private: false; full_name: string; html_url: string; stargazers_count: number; updated_at: string };
    return data.items.filter((item: unknown): item is PublicRepo => {
      if (!item || typeof item !== 'object') return false;
      const repo = item as SearchRepo;
      return repo.private === false && typeof repo.full_name === 'string' &&
        /^[a-z0-9](?:[a-z0-9-]{0,38})\/[a-z0-9_.-]{1,100}$/i.test(repo.full_name) &&
        repo.full_name.split('/')[1] !== '.' && repo.full_name.split('/')[1] !== '..' &&
        repo.html_url === `https://github.com/${repo.full_name}` &&
        typeof repo.stargazers_count === 'number' && typeof repo.updated_at === 'string';
    }).slice(0, 10).map((r) => ({
      fullName: r.full_name,
      description: r.description ?? undefined,
      stars: r.stargazers_count,
      url: r.html_url,
      language: r.language ?? undefined,
      updatedAt: r.updated_at,
      topics: Array.isArray(r.topics) ? r.topics.filter((topic: unknown): topic is string => typeof topic === 'string') : [],
      license: typeof r.license?.spdx_id === 'string' && typeof r.license?.name === 'string'
        ? { spdxId: r.license.spdx_id, name: r.license.name } : undefined,
      archived: typeof r.archived === 'boolean' ? r.archived : undefined,
      defaultBranch: typeof r.default_branch === 'string' ? r.default_branch : undefined,
    }));
  }

  async inspectRepository(input: string, opts?: { inspectManifest?: boolean }): Promise<RepoInspection> {
    let url: URL;
    try { url = new URL(input); } catch { throw new ProviderUnavailable('github', 'URL de repositório inválida'); }
    const parts = url.pathname.split('/').filter(Boolean);
    if (url.protocol !== 'https:' || url.hostname !== 'github.com' || url.username || url.password || url.port ||
        url.search || url.hash || parts.length !== 2 ||
        !/^[a-z0-9](?:[a-z0-9-]{0,38})$/i.test(parts[0]) ||
        !/^[a-z0-9_.-]{1,100}$/i.test(parts[1]) || parts[1] === '.' || parts[1] === '..') {
      throw new ProviderUnavailable('github', 'use a URL canônica de um repositório público');
    }
    const path = `/repos/${encodeURIComponent(parts[0])}/${encodeURIComponent(parts[1])}`;
    const get = async (endpoint: string): Promise<unknown> => {
      let response: Response;
      try {
        response = await fetch(`https://api.github.com${endpoint}`, {
          headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'nexus-code-knowledge' },
          redirect: 'error', signal: AbortSignal.timeout(15_000),
        });
      } catch {
        throw new ProviderUnavailable('github', 'erro de conexão durante a análise');
      }
      if (!response.ok) throw new ProviderUnavailable('github', `análise indisponível (HTTP ${response.status})`);
      return response.json();
    };
    const repo = await get(path) as {
      private?: boolean; full_name?: string; html_url?: string; description?: string | null;
      license?: { spdx_id?: string }; archived?: boolean; default_branch?: string;
    };
    if (repo.private !== false || typeof repo.full_name !== 'string' || typeof repo.default_branch !== 'string' ||
        typeof repo.archived !== 'boolean') throw new ProviderUnavailable('github', 'metadados públicos incompletos');
    const commitData = await get(`${path}/commits/${encodeURIComponent(repo.default_branch)}`) as { sha?: string };
    const commit = commitData.sha;
    if (typeof commit !== 'string' || !/^[a-f0-9]{40}$/i.test(commit)) throw new ProviderUnavailable('github', 'commit da fonte indisponível');
    const [languageData, entriesData] = await Promise.all([
      get(`${path}/languages`), get(`${path}/contents?ref=${encodeURIComponent(commit)}`),
    ]);
    if (!languageData || typeof languageData !== 'object' || Array.isArray(languageData) || !Array.isArray(entriesData)) {
      throw new ProviderUnavailable('github', 'estrutura pública incompleta');
    }
    const languages = Object.entries(languageData).flatMap(([name, bytes]) =>
      typeof bytes === 'number' && Number.isSafeInteger(bytes) && bytes >= 0 ? [{ name, bytes }] : []);
    const entries = entriesData.flatMap((entry: unknown) => {
      if (!entry || typeof entry !== 'object' || !('name' in entry) || !('type' in entry) ||
          typeof entry.name !== 'string' || typeof entry.type !== 'string') return [];
      const type: 'file' | 'dir' | 'other' = entry.type === 'file' || entry.type === 'dir' ? entry.type : 'other';
      return [{ name: entry.name, type }];
    });
    let manifest: RepoInspection['manifest'];
    if (opts?.inspectManifest && entries.some((entry) => entry.name === 'package.json' && entry.type === 'file')) {
      const file = await get(`${path}/contents/package.json?ref=${encodeURIComponent(commit)}`) as {
        encoding?: string; content?: string; size?: number;
      };
      if (file.encoding !== 'base64' || typeof file.content !== 'string' || typeof file.size !== 'number' ||
          file.size < 0 || file.size > 128 * 1024 || file.content.length > 200 * 1024 ||
          !/^[a-zA-Z0-9+/=\r\n]*$/.test(file.content)) {
        throw new ProviderUnavailable('github', 'manifesto indisponível ou acima do limite');
      }
      const bytes = Buffer.from(file.content, 'base64');
      if (bytes.length !== file.size) throw new ProviderUnavailable('github', 'manifesto incompleto');
      let parsed: unknown;
      try { parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
      catch { throw new ProviderUnavailable('github', 'manifesto inválido'); }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new ProviderUnavailable('github', 'manifesto inválido');
      const data = parsed as Record<string, unknown>;
      const recognized = new Set(['react', 'next', 'vue', 'angular', '@angular/core', 'express', 'fastify', '@nestjs/core', 'typescript', 'jest', 'vitest', 'playwright', '@playwright/test']);
      const dependencies = ['dependencies', 'devDependencies'].flatMap((key) => {
        const group = data[key];
        return group && typeof group === 'object' && !Array.isArray(group) ? Object.keys(group) : [];
      });
      manifest = { path: 'package.json', recognizedDependencies: [...new Set(dependencies.filter((name) => recognized.has(name)))].sort() };
    }
    return {
      fullName: repo.full_name, url: `https://github.com/${parts[0]}/${parts[1]}`,
      description: typeof repo.description === 'string' ? repo.description.slice(0, 1000) : null,
      license: typeof repo.license?.spdx_id === 'string' ? repo.license.spdx_id : null,
      archived: repo.archived, defaultBranch: repo.default_branch, commit,
      languages, rootEntries: entries.slice(0, 100), rootEntriesTruncated: entries.length > 100, manifest,
    };
  }
}
