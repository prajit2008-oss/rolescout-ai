"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Compass,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export interface AuthSessionSummary {
  isAuthenticated: boolean;
  isAnonymous: boolean;
  userId: string | null;
  email: string | null;
  displayName: string;
}

interface AuthGateProps {
  supabaseConfigured: boolean;
  initialNotice?: string | null;
  initialTab?: "signin" | "signup";
  embedded?: boolean;
  onAuthenticated: (session: AuthSessionSummary) => void;
}

type NormalAuthTab = "signin" | "signup" | "forgot";

function mapSupabaseAuthError(err: unknown): string {
  const message =
    err instanceof Error ? err.message : "Authentication request failed.";
  const lower = message.toLowerCase();

  if (lower.includes("anonymous") && lower.includes("disabled")) {
    return "Guest / Judge anonymous sign-in is not yet enabled in the Supabase Auth provider settings. Enable Anonymous Sign-Ins in Supabase Authentication -> Providers.";
  }
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Please verify your credentials or reset your password.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please confirm your email address using the link sent to your inbox before signing in.";
  }
  if (lower.includes("user already registered")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (lower.includes("rate limit") || lower.includes("too many")) {
    return "Too many authentication attempts. Please wait a minute and try again.";
  }
  if (lower.includes("fetch") || lower.includes("network")) {
    return "Unable to reach Supabase authentication service. Check your connection and try again.";
  }
  return message;
}

