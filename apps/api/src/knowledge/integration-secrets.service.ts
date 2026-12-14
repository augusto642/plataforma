import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createCipheriv, createDecipheriv, createPrivateKey, randomBytes, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';

export const INTEGRATION_SECRET_NAMES = ['YOUTUBE_API_KEY', 'GITHUB_TOKEN', 'ADZUNA_APP_ID', 'ADZUNA_APP_KEY', 'TAVILY_API_KEY', 'GOOGLE_DRIVE_CREDENTIALS'] as const;
export type IntegrationSecretName = typeof INTEGRATION_SECRET_NAMES[number];

@Injectable()
export class IntegrationSecretsService {
  constructor(private readonly prisma: PrismaService) {}

  private key(): Buffer {
    const raw = process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY ?? '';
    if (!/^[a-f0-9]{64}$/i.test(raw)) {
      throw new ServiceUnavailableException('Configure KNOWLEDGE_INTEGRATIONS_MASTER_KEY com 64 caracteres hexadecimais no servidor.');
    }
    return Buffer.from(raw, 'hex');
  }

  private ensureName(name: string): asserts name is IntegrationSecretName {
    if (!(INTEGRATION_SECRET_NAMES as readonly string[]).includes(name)) {
      throw new BadRequestException('Integração desconhecida.');
    }
  }

  async list() {
    this.key();
    const rows = await this.prisma.$queryRaw<Array<{ name: string }>>`
      SELECT "name" FROM "knowledge_integration_secrets"
    `;
    const configured = new Set(rows.map((row) => row.name));
    return INTEGRATION_SECRET_NAMES.map((name) => ({
      name, configured: configured.has(name), environmentConfigured: Boolean(process.env[name]?.trim()),
    }));
  }

  async get(name: IntegrationSecretName): Promise<string | undefined> {
    if (!process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY) return process.env[name]?.trim() || undefined;
    const key = this.key();
    const rows = await this.prisma.$queryRaw<Array<{ ciphertext: string }>>`
      SELECT "ciphertext" FROM "knowledge_integration_secrets" WHERE "name" = ${name}
    `;
    if (!rows.length) return process.env[name]?.trim() || undefined;
    try {
      const [version, iv, tag, encrypted] = rows[0].ciphertext.split(':');
      if (version !== 'v1' || !iv || !tag || !encrypted) throw new Error('invalid envelope');
      const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
      decipher.setAAD(Buffer.from(name));
      decipher.setAuthTag(Buffer.from(tag, 'base64'));
      return Buffer.concat([decipher.update(Buffer.from(encrypted, 'base64')), decipher.final()]).toString('utf8');
    } catch {
      throw new ServiceUnavailableException('Não foi possível acessar a credencial da integração.');
    }
  }

  async save(name: string, value: string, adminId: string): Promise<void> {
    this.ensureName(name);
    if (typeof value !== 'string' || !value.trim() || value.length > 16384 || (name !== 'GOOGLE_DRIVE_CREDENTIALS' && /[\r\n]/.test(value))) {
      throw new BadRequestException('Informe uma credencial válida.');
    }
    if (name === 'GOOGLE_DRIVE_CREDENTIALS') {
      try {
        const account: unknown = JSON.parse(value);
        if (!account || typeof account !== 'object' || Array.isArray(account)) throw new Error('invalid');
        const data = account as Record<string, unknown>;
        if (data.type !== 'service_account' || typeof data.client_email !== 'string' || !data.client_email.trim() ||
          typeof data.private_key !== 'string' || data.token_uri !== 'https://oauth2.googleapis.com/token') throw new Error('invalid');
        createPrivateKey(data.private_key);
      } catch {
        throw new BadRequestException('Informe o JSON válido de uma conta de serviço Google.');
      }
    }
    const key = this.key();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(Buffer.from(name));
    const ciphertext = Buffer.concat([cipher.update(value.trim(), 'utf8'), cipher.final()]);
    const envelope = ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), ciphertext.toString('base64')].join(':');
    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO "knowledge_integration_secrets" ("name", "ciphertext", "updated_at")
        VALUES (${name}, ${envelope}, CURRENT_TIMESTAMP)
        ON CONFLICT ("name") DO UPDATE SET "ciphertext" = EXCLUDED."ciphertext", "updated_at" = CURRENT_TIMESTAMP
      `;
      await tx.adminAuditEvent.create({
        data: { adminId, action: 'knowledge.integration.secret.updated', targetType: 'integration-secret', targetId: randomUUID(), changedFields: [name] },
      });
    });
  }

  async remove(name: string, adminId: string): Promise<boolean> {
    this.ensureName(name);
    this.key();
    return this.prisma.$transaction(async (tx) => {
      const count = await tx.$executeRaw`DELETE FROM "knowledge_integration_secrets" WHERE "name" = ${name}`;
      if (count === 0) return false;
      await tx.adminAuditEvent.create({
        data: { adminId, action: 'knowledge.integration.secret.removed', targetType: 'integration-secret', targetId: randomUUID(), changedFields: [name] },
      });
      return true;
    });
  }
}
