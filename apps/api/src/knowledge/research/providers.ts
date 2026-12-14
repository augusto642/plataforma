/**
 * Pesquisa profunda — contratos dos provedores (DESIGN §3.2).
 * Um arquivo por provedor na implementação; trocar o provedor é trocar a
 * classe, não o consumidor (mesmo padrão da camada LlmProvider).
 * Regra D5: sem chave => ProviderUnavailable — fonte indisponível e ROTULADA
 * em sourcesUnavailable, nunca dado inventado, nunca 500.
 */
export class ProviderUnavailable extends Error {
  constructor(
    public readonly provider: string,
    reason: string,
  ) {
    super(`fonte indisponível (${provider}): ${reason}`);
    this.name = 'ProviderUnavailable';
  }
}

export interface MarketQuery {
  goal: string;
  region?: 'BR';
  seniority?: 'junior' | 'mid';
  limit?: number;
}
export interface JobMarketSignal {
  skill: string;
  mentions: number;
  sampleSize: number;
  sources: string[];
  sourceUrls: string[];
  collectedAt: string;
}
export interface MarketResearchProvider {
  readonly id: string;
  searchJobs(query: MarketQuery): Promise<JobMarketSignal[]>;
}

export interface JobMarketDocument {
  id: string;
  title: string;
  text: string;
  url?: string;
}

export interface JobMarketSourceProvider {
  readonly id: string;
  isConfigured(): boolean | Promise<boolean>;
  searchDocuments(query: MarketQuery): Promise<JobMarketDocument[]>;
}

export interface VideoSignal {
  videoId: string;
  title: string;
  channelTitle: string;
  channelId: string;
  publishedAt: string;
  viewCount?: number;
  url: string;
  duration?: string;
  license?: string;
  captionAvailable?: boolean;
}
export interface ChannelSignal {
  channelId: string;
  title: string;
  subscriberCount?: number;
  url: string;
}
export interface VideoResearchProvider {
  readonly id: string;
  searchVideos(q: string, opts?: { maxResults?: number; language?: 'pt' }): Promise<VideoSignal[]>;
  getChannel(channelId: string): Promise<ChannelSignal | null>;
  inspectVideo?(url: string): Promise<VideoInspection>;
}

export interface VideoInspection {
  video: VideoSignal;
  descriptionAvailable: boolean;
  tags: string[];
  embeddable: boolean | null;
  note: string;
}

export interface RepoSignal {
  fullName: string;
  description?: string;
  stars: number;
  url: string;
  language?: string;
  updatedAt: string;
  topics?: string[];
  license?: { spdxId: string; name: string };
  archived?: boolean;
  defaultBranch?: string;
}
export interface RepoResearchProvider {
  readonly id: string;
  searchRepos(q: string, opts?: { language?: 'python'; minStars?: number }): Promise<RepoSignal[]>;
  inspectRepository?(url: string, opts?: { inspectManifest?: boolean }): Promise<RepoInspection>;
}

export interface RepoInspection {
  fullName: string;
  url: string;
  description: string | null;
  license: string | null;
  archived: boolean;
  defaultBranch: string;
  commit: string;
  languages: Array<{ name: string; bytes: number }>;
  rootEntries: Array<{ name: string; type: 'file' | 'dir' | 'other' }>;
  rootEntriesTruncated: boolean;
  manifest?: { path: string; recognizedDependencies: string[] };
}
