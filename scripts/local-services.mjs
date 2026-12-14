import { randomBytes, createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const envPath = resolve(root, '.env.local');
const command = process.argv[2] ?? 'up';
if (!['prepare', 'up', 'down', 'status'].includes(command)) {
  throw new Error('Uso: node scripts/local-services.mjs [prepare|up|down|status]');
}
const secret = () => randomBytes(32).toString('hex');
let env;
if (existsSync(envPath)) {
  env = Object.fromEntries(readFileSync(envPath, 'utf8').split(/\r?\n/).filter((line) => /^[A-Z_]+=/.test(line)).map((line) => {
    const index = line.indexOf('=');
    return [line.slice(0, index), line.slice(index + 1)];
  }));
  if (env.NEXUS_LOCAL_SETUP !== '1') throw new Error('.env.local existente não pertence a este setup; nada foi alterado.');
} else {
  if (command !== 'up' && command !== 'prepare') throw new Error('Execute prepare ou up primeiro.');
  const suffix = createHash('sha256').update(root).digest('hex').slice(0, 8);
  const databasePassword = secret();
  env = {
    NEXUS_LOCAL_SETUP: '1',
    COMPOSE_PROJECT_NAME: `nexus-local-${suffix}`,
    POSTGRES_USER: 'nexus', POSTGRES_PASSWORD: databasePassword, POSTGRES_DB: 'nexus_local',
    POSTGRES_PORT: '5432', API_PORT: '3000', WEB_PORT: '3001', PORT: '3000',
    DATABASE_URL: `postgresql://nexus:${databasePassword}@localhost:5432/nexus_local`,
    REDIS_PASSWORD: secret(),
    JWT_ACCESS_SECRET: secret(), JWT_REFRESH_SECRET: secret(), CERTIFICATE_HMAC_SECRET: secret(),
    BILLING_WEBHOOK_SECRET: secret(), GITEA_WEBHOOK_SECRET: secret(), PISTON_AUTH_TOKEN: secret(),
    GITEA_ADMIN_USER: 'nexus-admin', GITEA_ADMIN_PASSWORD: secret(),
    GITEA_ADMIN_EMAIL: 'admin@nexus.local',
    GITEA_ORG: 'nexus', GITEA_URL: 'http://localhost:3030',
    GITEA_HTTP_PORT: '3030', GITEA_SSH_PORT: '2222', GITEA_ENABLED: 'true',
    GITEA_TOKEN: '',
    LOCAL_ADMIN_EMAIL: 'admin@nexus.local', LOCAL_ADMIN_PASSWORD: secret(),
    LOCAL_STUDENT_EMAIL: 'aluno@nexus.local', LOCAL_STUDENT_PASSWORD: secret(),
    NEXT_PUBLIC_API_URL: 'http://localhost:3000', WEB_PUBLIC_URL: 'http://localhost:3001',
    CORS_ORIGIN: 'http://localhost:3001',
    PISTON_ENABLED: 'true', PISTON_URL: 'http://localhost:2000', PISTON_TIMEOUT_MS: '5000',
    BILLING_MODE: 'test', BILLING_PROVIDER: 'simulated', ALPHA_FREE_MODE: 'true',
    NEXT_PUBLIC_ALPHA_FREE_MODE: 'true', MAILER_PROVIDER: 'log', AI_TUTOR_ENABLED: 'false',
  };
}
env.PISTON_TIMEOUT_MS ??= '5000';
function save() {
  writeFileSync(envPath, `${Object.entries(env).map(([key, value]) => `${key}=${value}`).join('\n')}\n`, { mode: 0o600 });
}
save();
const composeArgs = ['compose', '--env-file', envPath, '-f', 'docker-compose.piston-worker.yml', '-f', 'docker-compose.local.yml'];
function docker(args, { capture = false } = {}) {
  const result = spawnSync('docker', args, { cwd: root, encoding: 'utf8', stdio: capture ? 'pipe' : 'inherit', maxBuffer: 8 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error(`Docker falhou (${args[0]}); confira o serviço. ${result.error?.code ?? ''}`);
  return result.stdout?.trim() ?? '';
}
async function gitea(path, options = {}) {
  const response = await fetch(`${env.GITEA_URL}/api/v1${path}`, {
    ...options,
    headers: {
      Authorization: env.GITEA_TOKEN ? `token ${env.GITEA_TOKEN}` : `Basic ${Buffer.from(`${env.GITEA_ADMIN_USER}:${env.GITEA_ADMIN_PASSWORD}`).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Gitea ${path}: HTTP ${response.status}`);
  return response.status === 204 ? undefined : response.json();
}
if (command === 'prepare') {
  docker([...composeArgs, 'config', '-q']);
  console.log('Configuração local preparada em .env.local (ignorada pelo Git). Nenhum segredo foi impresso.');
} else if (command === 'up') {
  docker([...composeArgs, 'up', '-d', '--build', '--wait', '--wait-timeout', '300', 'postgres', 'redis', 'gitea', 'piston-gateway']);
  const container = docker([...composeArgs, 'ps', '-q', 'gitea'], { capture: true });
  if (!env.GITEA_TOKEN) {
    const users = docker(['exec', '-u', 'git', container, 'gitea', 'admin', 'user', 'list'], { capture: true });
    if (!users.split(/\r?\n/).some((line) => line.trim().split(/\s+/)[1] === env.GITEA_ADMIN_USER)) {
      docker(['exec', '-u', 'git', '-e', `BOOTSTRAP_PASSWORD=${env.GITEA_ADMIN_PASSWORD}`, container, 'sh', '-c',
        'gitea admin user create --username nexus-admin --email admin@nexus.local --password "$BOOTSTRAP_PASSWORD" --admin --must-change-password=false'], { capture: true });
    }
    const tokenPath = `/users/${encodeURIComponent(env.GITEA_ADMIN_USER)}/tokens`;
    const tokens = await gitea(tokenPath);
    for (const token of tokens.filter((token) => token.name === 'nexus-local-api')) await gitea(`${tokenPath}/${token.id}`, { method: 'DELETE' });
    const token = await gitea(tokenPath, {
      method: 'POST', body: JSON.stringify({ name: 'nexus-local-api', scopes: ['write:repository', 'write:organization', 'write:user', 'write:admin'] }),
    });
    env.GITEA_TOKEN = token.sha1;
    if (!/^[a-f0-9]{40}$/i.test(env.GITEA_TOKEN)) throw new Error('Formato inesperado do token Gitea; valor não foi impresso.');
    save();
  }
  await gitea('/user');
  const organizations = await gitea('/user/orgs?limit=50');
  if (!organizations.some((org) => org.username === env.GITEA_ORG)) {
    await gitea('/orgs', { method: 'POST', body: JSON.stringify({ username: env.GITEA_ORG, full_name: 'Nexus local', visibility: 'private' }) });
  }
  docker([...composeArgs, 'up', '-d', '--build', '--wait', '--wait-timeout', '300', 'api', 'web']);
  console.log('Serviços locais ativos: Web http://localhost:3001 | API http://localhost:3000 | Gitea http://localhost:3030');
  console.log('Credenciais locais estão em .env.local. Este ambiente NÃO é produção.');
} else {
  docker([...composeArgs, command === 'status' ? 'ps' : 'down']);
}
