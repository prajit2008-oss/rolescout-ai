# RoleScout AI — Implementation Changelog

## Latest Release — Design System, Landing Page, SEO & Security Hardening
- **Design System (`src/app/globals.css`, `src/app/layout.tsx`)**:
  - Replaced light slate default with deep charcoal/slate (`#080C14` canvas, `#0F1623` surface, `#1E293B` subtle borders), emerald green (`#10B981`) primary brand, and sophisticated blue (`#3B82F6`) secondary accent.
  - Loaded `Plus_Jakarta_Sans` (UI) and `JetBrains_Mono` (scores, identifiers, technical labels) via `next/font/google`.
  - Added accessible `:focus-visible` emerald rings, crisp dark scrollbars, and `prefers-reduced-motion: reduce` support.
- **Flagship Product Landing Page (`src/components/LandingPage.tsx`, `src/components/AuthGate.tsx`, `src/components/AppEntryCoordinator.tsx`)**:
  - Added complete A–M SaaS landing experience featuring hero headline *"Your next opportunity shouldn't be hidden behind hundreds of job listings."*, clearly labeled **Sample Workflow Preview**, Core Capabilities, 5-Stage Pipeline, Explainable `60/25/15` Breakdown, GitHub Verification transparency, 7-stage Tracker overview, Multilingual EN/TA/HI cards, Security & Privacy, accessible `<details>` FAQ, embedded `#auth` access panel (`Sign In` / `Create Account` / `Continue as Guest / Judge`), and responsive mobile nav.
- **SEO & Privacy Headers (`src/app/robots.ts`, `src/app/sitemap.ts`, `vercel.json`)**:
  - Added `robots.txt` disallowing `/api/` and `/auth/` and `sitemap.xml` pointing to the public landing page.
  - Added `Cache-Control: private, no-store, max-age=0` on `/api/(.*)` and tightened `Permissions-Policy: camera=(), geolocation=(), payment=(), microphone=(self)`.
- **Error Boundary (`src/app/error.tsx`)**: Styled to match the dark charcoal/emerald design system.

## Prior Verified Releases (Retained & Intact)
- **`28e8c30`** — Removed duplicate `48h Proof-of-Work`, `Tailor Resume Diff`, and GitHub repo chip blocks in `ResultsTable.tsx`; fixed mobile `"Tech Stack"` truncation.
- **`f52f330`** — Added `POST /api/proof-of-work` (`ProofOfWorkModal.tsx`), `POST /api/resume/tailor` (`ResumeTailorModal.tsx`, `truthGuard.ts`), `POST /api/interview` (`CareerAssistantPanel.tsx` 3-round Mock Interviewer with voice toggle), `assessLegitimacy.ts` (Ghost-Job & Scam Reality Check), deep GitHub repo/open-issue extraction (`verifyCompanyGithub.ts`), Kanban Tracker + Follow-Up Copilot (`ApplicationTrackerPanel.tsx`), Auto-Scout Watchlist (`RequestForm.tsx`, `memory.ts`), and Gmail/LinkedIn Note launchers (`ConfirmationPanel.tsx`).
- **`736f7b7` / `8300c3a`** — Race-safe application upsert (`23505` handling), SSE live step streaming (`POST /api/agent/run`), in-browser `.pdf`/`.txt`/`.md` resume parser, downloadable Sample Resume (`Aarav_Kumar_BE_CSE_Resume.txt`), GitHub activity freshness summary, and rendered Sandbox email preview cards.
