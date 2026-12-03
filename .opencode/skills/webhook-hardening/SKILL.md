---
name: webhook-hardening
description: Use when implementing or reviewing Gitea push webhooks or billing webhooks — mandatory HMAC, rawBody, anti-replay, payload cap, and P2002 idempotency.
metadata:
  version: "2.0.0"
  platform: nexus-code
---

# Webhook Hardening (`apps/api/src/webhooks/` & `billing/`)

## Rules for `POST /webhooks/gitea` (Fail-Closed)
1. **Mandatory HMAC:** Reject immediately if `GITEA_WEBHOOK_SECRET` is missing; verify SHA-256 signature with `crypto.timingSafeEqual` over `req.rawBody` (`apps/api/src/main.ts` configures `rawBody: true` and `1mb` JSON body limit). Never fall back to `JSON.stringify(payload)`.
2. **Anti-Replay (`WebhookDelivery`):** Require `x-gitea-delivery`; persist `{ deliveryId @unique, eventType, repoFullName, commitSha, receivedAt }`. Repeated `deliveryId` returns HTTP `200` `{ status: 'duplicate' }` with zero side effects.
3. **Event, Branch & Repo Binding:** Accept only `push` events on `main`/`master`, ignore branch deletions, and validate `repository.name` against the activity/student binding (`StudentRepo`).
4. **Commit Idempotency:** Enforce `@@unique([activityId, userId, commitSha])` and catch `P2002` to return `200` `already_processed` instead of `500`.
5. **PII-Free Audit Logs:** Redact committer emails before logging.

## Verification
- Run `pnpm --filter @plataforma/api test -- --runTestsByPath src/webhooks` covering missing secret, invalid HMAC, missing `rawBody`, replay, payload > 1 MB, non-push/wrong branch, duplicate commit, and concurrent `P2002`.
