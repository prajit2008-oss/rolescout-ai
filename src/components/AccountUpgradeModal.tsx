"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { AuthSessionSummary } from "@/components/AuthGate";

interface AccountUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpgraded: (session: AuthSessionSummary) => void;
}

export function AccountUpgradeModal({
  isOpen,
  onClose,
  onUpgraded,
}: AccountUpgradeModalProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<
    string | null
  >(null);

  if (!isOpen) {
    return null;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (isSubmitting) {
      return;
    }

    setErrorMessage(null);
    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();

    if (!trimmedEmail) {
      setErrorMessage("Please enter an email address.");
      return;
    }
    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(
        "Supabase client is not configured in this environment."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      // Identity linking keeps the exact anonymous auth.uid(), preserving all guest records automatically
      let linkedUser = null;
      const firstAttempt = await supabase.auth.updateUser({
        email: trimmedEmail,
        password,
        data: trimmedName ? { full_name: trimmedName } : undefined,
      });

      if (firstAttempt.error) {
        const lowerMsg = firstAttempt.error.message.toLowerCase();
        // Supabase projects with email confirmation require email verification before adding a password
        if (lowerMsg.includes("verif") || lowerMsg.includes("password")) {
          const emailOnlyAttempt = await supabase.auth.updateUser({
            email: trimmedEmail,
            data: trimmedName ? { full_name: trimmedName } : undefined,
          });
          if (emailOnlyAttempt.error || !emailOnlyAttempt.data.user) {
            throw emailOnlyAttempt.error ?? firstAttempt.error;
          }
          setPendingConfirmationEmail(trimmedEmail);
          return;
        }
        throw firstAttempt.error;
      }

      linkedUser = firstAttempt.data.user;
      if (!linkedUser) {
        throw new Error("Failed to upgrade guest account.");
      }

      const { data: userCheck } = await supabase.auth.getUser();
      const updatedUser = userCheck.user ?? linkedUser;

      if (updatedUser.is_anonymous) {
        setPendingConfirmationEmail(trimmedEmail);
        return;
      }

      await fetch("/api/auth/sync-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(trimmedName ? { displayName: trimmedName } : {}),
      }).catch(() => undefined);

      onUpgraded({
        isAuthenticated: true,
        isAnonymous: false,
        userId: updatedUser.id,
        email: updatedUser.email ?? trimmedEmail,
        displayName:
          trimmedName ||
          (typeof updatedUser.user_metadata?.full_name === "string"
            ? updatedUser.user_metadata.full_name
            : ""),
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to link guest session to permanent account.";
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-account-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0">
              <UserPlus className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="upgrade-account-title"
                className="text-sm font-bold text-[#0F172A]"
              >
                Create Your Free Account
              </h2>
              <p className="text-[11px] text-slate-500">
                Keep all current guest searches &amp; applications permanently
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6">
          {pendingConfirmationEmail ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-2.5 text-xs text-emerald-900">
                <CheckCircle2
                  className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Confirm your email to complete account conversion
                  </p>
                  <p className="leading-relaxed">
                    We sent a verification link to{" "}
                    <span className="font-semibold">
                      {pendingConfirmationEmail}
                    </span>
                    . Once confirmed, your existing guest workspace, tracker
                    items, and searches become permanently accessible across
                    devices with zero duplicates.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-lg bg-[#0F172A] text-white py-2.5 text-xs font-semibold hover:bg-slate-800"
              >
                Return to Workspace
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-900 flex items-start gap-2">
                <ShieldCheck
                  className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">
                  Links your current Supabase anonymous identity to your own
                  email and password without losing or duplicating any records.
                </p>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2"
                >
                  <AlertTriangle
                    className="w-4 h-4 text-rose-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="upgrade-name"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Full Name
                </label>
                <input
                  id="upgrade-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                  maxLength={100}
                  disabled={isSubmitting}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label
                  htmlFor="upgrade-email"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="upgrade-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    disabled={isSubmitting}
                    className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="upgrade-password"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Create Password
                </label>
                <div className="relative">
                  <KeyRound
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="upgrade-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    disabled={isSubmitting}
                    className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="upgrade-confirm-password"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="upgrade-confirm-password"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    disabled={isSubmitting}
                    className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-4 py-2 text-xs font-semibold"
                >
                  {isSubmitting && (
                    <Loader2
                      className="w-3.5 h-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {isSubmitting
                      ? "Converting Account..."
                      : "Save & Create Free Account"}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
