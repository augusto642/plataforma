#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { closeSync, existsSync, linkSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { atomicWrite } from './drive-rescan.mjs';
import { createDriveClient, parseServiceAccountCredentials } from './drive-client.mjs';
import { getDriveCredentials } from './knowledge-drive-secret.mjs';
import { summarizeWithPipeline, transcribeWithFasterWhisper } from './knowledge-extract.mjs';
import { DIFFICULTIES, topicUniverse } from './validate-knowledge.mjs';

const exec = promisify(execFile);
const MAX_TEXT_BYTES = 128 * 1024;
const LIMITS = {
  'text/plain': 2 * 1024 * 1024,
  'text/markdown': 2 * 1024 * 1024,
  'application/vnd.google-apps.document': 2 * 1024 * 1024,
  'application/pdf': 20 * 1024 * 1024,
  'video/mp4': 200 * 1024 * 1024,
  'video/webm': 200 * 1024 * 1024,
};

export class IngestionFailure extends Error {
  constructor(stage, cause) {
    super(`falha na etapa ${stage}`, { cause });
    this.stage = stage;
  }
}

function revision(file) {
  if (!file || typeof file.id !== 'string' || typeof file.mimeType !== 'string' ||
      typeof file.modifiedTime !== 'string' || !Number.isFinite(Date.parse(file.modifiedTime)) ||
      (file.mimeType !== 'application/vnd.google-apps.document' && !/^\d+$/.test(String(file.size ?? '')))) throw new Error('metadados incompletos');
  return createHash('sha256').update(JSON.stringify([
    file.id, file.mimeType, file.modifiedTime, file.size == null ? null : String(file.size), file.md5Checksum ?? null,
  ])).digest('hex');
}

function checkedSummary(summary, topics) {
  if (!summary || typeof summary.summary !== 'string' || !summary.summary.trim() || summary.summary.length > 1200 ||
      !Array.isArray(summary.topics) || summary.topics.length < 1 || summary.topics.length > 8 ||
      !Array.isArray(summary.prerequisites) || !Array.isArray(summary.keyExamples) || summary.keyExamples.length > 2 ||
      !DIFFICULTIES.has(summary.difficulty) ||
      [...summary.topics, ...summary.prerequisites].some((tag) => typeof tag !== 'string' || !topics.has(tag)) ||
      summary.keyExamples.some((example) => typeof example !== 'string')) {
    throw new Error('resumo inválido');
  }
}

export async function readSourceText(path, mimeType) {
  if (mimeType === 'text/plain' || mimeType === 'text/markdown' || mimeType === 'application/vnd.google-apps.document') {
    return new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path));
  }
  if (mimeType === 'application/pdf') {
    const result = await exec('pdftotext', ['-enc', 'UTF-8', path, '-'], { timeout: 60_000, maxBuffer: MAX_TEXT_BYTES + 1 });
    return result.stdout;
  }
  if (mimeType === 'video/mp4' || mimeType === 'video/webm') {
    const probe = await exec('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', path],
      { timeout: 30_000, maxBuffer: 4096 });
    const duration = Number(probe.stdout.trim());
    if (!Number.isFinite(duration) || duration <= 0 || duration > 1200) throw new Error('duração de vídeo fora do limite');
    return (await transcribeWithFasterWhisper(path, { pythonBin: process.env.ASR_PYTHON, model: process.env.ASR_MODEL || 'small' })).text;
  }
  throw new Error('tipo não suportado');
}

