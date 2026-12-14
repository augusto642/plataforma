import { test } from 'node:test';
import assert from 'node:assert/strict';

test('instala TypeScript quando ausente e preserva runtimes já instalados', async () => {
  const originalFetch = globalThis.fetch;
  const installs = [];
  globalThis.fetch = async (_url, options) => {
    if (!options) return {
      ok: true,
      json: async () => [
        { language: 'node', language_version: '20.11.1', installed: true },
        { language: 'python', language_version: '3.12.0', installed: true },
        { language: 'java', language_version: '15.0.2', installed: true },
        { language: 'typescript', language_version: '5.0.3', installed: false },
      ],
    };
    installs.push(JSON.parse(options.body));
    return { ok: true };
  };
  try {
    await import('../../infra/piston/install-runtimes.mjs');
    assert.deepEqual(installs, [{ language: 'typescript', version: '5.0.3' }]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
