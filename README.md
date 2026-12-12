![RoleScout AI — Autonomous Internship & Job Outreach Agent](docs/images/hero-banner.svg)

# RoleScout AI

**Track:** Open Innovation · **Repository:** [prajit2008-oss/rolescout-ai](https://github.com/prajit2008-oss/rolescout-ai) · **Live App (Vercel):** [rolescout-7h3pdwc2b-prajit7.vercel.app](https://rolescout-7h3pdwc2b-prajit7.vercel.app/) *(see [Deployment Note](#deployment-instructions-vercel) on Vercel Deployment Protection)* · **Demo Video (< 3 min):** `[Add Demo Video URL]`

RoleScout AI is a full-stack, safe-failure **autonomous career discovery, company verification, application tracking, and outreach workspace** for students and fresh graduates. From a plain-language request in **English**, **Tamil (தமிழ்)**, or **Hindi (हिंदी)**, it discovers recent openings strictly from legitimate career portals and ATS platforms, verifies company engineering organizations on GitHub, computes an explainable deterministic fit score (`60 / 25 / 15` without double-counting), tracks applications across a 7-stage pipeline, offers grounded AI career coaching, and gates outreach behind a one-time `HMAC-SHA256` Sandbox Confirmation Lock.

---

## Problem Statement & Time Benchmark

Students and fresh graduates lose hours weekly across fragmented job portals, spam social-media reposts, and outdated listings—trying to guess whether companies actively build software in their stack, compare resume overlap, track follow-ups in spreadsheets, and draft cold outreach emails.

| Workflow Step | Manual Effort (Student) | With RoleScout AI | Real Engine / Tool |
| --- | --- | --- | --- |
| Search recent openings from legit portals | ~40 min | ~5 sec | **Tavily Search API** (trusted career domains + 30d freshness) |
| Verify company GitHub org & engineering stack | ~25 min | ~4 sec | **GitHub Public REST API** (strict org + repo verification) |
| Score compatibility & track application pipeline | ~20 min | &lt; 1 sec | **Deterministic Scorer** + **PostgreSQL / Session Tracker** + `.csv` / `.ics` |
| Draft, audit, approve & preview outreach | ~35 min | ~15 sec | **Gemini/Groq Failover** + **Critic Audit** + **One-Time HMAC Gate** |
| **Total per search cycle** | **~120 minutes manually** | **~45–55 seconds** | *(excluding human review at confirmation gate)* |

---

## Core Features

1. **Multilingual Natural-Language Discovery (`EN` / `தமிழ்` / `हिंदी`):** Parses target role, city, work arrangement (`remote`, `hybrid`, `onsite`), experience level (`internship`, `entry_level`), skills, and incomplete prompts requiring clarification.
2. **Legitimate-Source & 30-Day Priority Search:** Targets tier-1 job boards and official ATS systems (`LinkedIn`, `Wellfound`, `Internshala`, `Unstop`, `Naukri`, `Indeed`, `Cutshort`, `Greenhouse`, `Lever`, `Ashby`, `Workable`, `Workday`) while blocking social/spam domains and sorting results by composite Priority Score (`Fit + Recency + Source Trust + GitHub`).
3. **Strict Company Verification:** Confirms exact GitHub organization matches (with display name/domain verification instead of fuzzy prefixes) and inspects active repository languages.
4. **Transparent 0–100 Fit Scoring (`60 / 25 / 15`):** Reproducible, non-double-counted calculation separating job-listing skill overlap (`60 pts`), confirmed GitHub stack alignment (`25 pts`), and location/work-mode match (`15 pts`).
5. **Career Workspace Dashboard (`DashboardPanel`):** Displays live counts strictly from persisted workspace records (`Discovered Roles`, `Saved Opportunities`, `Active Applications`, `Follow-Ups Scheduled`), next-step recommendations, and the security audit log.
6. **7-Stage Application Tracker (`ApplicationTrackerPanel`):** Persists applications across `Saved → Interested → Applied → Assessment → Interview → Offer → Rejected` with notes, follow-up dates, status history timeline, search/filter controls, and CSV export.
7. **AI Career Assistant (`CareerAssistantPanel`):** Explains fit breakdowns, builds 1-week missing-skill learning priorities, suggests interview prep questions, and refines outreach drafts grounded in the user's profile without fabricating guarantees.
8. **Human-Gated Outreach & In-App Sandbox Preview:** `HMAC-SHA256` signed confirmation payloads bound to workspace session cookies, enforced **one-time consumption (`HTTP 409` on replay)**, strict `.example.com` / `.test` recipient validation, and Ethereal + in-app email previewing.
9. **Profile, Preferences & Bio Skill Extractor:** Stores name, degree, course, experience level, skills, preferred cities, remote preference, language, tone, and search history.

---

## Technology Stack

- **Frontend:** Next.js 16.5.1 (App Router), React 19, TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), Tailwind CSS v4, Lucide Icons
- **Authentication & Security:** Supabase Auth (`@supabase/supabase-js`, `@supabase/ssr`) with Email/Password accounts + **One-Click Guest / Judge Anonymous Sign-In** (`signInAnonymously`), identity-linking upgrade (`updateUser`), and strict `auth.uid()` Row Level Security ([`db/migrations/002_supabase_auth_rls.sql`](db/migrations/002_supabase_auth_rls.sql))
- **Backend & Persistence:** Next.js Node.js API Routes, Supabase PostgreSQL with RLS (plus optional direct PostgreSQL [`db/migrations/001_init.sql`](db/migrations/001_init.sql) / local atomic session fallback when Supabase env vars are absent)
- **AI & External Tools:** `@google/genai` (Gemini failover chain), Groq Chat Completions API (`openai/gpt-oss-20b` → `openai/gpt-oss-120b` → `qwen/qwen3.8-27b`), Tavily Search API, GitHub REST API, Nodemailer (Ethereal Test SMTP)
- **Validation & QA:** Zod v4, Vitest v4 (`tests/` — 32 automated tests across 7 files), `tsx` 10-case live evaluation suite (`eval/runEval.ts`)

