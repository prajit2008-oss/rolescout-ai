# RoleScout AI — Implementation Changelog

## Branch `chore/final-readiness-audit` (Local Checkpoint — Pending Owner Approval to Merge to `main`)
- **`README.md`**: Replaced exaggerated `"~99% faster"` / `"~750x speedup"` wording with a qualified manual-estimate vs. measured automated-step comparison table (`eval/latest-results.md`).
- **`src/app/layout.tsx`**: Added explicit `alternates: { canonical: "/" }` metadata.
- **`src/components/ResultsWorkspace.tsx`**: Fixed low-contrast/invisible `Sent` & `Approval Needed` pills inside the active `#1B4D3E` Outreach tab (`bg-white/20 text-white`).
- **`src/components/ResultsTable.tsx`**: Added explicit human-review disclaimer beneath Ghost-Job & Scam Reality Check signals.
- **`src/components/LandingPage.tsx`, `src/components/AuthGate.tsx`**: Aligned header brand wordmark to `"RoleScout AI"`.
- **Documentation Suite**: Created `FINAL_UI_UX_AUDIT.md`, `FINAL_FUNCTIONAL_TEST_REPORT.md`, `FINAL_SECURITY_REVIEW.md`, `FINAL_AUTHENTICATION_REPORT.md`, `FINAL_JUDGE_DEMO_GUIDE.md`, `FINAL_DEPLOYMENT_CHECKLIST.md`, and updated `FINAL_READINESS_REPORT.md` + `eval/latest-results.md` (`9/10`, `2026-12-23`).

## Prior Deployed Production Releases on `main`
- **`e56ed51`** — Minimalist Editorial SaaS transformation (warm off-white `#FAF9F6`, deep forest green `#1B4D3E`, `Plus Jakarta Sans` + `JetBrains Mono`, editorial `LandingPage.tsx`, sticky desktop sidebar IA in `RoleScoutShell.tsx`).
- **`a94a963`** — Reconciled test counts to `49/49` and documented `9/10` eval.
- **`9f0993e` / `fcf754e` / `d3f5706`** — Added `robots.ts`, `sitemap.ts`, `vercel.json` `no-store` & `Permissions-Policy` headers, landing page, and earlier dark-theme contrast fixes.
- **`28e8c30` / `f52f330`** — Added `48h Proof-of-Work`, `Truth-Checked Resume Diff`, `3-Round Mock Interviewer`, `Ghost-Job/Scam Reality Check`, `Kanban Tracker`, `Auto-Scout Watchlist`, Gmail/LinkedIn outreach tools, and fixed duplicate button/chip rendering + mobile score bar wrapping.
