---
name: security-lgpd-platform
description: Use when reviewing sandbox isolation, cookie-only RBAC, Gitea webhooks, secrets, logs, AI prompt safety, Open Badges revocation, or LGPD requirements.
metadata:
  version: "2.0.0"
  platform: nexus-code
---

# Security And LGPD

Map data across PostgreSQL, Redis/BullMQ DLQs, disk storage, Gitea, backups, logs, Prometheus/Alertmanager observability, and LLM providers.
- Minimize and pseudonymize prompts (`PromptGuard` untrusted-data boundaries); redact secrets and emails in logs/metrics.
- Enforce tenant and ownership authorization in HTTP guards, queries, and BullMQ workers (cookie-only JWT, hidden tests stripped from client payloads).
- Verify raw-body HMAC before trusting webhooks, enforce `WebhookDelivery` replay protection, retention, `GiteaDeletionJob` deletion propagation, and Open Badges 3.0 Bitstring Status List revocation.
- Report `P0`–`P2` findings with concrete negative tests.
