# RoleScout AI — Comprehensive Audit Report

**Repository:** https://github.com/prajit2008-oss/rolescout-ai  
**Live Deployment:** https://rolescout-ai-henna.vercel.app/  
**Audit Date:** 2026-12-23

## Executive Summary
RoleScout AI is a Next.js 16 (App Router) + React 19 + TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) + Supabase PostgreSQL RLS platform combining live opportunity discovery, public GitHub employer verification, deterministic `60/25/15` scoring, 48-hour Proof-of-Work sprint generation, truth-checked resume rewriting, 3-round live mock interviewing, ghost-job/scam detection, Kanban tracking, and human-approved sandbox outreach in English, Tamil, and Hindi.

## Prioritized Findings & Resolutions

### Critical / High Severity
| ID | Area | Finding | Impact | Status |
| --- | --- | --- | --- | --- |
| **AUD-01** | `src/components/ResultsTable.tsx` | Previous edit duplicated `48h Proof-of-Work`, `Tailor Resume Diff`, and GitHub repo chips **3 times** per role card. | Severe visual clutter and confusing UX on both desktop & mobile. | **Fixed** (`28e8c30`, verified live `1` button/chip set per card). |
| **AUD-02** | `src/lib/db/supabaseRepository.ts` | Concurrent post-send auto-tracking could hit Postgres unique constraint `applications_user_id_source_url_key` (`HTTP 502`). | Failed application logging after sandbox dispatch. | **Fixed** (`736f7b7`, handles `23505` duplicate-key race safely). |
| **AUD-03** | `vercel.json` | Private `/api/*` endpoints lacked explicit `Cache-Control: private, no-store, max-age=0`. | Shared proxy/CDN caching risk for authenticated responses. | **Fixed** in this release. |

### Medium Severity
| ID | Area | Finding | Impact | Status |
| --- | --- | --- | --- | --- |
| **AUD-04** | Landing & First Impression | Unauthenticated users saw a bare white login card instead of a product landing page explaining workflows, scoring, security, and trust. | Judges/visitors could not evaluate product depth before clicking through. | **Fixed** (`src/components/LandingPage.tsx` + embedded `AuthGate`). |
| **AUD-05** | Visual Design System | Inconsistent accent colors (`indigo`, `blue`, `#0B1530`, white surfaces) across internal panels; no monospace font for scores/IDs. | Looked fragmented rather than cohesive enterprise SaaS. | **Fixed** (`globals.css` dark charcoal/slate + emerald + blue tokens, `Plus Jakarta Sans` + `JetBrains Mono`). |
| **AUD-06** | SEO & Crawling | Missing `src/app/robots.ts` and `src/app/sitemap.ts`. | Suboptimal search indexing and missing disallow rules for `/api/` & `/auth/`. | **Fixed** (`src/app/robots.ts`, `src/app/sitemap.ts`). |
| **AUD-07** | Mobile `375x812` | Fit Score breakdown bar truncated `"Tech Stack"` to `"Tech..."` on narrow viewports. | Reduced readability of scoring evidence on phones. | **Fixed** (`grid-cols-1 sm:grid-cols-3`, verified `0px` overflow). |

### Low Severity / Known Operational Limitations
| ID | Area | Limitation | Notes |
| --- | --- | --- | --- |
| **LIM-01** | `src/lib/security/rateLimit.ts` | Sliding-window rate limiting uses per-instance in-memory `Map`. | Effective per warm serverless instance, but not globally synchronized across concurrent Vercel regions. Upgrade to Upstash Redis / Supabase table if scaling to high traffic. |
| **LIM-02** | GitHub REST API | Public-org verification only; rate limits lower when `GITHUB_TOKEN` is unset. | Safe fallback marks unverified employers honestly rather than guessing. |
| **LIM-03** | Supabase Email Confirm | Without custom SMTP on Supabase, signup confirmation emails follow built-in provider limits. | One-click **Continue as Guest / Judge** avoids email friction during demos. |
| **LIM-04** | Browser Voice API | `SpeechRecognition` / `SpeechSynthesis` in the Mock Interviewer depend on browser support (Chromium best). | Text input works universally across all browsers. |
