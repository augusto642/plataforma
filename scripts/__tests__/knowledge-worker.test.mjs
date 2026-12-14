import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runCycle } from '../knowledge-worker.mjs';

test('varre antes de processar com o manifesto e grava status sem conteúdo', async () => {
  const root = mkdtempSync(join(tmpdir(), 'knowledge-worker-'));
  try {
    const calls = [];
    const ok = await runCycle({
      contentDir: join(root, 'content'), dataDir: root, permissions: join(root, 'private.json'), limit: 3,
      run: async (script, args) => { calls.push({ script, args }); },
    });
    assert.equal(ok, true);
    assert.deepEqual(calls.map((item) => item.script), ['drive-rescan.mjs', 'knowledge-ingest.mjs']);
    assert.ok(calls[1].args.includes(join(root, 'private.json')));
    const status = JSON.parse(readFileSync(join(root, 'knowledge-worker-status.json'), 'utf8'));
    assert.equal(status.status, 'completed');
    assert.equal(status.phase, 'complete');
    assert.doesNotMatch(JSON.stringify(status), /private\.json/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('não processa após falha na varredura e não grava erro bruto', async () => {
  const root = mkdtempSync(join(tmpdir(), 'knowledge-worker-'));
  try {
    let calls = 0;
    const ok = await runCycle({
      contentDir: root, dataDir: root, permissions: 'private.json', limit: 3,
      run: async () => { calls++; throw new Error('dados privados'); },
    });
    assert.equal(ok, false);
    assert.equal(calls, 1);
    const status = readFileSync(join(root, 'knowledge-worker-status.json'), 'utf8');
    assert.equal(JSON.parse(status).phase, 'scan');
    assert.equal(JSON.parse(status).status, 'failed');
    assert.doesNotMatch(status, /dados privados/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
