# RoleScout AI — Complete Website, Security & Repository Audit Report

**Audit Date:** 2026-12-12  
**Live Deployment:** https://rolescout-ai-henna.vercel.app/  
**GitHub Repository:** https://github.com/prajit2008-oss/rolescout-ai

---

## 1. Executive Summary

RoleScout AI is a Next.js 16 + TypeScript + Supabase full-stack AI career discovery and outreach workspace supporting English, Tamil, and Hindi. During comprehensive codebase inspection, live `eval/runEval.ts` execution, Supabase Security Advisor checks, and live browser testing on `https://rolescout-ai-henna.vercel.app/`, all identified critical/high/medium bugs in authentication, GitHub matching, broadened search recovery, mobile header overflow, tracker layout, and PDF/CSV alignment were fixed and verified cleanly.

---

## 2. Architecture Assessment

| Layer | Modules Inspected | Verified State |
| --- | --- | --- |
| **App Entry & SEO** | `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/error.tsx`, `src/app/auth/callback/route.ts` | Dynamic SSR session check (`cookies()` awaited cleanly), OpenGraph/Twitter SEO metadata, error boundary, safe PKCE redirect validation |
| **Auth & Isolation** | `src/lib/supabase/*`, `src/lib/security/authContext.ts`, `db/migrations/002_supabase_auth_rls.sql` | Supabase Auth (Email/Password + Anonymous Sign-In), `HTTP 401` fail-closed routes, `FORCE ROW LEVEL SECURITY` (`(select auth.uid()) = user_id`), `0` Security Advisor lints |
| **AI & Tools** | `src/lib/llm/client.ts`, `planner.ts`, `orchestrator.ts`, `critic.ts`, `searchRoles.ts`, `verifyCompanyGithub.ts`, `scoreRoleFit.ts`, `sendOutreachSandbox.ts` | Multi-key Gemini + Groq failover, untrusted-hit XML fencing, strict URL grounding, `60/25/15` scoring without double-counting, one-time HMAC outreach gate |
| **UI & Exports** | `src/components/*`, `src/lib/export/artifacts.ts`, `src/lib/i18n/labels.ts` | Responsive mobile/desktop layouts (`375px` to `1440px`), UTF-8 BOM CSV with formula neutralization, landscape A4 PDF tables, RFC-5545 `.ics` exports |

---

## 3. Confirmed Findings & Completed Fixes

### P0 — Critical (Resolved)
1. **Deployment Protection Blocking Judges (Resolved):** Moved to canonical unprotected production URL `https://rolescout-ai-henna.vercel.app/` returning `HTTP 200` on `/` and `/api/health`.
2. **One-Time Confirmation Replay (Resolved):** Added `confirmation_consumptions` nonce persistence + `sessionId`/`userId` HMAC binding (`HTTP 409` on replay, `403` on cross-user attempt).
3. **Unauthenticated API Access When Supabase Is Active (Resolved):** Added `resolveAuthenticatedContext()` enforcing verified `supabase.auth.getUser()` (`HTTP 401` on all private routes) and `FORCE ROW LEVEL SECURITY`.

### P1 — High (Resolved)
4. **GitHub Substring Blog False Positive (Resolved):** Live search observed `"Convin"` matching `"convince-project"` due to `.includes(normalizedTarget)` against the org `blog` URL. Fixed in `verifyCompanyGithub.ts` via `extractBlogHostLabel()` requiring exact primary domain label equality; added unit regression test.
5. **Broadened Search Retry Synchronization & Tier-2 Supplement (Resolved):** `npm run eval` Cases 2 & 4 failed initially when Tier-1 job boards returned directory pages without individual employers (`groundedCandidates.length === 0`). Raised Tier-2 clean-web supplement threshold to `< 5` in `searchRoles.ts` and synced `tavilyHits = broadenedHits` on retry in `orchestrator.ts`, raising live eval from **8/10 to 10/10 (100%)**.
6. **Guest / User Discovered Opportunities Lost on Page Refresh (Resolved):** `getSupabaseWorkspaceSnapshot` now loads the latest 6 persisted `discovered_opportunities` payloads cleanly so refreshed guests and cross-device users see **Restored Workspace Discoveries** on the Discover view.
7. **Double-Counting in Fit Scorer (Resolved):** Listing skills (`60 pts`) and GitHub languages (`25 pts`) are evaluated strictly from separate sources.

### P2 — Medium (Resolved)
8. **375px Mobile Workspace Header Overflow (Resolved):** Compact `<select>` language selector on `< sm` plus responsive hiding of secondary header badge fixed overflow from `390px` down to `<= 360px` (`0` overflowing elements verified in live browser).
9. **Top Brand Collapse & Duplicate Guest Banner (Resolved):** Added `shrink-0` on brand lockup and consolidated the Guest / Demo badge + **Create Your Free Account** CTA cleanly inside the sub-navigation bar.
10. **Application Tracker Search Bar Squish (Resolved):** Stacked search input above the 8 status filter pills (`448px` width measured at `1280x800`).
11. **Tracker `.ics` Missing Candidate Name & Cramped Portrait PDF (Resolved):** Passed `userName` to `buildFollowUpIcs()`, upgraded PDF reports to `A4 landscape` with `table-layout: fixed`, `<colgroup>` widths, KPI summary cards, and clean host links, and normalized embedded newlines in CSV cells.
12. **Documentation & URL Synchronization (Resolved):** Reconciled `README.md`, `DEMO_SCRIPT.md`, `JUDGE_TEST_REPORT.md`, `OPEN_INNOVATION_SUBMISSION.md`, and report metrics to `https://rolescout-ai-henna.vercel.app/` and actual test counts (`37 / 37` Vitest, `10 / 10` live AI eval).

### P3 — Improvements (Completed)
13. **AuthGate UX & SEO Metadata (Resolved):** Updated AuthGate copy to *"Welcome to RoleScout AI"* / *"Your intelligent career journey starts here."* with a visual `OR` separator; added OpenGraph/Twitter metadata (`metadataBase: https://rolescout-ai-henna.vercel.app`) in `src/app/layout.tsx`.

---

> **Historical Snapshot (`2026-12-12`):** This document records the earlier `37 / 37` baseline audit prior to the competition upgrades and dark SaaS redesign. For current `2026-12-23` findings and verified `49 / 49` test results, see [`FINAL_READINESS_REPORT.md`](FINAL_READINESS_REPORT.md) and [`COMPREHENSIVE_AUDIT_REPORT.md`](COMPREHENSIVE_AUDIT_REPORT.md).

## 4. Remaining Limitations (Verified Honestly)
- Live Email/Password registration confirmation flow and multi-browser permanent cross-device sync in Supabase were not interactively completed in a live inbox session here (verified by unit/integration tests and Supabase `/auth/v1/settings` `email: true` probe).
- `npm run lint` and `npm test` cover offline Vitest checks (`37/37`); live API behavior depends on upstream Tavily, GitHub, Gemini, Groq, and Supabase availability.
- Rate limiting in `src/lib/security/rateLimit.ts` uses per-instance in-memory sliding windows alongside Supabase's IP auth rate limits (`15/hr` for anonymous sign-ins).
