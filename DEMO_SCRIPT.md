# RoleScout AI — 3-Minute Competition Demo Script

**Live URL:** https://rolescout-ai-henna.vercel.app/  
**Target Duration:** 3 minutes (180 seconds)  
**Rule:** Show the live running app end-to-end using genuine AI searches, real GitHub company checks, deterministic fit scoring, Supabase persistence, and Sandbox Mode outreach confirmation. Never use real company or student email addresses.

---

## 0:00 – 0:20 | Problem Introduction (20s)
- **Visual:** Show the RoleScout AI sign-in screen at `https://rolescout-ai-henna.vercel.app/`.
- **Narration:**
  > "Engineering students and fresh graduates spend hours each week filtering fragmented job boards, avoiding spam reposts, guessing whether employers actively build software in their stack, and tailoring cold outreach emails. RoleScout AI turns that multi-hour weekly workflow into one transparent, human-supervised workspace."

## 0:20 – 0:45 | Open RoleScout & One-Click Guest / Judge Access (25s)
- **Visual:** Highlight the **"Welcome to RoleScout AI"** login split — **Sign in to your account** on the left, **Continue as Guest / Judge** on the right. Click **Continue as Guest / Judge**.
- **Narration:**
  > "Judges do not need a demo email or password. Clicking Continue as Guest / Judge starts a real isolated Supabase Anonymous session scoped with PostgreSQL Row Level Security. We land directly inside the live workspace, with a Guest / Demo Session badge and an optional Create Your Free Account upgrade button."

## 0:45 – 1:15 | Multilingual Natural-Language Career Search (30s)
- **Visual:** Switch languages (`EN | தமிழ் | हिंदी`) or enter a multilingual prompt, select the **`Python Internships • Bengaluru`** quick example (or switch to Tamil/Hindi), optionally set **Work Mode** / **Experience Level**, and click **Find Roles & Draft Emails**.
- **Narration:**
  > "Users can search in plain English, Tamil, or Hindi. Watch the 5-stage Execution Plan update live: Intent Analysis parses the role, city, and experience preference; Tavily retrieves recent career and ATS listings; GitHub checks employer organizations; the deterministic scorer ranks compatibility; and the Critic removes ungrounded links."

## 1:15 – 1:45 | Live Opportunity Discovery (30s)
- **Visual:** Point to the **Matched Roles** tab showing priority-ranked opportunities, trusted source badges (`LinkedIn`, `Internshala`, `Wellfound`, ATS links), posting recency, and verified application URLs.
- **Narration:**
  > "Every result card is strictly grounded in retrieved search URLs—zero fabricated links. Results are sorted in composite priority order combining fit score, posting freshness, source trust, and GitHub confirmation."

## 1:45 – 2:10 | Company Verification & GitHub Evidence (25s)
- **Visual:** Highlight the **GitHub Tech Stack** link on a verified company vs. **"Public engineering profile not listed"** on an unverified company.
- **Narration:**
  > "RoleScout distinguishes confirmed public GitHub organizations from unverified listings—showing exact repository languages without misleading prefix matches."

## 2:10 – 2:30 | Transparent Job-Fit Scoring (20s)
- **Visual:** Point to the **Fit Score (0–100)** card showing **Skills (60) / Tech Stack (25) / Location (15)** alongside **Matched Skills** and **Skills to Build**.
- **Narration:**
  > "Scores are 100% deterministic—never invented by an LLM. We separate listing skill overlap (60 points), verified GitHub stack alignment (25 points), and location/work-mode fit (15 points) with zero double-counting."

## 2:30 – 2:50 | Application Tracking & Outreach Approval (20s)
- **Visual:**
  1. Click **Save** on a role, open **Application Tracker**, update status from **Saved** to **Applied**, and show **Export CSV / Save PDF / Export Follow-Ups (.ics)**.
  2. Switch back to **Outreach & Send**, point to the `.example.com` Sandbox lock, and approve one batch via **Approve & Send to Sandbox**.
- **Narration:**
  > "Saved roles persist in Supabase across browser refreshes into our 7-stage Application Tracker with CSV, landscape PDF, and calendar exports. Outreach is locked behind a one-time HMAC-SHA256 confirmation gate and routes strictly to safe `.example.com` sandbox inboxes."

## 2:50 – 3:00 | Safe Failure, Impact & Close (10s)
- **Visual:** Briefly trigger **Mars Safety Test** (or point to Safe Failure recovery) showing 0 fabricated roles, and close cleanly on the Dashboard.
- **Narration:**
  > "When asked for impossible roles like internships on Mars, RoleScout stops safely at Step 1 without fabricating results—giving students a trustworthy, multilingual, and secure AI career co-pilot."
