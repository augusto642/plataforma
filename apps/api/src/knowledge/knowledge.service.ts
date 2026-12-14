/**
 * Sistema de conhecimento — repositório da tutora (DESIGN §6.1, decisão D8).
 * A tutora depende SÓ desta interface. Dois adaptadores:
 *  - FileKnowledgeRepository (default, KNOWLEDGE_STORE=file): lê o conteúdo
 *    versionado em content/knowledge/lessons — utilizável SEM nenhuma migration.
 *  - DbKnowledgeRepository (KNOWLEDGE_STORE=db): Prisma, só depois que a
 *    migration de conhecimento for autorizada e aplicada.
 * Regra: só lições reviewStatus='approved' chegam à tutora (draft nunca).
 */
import { Injectable, Logger, Optional } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { PrismaService } from '../prisma/prisma.service';
import { formatKnowledgeSources, formatKmsSources, formatKmsCitation } from '../ai/prompt-guard';

export interface ApprovedKnowledgeContext {
  lessons: KnowledgeLessonView[];
  entries: KnowledgeEntryView[];
  promptBlock: string;
  citation: string;
}

export const EMPTY_KNOWLEDGE_CONTEXT: ApprovedKnowledgeContext = { lessons: [], entries: [], promptBlock: '', citation: '' };

export class KnowledgeUnavailableError extends Error {
  constructor(cause: unknown) {
    super('Armazenamento de conhecimento indisponível', { cause });
    this.name = 'KnowledgeUnavailableError';
  }
}

export interface KnowledgeLessonView {
  id: string;
  title: string;
  courseName: string;
  summary: string;
  topics: string[];
  prerequisites: string[];
  difficulty: string;
}

export interface KnowledgeEntryView {
  slug: string;
  title: string;
  version: number;
  summary: string;
  markdownExcerpt: string;
  keyExamples: string[];
  topicIds: string[];
  /** Procedência da versão active (primeira contribuição drive, se houver). */
  courseName: string;
  lessonTitle: string;
  lessonId: string | null;
}

export interface KnowledgeRepository {
  findByTopics(topics: string[], opts?: KnowledgeSearchOptions): Promise<KnowledgeLessonView[]>;
  findById(id: string): Promise<KnowledgeLessonView | null>;
  stats(): Promise<{ lessonsApproved: number; lessonsDraft: number; sources: number }>;
  /** KMS (§13.5): só a versão active de entradas active; ordem: nº de tópicos compartilhados desc, depois currentVersion desc. */
  findEntriesByTopics(topics: string[], opts?: KnowledgeSearchOptions): Promise<KnowledgeEntryView[]>;
  findEntryBySlug(slug: string): Promise<KnowledgeEntryView | null>;
}

export interface KnowledgeSearchOptions {
  limit?: number;
  query?: string;
  requireTopics?: boolean;
  requireQuery?: boolean;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
}

/**
 * Resolução do diretório de conteúdo: KNOWLEDGE_CONTENT_DIR, ou content/
 * na raiz do repo — a API roda com cwd apps/api, então content/ no cwd
 * (ausente) cai para ../../content (raiz do repo). Sem checkout, devolve
 * o cwd/content (adaptador file trata como base vazia, nunca erro).
 */
export function resolveKnowledgeContentDir(): string {
  if (process.env.KNOWLEDGE_CONTENT_DIR) return process.env.KNOWLEDGE_CONTENT_DIR;
  const fromCwd = join(process.cwd(), 'content');
  if (existsSync(join(fromCwd, 'knowledge'))) return fromCwd;
  const fromRepoRoot = join(process.cwd(), '..', '..', 'content');
  if (existsSync(join(fromRepoRoot, 'knowledge'))) return fromRepoRoot;
  return fromCwd;
}

function toView(raw: any): KnowledgeLessonView {
  return {
    id: raw.id,
    title: raw.lessonTitle,
    courseName: raw.courseName,
    summary: raw.summary,
    topics: raw.topics || [],
    prerequisites: raw.prerequisites || [],
    difficulty: raw.difficulty,
  };
}

const SEARCH_STOP_WORDS = new Set(['com', 'para', 'por', 'uma', 'que', 'the', 'and', 'is', 'how', 'what', 'why', 'como', 'qual', 'quais', 'porque']);

