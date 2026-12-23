# RoleScout AI — Security Review

**Review Date:** 2026-12-23

## Verified Security Controls
1. **Authentication & Row Level Security (`db/migrations/002_supabase_auth_rls.sql`)**
   - Six user-owned tables (`user_profiles`, `search_runs`, `discovered_opportunities`, `applications`, `confirmation_consumptions`, `audit_logs`) enforce `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY` with `(select auth.uid()) = user_id` scoped strictly `TO authenticated`.
   - Unauthenticated `anon` privileges are revoked; private API routes resolve identity strictly server-side (`resolveAuthenticatedContext`) and return `HTTP 401` without a valid session.
   - Guest / Judge sessions use Supabase Anonymous Auth (`auth.uid()`), isolating Guest A from Guest B and all permanent accounts.
2. **Human-in-the-Loop Outreach Lock (`src/lib/agent/confirmationStore.ts`)**
   - Orchestrator never imports or calls `sendOutreachSandbox`.
   - Every dispatch requires a valid `HMAC-SHA256` signature, 15-minute expiry, matching `userId`, `.example.com`/`.test` recipient domain check, and one-time nonce insertion into `confirmation_consumptions` (`HTTP 409` on replay).
3. **Prompt-Injection, Hallucination & Resume Truth Guards**
   - External search snippets are fenced as untrusted data and verified against retrieved URLs in `src/lib/agent/critic.ts`.
   - `src/lib/agent/truthGuard.ts` deterministically rejects and reverts any rewritten resume bullet introducing skills or numeric metrics absent from source resume text and saved profile skills.
   - `POST /api/proof-of-work` constrains `targetRepoUrl` and `targetIssueUrl` strictly to real retrieved GitHub URLs.
4. **Transport, Caching & Browser Hardening (`vercel.json`, `robots.ts`)**
   - `/api/(.*)` sets `Cache-Control: private, no-store, max-age=0` and `X-Content-Type-Options: nosniff`.
   - Global headers set `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, and `Permissions-Policy: camera=(), geolocation=(), payment=(), microphone=(self)`.
   - `src/app/robots.ts` disallows crawling `/api/` and `/auth/`.
5. **Secrets & Export Safety**
   - All LLM/search/signing keys live server-only; `.env.local` is gitignored and never committed.
   - CSV exports neutralize formula-injection prefixes (`=`, `+`, `-`, `@`); HTML printable exports escape interpolated text (`escapeHtml`).

## Remaining Security Considerations
- **Serverless In-Memory Rate Limiting (`src/lib/security/rateLimit.ts`)**: Per-instance sliding window mitigates bursts on warm instances but is not globally coordinated across concurrent serverless containers. Recommended next upgrade for high-scale production: Redis/Upstash or Postgres-backed sliding window counter.
- **No Custom CSP Header Yet**: Adding a strict nonce-based Content Security Policy in Next.js middleware is recommended if deploying under strict enterprise compliance requirements.
