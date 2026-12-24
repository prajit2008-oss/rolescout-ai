"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Code2,
  Compass,
  FileCheck2,
  Globe2,
  Loader2,
  Lock,
  Menu,
  SearchCheck,
  ShieldCheck,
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

type PreviewTab = "match" | "github" | "outreach";

const NAV_LINKS = [
  { href: "#capabilities", label: "Platform" },
  { href: "#workflow", label: "Workflow" },
  { href: "#scoring", label: "Scoring" },
  { href: "#faq", label: "FAQ" },
] as const;

const CAPABILITIES = [
  {
    icon: SearchCheck,
    title: "Live Portal Discovery",
    body: "Queries recognized career boards and ATS domains in real time, filtering out spam farms and fencing external snippets as untrusted data.",
  },
  {
    icon: Code2,
    title: "Public GitHub Signals",
    body: "Matches organizations strictly on handle, name, or domain equality to surface real languages, stars, and recent activity — marking private orgs honestly.",
  },
  {
    icon: ShieldCheck,
    title: "Deterministic 60/25/15 Fit",
    body: "Pure TypeScript scoring separates listing skills (60), verified GitHub stack (25), and location/mode fit (15) with zero double-counting.",
  },
  {
    icon: FileCheck2,
    title: "Truth-Checked Resume Diff",
    body: "Rewrites bullets using your actual experience while a server-side Truth Guard blocks invented skills, frameworks, or inflated metrics.",
  },
  {
    icon: Lock,
    title: "HMAC-Gated Outreach",
    body: "Every email draft stops at human confirmation behind a one-time HMAC-SHA256 signature. Sandbox testing routes strictly to .example.com.",
  },
  {
    icon: Globe2,
    title: "English, தமிழ் & हिंदी",
    body: "Full multilingual interface, prompt parsing, outreach drafts, resume tailoring, and coaching while preserving exact technical stack names.",
  },
] as const;

const WORKFLOW_STEPS = [
  { num: "01", title: "Plan", desc: "Parses role, city, mode, skills & language; catches vague or fictional prompts." },
  { num: "02", title: "Discover", desc: "Searches live career portals via Tavily and filters blocked spam domains." },
  { num: "03", title: "Verify", desc: "Checks exact public GitHub orgs for languages, repos, and open issues." },
  { num: "04", title: "Score", desc: "Calculates deterministic 60/25/15 fit plus Reality Check signals." },
  { num: "05", title: "Approve", desc: "Verifies URLs, strips placeholders, and stages human-gated outreach." },
] as const;

const TRUST_GUARANTEES = [
  { label: "01", title: "Never sends unapproved email", desc: "All automated dispatches require explicit approval and route only to sandbox test addresses." },
  { label: "02", title: "Strict URL grounding", desc: "The Critic drops any candidate link that does not match a live retrieved search URL." },
  { label: "03", title: "Isolated Supabase RLS", desc: "Both Guest and registered accounts are scoped by auth.uid() inside PostgreSQL Row Level Security." },
  { label: "04", title: "No fabricated metrics", desc: "Resume diffs and coaching are grounded strictly in text you supply, never invented achievements." },
] as const;

const FAQ_ITEMS = [
  {
    q: "Does RoleScout AI send emails automatically to employers?",
    a: "Never. All drafts pause behind a one-time HMAC-SHA256 confirmation lock. Automated sandbox dispatch routes strictly to .example.com test previews, while real outreach gives you copyable text and pre-filled Gmail links that you send yourself.",
  },
  {
    q: "How do judges explore the live product without registering?",
    a: "Click Continue as Guest / Judge right in the hero above (or below in Workspace Access). It launches an isolated Supabase Anonymous session protected by Row Level Security — no password or email required.",
  },
  {
    q: "Does public GitHub activity prove a company's internal stack?",
    a: "No. RoleScout inspects public GitHub organizations only. When an employer uses private repositories or has no exact org match, it is labeled unverified rather than guessed.",
  },
  {
    q: "Which languages are supported?",
    a: "English (EN), Tamil (தமிழ்), and Hindi (हिंदी) are supported across the UI, search understanding, outreach drafts, resume tailoring, and career coaching.",
  },
] as const;

