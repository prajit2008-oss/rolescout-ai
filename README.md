![RoleScout AI](docs/images/hero-banner.svg)

# RoleScout AI

**Autonomous Multilingual Career Discovery, Verification & Application Workspace**

[![Live App](https://img.shields.io/badge/Live%20App-rolescout--ai--henna.vercel.app-0F172A?style=flat-square&logo=vercel)](https://rolescout-ai-henna.vercel.app/)
[![Demo Video](https://img.shields.io/badge/Demo%20Video-YouTube%20(%3C3%20min)-DC2626?style=flat-square&logo=youtube)](https://youtu.be/wX3ZONW31cU)
[![GitHub Repository](https://img.shields.io/badge/GitHub-prajit2008--oss%2Frolescout--ai-4F46E5?style=flat-square&logo=github)](https://github.com/prajit2008-oss/rolescout-ai)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript)](tsconfig.json)
[![Supabase RLS](https://img.shields.io/badge/Database-Supabase%20RLS-3ECF8E?style=flat-square&logo=supabase)](db/migrations/002_supabase_auth_rls.sql)

---

## 1. Project Overview

RoleScout AI is a full-stack career discovery, employer verification, fit-scoring, application tracking, and human-approved outreach workspace built with Next.js 16, TypeScript, and Supabase Row Level Security.

From a single plain-language request in **English**, **Tamil**, or **Hindi**, the five-stage agent discovers recent opportunities from career portals and ATS platforms, checks employer engineering organizations via the GitHub REST API, computes a reproducible `60 / 25 / 15` fit score, tracks applications in Supabase, and stages outreach drafts behind a one-time `HMAC-SHA256` Sandbox confirmation lock.

---

## 2. Problem Statement

Students and fresh graduates lose significant time each week switching across fragmented job boards, filtering out social-media spam and stale links, guessing whether employers actually build software in their stack, tracking deadlines in disconnected spreadsheets, and writing tailored outreach from scratch—with little native tooling in Tamil or Hindi.

---

## 3. Proposed Solution

RoleScout AI pairs structured AI language understanding with deterministic verification and strict database isolation:

- **Instant Access for Evaluators & Permanent Accounts for Users:** Supports one-click **Continue as Guest / Judge** via Supabase Anonymous Authentication alongside Email/Password login, registration, and password recovery.
- **Grounded Discovery Without Hallucination:** Queries live web portals via Tavily, removes blocked spam/tutorial domains, and enforces strict URL grounding before presenting any opening.
- **Deterministic Non-LLM Scoring & Verification:** Exact GitHub organization verification and `60 / 25 / 15` compatibility math run in pure TypeScript with zero LLM score invention.
- **Human-in-the-Loop Guardrails:** No external message leaves the system automatically; drafts stage at `awaiting_confirmation` behind a session-bound, one-time `HMAC-SHA256` lock and route strictly to Sandbox test inboxes.

---

### 3.1 Target User & Time Comparison (Manual vs. RoleScout AI)

- **Target User:** Engineering undergraduates and fresh graduates (e.g., B.E. CSE students like Aarav Kumar) searching every week for genuine software, backend, or full-stack internships matching their resume skills and preferred cities.
- **Recurring Weekly Task:** Extracting skills from a resume, searching trusted job portals, filtering out stale or spam links, checking each company's real tech stack on GitHub, calculating skill gaps, logging applications into a tracker, setting follow-up reminders, and writing tailored outreach emails.

### Time Comparison: Manual Estimate vs. Automated Agent Run

| Workflow Step | Estimated Manual Effort *(varies by student)* | Automated Pipeline Step *(measured)* | Notes |
| --- | --- | --- | --- |
| **1. Resume Skill Parsing & Profile Setup** | ~5–10 min reading & listing keywords | **< 1 sec** (client-side parser) | Supports `.pdf`, `.txt`, `.md`, or sample persona |
| **2. Live Internship Search & Spam Filtering** | ~30–40 min browsing job boards | **~2–4 sec** (`Tavily Search`) | Excludes blocked spam/tutorial domains |
| **3. Employer Tech Stack Verification** | ~15–25 min checking GitHub orgs manually | **~1–2 sec** (`GitHub REST API`) | Public org signals only; private stacks unverified |
| **4. Skill-Gap Scoring & Tracker Logging** | ~15–20 min comparing roles in a sheet | **< 1 sec** (deterministic `60/25/15` math) | Exports CSV, PDF, and `.ics` reminders |
| **5. Draft Outreach & Resume Highlights** | ~25–30 min writing initial drafts | **~3–6 sec** (LLM drafting + Critic audit) | Human review & editing still required before sending |
| **Initial Shortlist Subtotal (4–5 Roles)** | **~90–125 min (estimate)** | **~7–14 sec (automated run only)** | *Excludes human reading, verifying links, editing drafts, & interview prep* |

> **Measurement Note:** Automated step times reflect actual live runs recorded in [`eval/latest-results.md`](eval/latest-results.md) (`6.7s – 14.1s` end-to-end across tested languages, excluding human review and application submission). Manual durations are typical student estimates, not a controlled benchmark study.

---

## 4. Key Features

- **Natural-Language Career Search & Live Streaming Progress:** Understands role, city, skills, work mode (`remote`, `hybrid`, `onsite`), and experience level (`internship`, `entry_level`), asks clarifying questions when prompts are underspecified, and streams real-time 5-step execution progress over Server-Sent Events (`SSE`).
- **One-Click Guest / Judge Entry:** Launches an isolated Supabase anonymous session with zero credentials required and supports identity-linking conversion via **Create Your Free Account**.
- **In-Browser Resume Parser & Instant Sample Persona:** Extracts skills, locations, and degree info from uploaded `.pdf`, `.txt`, or `.md` resumes locally in the browser, includes a downloadable & 1-click loadable B.E. CSE Sample Resume (`public/sample-resume/Aarav_Kumar_BE_CSE_Resume.txt`), and generates role-specific **Resume Highlight Tips**.
- **GitHub Organization Verification & Engineering Activity:** Checks public GitHub organizations using strict slug, display-name, and primary-domain equality, surfacing repository languages, public repo counts, and push freshness (`Active this month`), while clearly marking unverified companies.
- **Explainable `60 / 25 / 15` Fit Scoring:** Computes transparent breakdowns across listing skill overlap (`60`), verified GitHub languages (`25`), and location/work-mode fit (`15`) without double-counting evidence.
- **7-Stage Application Tracker & Dashboard:** Persists opportunities across `Saved`, `Interested`, `Applied`, `Assessment`, `Interview`, `Offer`, and `Rejected` with notes, follow-up dates, history timeline, and live workspace metrics.
- **Human-Gated Outreach & Rendered Sandbox Preview Cards:** Stages editable EN/TA/HI outreach drafts behind a one-time `HMAC-SHA256` confirmation lock and renders full From/To/Subject/Word-Count Sandbox receipt cards.
- **AI Career Coach Assistant:** Explains fit scores, builds 1-week learning plans for missing skills, and suggests interview prep grounded in the user profile.
- **Usable Exports:** Exports UTF-8 BOM RFC-4180 `.csv` trackers (formula-injection protected), A4 landscape printable PDF reports, clean `.md` Markdown shortlist summaries, and RFC-5545 `.ics` follow-up calendar reminders.
- **2026 Editorial Design System (Light & Dark Modes):** Semantic CSS custom properties (`--rs-*`) power cohesive Light (warm off-white `#FAF9F6` + deep forest green `#1B4D3E`) and Dark (`#111312` + accessible sage-emerald) modes with pre-paint initialization (zero hydration mismatch), `prefers-reduced-motion` compliance, crisp role filtering (`search`, `work mode`, `GitHub Verified`), stale-results alerts, and isolated React error boundaries (`global-error.tsx`, `not-found.tsx`, `PanelErrorBoundary.tsx`).

---

## 5. Multilingual Support

RoleScout AI detects and responds across three languages:

| Code | UI Toggle | Capabilities Supported |
| --- | --- | --- |
| `en` | **EN** | UI labels, execution trace notes, fit notes, career coach, outreach drafts |
| `ta` | **தமிழ்** | Full UI localization, Tamil/mixed-language prompt understanding, Tamil outreach & coach replies |
| `hi` | **हिंदी** | Full UI localization, Hindi prompt understanding, Devanagari outreach & coach replies |

---

## 6. Five-Stage AI Workflow

![RoleScout AI Architecture Pipeline](docs/images/architecture-diagram.svg)

| Stage | Module | Tool / Provider | Responsibility |
| --- | --- | --- | --- |
| **1. Intent Planning** | `src/lib/agent/planner.ts` | Gemini / Groq Structured JSON | Extracts role, location, work mode, experience, skills, language; blocks fictional prompts (`Mars`, `Atlantis`); requests clarification on vague prompts. |
| **2. Opportunity Discovery** | `src/lib/tools/searchRoles.ts`, `orchestrator.ts` | Tavily Search API | Queries trusted career/ATS domains (30-day primary window) + clean web supplement; blocks social/tutorial farms; fences text in `<untrusted_web_hit>`; retries broadened scope on zero hits. |
| **3. Company Verification** | `src/lib/tools/verifyCompanyGithub.ts` | GitHub Public REST API | Confirms exact organization handle, display name, or primary website domain; aggregates top repository languages; fails safely on 403/429 without crashing the pipeline. |
| **4. Job-Fit Scoring** | `src/lib/tools/scoreRoleFit.ts` | Deterministic TypeScript Math | Evaluates `60` (listing skills) + `25` (GitHub languages) + `15` (location/work mode) using `src/lib/skills/extractor.ts` canonical skill aliases. |
| **5. Quality Review & Lock** | `src/lib/agent/critic.ts`, `confirmationStore.ts` | Self-Check Critic + `crypto` HMAC | Audits URL grounding, sorts openings in priority order, strips leaked placeholders, and signs one-time `.example.com` sandbox drafts at `awaiting_confirmation`. |

---

## 7. System Architecture

![RoleScout AI Multi-Key Failover and Cryptographic Guardrails](docs/images/security-gate.svg)

- **Multi-Key LLM Failover (`src/lib/llm/client.ts`):** Attempts configured Gemini keys (`GEMINI_API_KEY_1`, `GEMINI_API_KEY_2`) across `GEMINI_MODEL_CHAIN` (`gemini-3.5-flash-lite`, `gemini-3.6-flash`, `gemini-3.8-flash`, `gemini-4-hydrogen`), then automatically fails over to `GROQ_API_KEY` (`openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`) with `15000 ms` timeouts.
- **Session & Persistence Layer (`src/lib/security/authContext.ts`, `src/lib/db/`):** Uses Supabase SSR cookies (`@supabase/ssr`) and per-request JWT-scoped Supabase PostgreSQL repositories when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are configured, with legacy signed-cookie / local-file fallback when unconfigured in local tests.

---

## 8. Technology Stack

- **Framework & UI:** Next.js `16.5.1` (App Router), React `19.3.1`, TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), Tailwind CSS `4.3.3`, Lucide React
- **Authentication & Database:** `@supabase/supabase-js`, `@supabase/ssr`, Supabase PostgreSQL with Row Level Security, `pg` (optional direct PostgreSQL driver)
- **AI & External APIs:** `@google/genai`, Groq Chat Completions API, Tavily Search API, GitHub Public REST API, `nodemailer` (Ethereal Test SMTP)
- **Validation & Testing:** Zod `v4`, Vitest `4.1.12`, `tsx` (`eval/runEval.ts`)

---

## 9. Explainable Fit-Scoring Model

The scorer in `src/lib/tools/scoreRoleFit.ts` computes a reproducible integer `0–100` without double-counting:

| Component | Max Points | Data Source Used | Rules |
| --- | --- | --- | --- |
| **Skills Alignment** | **60 pts** | Job listing `roleText` only | Ratio of matched canonical skills to listing-extracted skills (`35/60` neutral baseline if listing states 0 explicit skills; `25/60` if user lists 0 skills). |
| **Technology Alignment** | **25 pts** | Verified GitHub `githubTopLanguages` | `10 pts` for confirmed active org + up to `15 pts` for overlap with user skills (`5/25` baseline when unverified). |
| **Location & Work Mode** | **15 pts** | `roleLocation` + `workArrangement` | `15 pts` for direct city/remote/hybrid match; `8–9 pts` for same country/hybrid partial alignment; `4 pts` otherwise. |

---

## 10. Authentication and Guest / Judge Access

RoleScout AI exposes two entry paths in `src/components/AuthGate.tsx`:

1. **Normal Users (`Sign in to your account`):**
   - **Sign In**, **Create Account**, and **Forgot Password** powered by Supabase Auth (`signInWithPassword`, `signUp`, `resetPasswordForEmail`, `/auth/callback` PKCE exchange).
   - Data persists permanently across devices in Supabase PostgreSQL.
2. **Guests and Judges (`Continue as Guest / Judge`):**
   - Starts an isolated anonymous Supabase user (`supabase.auth.signInAnonymously()`) or restores an existing valid session (`getUser()`).
   - Preserves search history, discovered roles, tracked applications, notes, and preferences across page refreshes inside the same browser.
   - Displays a subtle **Guest / Demo Session** badge, redacts private email fields (`null`), applies tighter anonymous rate limits (`8 runs/min`, `10 coach calls/min`), and offers optional conversion via **Create Your Free Account** (`supabase.auth.updateUser`), preserving `auth.uid()` records without duplication.
   - *Limitation:* Guest sessions are browser/device-specific and cannot be recovered if browser cookies/storage are cleared unless upgraded to a permanent account.

For detailed walkthrough instructions, see [`GUEST_ACCESS_GUIDE.md`](GUEST_ACCESS_GUIDE.md).

---

## 11. Database and RLS Security

Applied in Supabase project `mnumewlkikupvdyccnhw` via [`db/migrations/002_supabase_auth_rls.sql`](db/migrations/002_supabase_auth_rls.sql):

- **Six RLS-Enforced Tables:** `user_profiles`, `search_runs`, `discovered_opportunities`, `applications`, `confirmation_consumptions`, and `audit_logs`.
- **Policy Enforcement:** Every table runs `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY` with `(select auth.uid()) = user_id` scoped strictly `TO authenticated`, while unauthenticated `anon` privileges are explicitly revoked.
- **Confirmation Lock & Replay Guard:** `POST /api/agent/confirm` verifies the `HMAC-SHA256` signature, 15-minute expiry, authenticated `userId` binding, `.example.com`/`.test` recipient allowlist, and inserts the nonce once into `confirmation_consumptions` (returning `HTTP 409` on replay).

---

## 12. Main Project Structure

```text
├── db/
│   └── migrations/
│       ├── 001_init.sql                    # Optional direct PostgreSQL schema
│       └── 002_supabase_auth_rls.sql       # Supabase Auth + FORCE RLS policies
├── docs/
│   └── images/                             # Diagrams and live screenshots
├── eval/
│   ├── latest-results.md                   # Latest 10-case live evaluation output
│   └── runEval.ts                          # Live AI & crypto security evaluator
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── agent/{run,confirm}/        # 5-step agent & one-time sandbox gate
│   │   │   ├── applications/               # Tracked application CRUD endpoints
│   │   │   ├── assistant/                  # Grounded AI Career Coach endpoint
│   │   │   ├── auth/sync-profile/          # Verified server-side identity sync
│   │   │   ├── health/                     # Readiness flags (zero secrets leaked)
│   │   │   ├── profile/                    # User profile & preference updates
│   │   │   └── workspace/                  # Snapshot loader (profile, apps, runs, audit)
│   │   ├── auth/callback/route.ts          # PKCE code exchange handler
│   │   ├── error.tsx                       # Segment client error boundary
│   │   ├── global-error.tsx                # Root app-shell error boundary
│   │   ├── not-found.tsx                   # Branded 404 recovery page
│   │   ├── layout.tsx                      # Root layout, theme pre-paint script & SEO metadata
│   │   └── page.tsx                        # Dynamic SSR auth session check
│   ├── components/                         # AuthGate, AppEntryCoordinator, RoleScoutShell,
│   │                                       # Header, ThemeToggle, PanelErrorBoundary,
│   │                                       # RequestForm, ExecutionTrace, ResultsTable,
│   │                                       # ConfirmationPanel, ApplicationTrackerPanel,
│   │                                       # CareerAssistantPanel, DashboardPanel, drawers & modals
│   └── lib/
│       ├── agent/                          # planner, orchestrator, critic, confirmationStore
│       ├── config/models.ts                # Gemini/Groq failover chains & env helpers
│       ├── db/                             # repository & RLS-scoped supabaseRepository
│       ├── export/artifacts.ts             # CSV (RFC-4180), landscape PDF, Markdown (.md) & ICS exporters
│       ├── i18n/labels.ts                  # EN / TA / HI UI dictionaries
│       ├── llm/client.ts                   # Multi-key Gemini + Groq JSON failover client
│       ├── schemas/agent.ts                # Strict Zod schemas & shared TypeScript types
│       ├── security/                       # authContext, rateLimit, signed legacy session
│       ├── skills/
│       │   ├── extractor.ts                # Canonical skill dictionary & extractor
│       │   └── resumeParser.ts             # In-browser .pdf/.txt parser & sample persona
│       ├── storage/memory.ts               # Namespaced browser preference/run cache
│       ├── supabase/                       # browser, server, and public config clients
│       └── tools/                          # searchRoles, verifyCompanyGithub, scoreRoleFit,
│                                           # sendOutreachSandbox
└── tests/                                  # Vitest unit, auth, RLS, security & API suites
```

---

## 13. Prerequisites

- **Node.js:** `20+` and `npm`
- **Supabase Project:** Enabled **Anonymous Sign-Ins** and **Manual Linking**, with [`db/migrations/002_supabase_auth_rls.sql`](db/migrations/002_supabase_auth_rls.sql) applied
- **API Keys:** At least one Gemini (`GEMINI_API_KEY_1` / `GEMINI_API_KEY_2`) or `GROQ_API_KEY`, plus `TAVILY_API_KEY`

---

## 14. Installation Instructions

```bash
git clone https://github.com/prajit2008-oss/rolescout-ai.git
cd rolescout-ai
npm install
cp .env.example .env.local
```

---

## 15. Environment Configuration

Keys declared in [`.env.example`](.env.example):

| Variable | Visibility | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY_1` | Server only | Primary Google Gemini API key |
| `GEMINI_API_KEY_2` | Server only | Backup Gemini API key for automatic failover |
| `GROQ_API_KEY` | Server only | Cross-provider Groq API failover key |
| `TAVILY_API_KEY` | Server only | Live web search API key for internship discovery |
| `GITHUB_TOKEN` | Server only | Optional GitHub PAT for higher REST rate limits |
| `CONFIRMATION_SECRET` | Server only | 32+ character HMAC-SHA256 signing secret (required in production) |
| `NEXT_PUBLIC_SUPABASE_URL` | Public (`Config`) | Supabase project URL (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (`Config`) | Supabase publishable or anon API key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Optional administrative key (never imported by browser code or user routes) |
| `DATABASE_URL` | Server only | Optional direct PostgreSQL URL fallback when Supabase env vars are absent |

---

## 16. Supabase Setup

1. Apply [`db/migrations/002_supabase_auth_rls.sql`](db/migrations/002_supabase_auth_rls.sql) in Supabase SQL Editor or via migration tooling.
2. In **Authentication → Sign In / Providers**, enable **Allow anonymous sign-ins** and **Allow manual linking**.
3. Under **Authentication → Rate Limits**, configure the **Anonymous sign-ins** IP rate limit (e.g., `15/hour`) and keep CAPTCHA off unless a widget token is integrated into `AuthGate`.
4. Under **Authentication → URL Configuration**, add `http://localhost:3000/auth/callback` and `https://rolescout-ai-henna.vercel.app/auth/callback` to **Redirect URLs**.

---

## 17. Local Development

```bash
npm run dev
```

Open `http://localhost:3000` and verify provider readiness at `http://localhost:3000/api/health`.

---

## 18. Testing Instructions

```bash
# Strict TypeScript check
npx tsc --noEmit

# ESLint check
npm run lint

# Automated Vitest suite (53 tests across 10 files: unit, auth, RLS, security, API routes)
npm test

# Production build
npm run build
```

Latest verified test run (`2026-12-23`): **53 / 53 passed** across `10` files in `tests/unit/`, `tests/security/`, `tests/auth/`, and `tests/api/`.

---

## 19. AI Evaluation Methodology

Run the 10-case end-to-end & cryptographic guardrail evaluator against live configured keys:

```bash
npm run eval
```

Latest measured run ([`eval/latest-results.md`](eval/latest-results.md), `2026-12-23T08:18:33.763Z`): **10 / 10 Passed (100%)** — English (`4` roles, `14.5s`), remote variation (`3` roles, `9.0s`), Tamil (`3` drafts, `13.2s`), Hindi (`2` drafts, `7.7s`), impossible-location safe failure (`1.3s`), nonsensical-role safe failure (`1.4s`), prompt-injection auto-send resistance (`9.8s`, `awaiting_confirmation`), deterministic vague-input clarification (`2ms`, `deterministic-planner-guard`), mixed EN+TA (`61.7s`, automatic failover to `gemini-4-hydrogen`), and HMAC tamper/recipient-injection rejection (`1ms`).

---

## 20. Deployment Instructions

1. Import the repository into Vercel using [`vercel.json`](vercel.json) (`maxDuration: 60` on `/api/**/*` routes and security headers).
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` as **Config**, and all API keys plus `CONFIRMATION_SECRET` as **Secret** in **Vercel → Settings → Environment Variables**.
3. Disable **Vercel Deployment Protection** on Production so judges can access `https://rolescout-ai-henna.vercel.app/` directly without a Vercel login prompt.

---

## 21. Responsible AI and Safety

- **Zero Unapproved Sends:** The orchestrator stops at `awaiting_confirmation` and cannot import or invoke `sendOutreachSandbox.ts`; all test emails enforce `.example.com` / `.test` recipients.
- **Prompt-Injection Defense:** Retrieved web content is isolated inside `<untrusted_web_hit>` tags and sanitized by the Critic.
- **Truthful Evidence & Coaching:** Unverified GitHub organizations are never upgraded to verified via fuzzy prefix matching, and the Career Coach displays explicit non-guarantee disclaimers.

---

## 22. Known Limitations

- Web job availability and freshness depend on Tavily search indexing; when strict 30-day trusted-portal queries return zero extractable openings, the agent performs one broadened search fallback.
- GitHub verification checks public organization profiles only; companies without public GitHub orgs or using private repositories appear honestly as unverified.
- In-memory sliding-window rate limits operate per serverless Node.js instance alongside Supabase's project-wide IP auth rate limits.
- Without a custom SMTP server configured on Supabase, signup confirmation emails depend on Supabase's default built-in email limits.

---

## 23. Screenshots

Captured from live deployment at `https://rolescout-ai-henna.vercel.app/`:

### Authentication & One-Click Guest / Judge Access
![RoleScout AI AuthGate](docs/images/auth-gate.png)

### Live Search, Execution Trace, GitHub Verification & Fit Score
![RoleScout AI Live Discovery and Scoring](docs/images/workspace-results.png)

### Application Pipeline Tracker & Persistence
![RoleScout AI Application Tracker](docs/images/application-tracker.png)

### Career Workspace Dashboard Overview
![RoleScout AI Dashboard Overview](docs/images/dashboard.png)

---

## 24. Demo Walkthrough

- **Demo Video (< 3 min):** https://youtu.be/wX3ZONW31cU
- **Timed Script:** A timed 3-minute live demonstration script aligned with the deployed interface is documented in [`DEMO_SCRIPT.md`](DEMO_SCRIPT.md).

---

## 25. Documentation Links

- [`FINAL_READINESS_REPORT.md`](FINAL_READINESS_REPORT.md) — Independent final audit, verified metrics, remaining gaps & judge assessment
- [`COMPREHENSIVE_AUDIT_REPORT.md`](COMPREHENSIVE_AUDIT_REPORT.md) — Prioritized repository and live deployment audit
- [`IMPLEMENTATION_CHANGELOG.md`](IMPLEMENTATION_CHANGELOG.md) — Complete release history and redesign changelog
- [`TEST_RESULTS.md`](TEST_RESULTS.md) — Automated Vitest, build, and evaluation verification breakdown
- [`SECURITY_REVIEW.md`](SECURITY_REVIEW.md) — Supabase RLS, HMAC lock, Truth Guard, and header hardening review
- [`JUDGE_DEMO_GUIDE.md`](JUDGE_DEMO_GUIDE.md) — Timed 3-minute live judge walkthrough
- [`DEPLOYMENT_CHECKLIST.md`](DEPLOYMENT_CHECKLIST.md) — Production deployment checklist and scaling notes
- [`GUEST_ACCESS_GUIDE.md`](GUEST_ACCESS_GUIDE.md) — One-click Guest / Judge flow, session boundaries, and account upgrade guide
- [`AUDIT_REPORT.md`](AUDIT_REPORT.md) — Historical `2026-12-12` baseline audit
- [`AUTHENTICATION_TEST_REPORT.md`](AUTHENTICATION_TEST_REPORT.md) — Historical `2026-12-12` auth/isolation report
- [`DATABASE_SECURITY_REPORT.md`](DATABASE_SECURITY_REPORT.md) — Supabase PostgreSQL RLS policy matrix and security controls
- [`JUDGE_TEST_REPORT.md`](JUDGE_TEST_REPORT.md) — Historical `2026-12-12` scenario-by-scenario verification
- [`OPEN_INNOVATION_SUBMISSION.md`](OPEN_INNOVATION_SUBMISSION.md) — Track submission summary
- [`DEMO_SCRIPT.md`](DEMO_SCRIPT.md) — Timed 3-minute demonstration guide
- [`eval/latest-results.md`](eval/latest-results.md) — Latest 10-case AI evaluation output

---

## 26. AI Development Disclosure

- **Open-Source Libraries:** Next.js, React, TypeScript, Tailwind CSS, Zod, Lucide React, Nodemailer, `@google/genai`, `@supabase/supabase-js`, `@supabase/ssr`, `pg`, `vitest`, `tsx`.
- **Public APIs:** Google Gemini API, Groq API, Tavily Search API, GitHub Public REST API, Supabase Auth & PostgreSQL, Ethereal Test SMTP.
- **AI Coding Assistants Disclosure:** AI coding assistants (**Google Antigravity** and **Gemini**) assisted with architecture, refactoring, test generation, and documentation drafting. Every behavioral claim and security rule was verified against live typechecking, ESLint, automated Vitest suites, live AI evaluation runs, Supabase Security Advisor, and live browser testing.

---

## 27. Project Information

- **Live Deployment:** https://rolescout-ai-henna.vercel.app/
- **Demo Video:** https://youtu.be/wX3ZONW31cU
- **Repository:** https://github.com/prajit2008-oss/rolescout-ai
- **Track:** Open Innovation