export async function ingestFile({ entry, approval, contentDir, drive, readText = readSourceText, summarize = summarizeWithPipeline }) {
  let stage = 'autorizacao';
  try {
  if (!entry || !/^[a-zA-Z0-9_-]+$/.test(entry.driveFileId ?? '') ||
      approval?.driveFileId !== entry.driveFileId ||
      approval.processingAuthorized !== true || approval.externalProcessingAuthorized !== true ||
      typeof approval.license !== 'string' || !approval.license.trim() ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(approval.courseSlug ?? '')) {
    throw new Error('autorização de fonte inválida');
  }
  const map = JSON.parse(readFileSync(join(contentDir, 'knowledge', 'course-map.json'), 'utf8'));
  const course = map.mappings.find((item) => item.courseSlug === approval.courseSlug);
  if (!course || course.courseSlug === 'python-outros') throw new Error('curso não mapeado');
  const scanned = { id: entry.driveFileId, mimeType: entry.mimeType, modifiedTime: entry.modifiedTime, size: entry.sizeBytes, md5Checksum: entry.md5Checksum };
  const expectedRevision = revision(scanned);
  stage = 'metadados';
  const before = await drive.getFileMetadata(entry.driveFileId);
  if (before.trashed || revision(before) !== expectedRevision) throw new Error('fonte mudou desde a varredura');
  const limit = LIMITS[before.mimeType];
  if (!limit || Number(before.size) > limit) throw new Error('tipo ou tamanho não permitido');
  const lessonName = `drive-${expectedRevision.slice(0, 32)}`;
  const lessonId = `${course.courseSlug}/${lessonName}`;
  const dir = join(contentDir, 'knowledge', 'lessons', course.courseSlug);
  const dest = join(dir, `${lessonName}.json`);
  if (existsSync(dest)) {
    const existing = JSON.parse(readFileSync(dest, 'utf8'));
    if (existing.id !== lessonId || existing.source?.fileRevision !== expectedRevision) throw new Error('conflito de rascunho');
    return { lessonId, revision: expectedRevision, existing: true };
  }
  const work = mkdtempSync(join(tmpdir(), 'knowledge-ingest-'));
  try {
    const path = join(work, 'source');
    stage = 'download';
    if (before.mimeType === 'application/vnd.google-apps.document') {
      await drive.exportDocumentText(entry.driveFileId, path, { maxBytes: limit });
    } else {
      await drive.downloadFile(entry.driveFileId, path, before.size, { maxBytes: limit });
    }
    stage = 'extracao';
    const text = await readText(path, before.mimeType);
    if (typeof text !== 'string' || !text.trim() || Buffer.byteLength(text, 'utf8') > MAX_TEXT_BYTES) {
      throw new Error('texto extraído vazio ou acima do limite');
    }
    stage = 'metadados';
    const after = await drive.getFileMetadata(entry.driveFileId);
    if (after.trashed || revision(after) !== expectedRevision) throw new Error('fonte mudou durante a leitura');
    const name = typeof before.name === 'string' ? before.name.slice(0, 200) : 'Arquivo Drive';
    const topics = topicUniverse(contentDir);
    stage = 'resumo';
    const result = await summarize(text, { fileName: name, courseName: course.courseName, allowedTopics: [...topics] });
    stage = 'validacao';
    checkedSummary(result, topics);
    const lesson = {
      id: lessonId, driveFileId: entry.driveFileId, courseSlug: course.courseSlug, courseName: course.courseName,
      lessonTitle: name, summary: result.summary, topics: result.topics, prerequisites: result.prerequisites,
      keyExamples: result.keyExamples, difficulty: result.difficulty,
      source: { type: 'drive-course', courseName: course.courseName, lessonTitle: name,
        driveFileId: entry.driveFileId, drivePath: entry.drivePath || name, license: approval.license.trim(),
        fileRevision: expectedRevision, mimeType: before.mimeType },
      extractedAt: new Date().toISOString(), extractorVersion: 'knowledge-ingest@1', reviewStatus: 'draft',
    };
    stage = 'gravacao';
    mkdirSync(dir, { recursive: true });
    const temp = join(dir, `.${lessonName}.${randomUUID()}.tmp`);
    writeFileSync(temp, `${JSON.stringify(lesson, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    try { linkSync(temp, dest); } finally { unlinkSync(temp); }
    return { lessonId, revision: expectedRevision, existing: false };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  } catch (error) {
    throw new IngestionFailure(stage, error);
  }
}

export async function ingestBatch({ registry, approvals, state, statePath, contentDir, drive, limit, readText, summarize }) {
  let attempted = 0, failed = 0;
  const records = [...(registry.records || [])].sort((a, b) =>
    Number(state.files[a.driveFileId]?.status === 'failed') - Number(state.files[b.driveFileId]?.status === 'failed'));
  for (const entry of records) {
    const approval = approvals.get(entry.driveFileId);
    if (!approval || !['pending', 'changed'].includes(entry.status)) continue;
    const key = entry.driveFileId;
    let currentRevision;
    try { currentRevision = revision({ id: key, mimeType: entry.mimeType, modifiedTime: entry.modifiedTime, size: entry.sizeBytes, md5Checksum: entry.md5Checksum }); }
    catch { currentRevision = null; }
    const validSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(approval.courseSlug ?? '');
    const lessonId = validSlug && currentRevision ? `${approval.courseSlug}/drive-${currentRevision.slice(0, 32)}` : null;
    if (currentRevision && validSlug && approval.processingAuthorized === true && approval.externalProcessingAuthorized === true &&
        typeof approval.license === 'string' && approval.license.trim() &&
        state.files[key]?.status === 'completed' && state.files[key]?.revision === currentRevision &&
        state.files[key]?.lessonId === lessonId &&
        existsSync(join(contentDir, 'knowledge', 'lessons', approval.courseSlug, `drive-${currentRevision.slice(0, 32)}.json`))) continue;
    if (attempted >= limit) break;
    attempted++;
    const last = state.files[key];
    const previous = last?.status === 'completed' && last.revision !== currentRevision && last.lessonId
      ? { revision: last.revision, lessonId: last.lessonId }
      : last?.previous ?? null;
    try {
      const result = await ingestFile({ entry, approval, contentDir, drive, readText, summarize });
      state.files[key] = { status: 'completed', revision: result.revision, lessonId: result.lessonId, updatedAt: new Date().toISOString(), ...(previous ? { previous } : {}) };
    } catch (error) {
      failed++;
      state.files[key] = { status: 'failed', revision: currentRevision,
        stage: error instanceof IngestionFailure ? error.stage : 'inesperada', updatedAt: new Date().toISOString(), ...(previous ? { previous } : {}) };
    }
    atomicWrite(statePath, `${JSON.stringify(state, null, 2)}\n`);
  }
  return { attempted, failed };
}

async function main() {
  const args = process.argv.slice(2);
  const get = (flag) => {
    const index = args.indexOf(flag);
    return index < 0 ? undefined : args[index + 1];
  };
  if (args.includes('--help')) {
    console.log('Uso: node scripts/knowledge-ingest.mjs --permissions <json> [--content <dir>] [--state <json>] [--limit N]');
    return;
  }
  if (!get('--permissions')) throw new Error('informe --permissions com autorizações por arquivo');
  const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
  const contentDir = resolve(get('--content') || join(root, 'content'));
  const statePath = resolve(get('--state') || join(root, 'data', 'knowledge-ingest-state.json'));
  const limit = Number(get('--limit') ?? 5);
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new Error('--limit deve ser inteiro entre 1 e 50');
  const permissions = JSON.parse(readFileSync(resolve(get('--permissions')), 'utf8'));
  if (!Array.isArray(permissions.sources)) throw new Error('permissões devem conter sources');
  const approvals = new Map();
  for (const approval of permissions.sources) {
    if (!approval?.driveFileId || approvals.has(approval.driveFileId)) throw new Error('id ausente ou duplicado nas permissões');
    approvals.set(approval.driveFileId, approval);
  }
  mkdirSync(dirname(statePath), { recursive: true });
  const lockPath = `${statePath}.lock`;
  const lock = openSync(lockPath, 'wx', 0o600);
  try {
    const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : { version: 1, files: {} };
    if (state.version !== 1 || !state.files || typeof state.files !== 'object' || Array.isArray(state.files)) throw new Error('estado inválido');
    state.files = Object.assign(Object.create(null), state.files);
    const registry = JSON.parse(readFileSync(join(contentDir, 'knowledge', 'extraction-registry.json'), 'utf8'));
    const credentials = await getDriveCredentials();
    if (!credentials) throw new Error('credencial Drive ausente');
    const drive = createDriveClient(parseServiceAccountCredentials(credentials));
    const { attempted, failed } = await ingestBatch({ registry, approvals, state, statePath, contentDir, drive, limit });
    console.log(`knowledge-ingest: processados=${attempted - failed} falhas=${failed}`);
    if (failed) process.exitCode = 1;
  } finally {
    closeSync(lock);
    rmSync(lockPath);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main().catch((error) => { console.error(`knowledge-ingest: ${error.message}`); process.exitCode = 1; });
}