function normalizeSearchText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
}

function searchTerms(query: string): string[] {
  return [...new Set(normalizeSearchText(query)
    .split(/[^a-z0-9]+/).filter((term) => term.length >= 3 && !SEARCH_STOP_WORDS.has(term)))].slice(0, 20);
}

function lexicalScore(text: string, terms: string[]): number {
  const normalized = normalizeSearchText(text);
  return terms.reduce((score, term) => score + (normalized.includes(term) ? 1 : 0), 0);
}

function relevantMarkdownExcerpt(markdown: string | null | undefined, topics: string[], query = '', maxChars = 1400): string {
  if (!markdown) return '';
  const prose = markdown
    .replace(/```[\s\S]*?```/g, '[bloco de código omitido]')
    .replace(/~~~[\s\S]*?~~~/g, '[bloco de código omitido]')
    .replace(/\r\n/g, '\n')
    .split(/(?=^#{1,6}\s)/m)
    .map((section) => section.trim())
    .filter(Boolean);
  const terms = [...new Set([
    ...topics.flatMap((topic) => normalizeSearchText(topic).replace(/[_-]+/g, ' ').split(/\s+/).filter((term) => term.length >= 3)),
    ...searchTerms(query),
  ])];
  const ranked = prose.map((text, index) => {
    const content = normalizeSearchText(text);
    return { text, index, score: terms.reduce((score, term) => score + (content.includes(term) ? 1 : 0), 0) };
  });
  const matches = ranked.filter((section) => section.score > 0).sort((a, b) => b.score - a.score || a.index - b.index);
  const selected = (matches.length ? matches.slice(0, 2) : ranked.slice(0, 1)).sort((a, b) => a.index - b.index);
  return selected.map((section) => section.text).join('\n\n').slice(0, maxChars);
}

export class FileKnowledgeRepository implements KnowledgeRepository {
  private readonly logger = new Logger(FileKnowledgeRepository.name);
  private readonly cache = new Map<string, { signature: string; value: unknown }>();

  constructor(private readonly contentDir: string) {}

  private readJson(path: string): unknown {
    try {
      const stat = statSync(path);
      const signature = `${stat.ino}:${stat.size}:${stat.mtimeMs}:${stat.ctimeMs}`;
      const cached = this.cache.get(path);
      if (cached?.signature === signature) return cached.value;
      const value: unknown = JSON.parse(readFileSync(path, 'utf8'));
      this.cache.set(path, { signature, value });
      return value;
    } catch (error) {
      this.cache.delete(path);
      this.logger.warn(`knowledge: arquivo inválido ou ilegível: ${path}`);
      throw error;
    }
  }

  private discardDeleted(dir: string, paths: Set<string>) {
    for (const path of this.cache.keys()) {
      if (path.startsWith(`${dir}${sep}`) && !paths.has(path)) this.cache.delete(path);
    }
  }

  private allEntries(): any[] {
    const dir = join(this.contentDir, 'knowledge', 'entries');
    const out: any[] = [];
    const paths = new Set<string>();
    if (!existsSync(dir)) {
      this.discardDeleted(dir, paths);
      return out;
    }
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
      const path = join(dir, f);
      paths.add(path);
      const entry = this.readJson(path);
      if (entry) out.push(entry);
    }
    this.discardDeleted(dir, paths);
    return out;
  }

  private lessonIndex(): Map<string, any> {
    const idx = new Map<string, any>();
    for (const l of this.all()) idx.set(l.id, l);
    return idx;
  }

  private toEntryView(entry: any, lessons: Map<string, any>, query = ''): KnowledgeEntryView | null {
    if (entry.status !== 'active') return null;
    const active = (entry.versions || []).find((v: any) => v.version === entry.currentVersion && v.status === 'active');
    if (!active) return null;
    const drive = (active.contributions || []).find((c: any) => c.kind === 'drive');
    const lesson = drive ? lessons.get(drive.lessonId) : undefined;
    return {
      slug: entry.slug,
      title: entry.title,
      version: active.version,
      summary: active.summary,
      markdownExcerpt: relevantMarkdownExcerpt(active.contentMarkdown, entry.topicIds || [], query),
      keyExamples: active.keyExamples || [],
      topicIds: entry.topicIds || [],
      courseName: lesson?.courseName ?? '',
      lessonTitle: lesson?.lessonTitle ?? drive?.lessonId ?? '',
      lessonId: drive?.lessonId ?? null,
    };
  }

  async findEntriesByTopics(topics: string[], opts?: KnowledgeSearchOptions): Promise<KnowledgeEntryView[]> {
    const wanted = new Set(topics);
    const lessons = this.lessonIndex();
    const query = opts?.query?.slice(0, 500).trim() ?? '';
    const terms = searchTerms(query);
    const all = this.allEntries().filter((entry) => entry.status === 'active' &&
      (!opts?.requireTopics || topics.length === 0 || (entry.topicIds || []).some((topic: string) => wanted.has(topic))));
    const bySlug = new Map(all.map((entry) => [entry.slug, entry]));
    const direct = all.map((entry) => {
      const active = entry.versions?.find((version: any) => version.status === 'active' && version.version === entry.currentVersion);
      if (!active) return null;
      const view = this.toEntryView(entry, lessons, query);
      const topicMatches = (entry.topicIds || []).filter((topic: string) => wanted.has(topic)).length;
      const textMatches = lexicalScore(`${entry.title} ${active.summary ?? ''} ${active.contentMarkdown ?? ''}`, terms);
      return view && (topicMatches > 0 || textMatches > 0) && (!opts?.requireQuery || !query || textMatches > 0)
        ? { view, score: topicMatches * 3 + textMatches, topicMatches, currentVersion: entry.currentVersion ?? 0 }
        : null;
    }).filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.score - a.score || b.topicMatches - a.topicMatches || b.currentVersion - a.currentVersion || a.view.slug.localeCompare(b.view.slug));

    const related = opts?.requireQuery ? [] : direct.flatMap((seed) => {
      const entry = bySlug.get(seed.view.slug);
      const active = entry?.versions?.find((version: any) => version.status === 'active' && version.version === entry.currentVersion);
      return (active?.linkedSlugs ?? []).flatMap((slug: string) => {
        const target = bySlug.get(slug);
        const view = target ? this.toEntryView(target, lessons, query) : null;
        return view && !direct.some((candidate) => candidate.view.slug === slug)
          ? [{ view, score: seed.score * 0.25, topicMatches: 0, currentVersion: target.currentVersion ?? 0 }]
          : [];
      });
    });
    const bestBySlug = new Map<string, (typeof direct)[number]>();
    for (const candidate of [...direct, ...related]) {
      const current = bestBySlug.get(candidate.view.slug);
      if (!current || candidate.score > current.score) bestBySlug.set(candidate.view.slug, candidate);
    }
    const result = [...bestBySlug.values()]
      .sort((a, b) => b.score - a.score || b.topicMatches - a.topicMatches || b.currentVersion - a.currentVersion || a.view.slug.localeCompare(b.view.slug));
    return result.slice(0, opts?.limit ?? 5).map((item) => item.view);
  }

  async findEntryBySlug(slug: string): Promise<KnowledgeEntryView | null> {
    const entry = this.allEntries().find((e) => e.slug === slug);
    return entry ? this.toEntryView(entry, this.lessonIndex()) : null;
  }

  private all(): any[] {
    const dir = join(this.contentDir, 'knowledge', 'lessons');
    const out: any[] = [];
    const paths = new Set<string>();
    if (!existsSync(dir)) {
      this.discardDeleted(dir, paths);
      return out;
    }
    const walk = (d: string) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const p = join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name.endsWith('.json')) {
          paths.add(p);
          const lesson = this.readJson(p);
          if (lesson) out.push(lesson);
        }
      }
    };
    walk(dir);
    this.discardDeleted(dir, paths);
    return out;
  }

  async findByTopics(topics: string[], opts?: KnowledgeSearchOptions): Promise<KnowledgeLessonView[]> {
    const wanted = new Set(topics);
    const terms = searchTerms(opts?.query?.slice(0, 500).trim() ?? '');
    const scored = this.all()
      .filter((l) => l.reviewStatus === 'approved' && (!opts?.difficulty || l.difficulty === opts.difficulty) &&
        (!opts?.requireTopics || topics.length === 0 || (l.topics || []).some((topic: string) => wanted.has(topic))))
      .map((l) => {
        const topicMatches = (l.topics || []).filter((t: string) => wanted.has(t)).length;
        const textMatches = lexicalScore(`${l.lessonTitle} ${l.summary} ${(l.topics || []).join(' ')}`, terms);
        return { view: toView(l), score: topicMatches * 3 + textMatches, topicMatches, textMatches };
      })
      .filter((s) => s.score > 0 && (!opts?.requireQuery || !opts.query?.trim() || s.textMatches > 0))
      .sort((a, b) => b.score - a.score || b.topicMatches - a.topicMatches || a.view.id.localeCompare(b.view.id));
    return scored.slice(0, opts?.limit ?? 5).map((s) => s.view);
  }

  async findById(id: string): Promise<KnowledgeLessonView | null> {
    const found = this.all().find((l) => l.id === id && l.reviewStatus === 'approved');
    return found ? toView(found) : null;
  }

  async stats() {
    const all = this.all();
    return {
      lessonsApproved: all.filter((l) => l.reviewStatus === 'approved').length,
      lessonsDraft: all.filter((l) => l.reviewStatus === 'draft').length,
      sources: new Set(all.map((l) => l.courseSlug)).size,
    };
  }
}

