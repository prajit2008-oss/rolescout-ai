"use client";

import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Code2,
  Compass,
  FileCheck2,
  GitBranch,
  Globe2,
  Kanban,
  Lock,
  Menu,
  Mic,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { AuthGate, type AuthSessionSummary } from "@/components/AuthGate";

interface LandingPageProps {
  supabaseConfigured: boolean;
  initialNotice?: string | null;
  onAuthenticated: (session: AuthSessionSummary) => void;
}

const CAPABILITIES = [
  {
    icon: SearchCheck,
    title: "Grounded Opportunity Discovery",
    description:
      "Queries recognized career portals and ATS platforms via Tavily, blocks spam/tutorial domains, and checks every URL through a Self-Check Critic.",
  },
  {
    icon: Code2,
    title: "Employer GitHub Verification",
    description:
      "Confirms public GitHub organizations using strict name/domain equality, surfacing primary languages, active repos, push freshness, and open issues.",
  },
  {
    icon: Sparkles,
    title: "Explainable 60 / 25 / 15 Fit Score",
    description:
      "Deterministic TypeScript math scores listing skill overlap (60), verified GitHub stack match (25), and location/work-mode fit (15) — never an AI guess.",
  },
  {
    icon: GitBranch,
    title: "48-Hour Proof-of-Work Sprints",
    description:
      "Turns verified employer repositories and open issues into time-boxed mini-project plans, deliverables, and <300-character LinkedIn connection notes.",
  },
  {
    icon: FileCheck2,
    title: "Truth-Checked Resume Diff",
    description:
      "Rewrites existing resume bullets side-by-side while running a deterministic Truth Guard that blocks invented skills or fabricated numeric metrics.",
  },
  {
    icon: Mic,
    title: "3-Round Live Mock Interviewer",
    description:
      "Runs a stateful stack-specific interview grounded in your target role and skill gaps, with optional browser voice dictation and a rubric scorecard.",
  },
  {
    icon: ShieldCheck,
    title: "Ghost-Job & Scam Reality Check",
    description:
      "Flags upfront fee language, informal Telegram/WhatsApp channels, unpaid terms, intern/senior mismatches, and stale listings with clear evidence.",
  },
  {
    icon: Kanban,
    title: "Kanban Tracker & Watchlist",
    description:
      "Tracks roles across 7 stages in List or Kanban view with follow-up drafts, auto-scout net-new badges, and CSV, PDF, and .ics calendar exports.",
  },
] as const;

const WORKFLOW_STAGES = [
  {
    step: "01",
    title: "Intent Planning",
    tool: "Gemini / Groq Failover",
    desc: "Extracts role, city, work mode, skills, and language. Rejects fictional requests and asks clarifying questions on vague prompts.",
  },
  {
    step: "02",
    title: "Live Discovery",
    tool: "Tavily Search API",
    desc: "Retrieves recent openings from trusted job boards and ATS endpoints while stripping spam farms and isolating untrusted text.",
  },
  {
    step: "03",
    title: "Tech Verification",
    tool: "GitHub Public REST",
    desc: "Matches real employer GitHub organizations, ranks active languages, checks push activity, and captures top repos and open issues.",
  },
  {
    step: "04",
    title: "Fit & Risk Scoring",
    tool: "Deterministic Math",
    desc: "Computes explainable 60/25/15 compatibility breakdowns plus Ghost-Job and Scam Reality Check risk scores.",
  },
  {
    step: "05",
    title: "Audit & Approval Gate",
    tool: "Critic + HMAC Lock",
    desc: "Grounds every URL, strips leaked AI placeholders, and pauses outreach behind a one-time human confirmation signature.",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Does RoleScout AI send emails automatically to employers?",
    a: "Never. Every outreach draft stops at an awaiting confirmation stage signed with HMAC-SHA256. Automated dispatch routes strictly to .example.com sandbox test previews, and real outreach uses copyable text or pre-filled Gmail links that you explicitly send yourself.",
  },
  {
    q: "How can judges evaluate the live app quickly without creating an account?",
    a: "Click Continue as Guest / Judge below. It launches an isolated Supabase Anonymous session protected by PostgreSQL Row Level Security — no password or registration required.",
  },
  {
    q: "Are GitHub signals guaranteed to reflect a company's private internal codebase?",
    a: "No. Verification inspects public GitHub organizations only. When a company keeps repositories private or has no public org match, RoleScout marks it clearly as unverified instead of guessing.",
  },
  {
    q: "Can the Resume Rewriter invent experience or fake metrics?",
    a: "No. A deterministic server-side Truth Guard inspects every rewritten bullet against your original resume text and saved skills, automatically blocking and reverting unverified skills or numeric additions.",
  },
  {
    q: "Which languages are supported?",
    a: "English (EN), Tamil (தமிழ்), and Hindi (हिंदी) are supported across the UI, search understanding, outreach drafts, Proof-of-Work plans, resume tailoring, and mock interviews.",
  },
] as const;

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#technology", label: "Technology" },
  { href: "#security", label: "Trust & Privacy" },
  { href: "#faq", label: "FAQ" },
] as const;

