/**
 * KMS — gestão visível (DESIGN §13.4): rotas admin sobre o ARQUIVO
 * canônico (mesmo padrão do adaptador file da tutora). O espelho no banco
 * é mantido pelo importador (§5.4); sem checkout, as rotas falham
 * explicitamente (fail-closed) em vez de fingir estado.
 *
 * Semântica de sincronização (G4/G6, §13.4 — V1 da auditoria de reuso):
 * - POST approve: REGISTRA a decisão NO BANCO (espelho: versão draft →
 *   active + changelog com actor admin:<id>) e devolve `sync:
 *   'pending-sync'`. A API NUNCA escreve o arquivo de entrada: em produção
 *   ela roda sem checkout, e escrever só no arquivo nunca atualizaria o
 *   espelho. O operador aplica a decisão aos arquivos com
 *   `kms-apply.mjs --sync-db` (que lê as decisões do banco e ativa as
 *   versões nos arquivos), e então re-importa. Sem banco ou sem tabelas
 *   KMS, a aprovação falha explicitamente (fail-closed).
 * - POST review-queue/:id/resolve: REGISTRA a decisão no item da fila, sem
 *   tocar em entradas. Até o kms-apply materializá-la (e registrar o
 *   changelog review-resolved com decisionId), o relatório a lista como
 *   pending-sync — nunca como aplicada.
 * - Lista e detalhe usam o banco quando KNOWLEDGE_STORE=db; changelog,
 *   relatório e revisão ainda usam os arquivos e exigem checkout.
 */
import { BadRequestException, ConflictException, Inject, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { KnowledgeEntry, KnowledgeEntryVersion } from '@prisma/client';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaService } from '../prisma/prisma.service';
import { resolveKnowledgeContentDir } from './knowledge.service';
import { CreateKmsDraftDto, CreateKmsEntryDto, KMS_RELATION_TYPES, ResolveKmsReviewItemDto, type KmsProvenanceDto, type KmsRelationDto } from './kms-draft.dto';

export const KMS_STALE_DAYS = 180;

function draftReviewHash(entry: KnowledgeEntry, version: KnowledgeEntryVersion): string {
  return createHash('sha256').update(JSON.stringify({
    entryId: entry.id, slug: entry.slug, title: entry.title, topics: entry.topicIds,
    entryStatus: entry.status, currentVersion: entry.currentVersion,
    versionId: version.id, version: version.version, status: version.status, baseVersion: version.baseVersion,
    summary: version.summary, contentMarkdown: version.contentMarkdown, linkedSlugs: version.linkedSlugs,
    relations: version.relations,
    provenance: version.provenance,
    keyExamples: version.keyExamples, contributions: version.contributions, marketContext: version.marketContext,
    reviewNote: version.reviewNote,
  })).digest('hex');
}

function relationsFor(version: { relations?: unknown; linkedSlugs?: string[] }): KmsRelationDto[] {
  if (Array.isArray(version.relations)) {
    const relations = version.relations.filter((relation): relation is KmsRelationDto =>
      !!relation && typeof relation === 'object' && !Array.isArray(relation) &&
      typeof (relation as KmsRelationDto).slug === 'string' &&
      KMS_RELATION_TYPES.includes((relation as KmsRelationDto).type),
    );
    if (relations.length === version.relations.length && (relations.length > 0 || !version.linkedSlugs?.length)) return relations;
  }
  return (version.linkedSlugs ?? []).map((slug) => ({ slug, type: 'related' }));
}

function relationsFromInput(input: { relations?: KmsRelationDto[]; linkedSlugs: string[] }): KmsRelationDto[] {
  return input.relations ?? input.linkedSlugs.map((slug) => ({ slug, type: 'related' }));
}

function slugsFromRelations(relations: KmsRelationDto[]): string[] {
  return [...new Set(relations.map((relation) => relation.slug))];
}

function provenanceToJson(provenance?: KmsProvenanceDto): Prisma.InputJsonObject {
  const sourceReference = provenance?.sourceReference?.trim();
  const sourceUrl = provenance?.sourceUrl?.trim();
  const author = provenance?.author?.trim();
  const license = provenance?.license?.trim();
  return {
    ...(sourceReference ? { sourceReference } : {}),
    ...(sourceUrl ? { sourceUrl } : {}),
    ...(author ? { author } : {}),
    ...(license ? { license } : {}),
  };
}

function readJsonFile(path: string): any | null {
  try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return null; }
}

