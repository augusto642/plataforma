import { BadRequestException, Controller, Get, Header, InternalServerErrorException, NotFoundException, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

async function readOptional(path: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(path, 'utf8')) as unknown;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw new InternalServerErrorException('Não foi possível ler o estado da ingestão.');
  }
}

function currentRevision(item: Record<string, unknown>, id: string): string | null {
  if (typeof item.mimeType !== 'string' || typeof item.modifiedTime !== 'string' ||
      !Number.isFinite(Date.parse(item.modifiedTime)) ||
      (item.mimeType !== 'application/vnd.google-apps.document' && !/^\d+$/.test(String(item.sizeBytes ?? '')))) return null;
  return createHash('sha256').update(JSON.stringify([
    id, item.mimeType, item.modifiedTime, item.sizeBytes == null ? null : String(item.sizeBytes), item.md5Checksum ?? null,
  ])).digest('hex');
}

@Controller('admin/knowledge/ingestion')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.admin)
export class KnowledgeIngestionController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  async status() {
    const dataDir = process.env.KNOWLEDGE_INGEST_DATA_DIR?.trim();
    const contentDir = process.env.KNOWLEDGE_CONTENT_DIR?.trim();
    if (!dataDir || !contentDir) return { configured: false as const };
    const [workerRaw, stateRaw, registryRaw] = await Promise.all([
      readOptional(join(dataDir, 'knowledge-worker-status.json')),
      readOptional(join(dataDir, 'knowledge-ingest-state.json')),
      readOptional(join(contentDir, 'knowledge', 'extraction-registry.json')),
    ]);
    if (!registryRaw || typeof registryRaw !== 'object' || !('records' in registryRaw) || !Array.isArray(registryRaw.records)) {
      throw new InternalServerErrorException('Registro de ingestão ausente ou inválido.');
    }
    if (workerRaw !== null && (typeof workerRaw !== 'object' || Array.isArray(workerRaw))) {
      throw new InternalServerErrorException('Estado do worker inválido.');
    }
    const worker = workerRaw as Record<string, unknown> | null;
    if (stateRaw !== null && (typeof stateRaw !== 'object' || Array.isArray(stateRaw) ||
        !('files' in stateRaw) || !stateRaw.files || typeof stateRaw.files !== 'object' || Array.isArray(stateRaw.files))) {
      throw new InternalServerErrorException('Estado de ingestão inválido.');
    }
    const state = stateRaw ? (stateRaw as { files: Record<string, unknown> }).files : {};
    const records = registryRaw.records.flatMap((record: unknown) => {
      if (!record || typeof record !== 'object' || !('driveFileId' in record) || typeof record.driveFileId !== 'string') return [];
      const item = record as Record<string, unknown>;
      const raw = state[record.driveFileId];
      const last = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
      const current = currentRevision(item, record.driveFileId);
      return [{
        id: record.driveFileId, name: typeof item.fileName === 'string' ? item.fileName : 'Arquivo',
        registryStatus: typeof item.status === 'string' ? item.status : 'unknown',
        lastStatus: typeof last.status === 'string' ? last.status : null,
        stage: typeof last.stage === 'string' ? last.stage : null,
        updatedAt: typeof last.updatedAt === 'string' ? last.updatedAt : null,
        lessonId: typeof last.lessonId === 'string' ? last.lessonId : null,
        changedSinceLastAttempt: current !== null && typeof last.revision === 'string' && current !== last.revision,
        canCompare: last.status === 'completed' && typeof last.lessonId === 'string' &&
          !!last.previous && typeof last.previous === 'object' && 'lessonId' in last.previous && typeof last.previous.lessonId === 'string',
      }];
    });
    records.sort((a, b) => Number(b.lastStatus === 'failed') - Number(a.lastStatus === 'failed') ||
      Number(b.changedSinceLastAttempt) - Number(a.changedSinceLastAttempt));
    return {
      configured: true as const,
      lastCycle: worker ? { status: worker.status, phase: worker.phase, updatedAt: worker.updatedAt } : null,
      total: records.length,
      files: records.slice(0, 100),
    };
  }

  @Get('compare')
  @Header('Cache-Control', 'no-store')
  async compare(@Query('id') id: string) {
    if (typeof id !== 'string' || !/^[a-z0-9_-]{1,200}$/i.test(id)) throw new BadRequestException('Identificador inválido.');
    const dataDir = process.env.KNOWLEDGE_INGEST_DATA_DIR?.trim();
    const contentDir = process.env.KNOWLEDGE_CONTENT_DIR?.trim();
    if (!dataDir || !contentDir) throw new NotFoundException('Ingestão não configurada.');
    const state = await readOptional(join(dataDir, 'knowledge-ingest-state.json'));
    if (!state || typeof state !== 'object' || !('files' in state) || !state.files || typeof state.files !== 'object') {
      throw new NotFoundException('Versões não disponíveis.');
    }
    const file = (state.files as Record<string, unknown>)[id];
    if (!file || typeof file !== 'object' || !('status' in file) || file.status !== 'completed' ||
        !('lessonId' in file) || typeof file.lessonId !== 'string' || !('previous' in file) ||
        !file.previous || typeof file.previous !== 'object' || !('lessonId' in file.previous) ||
        typeof file.previous.lessonId !== 'string') throw new NotFoundException('Versões não disponíveis.');
    const readVersion = async (lessonId: string) => {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*\/drive-[a-f0-9]{32}$/.test(lessonId)) {
        throw new InternalServerErrorException('Identificador de versão inválido.');
      }
      const [course, name] = lessonId.split('/');
      const raw = await readOptional(join(contentDir, 'knowledge', 'lessons', course, `${name}.json`));
      if (!raw || typeof raw !== 'object' || !('id' in raw) || raw.id !== lessonId ||
          !('driveFileId' in raw) || raw.driveFileId !== id ||
          !('summary' in raw) || typeof raw.summary !== 'string' ||
          !('reviewStatus' in raw) || !['draft', 'approved'].includes(String(raw.reviewStatus))) {
        throw new NotFoundException('Versão de origem não encontrada.');
      }
      return { id: lessonId, summary: raw.summary.slice(0, 1200), reviewStatus: raw.reviewStatus };
    };
    const [previous, current] = await Promise.all([readVersion(file.previous.lessonId), readVersion(file.lessonId)]);
    return { previous, current };
  }

  @Get('published')
  @Header('Cache-Control', 'no-store')
  async comparePublished(@Query('id') id: string) {
    if (typeof id !== 'string' || !/^[a-z0-9_-]{1,200}$/i.test(id)) throw new BadRequestException('Identificador inválido.');
    const dataDir = process.env.KNOWLEDGE_INGEST_DATA_DIR?.trim();
    const contentDir = process.env.KNOWLEDGE_CONTENT_DIR?.trim();
    if (!dataDir || !contentDir) throw new NotFoundException('Ingestão não configurada.');
    const state = await readOptional(join(dataDir, 'knowledge-ingest-state.json'));
    if (!state || typeof state !== 'object' || !('files' in state) || !state.files || typeof state.files !== 'object') {
      throw new NotFoundException('Versão processada indisponível.');
    }
    const file = (state.files as Record<string, unknown>)[id];
    if (!file || typeof file !== 'object' || !('status' in file) || file.status !== 'completed' ||
        !('lessonId' in file) || typeof file.lessonId !== 'string' ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*\/drive-[a-f0-9]{32}$/.test(file.lessonId)) {
      throw new NotFoundException('Versão processada indisponível.');
    }
    const [course, name] = file.lessonId.split('/');
    const raw = await readOptional(join(contentDir, 'knowledge', 'lessons', course, `${name}.json`));
    if (!raw || typeof raw !== 'object' || !('id' in raw) || raw.id !== file.lessonId ||
        !('driveFileId' in raw) || raw.driveFileId !== id ||
        !('summary' in raw) || typeof raw.summary !== 'string') {
      throw new NotFoundException('Versão de origem não encontrada.');
    }
    type Published = { slug: string; title: string; version: number; summary: string };
    let published: Published[];
    if (process.env.KNOWLEDGE_STORE === 'db') {
      const contribution = JSON.stringify([{ kind: 'drive', driveFileId: id }]);
      published = await this.prisma.$queryRaw<Published[]>`
        SELECT e.slug, e.title, v.version, v.summary
        FROM knowledge_entries e JOIN knowledge_entry_versions v ON v.entry_id = e.id
        WHERE e.status = 'active' AND v.status = 'active' AND v.version = e.current_version
          AND v.contributions @> ${contribution}::jsonb
        ORDER BY e.slug LIMIT 101
      `;
    } else {
      let filenames: string[];
      try { filenames = await readdir(join(contentDir, 'knowledge', 'entries')); }
      catch { throw new InternalServerErrorException('Não foi possível ler as entradas publicadas.'); }
      published = [];
      for (const filename of filenames.filter((name) => name.endsWith('.json')).sort()) {
        const entry = await readOptional(join(contentDir, 'knowledge', 'entries', filename));
        if (!entry || typeof entry !== 'object' || !('status' in entry)) {
          throw new InternalServerErrorException('Entrada KMS inválida.');
        }
        if (entry.status !== 'active') continue;
        if (!('slug' in entry) || typeof entry.slug !== 'string' || !('title' in entry) || typeof entry.title !== 'string' ||
            !('currentVersion' in entry) || !('versions' in entry) || !Array.isArray(entry.versions)) {
          throw new InternalServerErrorException('Entrada KMS ativa inválida.');
        }
        const version = entry.versions.find((item: unknown) =>
          item && typeof item === 'object' && 'status' in item && item.status === 'active' &&
          'version' in item && item.version === entry.currentVersion);
        if (!version || typeof version.summary !== 'string' || !Array.isArray(version.contributions)) {
          throw new InternalServerErrorException('Versão KMS ativa inválida.');
        }
        if (!version.contributions.some((item: unknown) => item && typeof item === 'object' &&
          'kind' in item && item.kind === 'drive' && 'driveFileId' in item && item.driveFileId === id)) continue;
        published.push({ slug: entry.slug, title: entry.title, version: version.version, summary: version.summary });
        if (published.length === 101) break;
      }
    }
    return {
      current: { id: file.lessonId, summary: raw.summary.slice(0, 1200) },
      published: published.slice(0, 100).map((entry) => ({ ...entry, summary: entry.summary.slice(0, 1200) })),
      truncated: published.length > 100,
    };
  }
}
