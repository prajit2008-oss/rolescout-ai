# RoleScout AI — Deployment Checklist

- [x] **Repository Visibility**: Public at `https://github.com/prajit2008-oss/rolescout-ai`.
- [x] **Environment Secrets Hygiene**: `.env.local` ignored by Git; zero secrets committed or prefixed with `NEXT_PUBLIC_`.
- [x] **Vercel Config (`vercel.json`)**: `maxDuration: 60` on `src/app/api/**/*.ts`, `Cache-Control: private, no-store, max-age=0` on `/api/(.*)`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`.
- [x] **Required Vercel Environment Variables**:
  - `Config`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `Secret`: `GEMINI_API_KEY_1`, `GEMINI_API_KEY_2`, `GROQ_API_KEY`, `TAVILY_API_KEY`, `CONFIRMATION_SECRET` (32+ chars), optional `GITHUB_TOKEN`
- [x] **Supabase Configuration**:
  - Migration `db/migrations/002_supabase_auth_rls.sql` applied (`FORCE RLS` active across all 6 tables).
  - **Allow anonymous sign-ins** and **Allow manual linking** enabled.
  - Redirect URLs include `http://localhost:3000/auth/callback` and `https://rolescout-ai-henna.vercel.app/auth/callback`.
- [x] **SEO & Crawl Controls**: `src/app/robots.ts` and `src/app/sitemap.ts` live.
- [ ] **Post-Release Verification**: Confirm Vercel deployment succeeds for the dark-theme + landing-page commit and run visual desktop (`1280×800`) + mobile (`375×812`) smoke check.
- [ ] **Optional Production Scale Upgrade**: Replace in-memory rate limiter (`src/lib/security/rateLimit.ts`) with Redis/Upstash for multi-region shared enforcement, and connect custom SMTP in Supabase Auth if enabling high-volume email signups.
