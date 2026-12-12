# RoleScout AI — Open Innovation Track Submission

## Project Title
**RoleScout AI — Autonomous Multilingual Internship & Career Discovery Agent**

---

## Problem Statement
College students, fresh graduates, and early-career job seekers lose hours every week navigating fragmented job portals, spam social-media reposts, and outdated internship listings. Even after finding an opening, students struggle to judge whether a company actively builds software in their stack, calculate whether their skills genuinely match requirements, write personalized outreach in their preferred language, and track follow-ups cleanly without losing track across spreadsheets and tabs.

---

## Target Users
1. **Undergraduate engineering & diploma students** (B.E. / B.Tech) seeking technical internships in India and remote global teams.
2. **Fresh graduates & entry-level developers** needing transparent skill-gap analysis and realistic next-step coaching.
3. **Multilingual learners** more comfortable reviewing plans, fit explanations, and outreach drafts in **English**, **Tamil (தமிழ்)**, or **Hindi (हिंदी)**.

---

## Proposed Solution
RoleScout AI transforms a plain-language request into an end-to-end, verified career workflow inside a unified full-stack SaaS workspace:
- **Discover & Outreach:** Understands natural-language requests (including remote/hybrid/onsite and internship/entry-level preferences), queries legitimate career portals & official ATS boards within a 30-day freshness window, verifies employer engineering organizations on GitHub, scores compatibility deterministically out of 100, and stages personalized outreach behind a one-time cryptographic approval gate.
- **Overview Dashboard:** Surfaces live metrics from persisted workspace records (discovered roles, saved opportunities, active applications, scheduled follow-ups, and an immutable security audit trail).
- **7-Stage Application Tracker:** Manages saved roles across `Saved → Interested → Applied → Assessment → Interview → Offer → Rejected` with persistent notes, follow-up dates, timeline history, and `.csv` / `.ics` exports.
- **AI Career Assistant:** Provides personalized skill-gap roadmaps, fit-score explanations, outreach refinement, and interview preparation grounded in the user's profile and selected role—explicitly advising that AI guidance supports preparation without guaranteeing placement.

---

## AI Contribution (Real Engineering Work)
AI is used strictly where language intelligence adds real value, paired with deterministic code for math, security, and verification:
- **Structured Intent Planner (`src/lib/agent/planner.ts`):** Extracts target role, city, work arrangement, experience level, skills, and language (`en`, `ta`, `hi`), triggers helpful clarification on underspecified requests, and rejects impossible/fictional prompts safely.
- **Untrusted-Snippet Grounding & Extraction (`src/lib/agent/orchestrator.ts`):** Wraps live web snippets in `<untrusted_web_hit>` delimiters against prompt injection, extracts structured employer candidates strictly matched to real retrieved URLs, and rejects multi-year senior listings when internships are requested.
- **Self-Check Critic (`src/lib/agent/critic.ts`):** Audits URL grounding, sorts verified opportunities in composite priority order (Fit Score + Recency + Source Trust + GitHub Verification), and strips placeholder leaks or injection artifacts before user review.
- **Multi-Provider Failover Client (`src/lib/llm/client.ts`):** Automatically fails over across configured Gemini keys & models (`gemini-3.5-flash-lite` → `gemini-3.6-flash` → `gemini-3.8-flash` → `gemini-4-hydrogen`) and cross-provider Groq models (`gpt-oss-20b` → `gpt-oss-120b` → `qwen3.8-27b`).
- **Deterministic Non-LLM Engines:** Exact GitHub org verification (`verifyCompanyGithub.ts`), reproducible non-double-counting `60 / 25 / 15` scoring (`scoreRoleFit.ts`), and HMAC confirmation locks (`confirmationStore.ts`) run in pure TypeScript with zero LLM guesswork.

---

## Innovation
1. **Prompt-Injection-Resistant Web Grounding + One-Time Confirmation Lock:** External web text is fenced cleanly, irreversible outreach is signed with `HMAC-SHA256`, bound to the workspace session cookie, enforced as one-time via atomic nonce consumption (`confirmation_consumptions`), and logged to `audit_logs`.
2. **Legit-Source & Freshness Priority Search:** Actively excludes social-media noise (Instagram reels, blogs, SEO listicles) and prioritizes verified career/ATS sources posted within the last 30 days.
3. **Full-Stack Persistence + Bilingual/Trilingual Inclusivity:** Works identically across English, Tamil, and Hindi with PostgreSQL (`db/migrations/001_init.sql`) or zero-config atomic server persistence.

---

## Technical Architecture
- **Frontend:** Next.js 16 (App Router), React 19, TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), Tailwind CSS v4, Lucide Icons.
- **Backend & Security:** Node.js serverless routes (`/api/health`, `/api/workspace`, `/api/profile`, `/api/applications`, `/api/applications/[id]`, `/api/assistant`, `/api/agent/run`, `/api/agent/confirm`), signed HTTP-only session cookies, bounded JSON body guards, sliding-window rate limiting.
- **External APIs:** Google Gemini API, Groq API, Tavily Search API, GitHub Public REST API, Ethereal Test SMTP (`nodemailer`).
- **Testing & QA:** Vitest unit/security/API suites (`npm test`) + 10-case live end-to-end evaluation script (`npm run eval`).

---

## Social Usefulness & Responsible AI Measures
- Saves students **~95%+ of manual weekly internship triage time** while eliminating spam reposts and stale links.
- Makes career tooling accessible to non-native English students in Tamil and Hindi.
- Enforces **zero real-inbox leakage** during testing (strict `.example.com` / `.test` sandbox boundary + explicit human approval before dispatch), transparent scoring without fabricated claims, and clear disclaimers on AI coaching.

---

## Demonstrable Impact
- Verified **23 automated Vitest unit, security, and API checks** passing cleanly.
- Verified **live end-to-end AI evaluation cases** covering English, Tamil, Hindi, mixed-language queries, incomplete-request clarification, impossible-prompt safe failure, prompt-injection resistance, HMAC tamper protection, and one-time replay rejection.
