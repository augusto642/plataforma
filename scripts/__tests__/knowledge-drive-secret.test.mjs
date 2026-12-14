import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCipheriv, randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { decryptDriveSecret, getDriveCredentials } from '../knowledge-drive-secret.mjs';

test('descriptografa o formato do cofre com vínculo ao nome da credencial', () => {
  const key = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from('GOOGLE_DRIVE_CREDENTIALS'));
  const encrypted = Buffer.concat([cipher.update('{"example":true}'), cipher.final()]);
  const envelope = ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), encrypted.toString('base64')].join(':');
  assert.equal(decryptDriveSecret(envelope, key.toString('hex')), '{"example":true}');
  assert.throws(() => decryptDriveSecret(envelope, randomBytes(32).toString('hex')), /Não foi possível/);
});

test('preserva credencial de ambiente sem cofre configurado', async () => {
  const previousKey = process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY;
  const previousCredential = process.env.GOOGLE_DRIVE_CREDENTIALS;
  try {
    delete process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY;
    process.env.GOOGLE_DRIVE_CREDENTIALS = 'local-test';
    assert.equal(await getDriveCredentials(), 'local-test');
  } finally {
    if (previousKey === undefined) delete process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY;
    else process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY = previousKey;
    if (previousCredential === undefined) delete process.env.GOOGLE_DRIVE_CREDENTIALS;
    else process.env.GOOGLE_DRIVE_CREDENTIALS = previousCredential;
  }
});

test('consulta o cofre pelo banco para os scripts Drive', { skip: process.env.KNOWLEDGE_SECRET_DB_INTEGRATION !== '1' }, async () => {
  const url = new URL(process.env.DATABASE_URL);
  if (!['localhost', '127.0.0.1'].includes(url.hostname) || !/local|test/.test(url.pathname)) {
    throw new Error('Teste exige banco local descartável.');
  }
  const require = createRequire(new URL('../../apps/api/package.json', import.meta.url));
  const { Client } = require('pg');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  const key = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from('GOOGLE_DRIVE_CREDENTIALS'));
  const encrypted = Buffer.concat([cipher.update('{"fixture":true}'), cipher.final()]);
  const envelope = ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), encrypted.toString('base64')].join(':');
  const previous = process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY;
  let created = false;
  try {
    await client.connect();
    await client.query('CREATE TABLE knowledge_integration_secrets (name text PRIMARY KEY, ciphertext text NOT NULL)');
    created = true;
    await client.query('INSERT INTO knowledge_integration_secrets VALUES ($1, $2)', ['GOOGLE_DRIVE_CREDENTIALS', envelope]);
    process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY = key.toString('hex');
    assert.equal(await getDriveCredentials(), '{"fixture":true}');
  } finally {
    if (previous === undefined) delete process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY;
    else process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY = previous;
    if (created) await client.query('DROP TABLE knowledge_integration_secrets');
    await client.end();
  }
});