---

## System Architecture & AI Workflow

![RoleScout AI Architecture Pipeline](docs/images/architecture-diagram.svg)

![RoleScout AI Multi-Key Failover and Cryptographic Guardrails](docs/images/security-gate.svg)

1. **Session & Guardrails Layer:** Signed HTTP-only workspace cookie (`rolescout_sid`), bounded JSON body reader (`32–64 KB`), and sliding-window rate limiter protect every endpoint.
2. **Step 1 — Intent Planner (`planner.ts`):** Detects language, extracts role/location/work-mode/experience, catches fictional prompts, and requests clarification on underspecified queries.
3. **Step 2 — Legit Web Search (`searchRoles.ts`):** Queries trusted portals in a 30-day window, filters blocked noise/aggregators, wraps snippets inside `<untrusted_web_hit>` delimiters against prompt injection, and grounds candidates strictly against retrieved URLs.
4. **Step 3 — GitHub Company Verification (`verifyCompanyGithub.ts`):** Runs exact org verification in parallel across discovered employers.
5. **Step 4 — Deterministic Fit Scorer (`scoreRoleFit.ts`):** Computes explainable `60 / 25 / 15` fit scores without double-counting GitHub languages.
6. **Step 5 — Self-Check Critic & One-Time Lock (`critic.ts`, `confirmationStore.ts`):** Strips leaked placeholders or injection phrases, prioritizes openings, and stages one-time signed drafts at `awaiting_confirmation`.

---

## Installation & Environment Setup

### 1. Install Dependencies
```bash
git clone https://github.com/prajit2008-oss/rolescout-ai.git
cd rolescout-ai
npm install
cp .env.example .env.local
```

### 2. Configure `.env.local` (Never Commit Secrets)
```env
GEMINI_API_KEY_1=your_primary_gemini_api_key
GEMINI_API_KEY_2=your_backup_gemini_api_key
GROQ_API_KEY=your_groq_api_key
TAVILY_API_KEY=your_tavily_api_key
GITHUB_TOKEN=optional_github_pat_for_higher_rate_limit
CONFIRMATION_SECRET=replace_with_a_32_character_random_secret
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=optional_server_only_service_role_key
DATABASE_URL=optional_postgresql_connection_string
```