export function LandingPage({
  supabaseConfigured,
  initialNotice = null,
  onAuthenticated,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<PreviewTab>("match");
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
      setHeroError("Supabase authentication is not configured yet. Scroll down for setup details.");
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
          // Non-blocking
        }
      };

      const { data: existingData } = await supabase.auth.getUser();
      if (existingData.user) {
        await syncIdentity();
        onAuthenticated({
          isAuthenticated: true,
          isAnonymous: Boolean(existingData.user.is_anonymous),
          userId: existingData.user.id,
          email: existingData.user.is_anonymous ? null : (existingData.user.email ?? null),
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
      setHeroError(
        err instanceof Error ? err.message : "Unable to start guest workspace right now."
      );
    } finally {
      setIsHeroGuestBusy(false);
    }
  };

  return (
    <div
      id="top"
      className="rs-themed-root min-h-screen bg-[var(--rs-bg)] text-[var(--rs-ink)] flex flex-col"
    >
      {/* Slim Utility Announcement Bar (Attio / Ashby Pattern) */}
      <div className="border-b border-[var(--rs-border)] bg-[var(--rs-surface-warm)]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-8 flex items-center justify-center gap-2 text-[11px] font-mono text-[var(--rs-ink-muted)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--rs-accent)] shrink-0" aria-hidden="true" />
          <span className="truncate">
            English, தமிழ் &amp; हिंदी · 53/53 verified tests · Supabase RLS
          </span>
          <a
            href="#workflow"
            className="hidden sm:inline text-[var(--rs-accent)] hover:underline whitespace-nowrap"
          >
            How it works →
          </a>
        </div>
      </div>

      {/* Sticky Hairline Navigation */}
      <header className="sticky top-0 z-40 h-14 border-b border-[var(--rs-border)] bg-[var(--rs-bg)]/92 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-6">
          <a href="#top" className="flex items-center gap-2.5 shrink-0">
            <span className="h-7 w-7 rounded-md bg-[var(--rs-accent)] text-white flex items-center justify-center shrink-0">
              <Compass className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-[var(--rs-ink)] whitespace-nowrap">
              RoleScout AI
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-[13px] font-medium text-[var(--rs-ink-muted)]"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-[var(--rs-ink)] transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
            <a
              href="https://github.com/prajit2008-oss/rolescout-ai"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[var(--rs-ink)] transition-colors whitespace-nowrap"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--rs-ink-subtle)]" aria-hidden="true" />
            </a>
          </nav>

          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={() => scrollToAuth("signin")}
              className="px-2.5 py-1.5 text-[13px] font-medium text-[var(--rs-ink-muted)] hover:text-[var(--rs-ink)] transition-colors whitespace-nowrap"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => scrollToAuth("signup")}
              className="rounded-md bg-[var(--rs-accent)] hover:bg-[var(--rs-accent-hover)] px-3.5 py-1.5 text-[13px] font-medium text-white transition-colors whitespace-nowrap"
            >
              Get started
            </button>
          </div>

          <div className="flex sm:hidden items-center gap-2 shrink-0">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="h-8 w-8 rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] text-[var(--rs-ink)] flex items-center justify-center shrink-0"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div className="sm:hidden border-b border-[var(--rs-border)] bg-[var(--rs-bg)] px-5 py-4 space-y-3">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-sm font-medium text-[var(--rs-ink)] py-1"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="pt-3 border-t border-[var(--rs-border)] flex gap-2">
              <button
                type="button"
                onClick={() => scrollToAuth("signin")}
                className="flex-1 rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-3 py-2 text-xs font-medium text-[var(--rs-ink)]"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => scrollToAuth("signup")}
                className="flex-1 rounded-md bg-[var(--rs-accent)] px-3 py-2 text-xs font-medium text-white"
              >
                Get started
              </button>
            </div>
          </div>
        ) : null}
      </header>

      <main className="flex-1">
        {/* 1. Architectural Editorial Hero */}
        <section className="relative overflow-hidden border-b border-[var(--rs-border)]">
          <div
            aria-hidden="true"
            className="rs-editorial-grid pointer-events-none absolute inset-0 opacity-60"
          />
          <div className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-16 sm:pt-24 pb-16 sm:pb-20">
            <div className="max-w-3xl mx-auto text-center space-y-6">
              <p className="inline-flex items-center gap-2 rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--rs-ink-muted)]">
                Career Intelligence Workspace
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[62px] font-semibold tracking-[-0.035em] leading-[1.06] text-[var(--rs-ink)]">
                Discover, verify, and track roles worth applying to.
              </h1>

              <p className="text-base sm:text-lg text-[var(--rs-ink-muted)] leading-[1.6] max-w-xl mx-auto">
                Turn one plain-language prompt into live postings, public GitHub tech verification, deterministic fit scores, and human-approved outreach.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={isHeroGuestBusy}
                  onClick={() => void handleHeroGuestAccess()}
                  className="inline-flex items-center gap-2 rounded-md bg-[var(--rs-accent)] hover:bg-[var(--rs-accent-hover)] disabled:opacity-70 px-5 py-2.5 text-sm font-medium text-white transition-colors"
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
                  className="inline-flex items-center gap-2 rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] hover:bg-[var(--rs-surface-warm)] px-5 py-2.5 text-sm font-medium text-[var(--rs-ink)] transition-colors"
                >
                  <span>Sign in or register</span>
                </button>
              </div>

              {heroError ? (
                <div
                  role="alert"
                  className="mx-auto inline-flex items-start gap-2 rounded-md border border-[var(--rs-error-border)] bg-[var(--rs-error-bg)] px-3 py-2 text-xs text-[var(--rs-error-ink)] max-w-xl text-left"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{heroError}</span>
                </div>
              ) : null}

              <p className="text-xs text-[var(--rs-ink-subtle)]">
                No email or password needed to evaluate · Isolated Supabase Row Level Security
              </p>
            </div>

            {/* Interactive Product-Led Hero Preview */}
            <div className="mt-14 sm:mt-16 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] overflow-hidden shadow-xs">
              <div className="px-4 sm:px-5 py-2.5 border-b border-[var(--rs-border)] bg-[var(--rs-surface-warm)] flex flex-wrap items-center justify-between gap-3">
                <div role="tablist" aria-label="Product preview views" className="flex items-center gap-1">
                  {(
                    [
                      { id: "match", label: "01 Match Report" },
                      { id: "github", label: "02 Employer GitHub" },
                      { id: "outreach", label: "03 Approval Gate" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={previewTab === tab.id}
                      onClick={() => setPreviewTab(tab.id)}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors whitespace-nowrap ${
                        previewTab === tab.id
                          ? "bg-[var(--rs-surface)] text-[var(--rs-ink)] border border-[var(--rs-border)] font-medium"
                          : "text-[var(--rs-ink-muted)] hover:text-[var(--rs-ink)]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--rs-warning-ink)] bg-[var(--rs-warning-bg)] border border-[var(--rs-warning-border)] px-2 py-0.5 rounded">
                  Sample preview data
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--rs-border)]">
                {/* Left Trace Column */}
                <div className="lg:col-span-4 p-5 bg-[var(--rs-surface-warm)]/60 space-y-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--rs-ink-subtle)]">
                    Live Execution Trace
                  </p>
                  <ol className="divide-y divide-[var(--rs-border)] text-xs">
                    {WORKFLOW_STEPS.map((step) => (
                      <li key={step.num} className="py-2.5 flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-[11px] text-[var(--rs-ink-subtle)] tabular-nums shrink-0">
                            {step.num}
                          </span>
                          <span className="text-[var(--rs-ink)] font-medium truncate">
                            {step.title}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--rs-accent)] shrink-0">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>ok</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Right Dynamic Interactive Tab Content */}
                <div className="lg:col-span-8 p-5 sm:p-7 min-h-[240px] flex flex-col justify-between gap-5">
                  {previewTab === "match" ? (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[var(--rs-border)]">
                        <div className="space-y-1">
                          <p className="font-mono text-[11px] text-[var(--rs-ink-subtle)]">
                            #1 ranked · Bengaluru · Hybrid
                          </p>
                          <h2 className="text-lg font-semibold tracking-tight text-[var(--rs-ink)]">
                            Python Backend Intern — Example Engineering Co.
                          </h2>
                          <p className="text-xs text-[var(--rs-ink-muted)]">
                            Recognized ATS portal · Reality Check 92/100 · Public org verified
                          </p>
                        </div>
                        <div className="sm:text-right shrink-0">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--rs-ink-subtle)]">
                            Fit score
                          </p>
                          <p className="font-mono text-3xl font-semibold text-[var(--rs-accent)] tabular-nums leading-none mt-1">
                            80<span className="text-sm text-[var(--rs-ink-subtle)]">/100</span>
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        <div>
                          <div className="flex justify-between mb-1.5">
                            <span className="text-[var(--rs-ink-muted)]">Skills</span>
                            <span className="font-mono text-[var(--rs-ink)] tabular-nums">50/60</span>
                          </div>
                          <div className="h-1.5 bg-[var(--rs-surface-muted)] rounded-full overflow-hidden">
                            <div className="h-full w-[83%] bg-[var(--rs-accent)]" />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between mb-1.5">
                            <span className="text-[var(--rs-ink-muted)]">GitHub</span>
                            <span className="font-mono text-[var(--rs-ink)] tabular-nums">15/25</span>
                          </div>
                          <div className="h-1.5 bg-[var(--rs-surface-muted)] rounded-full overflow-hidden">
                            <div className="h-full w-[60%] bg-[var(--rs-blue-muted)]" />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between mb-1.5">
                            <span className="text-[var(--rs-ink-muted)]">Location</span>
                            <span className="font-mono text-[var(--rs-ink)] tabular-nums">15/15</span>
                          </div>
                          <div className="h-1.5 bg-[var(--rs-surface-muted)] rounded-full overflow-hidden">
                            <div className="h-full w-full bg-[var(--rs-accent)]" />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {["Python", "FastAPI", "PostgreSQL", "Docker"].map((skill) => (
                          <span
                            key={skill}
                            className="rounded border border-[var(--rs-accent-border)] bg-[var(--rs-accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--rs-accent)]"
                          >
                            {skill}
                          </span>
                        ))}
                        <span className="rounded border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] px-2 py-0.5 text-[11px] text-[var(--rs-ink-muted)]">
                          Gap: Redis
                        </span>
                      </div>
                    </>
                  ) : previewTab === "github" ? (
                    <div className="space-y-4">
                      <div className="pb-3 border-b border-[var(--rs-border)] flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--rs-accent)]">
                            Extracted Fact · Public Org Match
                          </p>
                          <h3 className="text-base font-semibold text-[var(--rs-ink)] mt-0.5">
                            github.com/example-engineering
                          </h3>
                        </div>
                        <span className="rounded-full border border-[var(--rs-accent-border)] bg-[var(--rs-accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--rs-accent)]">
                          Active this month
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] p-3.5 space-y-1">
                          <p className="font-mono text-[11px] font-semibold text-[var(--rs-ink)]">
                            api-gateway-py
                          </p>
                          <p className="text-[var(--rs-ink-muted)]">Python · ★ 420 · 6 open issues</p>
                        </div>
                        <div className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] p-3.5 space-y-1">
                          <p className="font-mono text-[11px] font-semibold text-[var(--rs-ink)]">
                            web-dashboard-ts
                          </p>
                          <p className="text-[var(--rs-ink-muted)]">TypeScript · ★ 195 · 3 open issues</p>
                        </div>
                      </div>
                      <p className="text-[11px] text-[var(--rs-ink-subtle)]">
                        Private-only employers are honestly marked unverified rather than guessed.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="pb-3 border-b border-[var(--rs-border)] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Lock className="h-4 w-4 text-[var(--rs-accent)]" aria-hidden="true" />
                          <span className="text-sm font-semibold text-[var(--rs-ink)]">
                            Human Confirmation Required
                          </span>
                        </div>
                        <span className="font-mono text-[10px] rounded border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] px-2 py-0.5 text-[var(--rs-ink-muted)]">
                          HMAC-SHA256 Signed
                        </span>
                      </div>
                      <div className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] p-4 space-y-2 text-xs">
                        <p className="font-mono text-[11px] text-[var(--rs-ink-muted)]">
                          To: careers+test@example-eng.example.com (Sandbox)
                        </p>
                        <p className="font-semibold text-[var(--rs-ink)]">
                          Subject: Python Backend Intern Application — Aarav Kumar
                        </p>
                        <p className="text-[var(--rs-ink-muted)] leading-relaxed">
                          Hi team — I build REST APIs with Python, FastAPI, and PostgreSQL and noticed your active public repo api-gateway-py. Sharing a quick project summary below...
                        </p>
                      </div>
                      <div className="flex flex-wrap justify-between items-center gap-2">
                        <span className="text-[11px] text-[var(--rs-ink-subtle)]">
                          Zero real emails leave without you clicking Gmail / sending yourself.
                        </span>
                        <span className="rounded-md bg-[var(--rs-accent)] px-3 py-1.5 text-xs font-medium text-white">
                          Approve &amp; Send to Sandbox
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Architectural Hairline Bento Capabilities */}
        <section id="capabilities" className="border-b border-[var(--rs-border)]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-20 sm:py-24 space-y-12">
            <div className="max-w-2xl space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--rs-accent)]">
                Platform Capabilities
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[var(--rs-ink)]">
                Built for proof, clarity, and real-world job searches.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[var(--rs-border)]">
              {CAPABILITIES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-6 sm:p-7 border-r border-b border-[var(--rs-border)] bg-[var(--rs-surface)] space-y-3"
                  >
                    <div className="h-8 w-8 rounded-md border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] text-[var(--rs-accent)] flex items-center justify-center">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <h3 className="text-[15px] font-semibold tracking-tight text-[var(--rs-ink)]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[var(--rs-ink-muted)] leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Five-Stage Pipeline Strip */}
        <section id="workflow" className="border-b border-[var(--rs-border)] bg-[var(--rs-surface-warm)]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-20 sm:py-24 space-y-12">
            <div className="max-w-xl space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--rs-accent)]">
                Five-Stage Workflow
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[var(--rs-ink)]">
                Every step visible. Zero black-box actions.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-[var(--rs-border)] rounded-xl overflow-hidden bg-[var(--rs-surface)] divide-y sm:divide-y-0 lg:divide-x divide-[var(--rs-border)]">
              {WORKFLOW_STEPS.map((stage) => (
                <div key={stage.num} className="p-5 sm:p-6 space-y-2.5">
                  <span className="font-mono text-xs text-[var(--rs-accent)] tabular-nums">
                    {stage.num}
                  </span>
                  <h3 className="text-base font-semibold text-[var(--rs-ink)]">
                    {stage.title}
                  </h3>
                  <p className="text-xs text-[var(--rs-ink-muted)] leading-relaxed">
                    {stage.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Explainable 60 / 25 / 15 Scoring */}
        <section id="scoring" className="border-b border-[var(--rs-border)]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-20 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--rs-accent)]">
                Explainable Matching
              </p>
              <h2 className="text-3xl font-semibold tracking-[-0.025em] text-[var(--rs-ink)]">
                Deterministic math you can audit point by point.
              </h2>
              <p className="text-sm text-[var(--rs-ink-muted)] leading-relaxed">
                Compatibility runs in pure TypeScript with separate sources to prevent double-counting. Identical inputs always yield identical scores.
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-[var(--rs-border)] border-y border-[var(--rs-border)]">
              {[
                { label: "Listing Skill Overlap", pts: 60, width: "w-[60%]", desc: "Matched canonical skills extracted strictly from the job listing text." },
                { label: "Verified GitHub Tech Stack", pts: 25, width: "w-[25%]", desc: "Overlap between your skills and confirmed public repository languages." },
                { label: "Location & Work Mode", pts: 15, width: "w-[15%]", desc: "Direct city, remote, hybrid, or regional preference alignment." },
              ].map((row) => (
                <div key={row.label} className="py-5 space-y-2.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[var(--rs-ink)]">{row.label}</p>
                      <p className="text-xs text-[var(--rs-ink-muted)] mt-0.5">{row.desc}</p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[var(--rs-accent)] tabular-nums shrink-0">
                      {row.pts} pts
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--rs-surface-muted)] overflow-hidden">
                    <div className={`h-full rounded-full bg-[var(--rs-accent)] ${row.width}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Trust & Security Guarantees */}
        <section className="border-b border-[var(--rs-border)] bg-[var(--rs-surface-warm)]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20 space-y-10">
            <div className="max-w-xl space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--rs-accent)]">
                Trust &amp; Guardrails
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--rs-ink)]">
                Engineered so nothing goes wrong silently.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {TRUST_GUARANTEES.map((g) => (
                <div key={g.label} className="border-t border-[var(--rs-border-strong)] pt-4 space-y-1.5">
                  <span className="font-mono text-[11px] text-[var(--rs-ink-subtle)]">{g.label}</span>
                  <h3 className="text-sm font-semibold text-[var(--rs-ink)]">{g.title}</h3>
                  <p className="text-xs text-[var(--rs-ink-muted)] leading-relaxed">{g.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Clean FAQ */}
        <section id="faq" className="border-b border-[var(--rs-border)]">
          <div className="max-w-3xl mx-auto px-5 sm:px-8 py-20 space-y-8">
            <div className="text-center space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--rs-accent)]">
                FAQ
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--rs-ink)]">
                Common questions
              </h2>
            </div>

            <div className="divide-y divide-[var(--rs-border)] border-y border-[var(--rs-border)]">
              {FAQ_ITEMS.map((item) => (
                <details key={item.q} className="group py-4">
                  <summary className="flex items-center justify-between gap-4 cursor-pointer list-none text-sm font-medium text-[var(--rs-ink)]">
                    <span>{item.q}</span>
                    <ChevronDown
                      className="h-4 w-4 text-[var(--rs-ink-subtle)] shrink-0 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-2.5 text-sm text-[var(--rs-ink-muted)] leading-relaxed">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Embedded Access Section */}
        <section id="auth" className="bg-[var(--rs-bg)] scroll-mt-14">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 py-20 sm:py-24">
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

      {/* Editorial Footer */}
      <footer className="border-t border-[var(--rs-border)] bg-[var(--rs-surface-warm)]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[var(--rs-ink-muted)]">
          <div className="flex items-center gap-2">
            <span className="h-5 w-5 rounded bg-[var(--rs-accent)] text-white flex items-center justify-center shrink-0">
              <Compass className="h-3 w-3" aria-hidden="true" />
            </span>
            <span className="font-semibold text-[var(--rs-ink)]">RoleScout AI</span>
            <span className="text-[var(--rs-ink-subtle)]">· Career Discovery &amp; Intelligence</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href="https://github.com/prajit2008-oss/rolescout-ai"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--rs-ink)] transition-colors"
            >
              GitHub
            </a>
            <a href="#workflow" className="hover:text-[var(--rs-ink)] transition-colors">
              Workflow
            </a>
            <a href="#faq" className="hover:text-[var(--rs-ink)] transition-colors">
              FAQ
            </a>
            <button
              type="button"
              onClick={() => scrollToAuth("signin")}
              className="hover:text-[var(--rs-ink)] transition-colors"
            >
              Sign in
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
