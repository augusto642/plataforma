import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { generateKeyPairSync } from 'node:crypto';
import { IntegrationSecretsService } from './integration-secrets.service';

describe('credenciais de integrações', () => {
  const originalKey = process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY;
  const originalYoutube = process.env.YOUTUBE_API_KEY;
  const execute = jest.fn();
  const audit = jest.fn();
  const query = jest.fn();
  const prisma = {
    $queryRaw: query,
    $transaction: (fn: (tx: unknown) => unknown) => fn({ $executeRaw: execute, adminAuditEvent: { create: audit } }),
  } as unknown as PrismaService;
  const service = new IntegrationSecretsService(prisma);

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY = 'ab'.repeat(32);
    delete process.env.YOUTUBE_API_KEY;
  });
  afterAll(() => {
    if (originalKey === undefined) delete process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY;
    else process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY = originalKey;
    if (originalYoutube === undefined) delete process.env.YOUTUBE_API_KEY;
    else process.env.YOUTUBE_API_KEY = originalYoutube;
  });

  it('cifra antes de persistir, recupera sem devolver na listagem e audita sem segredo', async () => {
    await service.save('YOUTUBE_API_KEY', 'private-test-value', '00000000-0000-0000-0000-000000000001');
    const stored = execute.mock.calls[0][2] as string;
    expect(stored).not.toContain('private-test-value');
    expect(JSON.stringify(audit.mock.calls)).not.toContain('private-test-value');
    query.mockResolvedValueOnce([{ ciphertext: stored }]).mockResolvedValueOnce([{ name: 'YOUTUBE_API_KEY' }]);
    await expect(service.get('YOUTUBE_API_KEY')).resolves.toBe('private-test-value');
    expect(JSON.stringify(await service.list())).not.toContain('private-test-value');
  });

  it('recusa chave mestra inválida, integrações desconhecidas e ciphertext adulterado', async () => {
    await expect(service.save('UNKNOWN', 'value', 'admin')).rejects.toBeInstanceOf(BadRequestException);
    process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY = 'weak';
    await expect(service.list()).rejects.toBeInstanceOf(ServiceUnavailableException);
    process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY = 'ab'.repeat(32);
    query.mockResolvedValue([{ ciphertext: 'v1:YQ==:YQ==:YQ==' }]);
    await expect(service.get('YOUTUBE_API_KEY')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('mantém a configuração por ambiente quando o cofre não está habilitado', async () => {
    delete process.env.KNOWLEDGE_INTEGRATIONS_MASTER_KEY;
    process.env.YOUTUBE_API_KEY = 'environment-value';
    await expect(service.get('YOUTUBE_API_KEY')).resolves.toBe('environment-value');
    expect(query).not.toHaveBeenCalled();
  });

  it('valida o JSON de conta de serviço sem expor o conteúdo inválido', async () => {
    await expect(service.save('GOOGLE_DRIVE_CREDENTIALS', '{"private":"segredo"}', 'admin'))
      .rejects.toThrow('Informe o JSON válido de uma conta de serviço Google.');
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const credential = JSON.stringify({
      type: 'service_account', client_email: 'account@example.org',
      private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
      token_uri: 'https://oauth2.googleapis.com/token',
    });
    await service.save('GOOGLE_DRIVE_CREDENTIALS', credential, 'admin');
    expect(JSON.stringify(execute.mock.calls)).not.toContain('PRIVATE KEY');
  });

  it('audita a remoção e não informa sucesso quando a credencial não existe', async () => {
    execute.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
    await expect(service.remove('GITHUB_TOKEN', 'admin')).resolves.toBe(true);
    await expect(service.remove('GITHUB_TOKEN', 'admin')).resolves.toBe(false);
    expect(audit).toHaveBeenCalledTimes(1);
    expect(audit.mock.calls[0][0].data.action).toBe('knowledge.integration.secret.removed');
  });
});