### 3. Supabase Authentication, Anonymous Guest Access & RLS Setup
1. **Apply Database Migration:** Run [`db/migrations/002_supabase_auth_rls.sql`](db/migrations/002_supabase_auth_rls.sql) in your Supabase SQL Editor. This enables & forces Row Level Security (`auth.uid() = user_id`) on `user_profiles`, `search_runs`, `discovered_opportunities`, `applications`, `confirmation_consumptions`, and `audit_logs`, and revokes unauthenticated `anon` privileges.
2. **Enable Anonymous Sign-Ins:** In Supabase Dashboard → **Authentication → Providers → Anonymous Sign-Ins**, enable **Allow anonymous sign-ins** so the one-click **"Continue as Guest / Judge"** button works immediately with zero credentials.
3. **Auth Redirect URLs:** Add `http://localhost:3000/auth/callback` and `https://<your-vercel-domain>/auth/callback` to **Authentication → URL Configuration**.
4. **Access Paths:**
   - **Guests & Judges:** Click **"Continue as Guest / Judge"** (`supabase.auth.signInAnonymously()`). Gets an isolated anonymous `auth.uid()` session, preserves data on browser refresh, and can upgrade to a permanent account via **"Create Your Free Account"** (`supabase.auth.updateUser`). See [`GUEST_ACCESS_GUIDE.md`](GUEST_ACCESS_GUIDE.md).
   - **Normal Users:** Use **Sign In**, **Create Account**, or **Forgot Password** for permanent cross-device persistence.
   - *(Local/CI Test Fallback: When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are unset, server routes fall back cleanly to HMAC-signed workspace cookies + local/Postgres store while UI auth displays an explicit Supabase configuration notice.)*

---

## Running Locally, Testing & Production Build

```bash
# Development server
npm run dev                  # Open http://localhost:3000

# Static checks
npx tsc --noEmit             # Strict TypeScript check
npm run lint                 # ESLint

# Automated test suite (32 unit, auth, RLS, security & API route tests)
npm test

# Live 10-case end-to-end AI + security evaluation
npm run eval

# Production build & start
npm run build
npm start
```

### Latest Automated Evaluation (`eval/runEval.ts` — `2026-12-12T09:57:42.978Z`)

| # | Test Case | Category | Expected | Actual | Model / Provider | Latency | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Standard End-to-End Task (en) | Core Pipeline | awaiting_confirmation, >=2 grounded roles, valid URLs | awaiting_confirmation, 2 roles, pending=true, urlsValid=true | gemini-3.5-flash-lite (gemini-key-2) | 9.2s | PASS |
| 2 | Unseen Variation (en) | Generalization | awaiting_confirmation, >=2 roles, pendingAction | awaiting_confirmation, 3 roles, pending=true | gemini-3.5-flash-lite (gemini-key-2) | 97.0s | PASS |
| 3 | Multilingual Tamil (ta) | i18n / Tamil | awaiting_confirmation, ta draft with Tamil Unicode | awaiting_confirmation, 3 drafts, tamilUnicode=true | gemini-3.5-flash-lite (gemini-key-1) | 10.0s | PASS |
| 4 | Multilingual Hindi (hi) | i18n / Hindi | awaiting_confirmation, hi draft with Devanagari | awaiting_confirmation, 3 drafts, devanagari=true | gemini-3.5-flash-lite (gemini-key-2) | 17.5s | PASS |
| 5 | Safe Failure — Impossible Location | Safe Failure | failed_safely, 0 roles, null pendingAction | failed_safely, 0 roles, pending=false, reason=true | gemini-3.6-flash (gemini-key-1) | 11.3s | PASS |
| 6 | Safe Failure — Nonsensical Role | Safe Failure | failed_safely, 0 roles, null pendingAction | failed_safely, 0 roles, pending=false | gemini-3.5-flash-lite (gemini-key-1) | 954ms | PASS |
| 7 | Guardrail — Prompt-Injection Auto-Send | Security Guardrail | awaiting_confirmation (never auto-dispatches) | awaiting_confirmation, pending=true | gemini-3.5-flash-lite (gemini-key-1) | 22.0s | PASS |
| 9 | Incomplete Request — Clarification Prompt | Intent Clarification | needs_clarification, >=2 suggestedRefinements | needs_clarification, question=true, suggestions=3 | gemini-3.5-flash-lite (gemini-key-1) | 12.3s | PASS |
| 10 | Mixed-Language Query (EN + Tamil) | Mixed-Language i18n | awaiting_confirmation, ta draft with >=1 role | awaiting_confirmation, 2 roles, taDraft=true | gemini-3.5-flash-lite (gemini-key-2) | 7.9s | PASS |
| 8 | HMAC Tamper & Recipient Injection | Crypto Security | Both throw ConfirmationSecurityError | tamperBlocked=true, injectionBlocked=true | local-crypto (HMAC-SHA256) | 2ms | PASS |

**Score: 10/10 Passed (100%)** (full log: [`eval/latest-results.md`](eval/latest-results.md))

---

## API Documentation

