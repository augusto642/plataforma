---
name: frontend-session-fixes
description: Use when implementing or reviewing frontend auth/session handling in apps/web — cookie-only credentials, token refresh retry, API base URLs, and server-side logout.
metadata:
  version: "2.0.0"
  platform: nexus-code
---

# Frontend Session & Auth Invariants (`apps/web`)

## Rules
1. **Cookie-Only Auth:** The NestJS API uses `HttpOnly`, `SameSite=Strict`, `Secure` cookies and rejects `Authorization: Bearer` headers (`apps/api/src/main.ts`). Always send `credentials: 'include'` on authenticated `fetch` calls and never store JWTs in `localStorage`.
2. **Registration & Role Mapping:** Send explicit `role` (`student` | `instructor`) in `POST /auth/register` matching the backend enum; never allow client self-registration as `admin`. Surface server validation errors clearly.
3. **401 Refresh & Retry:** Wrap API requests in a shared client helper that attempts a single `POST /auth/refresh` on `401` (with `AbortController` anti-stale handling) and performs clean logout if refresh fails.
4. **API Base URLs:** Browser requests use `NEXT_PUBLIC_API_URL` (default `http://localhost:3000`); server-side Next.js requests use `API_URL` (e.g. `http://api:3000` in Compose).
5. **Server-Side Logout:** Always invoke `POST /auth/logout` before clearing client session/query cache state.
6. **Verification:** Run `pnpm --filter @plataforma/web test` and `pnpm --filter @plataforma/web build`.
