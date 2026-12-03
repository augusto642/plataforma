---
name: test-foundation
description: Use when maintaining or expanding the Jest 30 / Supertest (API), Vitest 5 (Web), and Playwright 1.62 (E2E) test suites and coverage gates.
metadata:
  version: "2.0.0"
  platform: nexus-code
---

# Test Foundation & Coverage Discipline

## Real Test Suites (see `docs/TEST-STRATEGY.md`)
- **API (`apps/api`):** Jest 30 + Supertest (`pnpm --filter @plataforma/api test`, `test:coverage`) + `test:credentials` (`node --test`).
- **Web (`apps/web`):** Vitest 5 (`pnpm --filter @plataforma/web test`) + Playwright 1.62 (`pnpm --filter @plataforma/web test:e2e`).
- **Root:** `pnpm test` runs `pnpm -r test`; `pnpm lint` runs `pnpm -r lint`; `pnpm build` runs `pnpm -r build`. Never mutate source code inside test scripts.

## Rules
1. **CI Independence for Unit Suites:** API unit tests run with `NODE_ENV=test` and explicit mocks for `PrismaService`, `HttpService`/`RunnerService`, and `LlmClient` (no live Docker/Piston/paid LLM calls in default CI).
2. **Coverage Gates:** Never lower coverage thresholds in `jest.config.*` without explicit approval. Every security fix must ship with a regression spec in the same change.
3. **Critical Regression Coverage:** Maintain specs for Piston runner error mapping/limits, Gitea raw-body HMAC + replay, fail-fast secret validation, cookie-only auth & RBAC/IDOR, LGPD export/deletion, `PromptGuard`, Open Badges 3.0 signing/revocation, and `CheckoutReservation` concurrency.
