"use client";

import {
  BookOpen,
  Compass,
  LogOut,
  ShieldCheck,
  User,
} from "lucide-react";
import type { AuthSessionSummary } from "@/components/AuthGate";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { UiLabels } from "@/lib/i18n/labels";
import type { LanguageCode } from "@/lib/schemas/agent";

interface HeaderProps {
  language: LanguageCode;
  onLanguageChange: (language: LanguageCode) => void;
  skillCount: number;
  healthStatus?: "ok" | "degraded" | null;
  authSession: AuthSessionSummary;
  labels: UiLabels["header"];
  onOpenGuide: () => void;
  onOpenProfile: () => void;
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
  skillCount,
  healthStatus = null,
  authSession,
  labels,
  onOpenGuide,
  onOpenProfile,
  onSignOut,
}: HeaderProps) {
  const healthTitle =
    healthStatus === "ok"
      ? labels.healthReady
      : healthStatus === "degraded"
        ? labels.healthDegraded
        : labels.sandboxBadge;
  const userIdentityLabel = authSession.isAnonymous
    ? "Guest / Demo Session"
    : authSession.displayName.trim() ||
      authSession.email ||
      "Registered Account";

  return (
    <header className="h-16 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E5E4DE] sticky top-0 z-30">
      <div className="max-w-[1440px] mx-auto h-full px-3 sm:px-6 lg:px-6 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left brand lockup (shrink-0 prevents title collapse at any desktop/mobile width) */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shadow-xs shrink-0">
            <Compass
              className="h-4 w-4 sm:h-5 sm:w-5 shrink-0"
              aria-hidden="true"
            />
          </div>
          <div className="shrink-0">
            <h1 className="text-sm sm:text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap leading-tight">
              RoleScout AI
            </h1>
            <p className="text-[11px] text-slate-500 hidden xl:block whitespace-nowrap leading-tight mt-0.5">
              {labels.subtitle}
            </p>
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <div
            className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-slate-50 border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 shrink-0"
            title={healthTitle}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                healthStatus === "degraded" ? "bg-amber-500" : "bg-emerald-500"
              }`}
            />
            <ShieldCheck
              className="h-3.5 w-3.5 text-slate-600 shrink-0"
              aria-hidden="true"
            />
            <span className="hidden 2xl:inline whitespace-nowrap">
              {labels.sandboxBadge}
            </span>
            <span className="2xl:hidden whitespace-nowrap">
              {labels.sandboxCompact}
            </span>
          </div>

          <div
            role="group"
            aria-label="Output language"
            className="hidden sm:inline-flex items-center rounded-lg bg-slate-100 p-0.5 border border-slate-200 shrink-0"
          >
            {LANGUAGE_OPTIONS.map((option) => {
              const isActive = language === option.code;
              return (
                <button
                  key={option.code}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onLanguageChange(option.code)}
                  className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                    isActive
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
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
            className="sm:hidden rounded-lg border border-slate-200 bg-slate-100 px-1.5 py-1 text-[11px] font-medium text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 shrink-0"
          >
            {LANGUAGE_OPTIONS.map((option) => (
              <option key={option.code} value={option.code}>
                {option.label}
              </option>
            ))}
          </select>

          <ThemeToggle />

          <button
            type="button"
            onClick={onOpenGuide}
            title={labels.guideButton}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 sm:px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <BookOpen className="h-3.5 w-3.5 text-slate-600 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline whitespace-nowrap">
              {labels.guideButton}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            title={labels.profileButton}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 sm:px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <User className="h-3.5 w-3.5 text-slate-600 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline whitespace-nowrap">
              {labels.profileButton}
            </span>
            <span className="hidden sm:inline xl:hidden whitespace-nowrap">
              Profile
            </span>
            <span className="hidden sm:inline-flex items-center justify-center rounded-full bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 tabular-nums shrink-0">
              {skillCount}
            </span>
          </button>

          {!authSession.isAnonymous ? (
            <span
              className="hidden lg:inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-medium text-emerald-800 max-w-[140px] truncate shrink-0"
              title={userIdentityLabel}
            >
              <span className="truncate">{userIdentityLabel}</span>
            </span>
          ) : null}

          <button
            type="button"
            onClick={onSignOut}
            title={authSession.isAnonymous ? "Exit Guest Mode" : "Sign Out"}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 sm:px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-rose-700 transition-colors shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline">
              {authSession.isAnonymous ? "Exit Guest" : "Sign Out"}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
