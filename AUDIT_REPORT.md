# RoleScout AI — Repository & Deployment Audit Report

**Audit Date:** 2026-12-12  
**Repository:** https://github.com/prajit2008-oss/rolescout-ai  
**Audited Deployment URL:** https://rolescout-7h3pdwc2b-prajit7.vercel.app/  
**Baseline Commit:** `f496655`

---

## 1. Existing Architecture Summary

| Layer | Current Files | Role |
| --- | --- | --- |
| **App Shell & Pages** | `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css` | Next.js 16.5.1 App Router, Tailwind CSS v4, React 19 entry point (`RoleScoutShell`) |
| **API Routes** | `src/app/api/health/route.ts`, `src/app/api/agent/run/route.ts`, `src/app/api/agent/confirm/route.ts` | Node.js serverless endpoints for provider readiness, 5-step orchestration, and SMTP confirmation |
| **AI & Agent Core** | `src/lib/llm/client.ts`, `src/lib/agent/planner.ts`, `src/lib/agent/orchestrator.ts`, `src/lib/agent/critic.ts`, `src/lib/agent/confirmationStore.ts` | Multi-key Gemini + Groq JSON failover, intent parsing, orchestration, URL grounding audit, HMAC lock |
| **Tools** | `src/lib/tools/searchRoles.ts`, `verifyCompanyGithub.ts`, `scoreRoleFit.ts`, `sendOutreachSandbox.ts` | Tavily web search with 30-day & domain filters, GitHub org lookup, deterministic scoring, Ethereal sandbox SMTP |
| **Client State & UI** | `src/components/*`, `src/lib/storage/memory.ts`, `src/lib/i18n/labels.ts`, `src/lib/export/artifacts.ts` | `localStorage` session memory, EN/TA/HI dictionary, CSV & ICS exporters, React components |
| **Evaluation** | `eval/runEval.ts`, `eval/latest-results.md` | 8-case end-to-end & crypto-security evaluator (`8/8 Passed`) |

---

## 2. Confirmed Bugs, Security Weaknesses & Architectural Gaps

### Critical (Must Fix Before Judging)

1. **Deployment Protection Blocks Public Judge Access (`https://rolescout-7h3pdwc2b-prajit7.vercel.app/`)**
   - **Evidence:** Direct `GET /api/health` request returned `HTTP 302` redirecting to `https://vercel.com/sso-api?...` (Vercel Deployment Protection SSO login gate).
   - **Impact:** External competition judges and evaluators cannot open or test the preview URL without logging into the repository owner's Vercel team account.
   - **Action:** Document exact Vercel Deployment Protection & canonical production domain steps; add `vercel.json` for predictable function runtime/timeout/header configuration.

2. **Missing One-Time Confirmation Consumption (Replay Vulnerability)**
   - **File:** `src/lib/agent/confirmationStore.ts`, `src/app/api/agent/confirm/route.ts`
   - **Finding:** `verifyPendingAction()` checks HMAC-SHA256 signature and 15-minute `expiresAt` timestamp, **but never marks `actionId` as consumed**. Submitting the same signed `POST /api/agent/confirm` payload multiple times triggers duplicate outreach execution.
   - **Impact:** Violates one-time execution & idempotency guardrails for irreversible actions.
   - **Fix:** Bind confirmations to the server-side workspace session (`sessionId`), enforce atomic one-time `actionId` consumption in persistent storage (`confirmation_consumptions` + audit log), and reject replays with HTTP `409 Conflict` (`CONFIRMATION_REPLAY`).

3. **Approximate Prefix-Matching False Positives in GitHub Company Verification**
   - **File:** `src/lib/tools/verifyCompanyGithub.ts` (lines 177–191)
   - **Finding:** `verifyCompanyGithub()` fell back to prefix matching (`loginNorm.startsWith(normalizedTarget) || normalizedTarget.startsWith(loginNorm)`), which can confuse short company names with unrelated GitHub organizations (e.g., `"Sapphire"` -> `"sap"` or `"Enter"` -> `"enterpret"`).
   - **Impact:** Marks unrelated GitHub organizations as "Verified" and feeds inaccurate language stacks into Fit Scores.
   - **Fix:** Require exact normalized organization login match OR inspect `/orgs/{login}` metadata (`name`, `blog`, `description`) to verify alignment with the company name/domain; distinguish `"confirmed"` vs. `"unverified"` verification confidence and surface evidence clearly.

4. **Skill Evidence Double-Counting in Deterministic Scorer**
   - **File:** `src/lib/tools/scoreRoleFit.ts` (lines 121–168)
   - **Finding:** `githubTopLanguages` were merged into `roleSkills` (60-pt Skill Overlap bucket) **and also** scored separately inside the 25-pt `githubScore` bucket.
   - **Impact:** A match on a single GitHub language inflated both `skillScore` and `githubScore` simultaneously.
   - **Fix:** Evaluate Required Skill Overlap (60 pts) strictly against skills present in the job posting (`roleText`), and evaluate Company Tech Stack Alignment (25 pts) strictly against verified GitHub repository languages (`githubTopLanguages`). Add explicit work-arrangement compatibility inside Location/Preference (15 pts).