export class DbKnowledgeRepository implements KnowledgeRepository {
  constructor(private readonly db: Pick<PrismaService, '$queryRaw' | 'knowledgeLesson' | 'knowledgeSource' | 'knowledgeEntry'>) {}

  async findByTopics(topics: string[], opts?: KnowledgeSearchOptions): Promise<KnowledgeLessonView[]> {
    const limit = opts?.limit ?? 5;
    const query = opts?.query?.slice(0, 500).trim() ?? '';
    if ((!topics.length && !query) || limit <= 0) return [];
    const uniqueTopics = [...new Set(topics)];
    const requested = uniqueTopics.length ? Prisma.sql`ARRAY[${Prisma.join(uniqueTopics)}]::text[]` : Prisma.sql`ARRAY[]::text[]`;
    const topicMatch = uniqueTopics.length ? Prisma.sql`l."topics" && ${requested}` : Prisma.sql`FALSE`;
    const queryMatch = query ? Prisma.sql`to_tsvector('simple', l."title" || ' ' || l."summary") @@ websearch_to_tsquery('simple', ${query})` : Prisma.sql`FALSE`;
    const queryRank = query ? Prisma.sql`ts_rank_cd(to_tsvector('simple', l."title" || ' ' || l."summary"), websearch_to_tsquery('simple', ${query}))` : Prisma.sql`0::real`;
    const requiredTopic = opts?.requireTopics && uniqueTopics.length ? topicMatch : Prisma.sql`TRUE`;
    const requiredQuery = opts?.requireQuery && query ? queryMatch : Prisma.sql`TRUE`;
    const difficulty = opts?.difficulty ? Prisma.sql`l."difficulty" = ${opts.difficulty}` : Prisma.sql`TRUE`;
    return this.db.$queryRaw<KnowledgeLessonView[]>`
      SELECT l."stable_id" AS "id", l."title", s."name" AS "courseName",
             l."summary", l."topics", l."prerequisites", l."difficulty"
      FROM "knowledge_lessons" l
      JOIN "knowledge_sources" s ON s."id" = l."source_id"
      WHERE l."review_status" = 'approved' AND (${topicMatch} OR ${queryMatch})
        AND ${requiredTopic} AND ${requiredQuery} AND ${difficulty}
      ORDER BY (SELECT count(*) FROM unnest(l."topics") AS topic WHERE topic = ANY(${requested})) * 3 + ${queryRank} DESC,
               l."stable_id" ASC
      LIMIT ${limit}
    `;
  }

