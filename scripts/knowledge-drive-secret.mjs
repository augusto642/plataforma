import { createDecipheriv } from 'node:crypto';
import { createRequire } from 'node:module';

export function decryptDriveSecret(envelope, masterKey) {
  if (!/^[a-f0-9]{64}$/i.test(masterKey ?? '')) {
    throw new Error('KNOWLEDGE_INTEGRATIONS_MASTER_KEY inválida');
  }
  try {
    const [version, iv, tag, encrypted] = envelope.split(':');
    if (version !== 'v1' || !iv || !tag || !encrypted) throw new Error('invalid');
    const cipher = createDecipheriv('aes-256-gcm', Buffer.from(masterKey, 'hex'), Buffer.from(iv, 'base64'));
    cipher.setAAD(Buffer.from('GOOGLE_DRIVE_CREDENTIALS'));
    cipher.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([cipher.update(Buffer.from(encrypted, 'base64')), cipher.final()]).toString('utf8');
  } catch {
    throw new Error('Não foi possível acessar a credencial Drive do painel.');
  }
}

export async function getDriveCredentials() {
  const masterKey = process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY;
  if (!masterKey) return process.env.GOOGLE_DRIVE_CREDENTIALS;
  if (!/^[a-f0-9]{64}$/i.test(masterKey)) throw new Error('KNOWLEDGE_INTEGRATIONS_MASTER_KEY inválida');
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL ausente para consultar a credencial Drive do painel.');
  const require = createRequire(new URL('../apps/api/package.json', import.meta.url));
  const { Client } = require('pg');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    const result = await client.query('SELECT ciphertext FROM knowledge_integration_secrets WHERE name = $1', ['GOOGLE_DRIVE_CREDENTIALS']);
    if (!result.rows.length) return process.env.GOOGLE_DRIVE_CREDENTIALS;
    return decryptDriveSecret(result.rows[0].ciphertext, masterKey);
  } catch {
    throw new Error('Não foi possível consultar a credencial Drive do painel.');
  } finally {
    await client.end();
  }
}