5. **Missing Rate Limiting & Body Size Guard on Public AI API Endpoints**
   - **Files:** `src/app/api/agent/run/route.ts`, `src/app/api/agent/confirm/route.ts`
   - **Finding:** Neither route enforces request byte limits before parsing JSON nor per-client rate limiting.
   - **Impact:** Vulnerable to abusive automated requests exhausting Gemini/Groq/Tavily quotas.
   - **Fix:** Enforce strict request byte bounds (`32 KB` / `64 KB`) and sliding-window per-client/session rate limiting returning structured HTTP `429` JSON responses (`Retry-After` header).

### High-Priority Product & Full-Stack Gaps

6. **No Backend Persistence, Session Ownership, or Application Tracker (`PART 5 & PART 6`)**
   - **Files:** `src/lib/storage/memory.ts`, `src/components/ResultsTable.tsx`
   - **Finding:** Role bookmarks lived solely in ephemeral React `useState` (`savedIds`), resetting on tab switch/reload. There was no full 7-stage Application Tracker (`Saved`, `Interested`, `Applied`, `Assessment`, `Interview`, `Offer`, `Rejected`), no persistent notes/follow-up dates, no Overview Dashboard backed by real stored counts, and no database schema/repository.
   - **Fix:** Introduce a signed HTTP-only workspace session cookie + persistent full-stack repository (`src/lib/db/`) supporting **PostgreSQL (`pg` + `db/migrations/001_init.sql`)** when `DATABASE_URL` is configured, and an atomic server JSON persistence engine (`data/rolescout-db.json` locally / `/tmp/rolescout-db.json` in ephemeral serverless) when `DATABASE_URL` is absent — exposed through validated REST endpoints (`/api/workspace`, `/api/applications`, `/api/profile`) with strict session ownership checks.

7. **No Interactive AI Career Assistant & Missing Incomplete-Request Clarification (`PART 4A & PART 5D`)**
   - **Files:** `src/lib/agent/planner.ts`, `src/lib/agent/orchestrator.ts`
   - **Finding:** Ambiguous inputs lacking role/domain context (e.g., `"help"` or `"find jobs"`) defaulted silently instead of asking a helpful clarification question; external Tavily snippets lacked explicit untrusted-data delimiters against prompt injection; and users had no dedicated AI Career Assistant for explaining fit scores, skill gaps, learning priorities, or interview prep.
   - **Fix:** Add structured `needsClarification` + `clarificationQuestion` handling, explicit `<untrusted_web_hit>` prompt-injection fencing, work-arrangement/experience extraction, and a grounded `POST /api/assistant` endpoint + Career Assistant tab.

8. **Missing Deterministic Unit, Security & API Integration Test Suite (`PART 10`)**
   - **Finding:** Only the 8-case live `eval/runEval.ts` existed; no offline automated tests existed for scoring boundaries, replay protection, GitHub verification accuracy, Tavily error recovery, rate limiting, or API routes.
   - **Fix:** Add `vitest` with comprehensive test suites (`tests/unit/`, `tests/security/`, `tests/api/`) and expand `eval/runEval.ts` to 10 cases.

9. **UI/UX Cohesion & Missing Workflow Views (`PART 5 & PART 8`)**
   - **Files:** `src/components/RoleScoutShell.tsx`, `src/components/ProfileMemoryDrawer.tsx`
   - **Finding:** No unified Dashboard overview, Application Tracker workspace tab, or Career Assistant workspace tab; profile lacked education, course, experience level, preferred roles, remote preference, and interests; no React Error Boundary (`src/app/error.tsx`).
   - **Fix:** Upgrade into a 4-tab Career Workspace (`Dashboard`, `Discover & Outreach`, `Application Tracker`, `Career Assistant`), enrich Profile & Preferences with validation & backend sync, add `src/app/error.tsx`, and test responsiveness down to `360px`.

---

## 3. Upgrade Implementation Plan

1. **Database, Session & Security Layer:** `db/migrations/001_init.sql`, `src/lib/db/repository.ts`, `src/lib/security/session.ts`, `src/lib/security/rateLimit.ts`, `src/lib/agent/confirmationStore.ts`.
2. **AI, Verification & Scoring Layer:** `src/lib/tools/verifyCompanyGithub.ts`, `src/lib/tools/scoreRoleFit.ts`, `src/lib/tools/searchRoles.ts`, `src/lib/agent/planner.ts`, `src/lib/agent/orchestrator.ts`, `src/lib/agent/critic.ts`.
3. **Full-Stack APIs:** `/api/health`, `/api/workspace`, `/api/applications`, `/api/profile`, `/api/assistant`, `/api/agent/run`, `/api/agent/confirm`.
4. **Workspace UI & UX:** Dashboard Overview, Opportunity Discovery filters + Application status actions, 7-stage Application Tracker, AI Career Assistant, extended Profile & Preferences, `src/app/error.tsx`.
5. **Testing & Competition Docs:** `vitest` suite, 10-case `eval/runEval.ts`, `vercel.json`, `README.md`, `OPEN_INNOVATION_SUBMISSION.md`, `JUDGE_TEST_REPORT.md`, `DEMO_SCRIPT.md`.
