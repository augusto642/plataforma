---
name: forgejo-pipeline
description: Use when integrating Gitea (Forgejo-compatible) repositories, provisioning student projects, processing push webhooks, or coalescing commit analysis jobs.
metadata:
  version: "2.0.0"
  platform: nexus-code
---

# Gitea / Git Pipeline

Provision student repositories idempotently (`apps/api/src/gitea/`) and link organization, course/activity, student (`StudentRepo`), branch, and commit.
- Create student Gitea accounts with random high-entropy passwords (`must_change_password: true`), never hardcoded defaults.
- Validate raw-body HMAC (`GITEA_WEBHOOK_SECRET`), `x-gitea-delivery` (`WebhookDelivery`), allowed `push` event, branch (`main`/`master`), repository binding, 1 MB payload limit, and replay protection before enqueueing BullMQ jobs.
- Treat the PostgreSQL uniqueness constraint (`@@unique([activityId, userId, commitSha])` + `P2002` handling) as the authority; queue deduplication is only an optimization.
- Propagate repository/user deletion cleanly via `GiteaDeletionJob` outbox.
