"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Compass,
  Loader2,
  Menu,
  X,
} from "lucide-react";
import { AuthGate, type AuthSessionSummary } from "@/components/AuthGate";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

interface LandingPageProps {
  supabaseConfigured: boolean;
  initialNotice?: string | null;
  onAuthenticated: (session: AuthSessionSummary) => void;
}

const NAV_LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#matching", label: "Matching" },
  { href: "#research", label: "Research" },
  { href: "#trust", label: "Trust" },
  { href: "#faq", label: "FAQ" },
] as const;

const WORKFLOW_STEPS = [
  {
    index: "01",
    title: "Understand the request",
    meta: "Planner · Gemini / Groq failover",
    summary:
      "Extracts target role, location, work arrangement, skills, and language (English, Tamil, or Hindi). Rejects fictional queries and asks clarifying questions when intent is underspecified.",
  },
  {
    index: "02",
    title: "Discover real openings",
    meta: "Tavily Search · Portal filtering",
    summary:
      "Queries recognized career portals and ATS platforms while filtering spam farms and tutorials. Retrieved snippets are fenced strictly as untrusted data.",
  },
  {
    index: "03",
    title: "Verify employer signals",
    meta: "GitHub Public REST API",
    summary:
      "Confirms public GitHub organizations using exact handle, display-name, or website domain equality, recording languages, recent push activity, top repositories, and open issues.",
  },
  {
    index: "04",
    title: "Score fit deterministically",
    meta: "Pure TypeScript · 60 / 25 / 15",
    summary:
      "Computes reproducible compatibility across listing skill overlap (60), verified GitHub stack match (25), and location/mode fit (15), alongside Ghost-Job & Scam Reality Check signals.",
  },
  {
    index: "05",
    title: "Audit & gate outreach",
    meta: "Critic · HMAC-SHA256 lock",
    summary:
      "Confirms every source URL against retrieved results, strips leaked placeholders, and pauses outreach behind an explicit human confirmation gate.",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Does RoleScout AI send emails automatically to employers?",
    a: "Never. All drafts pause at awaiting confirmation behind a one-time HMAC-SHA256 signature. Automated sandbox dispatch routes strictly to .example.com test previews, while real outreach uses copyable text or pre-filled Gmail links that you send yourself.",
  },
  {
    q: "How do judges explore the live product without registering?",
    a: "Click Continue as Guest / Judge right in the hero above (or below in Get Started). It launches an isolated Supabase Anonymous session protected by PostgreSQL Row Level Security — no password or email required.",
  },
  {
    q: "Does public GitHub activity prove a company's full internal stack?",
    a: "No. RoleScout inspects public GitHub organizations only. When a company uses private repositories or has no exact org match, it is marked clearly as unverified rather than inferred.",
  },
  {
    q: "Can the Resume Rewriter add unverified skills or metrics?",
    a: "No. A deterministic server-side Truth Guard audits every rewritten bullet against your original resume text and saved skills, blocking and reverting invented metrics or skills automatically.",
  },
  {
    q: "Which languages are supported?",
    a: "English (EN), Tamil (தமிழ்), and Hindi (हिंदी) are supported across the interface, query understanding, outreach drafts, Proof-of-Work plans, resume tailoring, and mock interviews.",
  },
] as const;