  async findById(id: string): Promise<KnowledgeLessonView | null> {
    const r = await this.db.knowledgeLesson.findUnique({ where: { stableId: id }, include: { source: true } });
    if (!r || r.reviewStatus !== 'approved') return null;
    return { id: r.stableId, title: r.title, courseName: r.source?.name ?? '', summary: r.summary, topics: r.topics, prerequisites: r.prerequisites, difficulty: r.difficulty };
  }

  async stats() {
    const [lessonsApproved, lessonsDraft, sources] = await Promise.all([
      this.db.knowledgeLesson.count({ where: { reviewStatus: 'approved' } }),
      this.db.knowledgeLesson.count({ where: { reviewStatus: 'draft' } }),
      this.db.knowledgeSource.count(),
    ]);
    return { lessonsApproved, lessonsDraft, sources };
  }

  async findEntriesByTopics(topics: string[], opts?: KnowledgeSearchOptions): Promise<KnowledgeEntryView[]> {
    const limit = opts?.limit ?? 5;
    const query = opts?.query?.slice(0, 500).trim() ?? '';
    if ((!topics.length && !query) || limit <= 0) return [];
    const uniqueTopics = [...new Set(topics)];
    const requested = uniqueTopics.length ? Prisma.sql`ARRAY[${Prisma.join(uniqueTopics)}]::text[]` : Prisma.sql`ARRAY[]::text[]`;
    const topicMatch = uniqueTopics.length ? Prisma.sql`e."topic_ids" && ${requested}` : Prisma.sql`FALSE`;
    const document = Prisma.sql`to_tsvector('simple', coalesce(e."title", '') || ' ' || coalesce(v."summary", '') || ' ' || coalesce(v."content_markdown", ''))`;
    const queryMatch = query ? Prisma.sql`${document} @@ websearch_to_tsquery('simple', ${query})` : Prisma.sql`FALSE`;
    const queryRank = query ? Prisma.sql`ts_rank_cd(${document}, websearch_to_tsquery('simple', ${query}))` : Prisma.sql`0::real`;
    const requiredTopic = opts?.requireTopics && uniqueTopics.length ? topicMatch : Prisma.sql`TRUE`;
    const requiredQuery = opts?.requireQuery && query ? queryMatch : Prisma.sql`TRUE`;
    const includeRelated = !opts?.requireQuery;
    const rows = await this.db.$queryRaw<Array<{
      slug: string; title: string; version: number; summary: string; contentMarkdown: string | null; keyExamples: string[];
      topicIds: string[]; contributions: unknown; linkedSlugs: string[];
    }>>`
      WITH active_entries AS (
        SELECT e."slug", e."title", v."version", v."summary", v."content_markdown" AS "contentMarkdown",
               v."key_examples" AS "keyExamples", e."topic_ids" AS "topicIds", v."contributions",
               v."linked_slugs" AS "linkedSlugs",
               (SELECT count(*) FROM unnest(e."topic_ids") AS topic WHERE topic = ANY(${requested}))::real AS topic_score,
               ${queryRank} AS text_score,
               (${topicMatch} OR ${queryMatch}) AS direct_match
        FROM "knowledge_entries" e
        JOIN "knowledge_entry_versions" v
          ON v."entry_id" = e."id" AND v."version" = e."current_version" AND v."status" = 'active'
        WHERE e."status" = 'active' AND ${requiredTopic} AND ${requiredQuery}
      ),
      direct AS (
        SELECT *, topic_score * 3 + text_score AS retrieval_score, false AS graph_expanded
        FROM active_entries
        WHERE direct_match
        ORDER BY topic_score * 3 + text_score DESC, topic_score DESC, "version" DESC, "slug" ASC
        LIMIT ${limit}
      ),
      candidates AS (
        SELECT * FROM direct
        UNION ALL
        SELECT target.*, (seed.retrieval_score * 0.25) AS retrieval_score, true AS graph_expanded
        FROM direct seed
        JOIN active_entries target ON target."slug" = ANY(seed."linkedSlugs")
        WHERE ${includeRelated} AND NOT EXISTS (SELECT 1 FROM direct already WHERE already."slug" = target."slug")
      ),
      deduplicated AS (
        SELECT DISTINCT ON ("slug") *
        FROM candidates
        ORDER BY "slug", retrieval_score DESC, graph_expanded ASC
      )
      SELECT * FROM deduplicated
      ORDER BY retrieval_score DESC, graph_expanded ASC, topic_score DESC, "version" DESC, "slug" ASC
      LIMIT ${limit}
    `;
    return rows.map((row) => {
      const drive = Array.isArray(row.contributions)
        ? row.contributions.find((item): item is { kind: 'drive'; lessonId?: string } =>
            !!item && typeof item === 'object' && item.kind === 'drive' &&
            (item.lessonId === undefined || typeof item.lessonId === 'string'))
        : undefined;
      return {
        slug: row.slug, title: row.title, version: row.version, summary: row.summary,
        markdownExcerpt: relevantMarkdownExcerpt(row.contentMarkdown, row.topicIds, query),
        keyExamples: row.keyExamples, topicIds: row.topicIds,
        courseName: '', lessonTitle: drive?.lessonId ?? '', lessonId: drive?.lessonId ?? null,
      };
    });
  }

