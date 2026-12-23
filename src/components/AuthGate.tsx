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
  Sparkles,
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
  embedded = false,
  onAuthenticated,
}: AuthGateProps) {
  const [activeTab, setActiveTab] = useState<NormalAuthTab>("signin");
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
      // Non-blocking: workspace hydration will sync profile on first GET /api/workspace
    }
  }

  async function handleGuestAccess(): Promise<void> {
    if (isBusy) {
      return;
    }
    setErrorMessage(null);
    setSuccessMessage(null);

    const supabase = getSupabaseBrowserClient();
    if (!supabaseConfigured || !supabase) {
      setErrorMessage(
        "Supabase authentication is not configured on this deployment yet. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY and enable Anonymous Sign-Ins."
      );
      return;
    }

    setIsGuestBusy(true);
    try {
      // Reuse existing valid session first so refreshing or returning preserves guest data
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
    if (isBusy) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);

    const supabase = getSupabaseBrowserClient();
    if (!supabaseConfigured || !supabase) {
      setErrorMessage(
        "Supabase authentication is not configured on this deployment yet. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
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
        if (error) {
          throw error;
        }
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
        if (error) {
          throw error;
        }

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
          `Account created for ${trimmedEmail}. Please verify your email link to complete sign-in.`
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
          ? "rs-workspace text-slate-100"
          : "rs-workspace min-h-screen bg-[#080C14] text-slate-100 flex flex-col"
      }
    >
      {/* Top Brand Header */}
      {!embedded ? (
        <header className="h-16 bg-[#0F1623]/95 backdrop-blur-md border-b border-slate-800">
          <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-emerald-500 flex items-center justify-center shadow-sm shrink-0">
                <Compass className="w-4 h-4 sm:w-5 sm:h-5 text-[#04130D]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <span className="text-sm sm:text-base font-bold tracking-tight text-slate-50 block leading-tight whitespace-nowrap">
                  RoleScout AI
                </span>
                <span className="text-xs text-slate-400 hidden sm:block leading-tight truncate">
                  Autonomous Career &amp; Internship Workspace
                </span>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 shrink-0">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">
                Supabase RLS &bull; Isolated Workspaces
              </span>
              <span className="sm:hidden">RLS Protected</span>
            </div>
          </div>
        </header>
      ) : null}

      {/* Main Split Access Container */}
      <div
        className={
          embedded
            ? "w-full"
            : "flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12"
        }
      >
        <div className="w-full max-w-5xl mx-auto space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
              {embedded ? "Start exploring in seconds" : "Welcome to RoleScout AI"}
            </h2>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
              Sign in for permanent cross-device history, or launch an isolated Guest / Judge workspace in one click.
            </p>
          </div>

          {!supabaseConfigured && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5 max-w-3xl mx-auto"
            >
              <AlertTriangle
                className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">
                  Supabase Auth Environment Not Connected
                </p>
                <p className="mt-0.5 text-amber-800 leading-relaxed">
                  Configure <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
                  and <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
                  and enable Anonymous Sign-Ins in Supabase Authentication to
                  activate live login and Guest / Judge access.
                </p>
              </div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-start gap-2.5 max-w-3xl mx-auto"
            >
              <AlertTriangle
                className="w-4 h-4 text-rose-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="leading-relaxed">{errorMessage}</p>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 flex items-start gap-2.5 max-w-3xl mx-auto"
            >
              <ShieldCheck
                className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="leading-relaxed">{successMessage}</p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
            {/* Path A: Normal Users */}
            <section
              aria-labelledby="normal-auth-heading"
              className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-3 flex-wrap pb-4 border-b border-slate-100">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                      Registered Users
                    </span>
                    <h2
                      id="normal-auth-heading"
                      className="text-lg font-bold text-[#0F172A] mt-0.5"
                    >
                      Sign in to your account
                    </h2>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Account actions"
                    className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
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
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        activeTab === "signin"
                          ? "bg-white text-[#0F172A] shadow-xs"
                          : "text-slate-600 hover:text-[#0F172A]"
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
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        activeTab === "signup"
                          ? "bg-white text-[#0F172A] shadow-xs"
                          : "text-slate-600 hover:text-[#0F172A]"
                      }`}
                    >
                      Create Account
                    </button>
                  </div>
                </div>

                <form onSubmit={handleNormalSubmit} className="mt-5 space-y-4">
                  {activeTab === "signup" && (
                    <div>
                      <label
                        htmlFor="auth-fullname"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Full Name
                      </label>
                      <div className="relative">
                        <UserCheck
                          className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="auth-fullname"
                          type="text"
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Ananya Krishnan"
                          maxLength={100}
                          disabled={isBusy}
                          className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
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
                        className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  {activeTab !== "forgot" && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="auth-password"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Password
                        </label>
                        {activeTab === "signin" && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab("forgot");
                              setErrorMessage(null);
                              setSuccessMessage(null);
                            }}
                            className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                          >
                            Forgot Password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <KeyRound
                          className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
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
                          className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  )}

                  {activeTab === "signup" && (
                    <div>
                      <label
                        htmlFor="auth-confirm-password"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Confirm Password
                      </label>
                      <div className="relative">
                        <Lock
                          className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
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
                          placeholder="Re-enter your password"
                          disabled={isBusy}
                          className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  )}

                  <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-3">
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 disabled:opacity-60 text-white px-4 py-2.5 text-sm font-semibold transition-colors shadow-xs"
                    >
                      {isNormalBusy ? (
                        <Loader2
                          className="w-4 h-4 animate-spin shrink-0"
                          aria-hidden="true"
                        />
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
                              ? "Creating Account..."
                              : "Create Account"
                            : isNormalBusy
                              ? "Sending Recovery Link..."
                              : "Send Recovery Email"}
                      </span>
                    </button>
                  </div>
                </form>

                <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                  {activeTab === "signin" && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("signup");
                        setErrorMessage(null);
                        setSuccessMessage(null);
                      }}
                      className="text-indigo-600 hover:text-indigo-700 font-medium"
                    >
                      New to RoleScout AI? Create Account
                    </button>
                  )}
                  {activeTab === "signup" && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("signin");
                        setErrorMessage(null);
                        setSuccessMessage(null);
                      }}
                      className="text-indigo-600 hover:text-indigo-700 font-medium"
                    >
                      Already registered? Sign In
                    </button>
                  )}
                  {activeTab === "forgot" && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("signin");
                        setErrorMessage(null);
                        setSuccessMessage(null);
                      }}
                      className="text-indigo-600 hover:text-indigo-700 font-medium"
                    >
                      Back to Sign In
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 text-[11px] text-slate-500 flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span>
                  Permanent accounts restore your saved roles, tracker statuses,
                  notes, and profile across any device.
                </span>
              </div>
            </section>

            {/* Mobile / Tablet Visual Separator */}
            <div className="flex lg:hidden items-center gap-3 my-1" aria-hidden="true">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Or instant access
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {/* Desktop Vertical Separator */}
            <div
              className="hidden lg:flex lg:col-span-1 flex-col items-center justify-center gap-3"
              aria-hidden="true"
            >
              <div className="w-px flex-1 bg-slate-200" />
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 shadow-xs">
                OR
              </span>
              <div className="w-px flex-1 bg-slate-200" />
            </div>

            {/* Path B: One-Click Guest / Judge Access */}
            <section
              aria-labelledby="guest-auth-heading"
              className="lg:col-span-5 bg-white border-2 border-indigo-200 rounded-2xl shadow-sm p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden"
            >
              <div className="space-y-4">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Guests and Judges</span>
                </div>

                <div>
                  <h2
                    id="guest-auth-heading"
                    className="text-xl font-bold text-[#0F172A]"
                  >
                    Instant Workspace Access
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    Explore the complete platform instantly. No account
                    required.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleGuestAccess}
                  disabled={isBusy}
                  data-testid="guest-judge-access-btn"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-5 py-3.5 text-sm font-semibold shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {isGuestBusy ? (
                    <Loader2
                      className="w-4 h-4 animate-spin shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isGuestBusy
                      ? "Starting Isolated Guest Session..."
                      : "Continue as Guest / Judge"}
                  </span>
                </button>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5 text-xs text-slate-600">
                  <p className="font-semibold text-[#0F172A]">
                    What happens when you click Guest / Judge:
                  </p>
                  <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                    <li>
                      Starts an isolated{" "}
                      <span className="font-medium text-slate-800">
                        Supabase Anonymous Session
                      </span>{" "}
                      scoped by <code className="font-mono">auth.uid()</code>.
                    </li>
                    <li>
                      Enables live AI searches (EN / தமிழ் / हिंदी), GitHub tech
                      checks, fit scoring, outreach drafts, tracker &amp; exports.
                    </li>
                    <li>
                      Refreshes cleanly in this browser and can be upgraded into a
                      permanent account at any time.
                    </li>
                  </ul>
                </div>
              </div>

              <p className="mt-5 pt-4 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
                Guest sessions are isolated per browser/device and may not be
                recoverable if browser storage or cookies are cleared. Create a
                free account anytime to keep data permanently.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
