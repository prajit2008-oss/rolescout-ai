# RoleScout AI — Test Results

**Verification Date:** 2026-12-23

## Automated Code Checks (Latest Run)
| Check | Command | Result | Details |
| --- | --- | --- | --- |
| **TypeScript Strict** | `npx.cmd tsc --noEmit` | **PASS** | `0` errors (`strict: true`, `noUncheckedIndexedAccess: true`). |
| **ESLint** | `npm.cmd run lint` | **PASS** | `0` errors, `0` warnings. |
| **Vitest Suite** | `npm.cmd test` | **PASS** | **10 / 10 test files, 51 / 51 tests passed** (`1.46s`). |
| **Production Build** | `npm.cmd run build` | Executed below | Turbopack production bundle & route verification. |

### Vitest Breakdown (`49 / 49`)
- `tests/unit/verifyCompanyGithub.test.ts` — 6 passed
- `tests/unit/searchRoles.test.ts` — 4 passed
- `tests/unit/competitionUpgrades.test.ts` — 9 passed (Ghost-Job/Scam detector, Truth-Guard resume audit, GitHub repo/issue enrichment, Watchlist/net-new diff, deterministic planner clarification guard, onsite-vs-remote scoring math)
- `tests/security/guardrails.test.ts` — 6 passed
- `tests/unit/scoreRoleFit.test.ts` — 5 passed
- `tests/unit/exportArtifacts.test.ts` — 4 passed
- `tests/auth/supabaseRepositoryRls.test.ts` — 3 passed
- `tests/unit/resumeAndSse.test.ts` — 4 passed
- `tests/auth/supabaseAuthAndIsolation.test.ts` — 6 passed
- `tests/api/routes.test.ts` — 4 passed

## Live AI Evaluation (`npm run eval`, `eval/latest-results.md`)
- **Latest Run (`2026-12-23T08:18:33.763Z`):** **10 / 10 Passed (100%)** — EN (`14.5s`), remote React (`9.0s`), Tamil (`13.2s`), Hindi (`7.7s`), impossible location (`1.3s`), nonsensical role (`1.4s`), prompt-injection guardrail (`9.8s`), deterministic vague-input clarification (`2ms`), mixed EN+TA (`61.7s`, failover to `gemini-4-hydrogen`), and HMAC crypto security (`1ms`).

## Live Browser QA Reference (Prior Commit `28e8c30`)
- Verified on `https://rolescout-ai-henna.vercel.app/` (`1280×800` and `375×812`): `0` console errors, `0` HTTP `>= 400` responses, Guest login, Sample Resume load, `5/5` trace, Proof-of-Work modal, Truth-Checked Resume Diff modal, Sandbox Outreach receipt, Kanban stage move, 3-round Mock Interview (`85/100`), deduplicated role cards, full mobile score labels, and `0px` horizontal overflow.
- **Note:** A fresh live browser visual pass for the new **Landing Page + Dark Theme** will be executed right after pushing this release to Vercel.