function writeJsonAtomic(path: string, obj: unknown): void {
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(obj, null, 2)}\n`);
  renameSync(tmp, path);
}

@Injectable()
export class KmsService {
  private readonly logger = new Logger(KmsService.name);
  private readonly contentDir: string;

  /**
   * contentDir é @Optional() com token explícito: sem provider registrado, o
   * Nest injeta undefined (sem ele, o boot falha com "can't resolve
   * dependencies of the KmsService (String)" — o mesmo defeito C1, agora no
   * KMS). Testes constroem com o diretório posicionalmente.
   */
  constructor(
    @Optional() @Inject('KMS_CONTENT_DIR') contentDir?: string,
    @Optional() private readonly prisma?: PrismaService,
  ) {
    this.contentDir = contentDir ?? resolveKnowledgeContentDir();
  }

  private get kdir(): string { return join(this.contentDir, 'knowledge'); }
  private get entriesDir(): string { return join(this.kdir, 'entries'); }
  private get documentsDir(): string { return join(this.kdir, 'documents'); }
  private get reviewDir(): string { return join(this.kdir, 'review-queue'); }
  private get changelogPath(): string { return join(this.kdir, 'changelog.json'); }
  private get registryPath(): string { return join(this.kdir, 'extraction-registry.json'); }

  private requireContentDir(): void {
    if (!existsSync(this.kdir)) {
      throw new Error(`diretório de conhecimento ausente (${this.kdir}): rotas KMS exigem o checkout com content/knowledge (stack local) — sem ele, fail-closed`);
    }
  }

  private readEntries(): any[] {
    if (!existsSync(this.entriesDir)) return [];
    const out: any[] = [];
    for (const f of readdirSync(this.entriesDir).filter((x) => x.endsWith('.json'))) {
      const e = readJsonFile(join(this.entriesDir, f));
      if (e) out.push(e);
    }
    return out;
  }

  private readChangelog(): any[] {
    const doc = existsSync(this.changelogPath) ? readJsonFile(this.changelogPath) : null;
    return doc?.entries || [];
  }

  private readReviewItems(): any[] {
    if (!existsSync(this.reviewDir)) return [];
    const out: any[] = [];
    for (const f of readdirSync(this.reviewDir).filter((x) => x.endsWith('.json'))) {
      const it = readJsonFile(join(this.reviewDir, f));
      if (it) out.push(it);
    }
    return out;
  }

  private appendChangelog(item: any): void {
    const doc = existsSync(this.changelogPath) ? (readJsonFile(this.changelogPath) || { version: 1, entries: [] }) : { version: 1, entries: [] };
    if (!Array.isArray(doc.entries)) doc.entries = [];
    const seq = doc.entries.reduce((m: number, e: any) => Math.max(m, e.seq || 0), 0) + 1;
    doc.entries.push({ occurredAt: new Date().toISOString(), ...item, seq });
    mkdirSync(this.kdir, { recursive: true });
    writeJsonAtomic(this.changelogPath, doc);
  }

  // Acesso via `as any`: o cliente Prisma só ganha os modelos KMS depois de
  // `prisma generate` com a migration; sem tabelas, as rotas de decisão
  // falham explicitamente (fail-closed), nunca fingem aplicar.
  private get db(): any { return this.prisma as any; }

  private async kmsTablesPresent(): Promise<boolean> {
    if (!this.prisma) return false;
    try {
      const rows = await this.db.$queryRawUnsafe(
        `SELECT to_regclass('public.knowledge_entries')::text AS entries, to_regclass('public.knowledge_entry_versions')::text AS versions, to_regclass('public.knowledge_changelog')::text AS changelog`,
      );
      const row = rows[0] || {};
      return Boolean(row.entries && row.versions && row.changelog);
    } catch {
      return false;
    }
  }

  private async nextChangelogSeq(tx: Prisma.TransactionClient): Promise<number> {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext('kms-changelog-seq'))`;
    const maxSeq = await tx.knowledgeChangelog.aggregate({ _max: { seq: true } });
    return (maxSeq._max.seq ?? 0) + 1;
  }

  async listEntries() {
    if (process.env.KNOWLEDGE_STORE === 'db') return this.listDatabaseEntries();
    this.requireContentDir();
    const changelog = this.readChangelog();
    return this.readEntries().map((e) => {
      const active = e.versions?.find((version: any) => version.version === e.currentVersion && version.status === 'active');
      return {
        slug: e.slug, title: e.title, status: e.status, currentVersion: e.currentVersion,
        topicIds: Array.isArray(e.topicIds) ? e.topicIds : [],
        linkedSlugs: active?.linkedSlugs ?? [],
        relations: active ? relationsFor(active) : [],
        versionsCount: (e.versions || []).length,
        draftVersions: (e.versions || []).filter((v: any) => v.status === 'draft').length,
        lastChange: changelog.filter((c: any) => c.entrySlug === e.slug).map((c: any) => c.occurredAt).sort().at(-1) ?? null,
      };
    });
  }

  async getEntryCapabilities() {
    if (process.env.KNOWLEDGE_STORE !== 'db' || !this.prisma) return { canCreateEntries: false };
    const rows = await this.prisma.$queryRaw<Array<{ ready: boolean }>>`
      SELECT
        (SELECT COUNT(*) = 6 FROM information_schema.columns
          WHERE table_schema = current_schema() AND table_name = 'knowledge_entry_versions'
            AND column_name IN ('content_markdown', 'base_version', 'linked_slugs', 'review_note', 'relations', 'provenance'))
        AND
        (SELECT COUNT(*) = 1 FROM information_schema.columns
          WHERE table_schema = current_schema() AND table_name = 'knowledge_entries'
            AND column_name = 'archive_reason') AS ready
    `;
    return { canCreateEntries: rows[0]?.ready === true };
  }

  private async listDatabaseEntries() {
    if (!this.prisma) throw new Error('KNOWLEDGE_STORE=db exige PrismaService');
    const [entries, changes, audits] = await Promise.all([
      this.prisma.knowledgeEntry.findMany({ include: { versions: true }, orderBy: { slug: 'asc' } }),
      this.prisma.knowledgeChangelog.groupBy({
        by: ['entrySlug'],
        _max: { occurredAt: true },
      }),
      this.prisma.adminAuditEvent.groupBy({
        by: ['targetId'],
        where: { targetType: 'knowledge-entry' },
        _max: { createdAt: true },
      }),
    ]);
    const lastChanges = new Map(changes.map((change) => [change.entrySlug, change._max.occurredAt?.toISOString() ?? null]));
    const lastAudits = new Map(audits.map((audit) => [audit.targetId, audit._max.createdAt?.toISOString() ?? null]));
    return entries.map((entry) => ({
      slug: entry.slug,
      title: entry.title,
      status: entry.status,
      currentVersion: entry.currentVersion,
      topicIds: entry.topicIds,
      linkedSlugs: entry.status === 'active'
        ? entry.versions.find((version) => version.version === entry.currentVersion && version.status === 'active')?.linkedSlugs ?? []
        : [],
      relations: entry.status === 'active'
        ? relationsFor(entry.versions.find((version) => version.version === entry.currentVersion && version.status === 'active') ?? {})
        : [],
      versionsCount: entry.versions.length,
      draftVersions: entry.versions.filter((version) => version.status === 'draft').length,
      lastChange: [lastChanges.get(entry.slug), lastAudits.get(entry.id)].filter((value): value is string => !!value).sort().at(-1) ?? null,
    }));
  }

  async getEntry(slug: string) {
    if (process.env.KNOWLEDGE_STORE === 'db') return this.getDatabaseEntry(slug);
    this.requireContentDir();
    const entry = this.readEntries().find((e) => e.slug === slug);
    if (!entry) throw new NotFoundException(`entrada KMS não encontrada: ${slug}`);
    return {
    ...entry,
    versions: (entry.versions || []).map((version: any) => ({ ...version, relations: relationsFor(version) })),
    canCreateDraft: false,
    changelog: this.readChangelog().filter((c: any) => c.entrySlug === slug),
    };
  }

  private async getDatabaseEntry(slug: string) {
    if (!this.prisma) throw new Error('KNOWLEDGE_STORE=db exige PrismaService');
    const entry = await this.prisma.knowledgeEntry.findUnique({
      where: { slug },
      include: { versions: { orderBy: { version: 'asc' } } },
    });
    if (!entry) throw new NotFoundException(`entrada KMS não encontrada: ${slug}`);
    const changelog = await this.prisma.knowledgeChangelog.findMany({
      where: { entrySlug: slug },
      orderBy: { seq: 'asc' },
    });
    return {
      ...entry,
      versions: entry.versions.map((version) => ({
        ...version,
        relations: relationsFor(version),
        reviewHash: version.status === 'draft' && version.contentMarkdown !== null ? draftReviewHash(entry, version) : null,
      })),
      canCreateDraft: true,
      changelog,
    };
  }

  async createDraft(slug: string, dto: CreateKmsDraftDto, adminId: string) {
    if (process.env.KNOWLEDGE_STORE !== 'db') {
      throw new ConflictException('Rascunhos pelo painel exigem KNOWLEDGE_STORE=db.');
    }
    if (!this.prisma) throw new Error('KNOWLEDGE_STORE=db exige PrismaService');
    if (!adminId) throw new BadRequestException('Rascunho exige administrador autenticado.');
    if (!dto.summary.trim() || !dto.contentMarkdown.trim()) throw new BadRequestException('Resumo e conteúdo são obrigatórios.');
    const relations = relationsFromInput(dto);
    const linkedSlugs = slugsFromRelations(relations);

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "knowledge_entries" WHERE "slug" = ${slug} FOR UPDATE`;
      const entry = await tx.knowledgeEntry.findUnique({
        where: { slug }, include: { versions: { orderBy: { version: 'desc' } } },
      });
      if (!entry) throw new NotFoundException('Entrada KMS não encontrada.');
      if (!['active', 'draft'].includes(entry.status)) throw new ConflictException('Esta entrada não aceita novos rascunhos.');
      const latest = entry.versions[0];
      if (!latest || entry.currentVersion !== dto.expectedCurrentVersion || latest.version !== dto.expectedLatestVersion) {
        throw new ConflictException('A entrada foi alterada. Recarregue antes de salvar um novo rascunho.');
      }
      if (latest.version >= 1000000) throw new ConflictException('Limite de versões da entrada atingido.');
      const current = entry.versions.find((version) => version.version === entry.currentVersion);
      if (!current || (entry.status === 'active' && current.status !== 'active')) {
        throw new ConflictException('A versão atual da entrada está inconsistente.');
      }
      const base = latest.version === current.version || latest.baseVersion === current.version ? latest : current;
      if (!Array.isArray(base.contributions)) throw new ConflictException('A versão de origem não possui procedência válida.');
      if (linkedSlugs.includes(slug)) throw new BadRequestException('Uma nota não pode apontar para si mesma.');
      if (linkedSlugs.length) {
        const targets = await tx.knowledgeEntry.findMany({ where: { slug: { in: linkedSlugs } }, select: { slug: true } });
        if (targets.length !== linkedSlugs.length) throw new BadRequestException('Uma ou mais notas vinculadas não existem.');
      }
      const draft = await tx.knowledgeEntryVersion.create({
        data: {
          entryId: entry.id,
          version: latest.version + 1,
          status: 'draft',
          summary: dto.summary.trim(),
          contentMarkdown: dto.contentMarkdown,
          baseVersion: entry.currentVersion,
          linkedSlugs,
          relations: relations.map((relation) => ({ slug: relation.slug, type: relation.type })) as Prisma.InputJsonArray,
          provenance: dto.provenance ? provenanceToJson(dto.provenance)
            : base.provenance && typeof base.provenance === 'object' && !Array.isArray(base.provenance)
              ? base.provenance as Prisma.InputJsonObject : {},
          keyExamples: base.keyExamples,
          contributions: [...base.contributions, {
            kind: 'admin', adminId, contributedAt: new Date().toISOString(), changeKind: 'edited',
          }],
          marketContext: base.marketContext === null ? Prisma.DbNull : base.marketContext as Prisma.InputJsonValue,
        },
      });
      await tx.adminAuditEvent.create({
        data: {
          adminId, action: 'knowledge.entry.draft_created', targetType: 'knowledge-entry',
          targetId: entry.id, newValue: `v${draft.version}`, changedFields: ['summary', 'contentMarkdown', 'relations', 'provenance'],
        },
      });
      const occurredAt = new Date();
      await tx.knowledgeChangelog.create({
        data: {
          seq: await this.nextChangelogSeq(tx), entrySlug: slug, changeType: 'draft-created',
          version: draft.version, source: { type: 'admin', adminId }, actor: `admin:${adminId}`,
          occurredAt, detail: `Rascunho v${draft.version} criado no painel.`,
        },
      });
      return { slug, version: draft.version, baseVersion: draft.baseVersion, status: draft.status };
    });
  }

  async createEntryDraft(dto: CreateKmsEntryDto, adminId: string) {
    if (process.env.KNOWLEDGE_STORE !== 'db') {
      throw new ConflictException('Criar entradas pelo painel exige KNOWLEDGE_STORE=db.');
    }
    if (!this.prisma) throw new Error('KNOWLEDGE_STORE=db exige PrismaService');
    if (!adminId) throw new BadRequestException('Criar entrada exige administrador autenticado.');
    if (!dto.title.trim() || !dto.summary.trim() || !dto.contentMarkdown.trim()) {
      throw new BadRequestException('Título, resumo e conteúdo são obrigatórios.');
    }
    const relations = relationsFromInput(dto);
    const linkedSlugs = slugsFromRelations(relations);

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${dto.slug}))`;
      if (await tx.knowledgeEntry.findUnique({ where: { slug: dto.slug }, select: { id: true } })) {
        throw new ConflictException('Já existe uma entrada com este slug.');
      }
      if (linkedSlugs.includes(dto.slug)) throw new BadRequestException('Uma nota não pode apontar para si mesma.');
      if (linkedSlugs.length) {
        const targets = await tx.knowledgeEntry.findMany({ where: { slug: { in: linkedSlugs } }, select: { slug: true } });
        if (targets.length !== linkedSlugs.length) throw new BadRequestException('Uma ou mais notas vinculadas não existem.');
      }
      const entry = await tx.knowledgeEntry.create({
        data: {
          slug: dto.slug, title: dto.title.trim(), topicIds: dto.topicIds, status: 'draft', currentVersion: 1,
        },
      });
      await tx.knowledgeEntryVersion.create({
        data: {
          entryId: entry.id, version: 1, status: 'draft', summary: dto.summary.trim(),
          contentMarkdown: dto.contentMarkdown, baseVersion: 1, linkedSlugs,
          relations: relations.map((relation) => ({ slug: relation.slug, type: relation.type })) as Prisma.InputJsonArray,
          provenance: provenanceToJson(dto.provenance),
          keyExamples: [], contributions: [{
            kind: 'admin', adminId, contributedAt: new Date().toISOString(), changeKind: 'created',
          }],
        },
      });
      await tx.adminAuditEvent.create({
        data: {
          adminId, action: 'knowledge.entry.created_draft', targetType: 'knowledge-entry',
          targetId: entry.id, newValue: 'v1', changedFields: ['slug', 'title', 'topicIds', 'summary', 'contentMarkdown', 'relations', 'provenance'],
        },
      });
      const occurredAt = new Date();
      await tx.knowledgeChangelog.create({
        data: {
          seq: await this.nextChangelogSeq(tx), entrySlug: entry.slug, changeType: 'created',
          version: 1, source: { type: 'admin', adminId }, actor: `admin:${adminId}`,
          occurredAt, detail: 'Entrada criada como rascunho no painel.',
        },
      });
      return { slug: entry.slug, version: 1, baseVersion: 1, status: 'draft' };
    });
  }

  async publishDraft(slug: string, versionNum: number, reviewHash: string, adminId: string) {
    if (process.env.KNOWLEDGE_STORE !== 'db') throw new ConflictException('Publicação pelo painel exige KNOWLEDGE_STORE=db.');
    if (!this.prisma) throw new Error('KNOWLEDGE_STORE=db exige PrismaService');
    if (!adminId) throw new BadRequestException('Publicação exige administrador autenticado.');
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "knowledge_entries" WHERE "slug" = ${slug} FOR UPDATE`;
      const entry = await tx.knowledgeEntry.findUnique({ where: { slug }, include: { versions: true } });
      if (!entry) throw new NotFoundException('Entrada KMS não encontrada.');
      if (!['active', 'draft'].includes(entry.status)) throw new ConflictException('Esta entrada não pode ser publicada.');
      const version = entry.versions.find((item) => item.version === versionNum);
      if (!version) throw new NotFoundException('Rascunho não encontrado.');
      if (version.status !== 'draft' || !version.contentMarkdown?.trim() || !version.summary.trim()) {
        throw new ConflictException('A versão não é um rascunho Markdown válido.');
      }
      if (version.baseVersion !== entry.currentVersion || draftReviewHash(entry, version) !== reviewHash) {
        throw new ConflictException('O rascunho ou a versão atual mudou. Recarregue e revise antes de publicar.');
      }
      const current = entry.versions.find((item) => item.version === entry.currentVersion);
      const activeVersions = entry.versions.filter((item) => item.status === 'active');
      if (!current || (entry.status === 'active' && (activeVersions.length !== 1 || current.status !== 'active')) ||
          (entry.status === 'draft' && activeVersions.length !== 0)) {
        throw new ConflictException('A versão atual da entrada está inconsistente.');
      }
      const relatedSlugs = slugsFromRelations(relationsFor(version));
      if (relatedSlugs.includes(slug)) throw new ConflictException('Uma nota não pode apontar para si mesma.');
      if (relatedSlugs.length) {
        const targets = await tx.knowledgeEntry.findMany({ where: { slug: { in: relatedSlugs } }, select: { slug: true } });
        if (targets.length !== relatedSlugs.length) throw new ConflictException('Uma ou mais notas vinculadas não existem mais.');
      }
      const now = new Date();
      if (entry.status === 'active') {
        await tx.knowledgeEntryVersion.update({
          where: { id: current.id },
          data: { status: 'superseded', supersededBy: versionNum, supersededAt: now, supersedeReason: 'enriched' },
        });
      }
      await tx.knowledgeEntryVersion.update({
        where: { id: version.id },
        data: { status: 'active', supersededBy: null, supersededAt: null, supersedeReason: null },
      });
      await tx.knowledgeEntry.update({ where: { id: entry.id }, data: { status: 'active', currentVersion: versionNum } });
      await tx.adminAuditEvent.create({
        data: {
          adminId, action: 'knowledge.entry.published', targetType: 'knowledge-entry', targetId: entry.id,
          previousValue: entry.status === 'active' ? `v${entry.currentVersion}` : 'draft',
          newValue: `v${versionNum}`, changedFields: ['status', 'currentVersion'],
        },
      });
      const occurredAt = new Date();
      await tx.knowledgeChangelog.create({
        data: {
          seq: await this.nextChangelogSeq(tx), entrySlug: slug, changeType: 'published',
          version: versionNum, source: { type: 'admin', adminId }, actor: `admin:${adminId}`,
          occurredAt, detail: `Versão ${versionNum} revisada e publicada.`,
        },
      });
      return { slug, version: versionNum, status: 'active' };
    });
  }

  async rejectDraft(slug: string, versionNum: number, reason: string, adminId: string) {
    if (process.env.KNOWLEDGE_STORE !== 'db') throw new ConflictException('Rejeitar rascunhos pelo painel exige KNOWLEDGE_STORE=db.');
    if (!this.prisma) throw new Error('KNOWLEDGE_STORE=db exige PrismaService');
    if (!adminId || !reason.trim()) throw new BadRequestException('Rejeição exige administrador e justificativa.');
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "knowledge_entries" WHERE "slug" = ${slug} FOR UPDATE`;
      const entry = await tx.knowledgeEntry.findUnique({ where: { slug } });
      if (!entry) throw new NotFoundException('Entrada KMS não encontrada.');
      const version = await tx.knowledgeEntryVersion.findUnique({
        where: { entryId_version: { entryId: entry.id, version: versionNum } },
      });
      if (!version) throw new NotFoundException('Versão não encontrada.');
      if (version.status !== 'draft' || version.contentMarkdown === null) {
        throw new ConflictException('Somente rascunhos Markdown podem ser rejeitados.');
      }
      const rejected = await tx.knowledgeEntryVersion.update({
        where: { id: version.id }, data: { status: 'rejected', reviewNote: reason.trim() },
      });
      await tx.adminAuditEvent.create({
        data: {
          adminId, action: 'knowledge.entry.draft_rejected', targetType: 'knowledge-entry',
          targetId: entry.id, previousValue: `v${versionNum}`, newValue: 'rejected',
          changedFields: ['status', 'reviewNote'],
        },
      });
      await tx.knowledgeChangelog.create({
        data: {
          seq: await this.nextChangelogSeq(tx), entrySlug: slug, changeType: 'draft-rejected',
          version: versionNum, source: { type: 'admin', adminId }, actor: `admin:${adminId}`,
          occurredAt: new Date(), detail: `Versão ${versionNum} rejeitada com justificativa registrada.`,
        },
      });
      return { slug, version: rejected.version, status: rejected.status, reason: rejected.reviewNote };
    });
  }

  async archiveEntry(slug: string, reason: string, adminId: string) {
    if (process.env.KNOWLEDGE_STORE !== 'db') throw new ConflictException('Arquivar entradas pelo painel exige KNOWLEDGE_STORE=db.');
    if (!this.prisma) throw new Error('KNOWLEDGE_STORE=db exige PrismaService');
    if (!adminId || !reason.trim()) throw new BadRequestException('Arquivamento exige administrador e justificativa.');
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "knowledge_entries" WHERE "slug" = ${slug} FOR UPDATE`;
      const entry = await tx.knowledgeEntry.findUnique({ where: { slug } });
      if (!entry) throw new NotFoundException('Entrada KMS não encontrada.');
      if (entry.status === 'archived') throw new ConflictException('A entrada já está arquivada.');
      if (!['active', 'draft'].includes(entry.status)) throw new ConflictException('O estado atual não permite arquivamento.');
      await tx.knowledgeEntry.update({ where: { id: entry.id }, data: { status: 'archived', archiveReason: reason.trim() } });
      await tx.adminAuditEvent.create({
        data: {
          adminId, action: 'knowledge.entry.archived', targetType: 'knowledge-entry',
          targetId: entry.id, previousValue: entry.status, newValue: 'archived',
          changedFields: ['status'],
        },
      });
      await tx.knowledgeChangelog.create({
        data: {
          seq: await this.nextChangelogSeq(tx), entrySlug: slug, changeType: 'archived',
          version: entry.currentVersion, source: { type: 'admin', adminId }, actor: `admin:${adminId}`,
          occurredAt: new Date(), detail: `Entrada arquivada: ${reason.trim()}`,
        },
      });
      return { slug, status: 'archived', reason: reason.trim() };
    });
  }

  /**
   * Aprovação (V1, §13.4): decisão NO BANCO, nunca no arquivo. O arquivo
   * continua draft até `kms-apply --sync-db` — por isso a resposta carrega
   * `sync: 'pending-sync'` e nunca afirma aplicação. Sem banco/tabelas,
   * falha explicitamente (o operador usa `kms-apply --approve` no checkout).
   */
  async approveVersion(slug: string, versionNum: number, adminId: string) {
    if (process.env.KNOWLEDGE_STORE === 'db') {
      throw new ConflictException('Use a revisão de rascunho Markdown para publicar no banco.');
    }
    if (!this.prisma) {
      throw new Error('aprovação KMS exige o espelho no banco (Prisma não configurado): a decisão não pode ser registrada — use kms-apply --approve no checkout, ou aplique a migration KMS com ordem do Augusto');
    }
    if (!(await this.kmsTablesPresent())) {
      throw new Error('tabelas KMS ausentes no banco (migration só-arquivo, §5.4) — aprovação recusada; caminho do operador: kms-apply --approve no checkout');
    }
    const db = this.db;
    const now = new Date();
    const actor = `admin:${adminId}`;
    const previousActive = await db.$transaction(async (tx: any) => {
      await tx.$queryRaw`SELECT "id" FROM "knowledge_entries" WHERE "slug" = ${slug} FOR UPDATE`;
      const entry = await tx.knowledgeEntry.findUnique({ where: { slug }, include: { versions: true } });
      if (!entry) throw new NotFoundException(`entrada KMS não encontrada: ${slug}`);
      const version = (entry.versions || []).find((v: any) => v.version === versionNum);
      if (!version) throw new NotFoundException(`versão ${versionNum} inexistente na entrada ${slug}`);
      if (version.status !== 'draft') throw new Error(`só draft pode ser aprovada (versão ${versionNum} está ${version.status})`);
      if ((entry.versions || []).some((v: any) => v.contentMarkdown !== null && v.contentMarkdown !== undefined)) {
        throw new ConflictException('A aprovação legada não pode alterar entradas com rascunhos Markdown.');
      }
      const prevActive = (entry.versions || []).find((v: any) => v.status === 'active');
      let nextSeq = await this.nextChangelogSeq(tx);
      if (prevActive) {
        await tx.knowledgeEntryVersion.update({
          where: { entryId_version: { entryId: entry.id, version: prevActive.version } },
          data: { status: 'superseded', supersededBy: versionNum, supersededAt: now, supersedeReason: version.supersedeReason || 'enriched' },
        });
        await tx.knowledgeChangelog.create({
          data: {
            seq: nextSeq++,
            entrySlug: slug, changeType: 'superseded', version: prevActive.version,
            source: { type: 'admin-decision', decisionId: `approve:${slug}:${versionNum}` },
            actor, occurredAt: now, detail: `Versão ${prevActive.version} superada pela aprovação da v${versionNum}.`,
          },
        });
      }
      // D1 (laudo QA2): espelhar o kms-apply — a versão ativada no banco
      // também zera os 3 campos de supersessão. Sem isso, o sync-db ativaria
      // o arquivo limpo e o re-import divergiria da linha do banco (versão
      // imutável divergente), travando o loop sync→re-import pelo outro lado.
      await tx.knowledgeEntryVersion.update({
        where: { entryId_version: { entryId: entry.id, version: versionNum } },
        data: { status: 'active', supersededBy: null, supersededAt: null, supersedeReason: null },
      });
      await tx.knowledgeEntry.update({
        where: { slug }, data: { status: 'active', currentVersion: versionNum },
      });
      await tx.knowledgeChangelog.create({
        data: {
          seq: nextSeq,
          entrySlug: slug, changeType: 'enriched', version: versionNum,
          source: { type: 'admin-decision', decisionId: `approve:${slug}:${versionNum}` },
          actor, occurredAt: now, detail: `Versão ${versionNum} aprovada (decisão; aplicação no arquivo via kms-apply --sync-db).`,
        },
      });
      return prevActive?.version ?? null;
    });
    return { slug, version: versionNum, approvedBy: adminId, approvedAt: now.toISOString(), previousActive, sync: 'pending-sync' };
  }

  async listChangelog(filters: { entrySlug?: string; changeType?: string; from?: string; to?: string; page?: number; limit?: number }) {
    if (process.env.KNOWLEDGE_STORE === 'db') {
      if (!this.prisma) throw new Error('KNOWLEDGE_STORE=db exige PrismaService');
      const { entrySlug, changeType, from, to } = filters;
      const dateFilter: Prisma.DateTimeFilter = {};
      if (from) {
        const date = new Date(from);
        if (Number.isNaN(date.getTime())) throw new BadRequestException('Filtro "from" precisa ser uma data válida.');
        dateFilter.gte = date;
      }
      if (to) {
        const date = new Date(to);
        if (Number.isNaN(date.getTime())) throw new BadRequestException('Filtro "to" precisa ser uma data válida.');
        dateFilter.lte = date;
      }
      const where: Prisma.KnowledgeChangelogWhereInput = {
        ...(entrySlug ? { entrySlug } : {}),
        ...(changeType ? { changeType } : {}),
        ...(from || to ? { occurredAt: dateFilter } : {}),
      };
      const page = filters.page && Number.isInteger(filters.page) && filters.page > 0 ? filters.page : 1;
      const limit = filters.limit && Number.isInteger(filters.limit) && filters.limit > 0 ? Math.min(filters.limit, 200) : 50;
      const [data, total] = await Promise.all([
        this.prisma.knowledgeChangelog.findMany({ where, orderBy: { seq: 'desc' }, skip: (page - 1) * limit, take: limit }),
        this.prisma.knowledgeChangelog.count({ where }),
      ]);
      return { data, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
    }
    this.requireContentDir();
    let items = this.readChangelog();
    const { entrySlug, changeType, from, to } = filters;
    if (entrySlug) items = items.filter((c: any) => c.entrySlug === entrySlug);
    if (changeType) items = items.filter((c: any) => c.changeType === changeType);
    if (from) items = items.filter((c: any) => c.occurredAt >= from);
    if (to) items = items.filter((c: any) => c.occurredAt <= to);
    items = [...items].sort((a: any, b: any) => b.seq - a.seq);
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const limit = filters.limit && filters.limit > 0 ? Math.min(filters.limit, 200) : 50;
    const total = items.length;
    return {
      data: items.slice((page - 1) * limit, page * limit),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async listReviewQueue() {
    if (process.env.KNOWLEDGE_STORE === 'db') {
      if (!this.prisma) throw new Error('KNOWLEDGE_STORE=db exige PrismaService');
      const [open, resolved] = await Promise.all([
        this.prisma.knowledgeReviewItem.findMany({ where: { status: 'open' }, orderBy: { createdAt: 'asc' } }),
        this.prisma.knowledgeReviewItem.findMany({ where: { status: 'resolved' }, orderBy: { resolvedAt: 'desc' } }),
      ]);
      const normalize = (item: typeof open[number]) => ({
        id: item.stableId, kind: item.kind, sourceRef: item.sourceRef, candidates: item.candidates,
        confidence: item.confidence, status: item.status, decision: item.decision,
        resolvedBy: item.resolvedBy, resolvedAt: item.resolvedAt?.toISOString() ?? null, createdAt: item.createdAt.toISOString(),
      });
      return { open: open.map(normalize), resolved: resolved.map(normalize), counts: { open: open.length, resolved: resolved.length } };
    }
    this.requireContentDir();
    const items = this.readReviewItems();
    const open = items.filter((i) => i.status === 'open').sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
    const resolved = items.filter((i) => i.status === 'resolved').sort((a, b) => (b.resolvedAt || '').localeCompare(a.resolvedAt || ''));
    return { open, resolved, counts: { open: open.length, resolved: resolved.length } };
  }

  async getReviewItem(id: string) {
    if (process.env.KNOWLEDGE_STORE === 'db') {
      if (!this.prisma) throw new Error('KNOWLEDGE_STORE=db exige PrismaService');
      const item = await this.prisma.knowledgeReviewItem.findUnique({ where: { stableId: id } });
      if (!item) throw new NotFoundException(`item da fila não encontrado: ${id}`);
      return {
        id: item.stableId, kind: item.kind, sourceRef: item.sourceRef, candidates: item.candidates,
        confidence: item.confidence, status: item.status, decision: item.decision,
        resolvedBy: item.resolvedBy, resolvedAt: item.resolvedAt?.toISOString() ?? null, createdAt: item.createdAt.toISOString(),
      };
    }
    this.requireContentDir();
    const path = join(this.reviewDir, `${id}.json`);
    const item = existsSync(path) ? readJsonFile(path) : null;
    if (!item) throw new NotFoundException(`item da fila não encontrado: ${id}`);
    return item;
  }

  async resolveReviewItem(id: string, decision: ResolveKmsReviewItemDto, adminId: string) {
    if (process.env.KNOWLEDGE_STORE === 'db') {
      if (!this.prisma) throw new Error('KNOWLEDGE_STORE=db exige PrismaService');
      if (!adminId) throw new BadRequestException('Resolver item exige administrador autenticado.');
      if (['enrich', 'supersede'].includes(decision.action) && !decision.targetEntrySlug) {
        throw new BadRequestException('Esta decisão exige uma entrada de destino.');
      }
      return this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "knowledge_review_items" WHERE "stable_id" = ${id} FOR UPDATE`;
        const item = await tx.knowledgeReviewItem.findUnique({ where: { stableId: id } });
        if (!item) throw new NotFoundException(`item da fila não encontrado: ${id}`);
        if (item.status !== 'open') throw new ConflictException(`item ${id} já foi resolvido.`);
        if (decision.targetEntrySlug && !await tx.knowledgeEntry.findUnique({ where: { slug: decision.targetEntrySlug }, select: { id: true } })) {
          throw new BadRequestException('A entrada de destino não existe.');
        }
        const now = new Date();
        const decisionValue: Prisma.InputJsonObject = {
          action: decision.action, reason: decision.reason,
          ...(decision.targetEntrySlug ? { targetEntrySlug: decision.targetEntrySlug } : {}),
        };
        const saved = await tx.knowledgeReviewItem.update({
          where: { id: item.id },
          data: { status: 'resolved', decision: decisionValue, resolvedBy: adminId, resolvedAt: now },
        });
        await tx.adminAuditEvent.create({
          data: {
            adminId, action: 'knowledge.review_item.resolved', targetType: 'knowledge-review-item',
            targetId: item.id, previousValue: 'open', newValue: 'resolved', changedFields: ['status', 'decision'],
          },
        });
        return {
          id: saved.stableId, kind: saved.kind, sourceRef: saved.sourceRef, candidates: saved.candidates,
          confidence: saved.confidence, status: saved.status, decision: saved.decision,
          resolvedBy: saved.resolvedBy, resolvedAt: saved.resolvedAt?.toISOString() ?? null,
          createdAt: saved.createdAt.toISOString(), sync: 'applied',
        };
      });
    }
    this.requireContentDir();
    const path = join(this.reviewDir, `${id}.json`);
    const item = existsSync(path) ? readJsonFile(path) : null;
    if (!item) throw new NotFoundException(`item da fila não encontrado: ${id}`);
    if (item.status === 'resolved') throw new Error(`item ${id} já resolvido — re-resolver exige reabertura manual`);
    if (!['enrich', 'create', 'supersede', 'dismiss'].includes(decision.action)) throw new Error(`ação inválida: ${decision.action}`);
    if (!decision.reason) throw new Error('decisão exige reason');
    const now = new Date().toISOString();
    const saved = { ...item, status: 'resolved', decision, resolvedBy: adminId, resolvedAt: now };
    writeJsonAtomic(path, saved);
    // Decisão registrada, NÃO aplicada: o relatório a mostra como pending-sync
    // até o kms-apply materializá-la (changelog review-resolved com decisionId).
    return { ...saved, sync: 'pending-sync' };
  }

  async evolutionReport() {
    if (process.env.KNOWLEDGE_STORE === 'db') return this.databaseEvolutionReport();
    this.requireContentDir();
    const entries = this.readEntries();
    const changelog = this.readChangelog();
    const queue = this.readReviewItems();
    const entriesByStatus: Record<string, number> = {};
    const versionsByStatus: Record<string, number> = {};
    for (const e of entries) {
      entriesByStatus[e.status] = (entriesByStatus[e.status] || 0) + 1;
      for (const v of e.versions || []) versionsByStatus[v.status] = (versionsByStatus[v.status] || 0) + 1;
    }

    const nowMs = Date.now();
    const staleCutoff = nowMs - KMS_STALE_DAYS * 24 * 3600 * 1000;
    const supersedeOpen = new Set<string>();
    for (const it of queue) {
      if (it.status === 'open' && it.kind === 'supersede-candidate') {
        for (const c of it.candidates || []) supersedeOpen.add(c.entrySlug);
        if (it.decision?.targetEntrySlug) supersedeOpen.add(it.decision.targetEntrySlug);
      }
    }
    const staleEntries = entries.filter((e) => {
      if (e.status !== 'active') return false;
      if (supersedeOpen.has(e.slug)) return true;
      const active = (e.versions || []).find((v: any) => v.version === e.currentVersion && v.status === 'active');
      if (!active) return false;
      const last = (active.contributions || []).map((c: any) => Date.parse(c.contributedAt || '')).filter((n: number) => !Number.isNaN(n)).sort((a: number, b: number) => b - a)[0];
      return last !== undefined && last < staleCutoff;
    }).map((e) => ({ slug: e.slug, title: e.title, reason: supersedeOpen.has(e.slug) ? 'supersede-candidate-open' : `sem-contribuicao-ha-mais-de-${KMS_STALE_DAYS}-dias` }));
    // pending-sync: decisão resolved sem changelog review-resolved com o decisionId.
    const appliedDecisions = new Set(
      changelog.filter((c: any) => c.changeType === 'review-resolved').map((c: any) => c.source?.decisionId),
    );
    const pendingSync = queue
      .filter((i) => i.status === 'resolved' && !appliedDecisions.has(i.id))
      .map((i) => ({ id: i.id, kind: i.kind, decision: i.decision, resolvedBy: i.resolvedBy, resolvedAt: i.resolvedAt }));
    // pending-sync (V1): aprovações decididas no banco cuja versão no arquivo
    // segue draft — o kms-apply --sync-db as aplica. Best-effort: sem banco,
    // só a lista da fila acima.
    const pendingSyncVersions: Array<{ slug: string; version: number; sync: string }> = [];
    if (this.prisma && (await this.kmsTablesPresent())) {
      try {
        const dbEntries = await this.db.knowledgeEntry.findMany({ include: { versions: true } });
        const fileBySlug = new Map(entries.map((e: any) => [e.slug, e]));
        for (const de of dbEntries) {
          for (const dv of de.versions || []) {
            if (dv.status !== 'active') continue;
            const fe = fileBySlug.get(de.slug);
            const fv = fe?.versions?.find((v: any) => v.version === dv.version);
            if (!fv || fv.status !== 'active') {
              pendingSyncVersions.push({ slug: de.slug, version: dv.version, sync: 'pending-sync' });
            }
          }
        }
      } catch {
        // Espelho indisponível no momento: o relatório segue com a lista da fila.
        this.logger.warn('evolution-report: espelho DB indisponível — pendingSyncVersions omitido');
      }
    }
    const queueByKind: Record<string, number> = {};
    for (const it of queue.filter((i) => i.status === 'open')) queueByKind[it.kind] = (queueByKind[it.kind] || 0) + 1;
    const resolvedItems = queue.filter((i) => i.status === 'resolved' && i.resolvedAt && i.createdAt);
    const avgResolutionMs = resolvedItems.length
      ? Math.round(resolvedItems.reduce((sum, i) => sum + (Date.parse(i.resolvedAt) - Date.parse(i.createdAt)), 0) / resolvedItems.length)
      : null;
    const oldestOpen = queue.filter((i) => i.status === 'open')
      .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || '')).slice(0, 5)
      .map((i) => ({ id: i.id, kind: i.kind, createdAt: i.createdAt }));
    let registry: any = null;
    if (existsSync(this.registryPath)) registry = readJsonFile(this.registryPath);
    const records = registry?.records || [];
    const coverage = {
      totalFiles: records.length,
      fed: records.filter((r: any) => (r.entrySlugs || []).length > 0).length,
      unfed: records.filter((r: any) => !(r.entrySlugs || []).length).length,
    };
    const growthByMonth: Record<string, number> = {};
    for (const c of changelog) {
      const month = (c.occurredAt || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(month)) growthByMonth[month] = (growthByMonth[month] || 0) + 1;
    }
    return {
      entriesByStatus, versionsByStatus,
      staleEntries, staleDays: KMS_STALE_DAYS,
      queue: { openByKind: queueByKind, avgResolutionMs, oldestOpen, pendingSync, pendingSyncVersions },
      coverage, growthByMonth, changelogTotal: changelog.length,
    };
  }

  private async databaseEvolutionReport() {
    if (!this.prisma) throw new Error('KNOWLEDGE_STORE=db exige PrismaService');
    const [entries, queue, changelog] = await Promise.all([
      this.prisma.knowledgeEntry.findMany({ include: { versions: true } }),
      this.prisma.knowledgeReviewItem.findMany({ orderBy: { createdAt: 'asc' } }),
      this.prisma.knowledgeChangelog.findMany({ orderBy: { seq: 'asc' } }),
    ]);
    const entriesByStatus: Record<string, number> = {};
    const versionsByStatus: Record<string, number> = {};
    for (const entry of entries) {
      entriesByStatus[entry.status] = (entriesByStatus[entry.status] ?? 0) + 1;
      for (const version of entry.versions) versionsByStatus[version.status] = (versionsByStatus[version.status] ?? 0) + 1;
    }
    const staleCutoff = Date.now() - KMS_STALE_DAYS * 24 * 3600 * 1000;
    const supersedeOpen = new Set<string>();
    for (const item of queue) {
      if (item.status !== 'open' || item.kind !== 'supersede-candidate' || !Array.isArray(item.candidates)) continue;
      for (const candidate of item.candidates) {
        if (candidate && typeof candidate === 'object' && 'entrySlug' in candidate && typeof candidate.entrySlug === 'string') {
          supersedeOpen.add(candidate.entrySlug);
        }
      }
    }
    const staleEntries = entries.filter((entry) => {
      if (entry.status !== 'active') return false;
      if (supersedeOpen.has(entry.slug)) return true;
      const active = entry.versions.find((version) => version.version === entry.currentVersion && version.status === 'active');
      if (!active || !Array.isArray(active.contributions)) return false;
      const newest = active.contributions
        .flatMap((contribution) => contribution && typeof contribution === 'object' && 'contributedAt' in contribution && typeof contribution.contributedAt === 'string'
          ? [Date.parse(contribution.contributedAt)] : [])
        .filter((timestamp) => Number.isFinite(timestamp))
        .sort((a, b) => b - a)[0];
      return newest !== undefined && newest < staleCutoff;
    }).map((entry) => ({
      slug: entry.slug, title: entry.title,
      reason: supersedeOpen.has(entry.slug) ? 'supersede-candidate-open' : `sem-contribuicao-ha-mais-de-${KMS_STALE_DAYS}-dias`,
    }));
    const open = queue.filter((item) => item.status === 'open');
    const resolved = queue.filter((item) => item.status === 'resolved' && item.resolvedAt);
    const queueByKind: Record<string, number> = {};
    for (const item of open) queueByKind[item.kind] = (queueByKind[item.kind] ?? 0) + 1;
    const avgResolutionMs = resolved.length
      ? Math.round(resolved.reduce((sum, item) => sum + item.resolvedAt!.getTime() - item.createdAt.getTime(), 0) / resolved.length)
      : null;
    const oldestOpen = open.slice(0, 5).map((item) => ({ id: item.stableId, kind: item.kind, createdAt: item.createdAt.toISOString() }));
    const growthByMonth: Record<string, number> = {};
    for (const item of changelog) {
      const month = item.occurredAt.toISOString().slice(0, 7);
      growthByMonth[month] = (growthByMonth[month] ?? 0) + 1;
    }
    return {
      entriesByStatus, versionsByStatus, staleEntries, staleDays: KMS_STALE_DAYS,
      queue: { openByKind: queueByKind, avgResolutionMs, oldestOpen, pendingSync: [], pendingSyncVersions: [] },
      coverage: null, coverageSource: 'disponível somente no registro de importação legado',
      growthByMonth, changelogTotal: changelog.length,
    };
  }

  /**
   * Pacote 2.1 — Armazenamento estruturado de conhecimento em .md ou .html com metadados
   */
  async saveStructuredDocument(opts: {
    slug: string;
    title: string;
    format: 'md' | 'html';
    content: string;
    metadata: {
      language?: string;
      level?: string;
      tags?: string[];
      date?: string;
      sourceUrl?: string;
      author?: string;
      type?: 'track_module' | 'book_pdf' | 'job_market' | 'challenge' | 'video_transcript';
    };
  }): Promise<{ path: string; slug: string }> {
    mkdirSync(this.documentsDir, { recursive: true });
    const filename = `${opts.slug}.${opts.format}`;
    const filePath = join(this.documentsDir, filename);

    const frontmatter = [
      '---',
      `title: "${opts.title.replace(/"/g, '\\"')}"`,
      `format: "${opts.format}"`,
      `language: "${opts.metadata.language || 'generic'}"`,
      `level: "${opts.metadata.level || 'all'}"`,
      `tags: [${(opts.metadata.tags || []).map((t) => `"${t}"`).join(', ')}]`,
      `date: "${opts.metadata.date || new Date().toISOString()}"`,
      `type: "${opts.metadata.type || 'track_module'}"`,
      opts.metadata.sourceUrl ? `sourceUrl: "${opts.metadata.sourceUrl}"` : '',
      opts.metadata.author ? `author: "${opts.metadata.author}"` : '',
      '---',
      '',
    ]
      .filter(Boolean)
      .join('\n');

    const fileContent = `${frontmatter}\n${opts.content}\n`;
    writeFileSync(filePath, fileContent, 'utf8');

    this.logger.log(`KMS document saved: ${filePath}`);
    return { path: filePath, slug: opts.slug };
  }

  /**
   * Pacote 2.1 — Busca semântica local no RAG para reaproveitamento antes de chamar a web
   */
  async searchLocalRag(query: {
    topics: string[];
    language?: string;
    level?: string;
  }): Promise<Array<{ slug: string; title: string; contentSnippet: string; tags: string[]; relevance: number }>> {
    if (!existsSync(this.documentsDir)) return [];

    const results: Array<{ slug: string; title: string; contentSnippet: string; tags: string[]; relevance: number }> = [];
    const queryTokens = new Set(
      query.topics.flatMap((t) => t.toLowerCase().split(/\s+/)).concat(query.language ? [query.language.toLowerCase()] : []),
    );

    try {
      const files = readdirSync(this.documentsDir).filter((f) => f.endsWith('.md') || f.endsWith('.html'));

      for (const f of files) {
        const fullPath = join(this.documentsDir, f);
        const raw = readFileSync(fullPath, 'utf8');
        const slug = f.replace(/\.(md|html)$/, '');

        // Match tags and tokens
        let score = 0;
        const lowerRaw = raw.toLowerCase();

        for (const token of queryTokens) {
          if (lowerRaw.includes(token)) {
            score += 10;
          }
        }

        if (query.level && lowerRaw.includes(query.level.toLowerCase())) {
          score += 5;
        }

        if (score > 0) {
          // Extrai título simples
          const titleMatch = raw.match(/title:\s*"([^"]+)"/);
          const title = titleMatch ? titleMatch[1] : slug;
          const snippet = raw.slice(0, 300).replace(/---[\s\S]*?---/, '').trim();

          results.push({
            slug,
            title,
            contentSnippet: snippet,
            tags: query.topics,
            relevance: score,
          });
        }
      }
    } catch (err) {
      this.logger.warn(`searchLocalRag error: ${(err as Error).message}`);
    }

    return results.sort((a, b) => b.relevance - a.relevance).slice(0, 5);
  }

  /**
   * Pacote 2.2 — Ingestão de Livros/PDFs e Artigos Técnicos convertidos em .md
   */
  async ingestBookOrPdf(opts: {
    title: string;
    author?: string;
    contentMd: string;
    tags: string[];
    level?: string;
  }): Promise<{ slug: string; path: string }> {
    const slug = `book-${opts.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}-${Date.now()}`;
    return this.saveStructuredDocument({
      slug,
      title: opts.title,
      format: 'md',
      content: opts.contentMd,
      metadata: {
        author: opts.author,
        tags: opts.tags,
        level: opts.level || 'all',
        type: 'book_pdf',
      },
    });
  }
}