  async findEntryBySlug(slug: string): Promise<KnowledgeEntryView | null> {
    const r = await this.db.knowledgeEntry.findUnique({
      where: { slug }, include: { versions: { where: { status: 'active' } } },
    });
    if (!r) return null;
    const active = r.versions.find((version) => version.version === r.currentVersion);
    if (!active || r.status !== 'active') return null;
    const drive = Array.isArray(active.contributions)
      ? active.contributions.find((item) => item && typeof item === 'object' && !Array.isArray(item) && item.kind === 'drive')
      : undefined;
    const lessonId = drive && typeof drive === 'object' && !Array.isArray(drive) && typeof drive.lessonId === 'string'
      ? drive.lessonId : null;
    return {
      slug: r.slug, title: r.title, version: active.version, summary: active.summary,
      markdownExcerpt: relevantMarkdownExcerpt(active.contentMarkdown, r.topicIds || []),
      keyExamples: active.keyExamples || [], topicIds: r.topicIds || [],
      courseName: '', lessonTitle: lessonId ?? '', lessonId,
    };
  }
}

@Injectable()
export class KnowledgeService implements KnowledgeRepository {
  private readonly logger = new Logger(KnowledgeService.name);
  private readonly repo: KnowledgeRepository;

  constructor(@Optional() prisma?: PrismaService) {
    // content/ fica na raiz do repo; em produção o checkout pode não existir —
    // nesse caso o adaptador file devolve base vazia (tutora inalterada), nunca erro.
    const contentDir = resolveKnowledgeContentDir();
    if (process.env.KNOWLEDGE_STORE === 'db') {
      if (!prisma) throw new Error('KNOWLEDGE_STORE=db exige PrismaService; armazenamento de conhecimento indisponível');
      this.repo = new DbKnowledgeRepository(prisma);
    } else {
      this.repo = new FileKnowledgeRepository(contentDir);
    }
  }

