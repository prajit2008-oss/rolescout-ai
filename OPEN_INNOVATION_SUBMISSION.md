# RoleScout AI — Open Innovation Track Submission

**Live Application:** https://rolescout-ai-henna.vercel.app/  
**Demo Video (< 3 min):** https://youtu.be/wX3ZONW31cU  
**GitHub Repository:** https://github.com/prajit2008-oss/rolescout-ai  
**Track:** Open Innovation

---

## Problem Statement
College engineering students and fresh graduates spend hours weekly sorting through fragmented job boards, spam social-media reposts, and stale internship listings—struggling to tell whether employers actually build software in their stack, compare resume overlap objectively, track applications cleanly, and write outreach in English, Tamil, or Hindi.

## Target Users
1. **Undergraduate engineering students** seeking verified software and technical internships.
2. **Fresh graduates** needing explainable skill-gap analysis and realistic next-step guidance.
3. **Multilingual learners** using English, Tamil (`தமிழ்`), or Hindi (`हिंदी`).
4. **Hackathon judges / evaluators** via one-click **Continue as Guest / Judge** access with zero credentials.

## Proposed Solution
RoleScout AI combines a five-stage AI pipeline with deterministic verification tools and Supabase Row Level Security inside one unified workspace:
- **Discover & Outreach:** Understands plain-language EN/TA/HI requests, searches career portals & ATS boards via Tavily, verifies exact employer GitHub organizations, scores compatibility deterministically (`60 / 25 / 15` without double-counting), and stages outreach drafts behind a one-time `HMAC-SHA256` Sandbox lock.
- **Dashboard Overview:** Displays real persisted metrics (`Discovered Roles`, `Saved Opportunities`, `Active Applications`, `Follow-Ups Scheduled`) and security audit events.
- **7-Stage Application Tracker:** Persists opportunities across `Saved → Interested → Applied → Assessment → Interview → Offer → Rejected` in Supabase PostgreSQL with notes, follow-up dates, history timeline, and CSV / landscape PDF / `.ics` exports.
- **AI Career Coach:** Explains scores, creates 1-week learning priorities, and suggests interview topics grounded in the user profile without fabricating placement guarantees.

## Verified Quality & Security Metrics
- **TypeScript & Lint:** `0` TS errors (`strict: true`, `noUncheckedIndexedAccess: true`), `0` ESLint warnings.
- **Automated Vitest Suite (`npm test`):** `49 / 49` tests passing across `10` test files (scoring math, GitHub matching & repo/issue signals, Tavily filtering, export safety/alignment, resume parsing & SSE streaming, Ghost-Job/Scam detector, Truth-Guard resume audit, Watchlist/net-new diff, prompt-injection & HMAC guardrails, Supabase Auth `401` enforcement & RLS scoping, API integration).
- **Live 10-Case AI Evaluation (`npm run eval`, `2026-12-23`):** `9 / 10 (90%)` passed across EN, TA, HI, mixed-language, clarification (`gemini-key-1` → `gemini-key-2` failover), safe failure, and HMAC crypto security; Case 7 (prompt-injection auto-send) failed safely with `failed_safely, pending=false` (zero auto-send, no security bypass). Prior `2026-12-12` run passed `10 / 10 (100%)`.
- **Live Browser QA (`https://rolescout-ai-henna.vercel.app/`):** Verified Guest / Judge instant login, live Bengaluru Python search, GitHub org verification, Application Tracker status updates, full page reload persistence, and `375x812` mobile responsiveness with `0` console or HTTP `4xx`/`5xx` errors.
