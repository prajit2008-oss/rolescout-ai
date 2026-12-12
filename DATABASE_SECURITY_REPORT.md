# RoleScout AI — Database Security & Row Level Security (RLS) Report

**Audit Date:** 2026-12-12  
**Supabase Project:** `rolescout-ai` (`mnumewlkikupvdyccnhw`, `ap-south-1`)  
**Migration File:** [`db/migrations/002_supabase_auth_rls.sql`](db/migrations/002_supabase_auth_rls.sql)  
**Security Advisor Result:** `0` security lints (`get_advisors` verified)

---

## 1. Architecture Summary
RoleScout AI isolates every user workspace—whether a one-click **Guest / Judge Anonymous User** or a **Normal Registered User**—at the database layer using **Supabase Auth JWTs (`auth.uid()`)** and **PostgreSQL Row Level Security (RLS)**.

- Server API routes construct a per-request Supabase SSR client (`src/lib/supabase/server.ts`) carrying the caller's verified JWT cookies.
- **No `SUPABASE_SERVICE_ROLE_KEY` is used anywhere in user-facing API routes or client code.** All database reads and writes run under the caller's `authenticated` role so PostgreSQL evaluates `auth.uid() = user_id` natively on every row.
- Client-supplied `userId` or `isAnonymous` fields are ignored on the server (`src/lib/security/authContext.ts`, `src/app/api/auth/sync-profile/route.ts`).

---

## 2. RLS Policy Matrix (`db/migrations/002_supabase_auth_rls.sql`)

All six user-owned tables enforce **both** `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY`:

| Table | Primary Owner Column | SELECT Policy | INSERT / UPDATE / DELETE Policy | `anon` Role Privileges |
| --- | --- | --- | --- | --- |
| `public.user_profiles` | `user_id` (`REFERENCES auth.users(id) ON DELETE CASCADE`) | `(select auth.uid()) = user_id` | `INSERT` (`WITH CHECK`), `UPDATE` (`USING` + `WITH CHECK`) | **REVOKED** (`REVOKE ALL ... FROM anon`) |
| `public.search_runs` | `user_id` | `(select auth.uid()) = user_id` | `INSERT`, `UPDATE` (`(select auth.uid()) = user_id`) | **REVOKED** |
| `public.discovered_opportunities` | `user_id` | `(select auth.uid()) = user_id` | `ALL` (`USING` + `WITH CHECK (select auth.uid()) = user_id`) | **REVOKED** |
| `public.applications` | `user_id` | `(select auth.uid()) = user_id` | `INSERT`, `UPDATE`, `DELETE` (`(select auth.uid()) = user_id`) | **REVOKED** |
| `public.confirmation_consumptions` | `user_id` | `(select auth.uid()) = user_id` | `INSERT` only (`(select auth.uid()) = user_id`) — append-only replay protection | **REVOKED** |
| `public.audit_logs` | `user_id` | `(select auth.uid()) = user_id` | `INSERT` only (`(select auth.uid()) = user_id`) — append-only audit log | **REVOKED** |

*(Note: In Supabase, anonymous sign-in users receive a valid JWT with the `authenticated` PostgreSQL role and claim `is_anonymous = true`, so revoking unauthenticated `anon` privileges still allows anonymous logged-in guests while blocking anyone without a valid Supabase session.)*

---

## 3. Application-Layer Security Controls
1. **Fail-Closed Auth Context (`src/lib/security/authContext.ts`):** When `isSupabaseConfigured()` is `true`, missing/invalid Supabase sessions immediately throw `UnauthorizedError` (`HTTP 401`). There is zero silent fallback to a shared guest row or local file store.
2. **One-Time Confirmation Binding (`src/lib/agent/confirmationStore.ts`):** Pending outreach confirmation signatures incorporate `sessionId: userId` inside the canonical `HMAC-SHA256` payload. A confirmation token generated for Guest A or User A is rejected with `HTTP 403` if submitted by any other user, and nonces in `confirmation_consumptions` block replays (`HTTP 409`).
3. **Anonymous Rate Limits (`src/app/api/agent/run/route.ts`, `src/app/api/assistant/route.ts`):** Anonymous guests (`user.is_anonymous === true`) are capped at `8 runs/min` and `10 assistant calls/min` (compared to `20/min` for permanent accounts).
4. **Identity-Linking Account Conversion (`src/components/AccountUpgradeModal.tsx`):** Converting a guest session uses `supabase.auth.updateUser(...)`, preserving the exact `auth.uid()` UUID so existing records transfer with zero duplication or cross-user leakage.
5. **Email Redaction:** API payloads (`GET /api/workspace`, `POST /api/auth/sync-profile`) and UI components (`Header`, `AppEntryCoordinator`) return `email: null` whenever `isAnonymous === true`.
