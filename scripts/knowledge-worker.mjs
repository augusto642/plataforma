#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { atomicWrite } from './drive-rescan.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

export async function execute(script, args) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [join(root, 'scripts', script), ...args], { stdio: 'ignore', windowsHide: true });
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0 && !signal) resolvePromise();
      else reject(new Error('processo de ingestão falhou'));
    });
  });
}

export async function runCycle({ contentDir, dataDir, permissions, limit, run = execute, now = () => new Date() }) {
  const statusPath = join(dataDir, 'knowledge-worker-status.json');
  const startedAt = now().toISOString();
  const status = (phase, state) => atomicWrite(statusPath, `${JSON.stringify({ version: 1, startedAt, updatedAt: now().toISOString(), phase, status: state }, null, 2)}\n`);
  status('scan', 'running');
  try {
    await run('drive-rescan.mjs', [
      '--scope', 'python', '--registry', join(contentDir, 'knowledge', 'extraction-registry.json'),
      '--state', join(dataDir, 'drive-scan-state.json'),
    ]);
  } catch {
    status('scan', 'failed');
    return false;
  }
  status('ingest', 'running');
  try {
    await run('knowledge-ingest.mjs', [
      '--permissions', permissions, '--content', contentDir,
      '--state', join(dataDir, 'knowledge-ingest-state.json'), '--limit', String(limit),
    ]);
  } catch {
    status('ingest', 'failed');
    return false;
  }
  status('complete', 'completed');
  return true;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log('Uso: node scripts/knowledge-worker.mjs --permissions <arquivo> [--content <dir>] [--data <dir>] [--interval-minutes 60] [--limit 5] [--once]');
    return;
  }
  const get = (flag, fallback) => {
    const index = args.indexOf(flag);
    if (index < 0) return fallback;
    if (!args[index + 1] || args[index + 1].startsWith('--')) throw new Error(`valor ausente para ${flag}`);
    return args[index + 1];
  };
  const permissionsValue = get('--permissions');
  if (!permissionsValue) throw new Error('informe o manifesto privado --permissions');
  const permissions = resolve(permissionsValue);
  if (!existsSync(permissions)) throw new Error('manifesto de permissões não encontrado');
  const contentDir = resolve(get('--content', join(root, 'content')));
  const dataDir = resolve(get('--data', join(root, 'data')));
  const intervalMinutes = Number(get('--interval-minutes', '60'));
  const limit = Number(get('--limit', '5'));
  if (!Number.isInteger(intervalMinutes) || intervalMinutes < 5 || intervalMinutes > 1440) throw new Error('intervalo deve ser entre 5 e 1440 minutos');
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new Error('limite deve ser entre 1 e 50');
  mkdirSync(dataDir, { recursive: true });
  const lockPath = join(dataDir, 'knowledge-worker.lock');
  const lock = openSync(lockPath, 'wx', 0o600);
  let stopping = false;
  const abort = new AbortController();
  const stop = () => { stopping = true; abort.abort(); };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  try {
    writeFileSync(lock, `${process.pid}\n`);
    do {
      const succeeded = await runCycle({ contentDir, dataDir, permissions, limit });
      if (args.includes('--once')) {
        if (!succeeded) process.exitCode = 1;
        break;
      }
      if (!stopping) {
        try { await delay(intervalMinutes * 60_000, undefined, { signal: abort.signal }); }
        catch (error) { if (!stopping) throw error; }
      }
    } while (!stopping);
  } finally {
    process.removeListener('SIGINT', stop);
    process.removeListener('SIGTERM', stop);
    closeSync(lock);
    rmSync(lockPath);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main().catch((error) => { console.error(`knowledge-worker: ${error.message}`); process.exitCode = 1; });
}