export function AuthGate({
  supabaseConfigured,
  initialNotice = null,
  initialTab = "signin",
  embedded = false,
  onAuthenticated,
}: AuthGateProps) {
  const [activeTab, setActiveTab] = useState<NormalAuthTab>(initialTab);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isNormalBusy, setIsNormalBusy] = useState(false);
  const [isGuestBusy, setIsGuestBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialNotice);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isBusy = isNormalBusy || isGuestBusy;

  async function syncServerIdentity(displayName?: string): Promise<void> {
    try {
      await fetch("/api/auth/sync-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(displayName ? { displayName } : {}),
      });
    } catch {
      // Non-blocking: workspace hydration syncs profile on load
    }
  }

  async function handleGuestAccess(): Promise<void> {
    if (isBusy) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    const supabase = getSupabaseBrowserClient();
    if (!supabaseConfigured || !supabase) {
      setErrorMessage(
        "Supabase authentication is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY and enable Anonymous Sign-Ins."
      );
      return;
    }

    setIsGuestBusy(true);
    try {
      const { data: existingData } = await supabase.auth.getUser();
      if (existingData.user) {
        await syncServerIdentity();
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

      await syncServerIdentity();
      onAuthenticated({
        isAuthenticated: true,
        isAnonymous: true,
        userId: data.user.id,
        email: null,
        displayName: "Guest Explorer",
      });
    } catch (err: unknown) {
      setErrorMessage(mapSupabaseAuthError(err));
    } finally {
      setIsGuestBusy(false);
    }
  }

  async function handleNormalSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (isBusy) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    const supabase = getSupabaseBrowserClient();
    if (!supabaseConfigured || !supabase) {
      setErrorMessage(
        "Supabase authentication is not configured yet. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
      );
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage("Please enter your email address.");
      return;
    }

    setIsNormalBusy(true);
    try {
      if (activeTab === "forgot") {
        const redirectTo = `${window.location.origin}/auth/callback?next=/`;
        const { error } = await supabase.auth.resetPasswordForEmail(
          trimmedEmail,
          { redirectTo }
        );
        if (error) throw error;
        setSuccessMessage(
          `Password recovery instructions have been sent to ${trimmedEmail}. Check your inbox and spam folder.`
        );
        return;
      }

      if (password.length < 8) {
        setErrorMessage("Password must be at least 8 characters long.");
        return;
      }

      if (activeTab === "signup") {
        if (password !== confirmPassword) {
          setErrorMessage("Passwords do not match.");
          return;
        }
        const trimmedName = fullName.trim();
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/`,
            data: trimmedName ? { full_name: trimmedName } : undefined,
          },
        });
        if (error) throw error;

        if (data.session && data.user) {
          await syncServerIdentity(trimmedName);
          onAuthenticated({
            isAuthenticated: true,
            isAnonymous: false,
            userId: data.user.id,
            email: data.user.email ?? trimmedEmail,
            displayName: trimmedName,
          });
          return;
        }

        setSuccessMessage(
          `Account created for ${trimmedEmail}. Confirm the verification link in your inbox to sign in.`
        );
        setActiveTab("signin");
        setPassword("");
        setConfirmPassword("");
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (error || !data.user) {
        throw error ?? new Error("Sign in failed.");
      }

      const metaName =
        typeof data.user.user_metadata?.full_name === "string"
          ? data.user.user_metadata.full_name
          : "";
      await syncServerIdentity(metaName);

      onAuthenticated({
        isAuthenticated: true,
        isAnonymous: false,
        userId: data.user.id,
        email: data.user.email ?? trimmedEmail,
        displayName: metaName,
      });
    } catch (err: unknown) {
      setErrorMessage(mapSupabaseAuthError(err));
    } finally {
      setIsNormalBusy(false);
    }
  }

  return (
    <div
      className={
        embedded
          ? "w-full text-[var(--rs-ink)]"
          : "min-h-screen bg-[var(--rs-bg)] text-[var(--rs-ink)] flex flex-col"
      }
    >
      {!embedded ? (
        <header className="h-14 bg-[var(--rs-bg)]/95 backdrop-blur-md border-b border-[var(--rs-border)]">
          <div className="max-w-6xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="h-7 w-7 rounded-md bg-[var(--rs-accent)] text-white flex items-center justify-center shrink-0">
                <Compass className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-[15px] font-semibold tracking-tight text-[var(--rs-ink)]">
                RoleScout AI
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rs-accent-border)] bg-[var(--rs-accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--rs-accent)]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Supabase RLS</span>
            </span>
          </div>
        </header>
      ) : null}

      <div
        className={
          embedded
            ? "w-full"
            : "flex-1 flex items-center justify-center px-5 sm:px-8 py-12"
        }
      >
        <div className="w-full max-w-4xl mx-auto space-y-6">
          <div className="space-y-2 text-center max-w-lg mx-auto">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--rs-accent)]">
              Workspace Access
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--rs-ink)]">
              {embedded ? "Start using RoleScout AI" : "Welcome back"}
            </h2>
            <p className="text-sm text-[var(--rs-ink-muted)] leading-relaxed">
              Sign in for cross-device history, or launch an isolated guest session instantly.
            </p>
          </div>

          {!supabaseConfigured ? (
            <div
              role="alert"
              className="rounded-lg border border-[var(--rs-warning-border)] bg-[var(--rs-warning-bg)] px-4 py-3 text-xs text-[var(--rs-warning-ink)] flex items-start gap-2.5"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                Configure <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> with Anonymous Sign-Ins enabled to activate authentication.
              </p>
            </div>
          ) : null}

          {errorMessage ? (
            <div
              role="alert"
              className="rounded-lg border border-[var(--rs-error-border)] bg-[var(--rs-error-bg)] px-4 py-3 text-xs text-[var(--rs-error-ink)] flex items-start gap-2.5"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">{errorMessage}</p>
            </div>
          ) : null}

          {successMessage ? (
            <div
              role="status"
              className="rounded-lg border border-[var(--rs-accent-border)] bg-[var(--rs-accent-soft)] px-4 py-3 text-xs text-[var(--rs-accent)] flex items-start gap-2.5"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">{successMessage}</p>
            </div>
          ) : null}

          {/* Architectural Hairline Split Card */}
          <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--rs-border)] overflow-hidden">
            {/* Left: Email / Password */}
            <section
              aria-labelledby="normal-auth-heading"
              className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3
                    id="normal-auth-heading"
                    className="text-base font-semibold text-[var(--rs-ink)]"
                  >
                    {activeTab === "signup"
                      ? "Create an account"
                      : activeTab === "forgot"
                        ? "Reset password"
                        : "Sign in"}
                  </h3>

                  <div
                    role="tablist"
                    aria-label="Account mode"
                    className="inline-flex rounded-md border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] p-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "signin"}
                      onClick={() => {
                        setActiveTab("signin");
                        setErrorMessage(null);
                        setSuccessMessage(null);
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                        activeTab === "signin"
                          ? "bg-[var(--rs-surface)] text-[var(--rs-ink)] shadow-2xs"
                          : "text-[var(--rs-ink-muted)] hover:text-[var(--rs-ink)]"
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "signup"}
                      onClick={() => {
                        setActiveTab("signup");
                        setErrorMessage(null);
                        setSuccessMessage(null);
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                        activeTab === "signup"
                          ? "bg-[var(--rs-surface)] text-[var(--rs-ink)] shadow-2xs"
                          : "text-[var(--rs-ink-muted)] hover:text-[var(--rs-ink)]"
                      }`}
                    >
                      Create Account
                    </button>
                  </div>
                </div>

                <form onSubmit={handleNormalSubmit} className="space-y-4">
                  {activeTab === "signup" ? (
                    <div>
                      <label
                        htmlFor="auth-fullname"
                        className="block text-xs font-medium text-[var(--rs-ink-muted)] mb-1.5"
                      >
                        Full Name
                      </label>
                      <div className="relative">
                        <UserCheck
                          className="w-4 h-4 text-[var(--rs-ink-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="auth-fullname"
                          type="text"
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Ananya Krishnan"
                          maxLength={100}
                          disabled={isBusy}
                          className="w-full rounded-lg border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] pl-9 pr-3 py-2 text-sm text-[var(--rs-ink)] placeholder:text-[var(--rs-ink-subtle)]"
                        />
                      </div>
                    </div>
                  ) : null}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-medium text-[var(--rs-ink-muted)] mb-1.5"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-[var(--rs-ink-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@university.edu"
                        disabled={isBusy}
                        className="w-full rounded-lg border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] pl-9 pr-3 py-2 text-sm text-[var(--rs-ink)] placeholder:text-[var(--rs-ink-subtle)]"
                      />
                    </div>
                  </div>

                  {activeTab !== "forgot" ? (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="auth-password"
                          className="block text-xs font-medium text-[var(--rs-ink-muted)]"
                        >
                          Password
                        </label>
                        {activeTab === "signin" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab("forgot");
                              setErrorMessage(null);
                              setSuccessMessage(null);
                            }}
                            className="text-xs font-medium text-[var(--rs-accent)] hover:underline"
                          >
                            Forgot password?
                          </button>
                        ) : null}
                      </div>
                      <div className="relative">
                        <KeyRound
                          className="w-4 h-4 text-[var(--rs-ink-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="auth-password"
                          type="password"
                          required
                          minLength={8}
                          autoComplete={
                            activeTab === "signup"
                              ? "new-password"
                              : "current-password"
                          }
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimum 8 characters"
                          disabled={isBusy}
                          className="w-full rounded-lg border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] pl-9 pr-3 py-2 text-sm text-[var(--rs-ink)] placeholder:text-[var(--rs-ink-subtle)]"
                        />
                      </div>
                    </div>
                  ) : null}

                  {activeTab === "signup" ? (
                    <div>
                      <label
                        htmlFor="auth-confirm-password"
                        className="block text-xs font-medium text-[var(--rs-ink-muted)] mb-1.5"
                      >
                        Confirm Password
                      </label>
                      <div className="relative">
                        <Lock
                          className="w-4 h-4 text-[var(--rs-ink-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="auth-confirm-password"
                          type="password"
                          required
                          minLength={8}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          disabled={isBusy}
                          className="w-full rounded-lg border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] pl-9 pr-3 py-2 text-sm text-[var(--rs-ink)] placeholder:text-[var(--rs-ink-subtle)]"
                        />
                      </div>
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    disabled={isBusy}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--rs-ink)] hover:opacity-90 disabled:opacity-60 text-[var(--rs-bg)] px-4 py-2.5 text-sm font-medium transition-opacity"
                  >
                    {isNormalBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    ) : activeTab === "signup" ? (
                      <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {activeTab === "signin"
                        ? isNormalBusy
                          ? "Signing in..."
                          : "Sign In"
                        : activeTab === "signup"
                          ? isNormalBusy
                            ? "Creating account..."
                            : "Create Account"
                          : isNormalBusy
                            ? "Sending link..."
                            : "Send Recovery Email"}
                    </span>
                  </button>
                </form>

                {activeTab === "forgot" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("signin");
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    className="text-xs font-medium text-[var(--rs-accent)] hover:underline"
                  >
                    ← Back to Sign In
                  </button>
                ) : null}
              </div>

              <p className="text-[11px] text-[var(--rs-ink-subtle)] flex items-center gap-1.5">
                <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Saved roles, notes, and profile sync across devices.</span>
              </p>
            </section>

            {/* Right: Instant Guest / Judge Entry */}
            <section
              aria-labelledby="guest-auth-heading"
              className="md:col-span-5 bg-[var(--rs-surface-warm)] p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--rs-accent)]">
                  No Registration
                </p>
                <div className="space-y-2">
                  <h3
                    id="guest-auth-heading"
                    className="text-lg font-semibold tracking-tight text-[var(--rs-ink)]"
                  >
                    Guest &amp; Judge Access
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--rs-ink-muted)] leading-relaxed">
                    Launch the complete live workspace inside an isolated Supabase anonymous session. Upgrade to an account anytime.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleGuestAccess}
                  disabled={isBusy}
                  data-testid="guest-judge-access-btn"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--rs-accent)] hover:bg-[var(--rs-accent-hover)] disabled:opacity-60 text-white px-4 py-2.5 text-sm font-medium transition-colors"
                >
                  {isGuestBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isGuestBusy
                      ? "Starting session..."
                      : "Continue as Guest / Judge"}
                  </span>
                </button>
              </div>

              <div className="pt-4 border-t border-[var(--rs-border)] space-y-1.5 text-[11px] text-[var(--rs-ink-subtle)] leading-relaxed">
                <p className="flex items-center gap-1.5 text-[var(--rs-ink-muted)] font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--rs-accent)] shrink-0" aria-hidden="true" />
                  <span>Protected by Row Level Security</span>
                </p>
                <p>
                  Guest data is scoped to this browser session via <code className="font-mono">auth.uid()</code> and never shared with other visitors.
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