export function LandingPage({
  supabaseConfigured,
  initialNotice = null,
  onAuthenticated,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToAuth = () => {
    setMobileMenuOpen(false);
    const el = document.getElementById("auth");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen bg-[#080C14] text-slate-100 flex flex-col">
      {/* A. Sticky Top Navigation */}
      <header className="sticky top-0 z-40 h-16 border-b border-slate-800/80 bg-[#080C14]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <a
            href="#top"
            className="flex items-center gap-2.5 shrink-0 focus-visible:outline-emerald-400"
          >
            <div className="h-8 w-8 rounded-lg bg-emerald-500 text-[#04130D] flex items-center justify-center shadow-sm shrink-0">
              <Compass className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-sm sm:text-base font-bold tracking-tight text-slate-50 whitespace-nowrap">
              RoleScout AI
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-xs font-medium text-slate-300"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-emerald-400 transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
            <a
              href="https://github.com/prajit2008-oss/rolescout-ai"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-50 transition-colors whitespace-nowrap"
            >
              GitHub
            </a>
          </nav>

          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={scrollToAuth}
              className="rounded-lg border border-slate-700 bg-transparent hover:bg-slate-800/70 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={scrollToAuth}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3.5 py-1.5 text-xs font-semibold text-[#04130D] transition-colors whitespace-nowrap"
            >
              <span>Get Started</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden h-9 w-9 rounded-lg border border-slate-700 bg-slate-900/70 text-slate-200 flex items-center justify-center shrink-0"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen ? (
          <div className="lg:hidden border-b border-slate-800 bg-[#0F1623] px-4 py-4 space-y-3">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-2.5">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-sm font-medium text-slate-200 hover:text-emerald-400 py-1"
                >
                  {link.label}
                </a>
              ))}
              <a
                href="https://github.com/prajit2008-oss/rolescout-ai"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-slate-200 hover:text-emerald-400 py-1"
              >
                GitHub
              </a>
            </nav>
            <div className="pt-2 border-t border-slate-800 flex gap-2">
              <button
                type="button"
                onClick={scrollToAuth}
                className="flex-1 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-100"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={scrollToAuth}
                className="flex-1 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-[#04130D]"
              >
                Get Started
              </button>
            </div>
          </div>
        ) : null}
      </header>

      <main id="top" className="flex-1">
        {/* B. Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-800/80 rs-hero-grid">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-[420px] w-[820px] rounded-full bg-emerald-500/12 blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-24 right-[-120px] h-[300px] w-[420px] rounded-full bg-blue-500/10 blur-[110px]"
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-16 sm:pb-24 space-y-12">
            <div className="max-w-3xl mx-auto text-center space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                <span>Multilingual Career Intelligence • EN / தமிழ் / हिंदी</span>
              </span>

              <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-slate-50 leading-[1.12]">
                Your next opportunity shouldn&apos;t be hidden behind hundreds of job listings.
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
                Discover relevant opportunities, verify employer technology signals, understand your fit, and manage your career journey — intelligently.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={scrollToAuth}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-5 py-3 text-sm font-semibold text-[#04130D] shadow-lg shadow-emerald-950/50 transition-colors"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#0F1623]/90 hover:bg-slate-800/80 px-5 py-3 text-sm font-medium text-slate-200 transition-colors"
                >
                  <span>How It Works</span>
                </a>
                <button
                  type="button"
                  onClick={scrollToAuth}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-500/35 bg-blue-500/12 hover:bg-blue-500/20 px-5 py-3 text-sm font-semibold text-blue-200 transition-colors"
                >
                  <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Continue as Guest / Judge</span>
                </button>
              </div>
            </div>

            {/* C. Product Demonstration Preview (Clearly Labeled Sample Data) */}
            <div className="rounded-2xl border border-slate-800 bg-[#0F1623] shadow-2xl shadow-black/50 overflow-hidden max-w-5xl mx-auto">
              <div className="px-4 py-2.5 border-b border-slate-800 bg-[#0B111C] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-700" aria-hidden="true" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-700" aria-hidden="true" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-700" aria-hidden="true" />
                  <span className="ml-2 font-mono text-[11px] text-slate-400">
                    rolescout-ai / workspace
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                  Sample Workflow Preview (Non-Live Data)
                </span>
              </div>

              <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Left Mini Trace */}
                <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#0B111C] p-4 space-y-2.5">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                    5-Stage Execution Trace
                  </p>
                  {WORKFLOW_STAGES.map((stage) => (
                    <div
                      key={stage.step}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#0F1623] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[10px] text-emerald-400 font-semibold">
                          {stage.step}
                        </span>
                        <span className="text-slate-200 truncate">{stage.title}</span>
                      </div>
                      <span className="text-[10px] font-mono text-emerald-300 shrink-0">
                        OK
                      </span>
                    </div>
                  ))}
                </div>

                {/* Right Sample Role Card */}
                <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#0B111C] p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                          #1 SAMPLE MATCH
                        </span>
                        <span className="text-base font-semibold text-slate-50">
                          Example Cloud Engineering Co.
                        </span>
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-medium text-emerald-300">
                          Verified Active Signal
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Python Backend Intern • Bengaluru (Hybrid) • Sample Listing Demonstration
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-700 bg-[#0F1623] px-3 py-2 min-w-[118px]">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[10px] font-mono uppercase text-slate-400">
                          Fit
                        </span>
                        <span className="text-sm font-mono font-bold text-emerald-400">
                          80/100
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full w-[80%] rounded-full bg-emerald-500" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                    <div className="rounded-lg border border-slate-800 bg-[#0F1623] px-3 py-2 flex justify-between">
                      <span className="text-slate-400">Skills</span>
                      <span className="text-slate-100">50/60</span>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#0F1623] px-3 py-2 flex justify-between">
                      <span className="text-slate-400">GitHub</span>
                      <span className="text-blue-300">15/25</span>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#0F1623] px-3 py-2 flex justify-between">
                      <span className="text-slate-400">Location</span>
                      <span className="text-emerald-300">15/15</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 text-[11px]">
                    <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-300 font-medium">
                      48h Proof-of-Work Sprint
                    </span>
                    <span className="rounded-md border border-slate-700 bg-[#0F1623] px-2.5 py-1 text-slate-200 font-medium">
                      Truth-Checked Resume Diff
                    </span>
                    <span className="rounded-md border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 text-blue-300 font-medium">
                      Human-Approved Outreach Gate
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* D. Core Capabilities */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">
              Core Capabilities
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-50">
              Built to verify, prepare, and track — not just summarize links.
            </h2>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
              Every module below runs in production with real API integrations, deterministic guardrails, and user-scoped Supabase storage.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <article
                  key={cap.title}
                  className="rounded-xl border border-slate-800 bg-[#0F1623] hover:border-emerald-500/40 p-5 space-y-3 transition-colors"
                >
                  <div className="h-9 w-9 rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-50">
                    {cap.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {cap.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* E. How It Works (5-Stage Pipeline) */}
        <section id="how-it-works" className="border-y border-slate-800/80 bg-[#0B111C]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono uppercase tracking-wider text-blue-400">
                How It Works
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-50">
                Five transparent stages from plain-language request to tracked application.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {WORKFLOW_STAGES.map((stage) => (
                <div
                  key={stage.step}
                  className="rounded-xl border border-slate-800 bg-[#0F1623] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-400">
                      {stage.step}
                    </span>
                    <span className="rounded-full border border-slate-700 bg-slate-800/70 px-2 py-0.5 text-[10px] font-mono text-slate-300 truncate">
                      {stage.tool}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-50">
                    {stage.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {stage.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* F, G, H, I: Technology Deep Dive Grid */}
        <section id="technology" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* F. Explainable Matching */}
            <div className="rounded-2xl border border-slate-800 bg-[#0F1623] p-6 space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                  Explainable Job Matching
                </p>
                <h3 className="text-xl font-bold text-slate-50">
                  Reproducible 60 / 25 / 15 scoring — zero black-box math.
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  Skills, verified public GitHub languages, and location preferences are scored in pure TypeScript so identical inputs always yield identical results.
                </p>
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between font-mono mb-1">
                    <span className="text-slate-300">Listing Skill Overlap</span>
                    <span className="text-emerald-400">60 pts</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full w-[60%] bg-emerald-500 rounded-full" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-mono mb-1">
                    <span className="text-slate-300">GitHub Stack Alignment</span>
                    <span className="text-blue-400">25 pts</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full w-[25%] bg-blue-500 rounded-full" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-mono mb-1">
                    <span className="text-slate-300">Location &amp; Work Mode Fit</span>
                    <span className="text-slate-200">15 pts</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full w-[15%] bg-slate-300 rounded-full" />
                  </div>
                </div>
              </div>
            </div>

            {/* G. Employer Verification */}
            <div className="rounded-2xl border border-slate-800 bg-[#0F1623] p-6 space-y-4">
              <p className="text-xs font-mono uppercase tracking-wider text-blue-400">
                Employer Technology Verification
              </p>
              <h3 className="text-xl font-bold text-slate-50">
                Honest public GitHub evidence, never guessed.
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Organizations are verified strictly via exact handle, display-name, or primary website domain equality. Aggregators and fuzzy prefix matches are rejected, and private-only employers are labeled transparently as unverified.
              </p>
              <ul className="space-y-2 text-xs text-slate-300 pt-1">
                <li className="flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>Top languages ranked by recent public repository frequency</span>
                </li>
                <li className="flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-blue-400 shrink-0" aria-hidden="true" />
                  <span>Repository stars, push activity recency &amp; real open issues</span>
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>Clearly distinguishes public GitHub signals from internal company stacks</span>
                </li>
              </ul>
            </div>

            {/* H. Application Tracker */}
            <div className="rounded-2xl border border-slate-800 bg-[#0F1623] p-6 space-y-4">
              <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                Career Application Tracker
              </p>
              <h3 className="text-xl font-bold text-slate-50">
                List &amp; Kanban pipeline with follow-up reminders.
              </h3>
              <div className="flex flex-wrap gap-2 text-[11px] font-medium">
                {["Saved", "Interested", "Applied", "Assessment", "Interview", "Offer", "Rejected"].map(
                  (stage) => (
                    <span
                      key={stage}
                      className="rounded-full border border-slate-700 bg-[#0B111C] px-3 py-1 text-slate-300"
                    >
                      {stage}
                    </span>
                  )
                )}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Persisted per user in Supabase PostgreSQL with status history timeline, notes, follow-up dates, copyable bump drafts, RFC-4180 CSV export, printable PDF reports, and <code className="font-mono text-emerald-300">.ics</code> calendar files.
              </p>
            </div>

            {/* I. Multilingual Intelligence */}
            <div className="rounded-2xl border border-slate-800 bg-[#0F1623] p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Globe2 className="h-4 w-4 text-blue-400" aria-hidden="true" />
                <p className="text-xs font-mono uppercase tracking-wider text-blue-400">
                  Multilingual Intelligence
                </p>
              </div>
              <h3 className="text-xl font-bold text-slate-50">
                Search, coach, tailor &amp; draft across three languages.
              </h3>
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-slate-800 bg-[#0B111C] p-3">
                  <p className="font-mono text-xs text-emerald-400 font-bold">EN</p>
                  <p className="text-xs text-slate-300 mt-1">English</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0B111C] p-3">
                  <p className="font-mono text-xs text-emerald-400 font-bold">TA</p>
                  <p className="text-xs text-slate-300 mt-1">தமிழ்</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0B111C] p-3">
                  <p className="font-mono text-xs text-emerald-400 font-bold">HI</p>
                  <p className="text-xs text-slate-300 mt-1">हिंदी</p>
                </div>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Preserves technical terms (Python, React, FastAPI) and company names accurately while localizing UI labels, outreach messages, and AI guidance.
              </p>
            </div>
          </div>
        </section>

        {/* J. Security & Privacy */}
        <section id="security" className="border-y border-slate-800/80 bg-[#0B111C]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-8">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                Security &amp; Privacy
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-50">
                Engineered for trust, isolation, and explicit human control.
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-800 bg-[#0F1623] p-5 space-y-2">
                <Lock className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-50">
                  Supabase FORCE RLS Isolation
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Every user table enforces <code className="font-mono text-emerald-300">auth.uid() = user_id</code>. Guests and permanent accounts are strictly isolated and cannot view one another&apos;s data.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0F1623] p-5 space-y-2">
                <ShieldCheck className="h-5 w-5 text-blue-400" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-50">
                  One-Time HMAC Confirmation Lock
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Outreach dispatch cannot execute automatically. Drafts require explicit human review, expire after 15 minutes, reject replay attempts, and route only to <code className="font-mono text-emerald-300">.example.com</code> sandbox previews.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0F1623] p-5 space-y-2">
                <FileCheck2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-50">
                  Server-Only Secrets &amp; Truth Guard
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  LLM and search keys stay strictly on the server, web content is fenced against prompt injection, CSV exports neutralize formula injection, and private API responses set <code className="font-mono text-emerald-300">no-store</code> headers.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* K. FAQ */}
        <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-8">
          <div className="text-center space-y-2">
            <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">
              Frequently Asked Questions
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-50">
              Clear answers, zero hype.
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-slate-800 bg-[#0F1623] px-5 py-4"
              >
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none text-sm font-semibold text-slate-100">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="h-4 w-4 text-slate-400 shrink-0 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 text-xs sm:text-sm text-slate-400 leading-relaxed">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* L. Integrated Access / Final CTA Section */}
        <section
          id="auth"
          className="border-t border-slate-800/80 bg-[#0B111C] scroll-mt-16"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
            <AuthGate
              supabaseConfigured={supabaseConfigured}
              initialNotice={initialNotice}
              embedded
              onAuthenticated={onAuthenticated}
            />
          </div>
        </section>
      </main>

      {/* M. Premium Footer */}
      <footer className="border-t border-slate-800 bg-[#080C14]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2.5">
            <div className="h-6 w-6 rounded-md bg-emerald-500 text-[#04130D] flex items-center justify-center">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <span className="font-semibold text-slate-200">RoleScout AI</span>
            <span className="text-slate-600">•</span>
            <span>Intelligent Career Discovery &amp; Application Platform</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a href="#features" className="hover:text-emerald-400 transition-colors">
              Features
            </a>
            <a href="#security" className="hover:text-emerald-400 transition-colors">
              Security
            </a>
            <a
              href="https://github.com/prajit2008-oss/rolescout-ai"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-400 transition-colors"
            >
              GitHub
            </a>
            <a
              href="https://youtu.be/wX3ZONW31cU"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-400 transition-colors"
            >
              Demo Video
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
