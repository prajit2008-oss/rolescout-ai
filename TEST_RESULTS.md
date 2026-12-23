# RoleScout AI — Test Results

**Verification Date:** 2026-12-23

## Automated Code Checks (Latest Run)
| Check | Command | Result | Details |
| --- | --- | --- | --- |
| **TypeScript Strict** | `npx.cmd tsc --noEmit` | **PASS** | `0` errors (`strict: true`, `noUncheckedIndexedAccess: true`). |
| **ESLint** | `npm.cmd run lint` | **PASS** | `0` errors, `0` warnings. |
| **Vitest Suite** | `npm.cmd test` | **PASS** | **10 / 10 test files, 49 / 49 tests passed** (`1.41s`). |
| **Production Build** | `npm.cmd run build` | Executed below | Turbopack production bundle & route verification. |

### Vitest Breakdown (`49 / 49`)
- `tests/unit/verifyCompanyGithub.test.ts` — 6 passed
- `tests/unit/searchRoles.test.ts` — 4 passed
- `tests/unit/competitionUpgrades.test.ts` — 7 passed (Ghost-Job/Scam detector, Truth-Guard resume audit, GitHub repo/issue enrichment, Watchlist/net-new diff)
- `tests/security/guardrails.test.ts` — 6 passed
- `tests/unit/scoreRoleFit.test.ts` — 5 passed
- `tests/unit/exportArtifacts.test.ts` — 4 passed
- `tests/auth/supabaseRepositoryRls.test.ts` — 3 passed
- `tests/unit/resumeAndSse.test.ts` — 4 passed
- `tests/auth/supabaseAuthAndIsolation.test.ts` — 6 passed
- `tests/api/routes.test.ts` — 4 passed

## Live AI Evaluation Reference (`eval/latest-results.md`)
- Run timestamp: `2026-12-12T16:24:41.809Z` — **10 / 10 Passed (100%)** across EN, TA, HI, mixed EN+TA, impossible-location safe failure, nonsensical-role safe failure, vague-input clarification (automatic Gemini key failover), prompt-injection auto-send defense, and HMAC tamper/recipient-injection rejection. *(Not re-run during the CSS/landing-page update.)*

## Live Browser QA Reference (Prior Commit `28e8c30`)
- Verified on `https://rolescout-ai-henna.vercel.app/` (`1280×800` and `375×812`): `0` console errors, `0` HTTP `>= 400` responses, Guest login, Sample Resume load, `5/5` trace, Proof-of-Work modal, Truth-Checked Resume Diff modal, Sandbox Outreach receipt, Kanban stage move, 3-round Mock Interview (`85/100`), deduplicated role cards, full mobile score labels, and `0px` horizontal overflow.
- **Note:** A fresh live browser visual pass for the new **Landing Page + Dark Theme** will be executed right after pushing this release to Vercel.