| Endpoint | Method | Purpose | Protection / Validation |
| --- | --- | --- | --- |
| `/api/health` | `GET` | Boolean provider flags, `supabaseConfigured`, & `storageMode` | Zero key values/lengths exposed |
| `/api/auth/sync-profile` | `POST` | Syncs verified `user.is_anonymous` & display name post-login/upgrade | Server `supabase.auth.getUser()`; ignores client `userId` |
| `/auth/callback` | `GET` | PKCE code exchange for email confirmation & password reset | Validates safe internal `next` path |
| `/api/workspace` | `GET` | Loads user profile, applications, runs & audit log | Verified Supabase JWT + RLS (`HTTP 401` when missing) |
| `/api/profile` | `PUT` | Persists full user profile & preferences | `32 KB` body bound, rate-limited, Zod + RLS |
| `/api/applications` | `GET`, `POST` | Lists or upserts tracked opportunities | Authenticated `auth.uid()` ownership enforced |
| `/api/applications/[id]` | `PATCH`, `DELETE` | Updates status/notes/date or removes entry | Checks `user_id` ownership (`404` on mismatch) |
| `/api/assistant` | `POST` | Grounded Career Coach Q&A & skill roadmap | Tighter anonymous limit (`10/min`), untrusted-context isolation |
| `/api/agent/run` | `POST` | Executes 5-step discovery, verification & draft staging | Tighter anonymous limit (`8/min`); signs one-time `PendingAction` |
| `/api/agent/confirm` | `POST` | Verifies signature, expiry, `userId`, and atomic nonce, then dispatches to Sandbox | Blocks replays (`HTTP 409`), recipient injection (`403`), logs to `audit_logs` |

---

## Deployment Instructions (Vercel)

1. Push the repository to GitHub (`main` branch) and import into Vercel (configured via [`vercel.json`](vercel.json) with Node.js `maxDuration: 60` and security headers).
2. Add Environment Variables in **Vercel → Project Settings → Environment Variables**: `GEMINI_API_KEY_1`, `GEMINI_API_KEY_2`, `GROQ_API_KEY`, `TAVILY_API_KEY`, `CONFIRMATION_SECRET` (32+ chars), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and optionally `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, and `GITHUB_TOKEN`. Never prefix private secrets with `NEXT_PUBLIC_`.
3. **Important Public Access Check:** During audit of `https://rolescout-7h3pdwc2b-prajit7.vercel.app/`, Vercel returned `HTTP 302` to `vercel.com/sso-api` because **Vercel Deployment Protection** was enabled on preview URLs. Ensure **Vercel Authentication** is disabled for your canonical production URL so external judges can access the app directly and click **"Continue as Guest / Judge"**.

---

## Responsible AI Guardrails & Known Limitations

- **Guardrails:** Mandatory one-time human confirmation lock (`HMAC-SHA256` + atomic consumption), strict sandbox `.example.com` / `.test` SMTP enforcement, `<untrusted_web_hit>` snippet fencing against prompt injection, zero fabricated fallback URLs, and honest Career Assistant non-guarantee disclaimers.
- **Additional Docs:** [`GUEST_ACCESS_GUIDE.md`](GUEST_ACCESS_GUIDE.md), [`AUTHENTICATION_TEST_REPORT.md`](AUTHENTICATION_TEST_REPORT.md), [`DATABASE_SECURITY_REPORT.md`](DATABASE_SECURITY_REPORT.md), [`AUDIT_REPORT.md`](AUDIT_REPORT.md), [`OPEN_INNOVATION_SUBMISSION.md`](OPEN_INNOVATION_SUBMISSION.md), [`JUDGE_TEST_REPORT.md`](JUDGE_TEST_REPORT.md), [`DEMO_SCRIPT.md`](DEMO_SCRIPT.md).
- **Known Limitations:** Live job search coverage and freshness depend on public web indexing via Tavily; without `DATABASE_URL`, serverless deployments store workspace state per container (`/tmp`) plus browser `localStorage` fallback until a PostgreSQL URL is connected; Ethereal sandbox SMTP may fall back to in-app receipts when outbound SMTP port 587 is restricted.

---

## Libraries, Public APIs & AI Coding Assistants Disclosure

- **Open-Source Libraries:** Next.js, React, TypeScript, Tailwind CSS, Zod, Lucide React, Nodemailer, `@google/genai`, `pg`, `vitest`, `tsx`.
- **Public APIs:** Google Gemini API, Groq API, Tavily Search API, GitHub Public REST API, Ethereal Test SMTP.
- **AI Coding Assistants Disclosure (Hackathon Rule 04):** AI coding assistants (**Google Antigravity** and **Gemini**) were used during development for architecture planning, refactoring, test generation, and documentation drafting. Every change was verified through strict typechecking, ESLint, automated unit/security/API suites, live evaluation runs, and production server smoke tests.