  findByTopics(topics: string[], opts?: KnowledgeSearchOptions) {
    return this.query(() => this.repo.findByTopics(topics, opts));
  }

  async approvedContext(topics: string[], query = ''): Promise<ApprovedKnowledgeContext> {
    if (!topics.length && !query.trim()) return EMPTY_KNOWLEDGE_CONTEXT;
    const options = query.trim() ? { limit: 3, query: query.slice(0, 500) } : { limit: 3 };
    const [lessons, entries] = await Promise.all([
      this.findByTopics(topics, options),
      this.findEntriesByTopics(topics, options),
    ]);
    const boundedLessons = lessons.map((lesson) => ({ ...lesson, summary: lesson.summary.slice(0, 1200) }));
    const boundedEntries = entries.map((entry) => ({
      ...entry, summary: entry.summary.slice(0, 1200), markdownExcerpt: entry.markdownExcerpt.slice(0, 1400),
    }));
    return {
      lessons: boundedLessons,
      entries: boundedEntries,
      promptBlock: [formatKnowledgeSources(boundedLessons), formatKmsSources(boundedEntries)].filter(Boolean).join('\n\n'),
      citation: [
        ...boundedLessons.map((lesson) => `${lesson.courseName} — ${lesson.title} (${lesson.id})`),
        boundedEntries.length ? formatKmsCitation(boundedEntries) : '',
      ].filter(Boolean).join('; '),
    };
  }

  findById(id: string) {
    return this.query(() => this.repo.findById(id));
  }

  findEntriesByTopics(topics: string[], opts?: KnowledgeSearchOptions) {
    return this.query(() => this.repo.findEntriesByTopics(topics, opts));
  }

  findEntryBySlug(slug: string) {
    return this.query(() => this.repo.findEntryBySlug(slug));
  }

  stats() {
    return this.query(() => this.repo.stats());
  }

  private async query<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      this.logger.error('knowledge: falha ao consultar o acervo');
      throw new KnowledgeUnavailableError(error);
    }
  }
}
