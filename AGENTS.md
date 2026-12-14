# AGENTS.md — Nexus Code (`plataforma`)

Guia rápido para agentes de IA, subagentes e ferramentas compatíveis com `AGENTS.md` (Antigravity, OpenCode, GitHub Copilot, Cursor, Codex).

## Visão Geral do Monorepo

- **`apps/api/`** — API NestJS 11 + TypeScript + Prisma 7 (`@prisma/adapter-pg`) + PostgreSQL 16 + Redis 7 / BullMQ 6.
- **`apps/web/`** — Web Next.js 15.5 (App Router) + React 18.3 + Tailwind CSS + Zustand + TanStack Query + Monaco / Sandpack + Three.js (`0.187`).
- **`packages/contracts/`** — Contratos e constantes compartilhadas (`@plataforma/contracts`), incluindo valores canônicos de planos/preços em centavos.
- **`content/`** — Conteúdo didático e conhecimento curado em disco (`KNOWLEDGE_CONTENT_DIR`).
- **`infra/`** — Configurações de PostgreSQL (`init-gitea.sql`), Piston customizado (`portugol`), Caddy e monitoramento (Prometheus / Alertmanager).
- **`scripts/`** — Preflight, seeds (`seed-gitea.mjs`, `seed-data.mjs`), validação de trilhas, backup/restore e monitoramento.
- **`docs/`** — Runbooks e análises técnicas ([OPERATIONS-SECURITY.md](docs/OPERATIONS-SECURITY.md), [TEST-STRATEGY.md](docs/TEST-STRATEGY.md), [ANALISE-PLATAFORMA.md](docs/ANALISE-PLATAFORMA.md)).

## Comandos de Verificação

- **Instalar dependências:** `pnpm install`
- **Gerar client Prisma:** `pnpm db:generate`
- **Aplicar migrações:** `pnpm db:migrate`
- **Testes da API (Jest 30 + Supertest):** `pnpm --filter @plataforma/api test`
- **Cobertura da API:** `pnpm --filter @plataforma/api test:coverage`
- **Testes Web (Vitest 5):** `pnpm --filter @plataforma/web test`
- **E2E Web (Playwright):** `pnpm --filter @plataforma/web test:e2e`
- **Build completo:** `pnpm build`
- **Lint completo:** `pnpm lint`
- **Validar Compose:** `docker compose config -q` e `docker compose -f docker-compose.piston-worker.yml config -q`

## Invariantes Arquiteturais e de Segurança

1. **Execução de Código Isolada:** Código de aluno **nunca** executa no processo da API (`eval`, `new Function`, `execSync`). Toda execução vai para o Piston (`Isolate` com namespaces, chroot, usuário sem privilégios, cgroups e rede desabilitada). Em falha do sandbox, falhar fechado (`sandbox_unavailable`) sem fallback local e sem conceder XP.
2. **Autenticação Cookie-Only:** A API aceita JWT via cookies `HttpOnly`, `SameSite=Lax` por padrão ou `SameSite=None` quando configurado; `Secure` é obrigatório em produção ou com `None`. Não aceita header `Authorization: Bearer`; a proteção de origem/CSRF deve permanecer ativa (ver `apps/api/src/auth/cookies.util.ts`, `apps/api/src/main.ts` e `JwtStrategy`).
3. **Webhooks Gitea Fail-Closed:** `POST /webhooks/gitea` exige `GITEA_WEBHOOK_SECRET`, assinatura HMAC SHA-256 sobre `req.rawBody` (`crypto.timingSafeEqual`), anti-replay via `x-gitea-delivery` (`WebhookDelivery`), limite de 1 MB e idempotência por commit (`@@unique` + tratamento `P2002`).
4. **Segredos Fail-Fast:** Nunca manter segredos default ou placeholders no código/Compose; o boot falha fora de `NODE_ENV=test` se variáveis obrigatórias estiverem ausentes.
5. **Tutora de IA Socrática & Proveniência Honesta:** `PromptGuard` isola dados do aluno como conteúdo não confiável; respostas mantêm proveniência explícita (`llm` vs `heuristic`) e não revelam casos de teste ocultos nem a solução pronta.
6. **Contratos Únicos (`@plataforma/contracts`):** Valores de planos e contratos compartilhados entre API e Web vêm de `packages/contracts`, nunca duplicados em literais separados.
7. **Separação Produção vs Protótipo:** Rotas em `apps/web/app/(public)/prototype/*` são demonstrações visuais isoladas e não substituem os fluxos reais (`/`, `/register`, `/login`, `/dashboard`, `/checkout`, `/torre`).
8. **LGPD e Auditoria:** Logs nunca devem conter PII (e-mails redigidos) nem segredos. Exportação inclui dados e código do titular (sem tokens de sessão); exclusão propaga remoção ao Gitea via `GiteaDeletionJob` outbox.

## Índice de Agentes e Skills Especializadas

- **Agentes de Produto, Marca e Conteúdo (`.github/agents/`):** `nexus-branding`, `nexus-copywriter`, `nexus-marketing`, `nexus-product-manager`, `nexus-product-owner`.
- **Subagentes de Engenharia (`.opencode/agents/`):** `platform-architect`, `backend-builder`, `frontend-builder`, `runner-engineer`, `devops-platform`, `qa-evaluator`, `security-lgpd`, `platform-reviewer`.
- **Skills de Domínio (`.agents/skills/`):** `ai-architecture-craft`, `backend-scalable-craft`, `code-instruction-craft`, `data-engineering-craft`, `dba-database-craft`, `design-system-craft`, `frontend-craft`, `gamedev-canvas-craft`, `marketing-growth-craft`, `pedagogical-supervision-craft`, `product-strategy-craft`, `qa-testing-craft`, `security-appsec-craft`, `solutions-architecture-craft` (além das skills visuais/motion `design-taste-frontend`, `transitions-dev`, `transitions-polish`).
- **Skills Operacionais / Invariantes (`.opencode/skills/`):** `platform-architecture`, `backend-nestjs`, `frontend-learning-flow`, `frontend-session-fixes`, `runner-sandbox`, `sandbox-piston`, `forgejo-pipeline`, `webhook-hardening`, `secrets-failfast`, `lgpd-minimum`, `security-lgpd-platform`, `test-foundation`, `qa-golden-set`.
