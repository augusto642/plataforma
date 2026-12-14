/**
 * YouTube Data API v3 (DESIGN §3.2, B1). Cota padrão 10.000 unidades/dia;
 * search.list custa 100 — por isso o provedor cacheia resultados por 7 dias
 * e nunca repete a mesma busca no mesmo dia. Sem YOUTUBE_API_KEY =>
 * ProviderUnavailable (fail-closed, D5).
 */
import { ProviderUnavailable, type ChannelSignal, type VideoInspection, type VideoResearchProvider, type VideoSignal } from './providers';

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export class YouTubeDataProvider implements VideoResearchProvider {
  readonly id = 'youtube';
  private cache = new Map<string, { at: number; value: VideoSignal[] }>();

  constructor(private readonly apiKey: string | undefined | (() => Promise<string | undefined>) = process.env.YOUTUBE_API_KEY) {}

  private async assertKey(): Promise<string> {
    const key = typeof this.apiKey === 'function' ? await this.apiKey() : this.apiKey;
    if (!key) throw new ProviderUnavailable('youtube', 'YOUTUBE_API_KEY ausente');
    return key;
  }

  async searchVideos(q: string, opts?: { maxResults?: number; language?: 'pt' }): Promise<VideoSignal[]> {
    const key = await this.assertKey();
    const cacheKey = `${q}|${opts?.maxResults ?? 10}|${opts?.language ?? 'pt'}`;
    const hit = this.cache.get(cacheKey);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;
    const params = new URLSearchParams({
      part: 'snippet', q, type: 'video', maxResults: String(opts?.maxResults ?? 10),
      relevanceLanguage: opts?.language ?? 'pt', key,
    });
    const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);
    if (res.status === 403) {
      const body = await res.text();
      if (/quota/i.test(body)) throw new ProviderUnavailable('youtube', 'cota da YouTube Data API esgotada — resultado parcial nunca é apresentado como completo');
      throw new ProviderUnavailable('youtube', `YouTube API recusou a chamada (403)`);
    }
    if (!res.ok) throw new ProviderUnavailable('youtube', `YouTube API retornou ${res.status}`);
    const data: any = await res.json();
    const value: VideoSignal[] = (data.items || []).map((it: any) => ({
      videoId: it.id?.videoId,
      title: it.snippet?.title,
      channelTitle: it.snippet?.channelTitle,
      channelId: it.snippet?.channelId,
      publishedAt: it.snippet?.publishedAt,
      url: `https://www.youtube.com/watch?v=${it.id?.videoId}`,
    }));
    if (value.length > 0) {
      if (value.some((video) => !video.videoId)) throw new ProviderUnavailable('youtube', 'busca retornou vídeo sem identificador');
      const detailsParams = new URLSearchParams({
        part: 'contentDetails,statistics,status', id: value.map((video) => video.videoId).join(','), key,
      });
      const detailsResponse = await fetch(`https://www.googleapis.com/youtube/v3/videos?${detailsParams}`);
      if (!detailsResponse.ok) throw new ProviderUnavailable('youtube', `detalhes de vídeos indisponíveis (HTTP ${detailsResponse.status})`);
      const details = await detailsResponse.json() as { items?: Array<{
        id: string;
        contentDetails?: { duration?: string; caption?: string };
        statistics?: { viewCount?: string };
        status?: { license?: string };
      }> };
      const byId = new Map((details.items ?? []).map((item) => [item.id, item]));
      for (const video of value) {
        const detail = byId.get(video.videoId);
        if (!detail) throw new ProviderUnavailable('youtube', 'detalhes incompletos para os vídeos encontrados');
        video.duration = detail.contentDetails?.duration;
        video.license = detail.status?.license;
        if (detail.contentDetails?.caption === 'true' || detail.contentDetails?.caption === 'false') {
          video.captionAvailable = detail.contentDetails.caption === 'true';
        }
        const views = Number(detail.statistics?.viewCount);
        if (detail.statistics?.viewCount && Number.isSafeInteger(views) && views >= 0) video.viewCount = views;
      }
    }
    this.cache.set(cacheKey, { at: Date.now(), value });
    return value;
  }

  async getChannel(channelId: string): Promise<ChannelSignal | null> {
    const key = await this.assertKey();
    const params = new URLSearchParams({ part: 'snippet,statistics', id: channelId, key });
    const res = await fetch(`https://www.googleapis.com/youtube/v3/channels?${params}`);
    if (!res.ok) throw new ProviderUnavailable('youtube', `YouTube API retornou ${res.status}`);
    const data: any = await res.json();
    const it = data.items?.[0];
    if (!it) return null;
    return {
      channelId,
      title: it.snippet?.title,
      subscriberCount: it.statistics?.subscriberCount ? Number(it.statistics.subscriberCount) : undefined,
      url: `https://www.youtube.com/channel/${channelId}`,
    };
  }

  async inspectVideo(input: string): Promise<VideoInspection> {
    let url: URL;
    try { url = new URL(input); } catch { throw new ProviderUnavailable('youtube', 'URL de vídeo inválida'); }
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash) {
      throw new ProviderUnavailable('youtube', 'use uma URL pública do YouTube');
    }
    let id: string | null = null;
    if ((url.hostname === 'youtube.com' || url.hostname === 'www.youtube.com') && url.pathname === '/watch') id = url.searchParams.get('v');
    else if (url.hostname === 'youtu.be') id = url.pathname.slice(1);
    if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) throw new ProviderUnavailable('youtube', 'identificador de vídeo inválido');
    const key = await this.assertKey();
    const params = new URLSearchParams({ part: 'snippet,contentDetails,statistics,status', id, key });
    let response: Response;
    try {
      response = await fetch(`https://www.googleapis.com/youtube/v3/videos?${params}`, {
        redirect: 'error', signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw new ProviderUnavailable('youtube', 'erro de conexão durante a análise');
    }
    if (!response.ok) throw new ProviderUnavailable('youtube', `detalhes indisponíveis (HTTP ${response.status})`);
    const result = await response.json() as { items?: Array<{
      id?: string;
      snippet?: { title?: string; channelTitle?: string; channelId?: string; publishedAt?: string; description?: string; tags?: string[] };
      contentDetails?: { duration?: string; caption?: string };
      statistics?: { viewCount?: string };
      status?: { license?: string; embeddable?: boolean; privacyStatus?: string };
    }> };
    const item = result.items?.[0];
    if (item?.id !== id || item.status?.privacyStatus !== 'public' || !item.snippet?.title ||
        !item.snippet.channelTitle || !item.snippet.channelId || !item.snippet.publishedAt) {
      throw new ProviderUnavailable('youtube', 'vídeo público ou metadados indisponíveis');
    }
    const views = Number(item.statistics?.viewCount);
    return {
      video: {
        videoId: id, title: item.snippet.title, channelTitle: item.snippet.channelTitle,
        channelId: item.snippet.channelId, publishedAt: item.snippet.publishedAt,
        url: `https://www.youtube.com/watch?v=${id}`, duration: item.contentDetails?.duration,
        license: item.status.license,
        captionAvailable: item.contentDetails?.caption === 'true' ? true : item.contentDetails?.caption === 'false' ? false : undefined,
        viewCount: item.statistics?.viewCount && Number.isSafeInteger(views) && views >= 0 ? views : undefined,
      },
      descriptionAvailable: Boolean(item.snippet.description?.trim()),
      tags: Array.isArray(item.snippet.tags) ? item.snippet.tags.filter((tag): tag is string => typeof tag === 'string').slice(0, 20) : [],
      embeddable: typeof item.status.embeddable === 'boolean' ? item.status.embeddable : null,
      note: 'Metadados públicos; não foram obtidas legendas nem analisado o conteúdo do vídeo.',
    };
  }
}