export function LandingPage({
  supabaseConfigured,
  initialNotice = null,
  onAuthenticated,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [requestedAuthTab, setRequestedAuthTab] = useState<"signin" | "signup">("signin");
  const [isHeroGuestBusy, setIsHeroGuestBusy] = useState(false);
  const [heroError, setHeroError] = useState<string | null>(null);

  const scrollToAuth = (tab: "signin" | "signup" = "signin") => {
    setMobileMenuOpen(false);
    setRequestedAuthTab(tab);
    const el = document.getElementById("auth");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleHeroGuestAccess = async () => {
    if (isHeroGuestBusy) return;
    setHeroError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabaseConfigured || !supabase) {
      setHeroError(
        "Supabase authentication is not configured. Scroll down to view connection instructions."
      );
      scrollToAuth("signin");
      return;
    }

    setIsHeroGuestBusy(true);
    try {
      const syncIdentity = async () => {
        try {
          await fetch("/api/auth/sync-profile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          });
        } catch {
          // Non-blocking: workspace hydration syncs on first load
        }
      };

      const { data: existingData } = await supabase.auth.getUser();
      if (existingData.user) {
        await syncIdentity();
        onAuthenticated({
          isAuthenticated: true,
          isAnonymous: Boolean(existingData.user.is_anonymous),
          userId: existingData.user.id,
          email: existingData.user.is_anonymous
            ? null
            : (existingData.user.email ?? null),
          displayName: existingData.user.is_anonymous
            ? "Guest Explorer"
            : String(existingData.user.user_metadata?.full_name ?? ""),
        });
        return;
      }

      const { data, error } = await supabase.auth.signInAnonymously();
      if (error || !data.user) {
        throw error ?? new Error("Anonymous guest sign-in could not start.");
      }

      await syncIdentity();
      onAuthenticated({
        isAuthenticated: true,
        isAnonymous: true,
        userId: data.user.id,
        email: null,
        displayName: "Guest Explorer",
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to start guest workspace right now. Please try again.";
      setHeroError(msg);
    } finally {
      setIsHeroGuestBusy(false);
    }
  };

  return (
    <div className="rs-themed-root min-h-screen bg-[#FAF9F6] text-[#171715] flex flex-col">
      {/* Minimal Sticky Navigation */}
      <header className="sticky top-0 z-40 h-15 border-b border-[#E5E4DE] bg-[#FAF9F6]/92 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-6">
          <a
            href="#top"
            className="flex items-center gap-2.5 shrink-0"
          >
            <span className="h-7 w-7 rounded-md bg-[#1B4D3E] text-white flex items-center justify-center shrink-0">
              <Compass className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-[#171715] whitespace-nowrap">
              RoleScout AI
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-[13px] font-medium text-[#5C5B57]"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-[#171715] transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
            <a
              href="https://github.com/prajit2008-oss/rolescout-ai"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#171715] transition-colors whitespace-nowrap"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#8A8880]" aria-hidden="true" />
            </a>
          </nav>

          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={() => scrollToAuth("signin")}
              className="text-[13px] font-medium text-[#5C5B57] hover:text-[#171715] transition-colors whitespace-nowrap"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => scrollToAuth("signup")}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1B4D3E] hover:bg-[#143B2F] px-3.5 py-1.5 text-[13px] font-medium text-white transition-colors whitespace-nowrap"
            >
              <span>Get started</span>
            </button>
          </div>

          <div className="flex md:hidden items-center gap-2 shrink-0">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="h-8 w-8 rounded-md border border-[#D4D3CC] bg-white text-[#171715] flex items-center justify-center shrink-0"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div className="md:hidden border-b border-[#E5E4DE] bg-[#FAF9F6] px-5 py-4 space-y-3">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-2.5">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-sm font-medium text-[#171715] py-1"
                >
                  {link.label}
                </a>
              ))}
              <a
                href="https://github.com/prajit2008-oss/rolescout-ai"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-[#171715] py-1"
              >
                GitHub
              </a>
            </nav>
            <div className="pt-3 border-t border-[#E5E4DE] flex gap-2.5">
              <button
                type="button"
                onClick={() => scrollToAuth("signin")}
                className="flex-1 rounded-md border border-[#D4D3CC] bg-white px-3 py-2 text-xs font-medium text-[#171715]"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => scrollToAuth("signup")}
                className="flex-1 rounded-md bg-[#1B4D3E] px-3 py-2 text-xs font-medium text-white"
              >
                Get started
              </button>
            </div>
          </div>
        ) : null}
      </header>

      <main id="top" className="flex-1">
        {/* 1. Editorial Hero */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-16 sm:pt-24 pb-16 sm:pb-24">
          <div className="max-w-2xl space-y-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1B4D3E]">
              Career intelligence · English, Tamil, Hindi
            </p>
            <h1 className="text-[34px] sm:text-[48px] font-semibold tracking-[-0.03em] leading-[1.1] text-[#171715]">
              Find opportunities that move your career forward.
            </h1>
            <p className="text-base sm:text-[17px] text-[#5C5B57] leading-[1.6] max-w-xl">
              Discover relevant jobs, understand your professional fit, explore employer technology, and manage your application journey with intelligent career tools.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={isHeroGuestBusy}
                onClick={() => void handleHeroGuestAccess()}
                className="inline-flex items-center gap-2 rounded-md bg-[#1B4D3E] hover:bg-[#143B2F] disabled:opacity-70 px-5 py-2.5 text-sm font-medium text-white transition-colors"
              >
                {isHeroGuestBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Starting workspace...</span>
                  </>
                ) : (
                  <>
                    <span>Continue as Guest / Judge</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => scrollToAuth("signin")}
                className="inline-flex items-center gap-2 rounded-md border border-[#D4D3CC] bg-white hover:bg-[#F4F3EF] px-5 py-2.5 text-sm font-medium text-[#171715] transition-colors"
              >
                <span>Sign in or register</span>
              </button>
            </div>
            {heroError ? (
              <div
                role="alert"
                className="inline-flex items-start gap-2 rounded-md border border-[#E5C3C3] bg-[#FAF0F0] px-3 py-2 text-xs text-[#8F2828] max-w-xl"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{heroError}</span>
              </div>
            ) : null}
            <p className="text-xs text-[#76746E]">
              No registration needed to evaluate. Guest sessions run inside isolated Supabase Row Level Security.
            </p>
          </div>

          {/* Minimal Product Interface Preview */}
          <div className="mt-14 sm:mt-16 rounded-lg border border-[#E5E4DE] bg-white overflow-hidden">
            <div className="px-4 sm:px-5 py-2.5 border-b border-[#E5E4DE] bg-[#F4F3EF] flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-mono text-[#5C5B57]">
                rolescout / discover · match report
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#7C4F0D] bg-[#F9F3E6] border border-[#E3CFA3] px-2 py-0.5 rounded">
                Sample preview data
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E4DE]">
              {/* Left Trace Column */}
              <div className="lg:col-span-4 p-5 space-y-3 bg-[#FAF9F6]/60">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#76746E]">
                  Execution trace
                </p>
                <ol className="divide-y divide-[#ECEBE5] text-xs">
                  {WORKFLOW_STEPS.map((s) => (
                    <li key={s.index} className="py-2.5 flex items-baseline justify-between gap-3">
                      <span className="flex items-baseline gap-2.5 min-w-0">
                        <span className="font-mono text-[11px] text-[#76746E] tabular-nums shrink-0">
                          {s.index}
                        </span>
                        <span className="text-[#171715] font-medium truncate">
                          {s.title}
                        </span>
                      </span>
                      <span className="font-mono text-[10px] text-[#1B4D3E] shrink-0">
                        done
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Right Match Sheet Column */}
              <div className="lg:col-span-8 p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#ECEBE5]">
                  <div className="space-y-1">
                    <p className="font-mono text-[11px] text-[#76746E]">
                      #1 ranked · Bengaluru · Hybrid
                    </p>
                    <h2 className="text-lg font-semibold tracking-tight text-[#171715]">
                      Python Backend Intern — Example Engineering Co.
                    </h2>
                    <p className="text-xs text-[#5C5B57]">
                      Recognized career portal · Verified active signal · Public GitHub org matched
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#76746E]">
                      Fit score
                    </p>
                    <p className="font-mono text-2xl font-semibold text-[#1B4D3E] tabular-nums leading-tight">
                      80<span className="text-sm text-[#76746E]">/100</span>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 text-xs">
                  <div>
                    <div className="flex justify-between mb-1.5">
                      <span className="text-[#5C5B57]">Skills</span>
                      <span className="font-mono text-[#171715] tabular-nums">50/60</span>
                    </div>
                    <div className="h-1 bg-[#E5E4DE] rounded-full overflow-hidden">
                      <div className="h-full w-[83%] bg-[#1B4D3E]" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1.5">
                      <span className="text-[#5C5B57]">GitHub</span>
                      <span className="font-mono text-[#171715] tabular-nums">15/25</span>
                    </div>
                    <div className="h-1 bg-[#E5E4DE] rounded-full overflow-hidden">
                      <div className="h-full w-[60%] bg-[#3B526B]" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1.5">
                      <span className="text-[#5C5B57]">Location</span>
                      <span className="font-mono text-[#171715] tabular-nums">15/15</span>
                    </div>
                    <div className="h-1 bg-[#E5E4DE] rounded-full overflow-hidden">
                      <div className="h-full w-full bg-[#1B4D3E]" />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs text-[#5C5B57] border-t border-[#ECEBE5]">
                  <span>48h Proof-of-Work sprint</span>
                  <span>·</span>
                  <span>Truth-checked resume diff</span>
                  <span>·</span>
                  <span>Human-approved outreach gate</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Product Introduction — Editorial Statement */}
        <section className="border-t border-[#E5E4DE]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20 grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#76746E]">
                The shift
              </p>
            </div>
            <div className="md:col-span-8 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] leading-[1.2] text-[#171715]">
                Job search shouldn&apos;t mean two hours of tab-switching, guesswork, and dead links every week.
              </h2>
              <p className="text-[15px] text-[#5C5B57] leading-[1.7] max-w-2xl">
                Most AI career tools behave like passive chatbots. RoleScout structures the entire workflow into one calm workspace: discovering live openings from recognized portals, checking public engineering signals, explaining every point of your compatibility score, preparing tailored proof-of-work, and keeping every outreach message under explicit human review.
              </p>
            </div>
          </div>
        </section>

        {/* 3. How RoleScout Works */}
        <section id="how-it-works" className="border-t border-[#E5E4DE] bg-[#F4F3EF]/60">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-12">
            <div className="max-w-xl space-y-2.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B4D3E]">
                How it works
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#171715]">
                Five transparent stages, streamed live as they run.
              </h2>
            </div>

            <div className="divide-y divide-[#DDDCD5] border-y border-[#DDDCD5]">
              {WORKFLOW_STEPS.map((stage) => (
                <div
                  key={stage.index}
                  className="py-6 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline"
                >
                  <span className="md:col-span-1 font-mono text-xs text-[#76746E] tabular-nums">
                    {stage.index}
                  </span>
                  <h3 className="md:col-span-3 text-[15px] font-semibold text-[#171715]">
                    {stage.title}
                  </h3>
                  <p className="md:col-span-5 text-sm text-[#5C5B57] leading-relaxed">
                    {stage.summary}
                  </p>
                  <p className="md:col-span-3 md:text-right font-mono text-[11px] text-[#76746E]">
                    {stage.meta}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4 & 5. Explainable Matching + Employer Research */}
        <section id="matching" className="border-t border-[#E5E4DE]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
              <div className="lg:col-span-5 space-y-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B4D3E]">
                  Explainable job matching
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#171715]">
                  Deterministic scoring you can inspect point by point.
                </h2>
                <p className="text-sm text-[#5C5B57] leading-[1.7]">
                  Compatibility is calculated strictly in TypeScript with separate data sources to avoid double-counting. Identical inputs always produce identical scores.
                </p>
              </div>

              <div className="lg:col-span-7 divide-y divide-[#E5E4DE] border-y border-[#E5E4DE]">
                <div className="py-5 flex items-baseline justify-between gap-6">
                  <div>
                    <p className="text-sm font-semibold text-[#171715]">Listing skill overlap</p>
                    <p className="text-xs text-[#5C5B57] mt-1">
                      Ratio of matched canonical skills extracted strictly from the job posting description.
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#1B4D3E] tabular-nums shrink-0">
                    60 pts
                  </span>
                </div>
                <div className="py-5 flex items-baseline justify-between gap-6">
                  <div>
                    <p className="text-sm font-semibold text-[#171715]">Employer technology alignment</p>
                    <p className="text-xs text-[#5C5B57] mt-1">
                      Awarded from verified public GitHub organization repositories and primary languages.
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#3B526B] tabular-nums shrink-0">
                    25 pts
                  </span>
                </div>
                <div className="py-5 flex items-baseline justify-between gap-6">
                  <div>
                    <p className="text-sm font-semibold text-[#171715]">Location &amp; work-mode fit</p>
                    <p className="text-xs text-[#5C5B57] mt-1">
                      Reflects direct city, remote, hybrid, or country alignment with your stated preferences.
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#171715] tabular-nums shrink-0">
                    15 pts
                  </span>
                </div>
              </div>
            </div>

            {/* 6. Employer Technology Research & 7. Resume/Skill Intelligence */}
            <div id="research" className="grid grid-cols-1 md:grid-cols-2 gap-12 pt-4">
              <div className="space-y-3 border-t border-[#E5E4DE] pt-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#76746E]">
                  Employer research
                </p>
                <h3 className="text-xl font-semibold tracking-tight text-[#171715]">
                  Public GitHub signals, honestly bounded.
                </h3>
                <p className="text-sm text-[#5C5B57] leading-[1.7]">
                  Organizations match only on exact handle, display name, or website domain equality. RoleScout displays top languages, repository stars, push recency, and open issues — and explicitly labels private-only companies as unverified rather than claiming visibility into internal codebases.
                </p>
              </div>

              <div className="space-y-3 border-t border-[#E5E4DE] pt-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#76746E]">
                  Resume &amp; interview intelligence
                </p>
                <h3 className="text-xl font-semibold tracking-tight text-[#171715]">
                  Prepare with evidence, not exaggeration.
                </h3>
                <p className="text-sm text-[#5C5B57] leading-[1.7]">
                  Parse PDF or text resumes in your browser, generate 48-hour Proof-of-Work sprints tied to real repositories, inspect truth-checked side-by-side bullet diffs that block invented metrics, and practice three stateful mock interview rounds with rubric feedback.
                </p>
              </div>
            </div>

            {/* 8. Application Management & 9. Multilingual Support */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              <div className="space-y-3 border-t border-[#E5E4DE] pt-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#76746E]">
                  Application management
                </p>
                <h3 className="text-xl font-semibold tracking-tight text-[#171715]">
                  Track every stage, note, and follow-up.
                </h3>
                <p className="text-sm text-[#5C5B57] leading-[1.7]">
                  Manage opportunities in List or Kanban view across Saved, Interested, Applied, Assessment, Interview, Offer, and Rejected. Export formula-safe CSV trackers, printable PDF summaries, and <code className="font-mono text-xs text-[#1B4D3E]">.ics</code> calendar reminders.
                </p>
              </div>

              <div className="space-y-3 border-t border-[#E5E4DE] pt-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#76746E]">
                  Multilingual support
                </p>
                <h3 className="text-xl font-semibold tracking-tight text-[#171715]">
                  English, தமிழ், and हिंदी throughout.
                </h3>
                <p className="text-sm text-[#5C5B57] leading-[1.7]">
                  Switch seamlessly across English, Tamil, and Hindi for interface labels, search understanding, outreach drafts, resume tailoring, and coaching while preserving exact company names and technical terms.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 10. Privacy and Trust */}
        <section id="trust" className="border-t border-[#E5E4DE] bg-[#F4F3EF]/60">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20 space-y-10">
            <div className="max-w-xl space-y-2.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B4D3E]">
                Privacy &amp; trust
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#171715]">
                Designed with explicit boundaries and human control.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#171715]">
                  Row-level data isolation
                </h3>
                <p className="text-sm text-[#5C5B57] leading-relaxed">
                  All user-owned Supabase tables enforce <code className="font-mono text-xs text-[#1B4D3E]">auth.uid() = user_id</code> under FORCE RLS. Guest sessions and permanent accounts never share records.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#171715]">
                  Human-approved outreach
                </h3>
                <p className="text-sm text-[#5C5B57] leading-relaxed">
                  Drafts lock behind a one-time HMAC-SHA256 signature, expire in 15 minutes, and dispatch automated previews strictly to <code className="font-mono text-xs text-[#1B4D3E]">.example.com</code> test inboxes.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#171715]">
                  Server-only keys &amp; no-store APIs
                </h3>
                <p className="text-sm text-[#5C5B57] leading-relaxed">
                  LLM and search credentials stay exclusively server-side, exports neutralize formula injection, and private API responses send <code className="font-mono text-xs text-[#1B4D3E]">no-store</code> headers.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 11. FAQ */}
        <section id="faq" className="border-t border-[#E5E4DE]">
          <div className="max-w-3xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-8">
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#76746E]">
                FAQ
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#171715]">
                Common questions
              </h2>
            </div>

            <div className="divide-y divide-[#E5E4DE] border-y border-[#E5E4DE]">
              {FAQ_ITEMS.map((item) => (
                <details key={item.q} className="group py-5">
                  <summary className="flex items-center justify-between gap-4 cursor-pointer list-none text-[15px] font-medium text-[#171715]">
                    <span>{item.q}</span>
                    <ChevronDown
                      className="h-4 w-4 text-[#76746E] shrink-0 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-3 text-sm text-[#5C5B57] leading-[1.7] max-w-2xl">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 12. Final CTA & Embedded Workspace Access */}
        <section
          id="auth"
          className="border-t border-[#E5E4DE] bg-[#F4F3EF]/70 scroll-mt-16"
        >
          <div className="max-w-5xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
            <AuthGate
              key={requestedAuthTab}
              supabaseConfigured={supabaseConfigured}
              initialNotice={initialNotice}
              initialTab={requestedAuthTab}
              embedded
              onAuthenticated={onAuthenticated}
            />
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E5E4DE] bg-[#FAF9F6]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5C5B57]">
          <div className="flex items-center gap-2">
            <span className="h-5 w-5 rounded bg-[#1B4D3E] text-white flex items-center justify-center">
              <Compass className="h-3 w-3" aria-hidden="true" />
            </span>
            <span className="font-semibold text-[#171715]">RoleScout AI</span>
            <span className="text-[#C8C6BE]">·</span>
            <span>Career Discovery &amp; Application Intelligence</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a href="#how-it-works" className="hover:text-[#171715] transition-colors">
              How it works
            </a>
            <a href="#trust" className="hover:text-[#171715] transition-colors">
              Privacy
            </a>
            <a
              href="https://github.com/prajit2008-oss/rolescout-ai"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#171715] transition-colors"
            >
              GitHub
            </a>
            <a
              href="https://youtu.be/wX3ZONW31cU"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#171715] transition-colors"
            >
              Demo Video
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
