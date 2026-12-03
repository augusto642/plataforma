---
name: lgpd-minimum
description: Use when implementing or reviewing LGPD controls — complete data export, account deletion propagating to Gitea via outbox, and PII-free logs/telemetry.
metadata:
  version: "2.0.0"
  platform: nexus-code
---

# LGPD Controls (`apps/api`)

## Rules
1. **Complete Data Export (`users.service.ts`):** Export profile, enrollments, submissions (including `codeSnapshot`, test results, scores), AI chat history (`AiChatMessage`), and progression/XP/badges (`XpLedgerEntry`, `UserBadge`, `BadgeCredential`) as structured JSON. **Never** export session secrets or refresh tokens.
2. **Deletion Propagation (`deleteMyAccount` + `GiteaDeletionJob`):** Delete/cascade user records in PostgreSQL and enqueue/execute Gitea repository and account removal via the `GiteaDeletionJob` outbox so transient Gitea failures retry safely without failing the user request with HTTP 500.
3. **PII-Free Logs, Telemetry & AI Feedback:**
   - Never log raw emails, tokens, or unredacted student code in application logs or Prometheus metrics (use `userId` / redacted identifiers).
   - `AiTutorFeedback` stores categorical signals only, without conversation text or code snapshots.
4. **Verification:** Run `pnpm --filter @plataforma/api test -- --runTestsByPath src/users` and ensure regression specs verify `codeSnapshot` in export, `GiteaDeletionJob` propagation, and email redaction.
