# RoleScout AI — Guest & Judge One-Click Access Guide

## Overview
Competition judges and evaluators do **not** need an email address, demo password, or registration form to test RoleScout AI.

On the RoleScout AI sign-in screen (`AuthGate`), two clearly separated paths are presented:
1. **Registered Users (`Sign in to your account`):** Full email/password Sign In, Create Account, and Forgot Password workflows with cross-device persistence.
2. **Guests and Judges (`Continue as Guest / Judge`):** One-click instant entry backed by **Supabase Anonymous Authentication**.

---

## How One-Click Guest / Judge Access Works
1. Open **https://rolescout-ai-henna.vercel.app/**.
2. Click **"Continue as Guest / Judge"** (*"Explore the complete platform instantly. No account required."*).
3. The browser calls `supabase.auth.signInAnonymously()` (or restores your existing valid session via `supabase.auth.getUser()`).
4. An isolated anonymous user ID (`auth.uid()`) and secure session cookie are created, and `POST /api/auth/sync-profile` initializes your isolated workspace row in Supabase.
5. You land directly in the full **RoleScout AI Dashboard & Discovery Workspace** (`RoleScoutShell`) with access to:
   - Natural-language internship & role discovery (`EN`, `தமிழ்`, `हिंदी`)
   - Live web search (`Tavily`) + GitHub company verification
   - Explainable deterministic `60 / 25 / 15` fit scoring
   - 7-stage Application Tracker (`Saved` → `Applied` → `Interview` → `Offer`)
   - AI Career Assistant (`explain_fit`, `learning_plan`, `interview_prep`)
   - CSV, PDF summary, and `.ics` calendar exports
   - Human-in-the-loop Sandbox Outreach Confirmation Gate (`HMAC-SHA256` one-time lock)

---

## Privacy, Persistence & Session Boundaries
- **Strict Isolation:** Each anonymous judge session receives its own unique Supabase UUID (`auth.uid()`). Guest A can never read or mutate Guest B's or registered users' records, enforced by PostgreSQL Row Level Security (`db/migrations/002_supabase_auth_rls.sql`).
- **No Private Email Leaks:** In Guest Mode, the header and dashboard display `"Guest / Demo Session"` and server responses always redact `email` to `null`.
- **Browser-Specific Persistence:** Refreshing the page preserves your guest session, search history, saved opportunities, application tracker statuses, and preferences in the same browser. However, anonymous sessions are tied to browser cookies/storage and are not recoverable across devices or after clearing site data.
- **Rate Limits:** Anonymous sessions are protected with tighter API sliding-window limits (`8 agent runs / min`, `10 assistant queries / min`) while permanent accounts receive `20 requests / min`.

---

## Optional Upgrade: Converting Guest Session to Permanent Account
1. Click **"Create Your Free Account"** in the top header, guest banner, or Profile & Memory drawer.
2. Enter your Full Name, Email, and Password (minimum 8 characters).
3. RoleScout AI calls `supabase.auth.updateUser(...)`, linking the **same anonymous `auth.uid()`** directly to your permanent email/password identity (`is_anonymous = false`).
4. All searches, saved roles, application tracker items, notes, and preferences carry over automatically with **zero duplicate records**.

---

## Exiting Guest Mode
Click **"Exit Guest Mode"** in the top-right header to run `supabase.auth.signOut()` and return cleanly to the RoleScout AI sign-in screen.
