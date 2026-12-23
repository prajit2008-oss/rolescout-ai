"use client";

import { Compass, LogOut, ShieldCheck } from "lucide-react";
import type { AuthSessionSummary } from "@/components/AuthGate";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { UiLabels } from "@/lib/i18n/labels";
import type { LanguageCode } from "@/lib/schemas/agent";

interface HeaderProps {
  language: LanguageCode;
  onLanguageChange: (language: LanguageCode) => void;
  healthStatus?: "ok" | "degraded" | null;
  authSession: AuthSessionSummary;
  labels: UiLabels["header"];
  onSignOut: () => void;
}

const LANGUAGE_OPTIONS: ReadonlyArray<{ code: LanguageCode; label: string }> = [
  { code: "en", label: "EN" },
  { code: "ta", label: "தமிழ்" },
  { code: "hi", label: "हिंदी" },
];

export function Header({
  language,
  onLanguageChange,
  healthStatus = null,
  authSession,
  labels,
  onSignOut,
}: HeaderProps) {
  const healthTitle =
    healthStatus === "ok"
      ? labels.healthReady
      : healthStatus === "degraded"
        ? labels.healthDegraded
        : labels.sandboxBadge;

  const userLabel = authSession.isAnonymous
    ? "Guest"
    : authSession.displayName.trim() || authSession.email || "Account";

  return (
    <header className="h-14 bg-[var(--rs-bg)]/95 backdrop-blur-md border-b border-[var(--rs-border)] sticky top-0 z-30">
      <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="h-7 w-7 rounded-md bg-[var(--rs-accent)] text-white flex items-center justify-center shrink-0">
            <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-[var(--rs-ink)] whitespace-nowrap">
            RoleScout AI
          </span>
          <span
            title={healthTitle}
            className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--rs-ink-muted)] shrink-0 ml-1"
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                healthStatus === "degraded" ? "bg-amber-500" : "bg-emerald-500"
              }`}
            />
            <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{labels.sandboxCompact}</span>
          </span>
        </div>

        {/* Focused Controls (no sidebar duplicates) */}
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <div
            role="group"
            aria-label="Output language"
            className="hidden sm:inline-flex items-center rounded-md bg-[var(--rs-surface-warm)] p-0.5 border border-[var(--rs-border)] shrink-0"
          >
            {LANGUAGE_OPTIONS.map((option) => {
              const isActive = language === option.code;
              return (
                <button
                  key={option.code}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onLanguageChange(option.code)}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                    isActive
                      ? "bg-[var(--rs-surface)] text-[var(--rs-ink)] shadow-2xs"
                      : "text-[var(--rs-ink-muted)] hover:text-[var(--rs-ink)]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <label htmlFor="mobile-language-select" className="sr-only">
            Output language
          </label>
          <select
            id="mobile-language-select"
            value={language}
            onChange={(event) =>
              onLanguageChange(event.target.value as LanguageCode)
            }
            className="sm:hidden rounded-md border border-[var(--rs-border)] bg-[var(--rs-surface)] px-1.5 py-1 text-[11px] font-medium text-[var(--rs-ink)] shrink-0"
          >
            {LANGUAGE_OPTIONS.map((option) => (
              <option key={option.code} value={option.code}>
                {option.label}
              </option>
            ))}
          </select>

          <ThemeToggle compact />

          <button
            type="button"
            onClick={onSignOut}
            title={authSession.isAnonymous ? "Exit Guest Mode" : `Sign out (${userLabel})`}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--rs-border)] bg-[var(--rs-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--rs-ink-muted)] hover:bg-[var(--rs-surface-warm)] hover:text-[var(--rs-ink)] transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">
              {authSession.isAnonymous ? "Exit Guest" : "Sign Out"}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
