# RoleScout AI — Authentication & Isolation Test Report

**Audit Date:** 2026-12-12 *(Historical baseline — current `2026-12-23` verification is `49 / 49` tests across `10` files; see [`FINAL_READINESS_REPORT.md`](FINAL_READINESS_REPORT.md).)*  
**Live Deployment Tested:** https://rolescout-ai-henna.vercel.app/  
**Supabase Project:** `rolescout-ai` (`mnumewlkikupvdyccnhw`, `ap-south-1`)

---

## 1. Automated Verification Summary

| Suite / Check | Command | Scope | Result |
| --- | --- | --- | --- |
| TypeScript Strict Check | `npx tsc --noEmit` | Full repo (`strict: true`, `noUncheckedIndexedAccess: true`) | **PASS (0 errors)** |
| ESLint Check | `npm run lint` | App, API routes, components, tests | **PASS (0 warnings, 0 errors)** |
| Auth & Cross-User Isolation Suite | `npm test` (`tests/auth/supabaseAuthAndIsolation.test.ts`, 6 tests) | HTTP `401` on all 10 protected routes when unauthenticated; Guest A vs Guest B `404` isolation; email redaction in guest mode; `/api/auth/sync-profile` spoofing rejection; `403`/`409` confirmation gate isolation; tighter anonymous rate limits (`8/min` vs `20/min`); per-user `localStorage` namespacing | **PASS (6 / 6)** |
| Supabase RLS Repository Suite | `npm test` (`tests/auth/supabaseRepositoryRls.test.ts`, 3 tests) | Verifies `.eq("user_id", authUserId)` scoping on `user_profiles`, `applications`, `search_runs`, `discovered_opportunities`, `audit_logs` | **PASS (3 / 3)** |
| Complete Vitest Suite | `npm test` | Unit, Export, GitHub Verification, Search, Scoring, Guardrails, Auth/RLS, API Routes | **PASS (37 / 37 across 8 files)** |
| Production Next.js Build | `npm run build` | SSR root, `/auth/callback`, `/api/auth/sync-profile`, all API routes | **PASS (exit 0)** |
| Live 10-Case AI Evaluation | `npm run eval` | English, Tamil, Hindi, mixed, clarification, safe failure, prompt-injection resistance, HMAC crypto | **PASS (10 / 10 — 100%)** |

---

## 2. Live Production & Browser Verification (`https://rolescout-ai-henna.vercel.app/`)

| Test Scenario | How Verified | Observed Result | Status |
| --- | --- | --- | --- |
| Public Production Health & DB Mode | `GET /api/health` | `HTTP 200`, `status: "ok"`, `storageMode: "supabase"`, `supabaseConfigured: true`, `confirmationSecret: true` | **PASS** |
| Supabase Auth Providers Probe | `GET /auth/v1/settings` | `external.anonymous_users: true`, `external.email: true` | **PASS** |
| Supabase Security Advisor | MCP `get_advisors` (`security`) | `0` security warnings / lints across all 6 RLS tables | **PASS** |
| Live AuthGate Desktop & Mobile UI | Live browser (`1280x800` & `375x812`) | `"Welcome to RoleScout AI"`, `"Sign in to your account"`, `OR` separator, `"Continue as Guest / Judge"` rendered cleanly with `0` console errors & `0` overflow | **PASS** |
| One-Click Guest / Judge Login (`signInAnonymously`) | Live browser click on `[data-testid="guest-judge-access-btn"]` | Immediate entry into real workspace (`Guest / Demo Session`) with zero email/password prompts and `0` HTTP 4xx/5xx errors | **PASS** |
| Live Guest AI Search, GitHub Check & Confirmation Staging | Live browser (`Python Internships • Bengaluru`) | Execution Plan `5/5`, 3 grounded openings (`Fampay`, `Convin.AI`, `Saina Cloud`), exact GitHub check on `Fampay`, outreach staged at human gate | **PASS** |
| Guest Data Persistence Across Page Refresh | Live browser Save → Tracker (`Saved` → `Applied`) → `page.reload()` | Restored directly into Guest workspace with `Fampay` persisted at `Applied` (`View history (2)`) from Supabase | **PASS** |
| Workspace Mobile Header (`375x812`) | Live browser bounding-box check (`44` `<header>` elements) | All elements fit inside `360px` (`Exit Guest` button visible at `x=316.67..348.00`), `0` overflow | **PASS** |
| Normal User Email Sign-Up / Inbox Link / Multi-Device Login | Code review + Vitest (`routes.test.ts` / `supabaseAuthAndIsolation.test.ts`) | Backend & client handlers implemented (`signUp`, `signInWithPassword`, `resetPasswordForEmail`, `/auth/callback`); live email inbox round-trip not executed manually here | **PARTIAL (Not tested with live email inbox)** |
| Live Cross-Browser Dual Guest UI Test | Automated API/RLS test + SQL `FORCE ROW LEVEL SECURITY` | Automated tests prove cross-user denial (`404`/`403`); two simultaneous real browser instances not tested side-by-side here | **PARTIAL (Verified via automated isolation suite & DB RLS)** |
| Live Guest-to-Account Conversion UI Submit | Code review + `/api/auth/sync-profile` Vitest + Supabase `updateUser` docs | Implemented with email-verification fallback in `AccountUpgradeModal.tsx`; live conversion email click not executed here | **PARTIAL (Implemented; pending live email click)** |
