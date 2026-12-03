---
name: secrets-failfast
description: Use when auditing or configuring secrets — fail-fast boot validation, zero hardcoded defaults, strong Gitea passwords, and Compose secret requirements.
metadata:
  version: "2.0.0"
  platform: nexus-code
---

# Secrets Fail-Fast Invariants

## Rules
1. **Zero Hardcoded Defaults:** Never commit or fall back to literal/placeholder secrets (`change_me`, `Student@123456`, etc.) in `apps/api/src`, `apps/web`, or `docker-compose.yml`.
2. **Fail-Fast Boot Validation:** Outside `NODE_ENV=test`, API boot must fail if required secrets are missing or placeholders: `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CERTIFICATE_HMAC_SECRET`, `GITEA_WEBHOOK_SECRET`, `BILLING_WEBHOOK_SECRET`, valid `DATABASE_URL` / `REDIS_URL`, and `GITEA_TOKEN` when `GITEA_ENABLED !== 'false'`. Keep validation pure and unit-tested.
3. **Production Compose & Workers:** `docker-compose.yml` requires `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `METRICS_TOKEN` (for `monitoring` profile), and `docker-compose.piston-worker.yml` requires `PISTON_AUTH_TOKEN` (compared in constant time).
4. **Gitea Credentials:** Generate random per-student passwords (`crypto.randomBytes(24).toString('base64url')`) with `must_change_password: true`; never log passwords or tokens.
5. **Verification:** Run `pnpm --filter @plataforma/api test -- --runTestsByPath src/auth` and `docker compose config -q`.
