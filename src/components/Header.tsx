"use client";

import {
  BookOpen,
  Compass,
  LogOut,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
} from "lucide-react";
import type { AuthSessionSummary } from "@/components/AuthGate";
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
  onOpenUpgradeAccount: () => void;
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
  onOpenUpgradeAccount,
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
    <header className="h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left brand lockup */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shadow-xs shrink-0">
            <Compass
              className="h-4 w-4 sm:h-5 sm:w-5 shrink-0"
              aria-hidden="true"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold tracking-tight text-slate-900 truncate leading-tight">
              RoleScout AI
            </h1>
            <p className="text-xs text-slate-500 hidden sm:block truncate leading-tight mt-0.5">
              {labels.subtitle}
            </p>
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 border border-slate-200 px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-medium text-slate-700 shrink-0"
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
            <span className="hidden lg:inline whitespace-nowrap">
              {labels.sandboxBadge}
            </span>
            <span className="hidden sm:inline lg:hidden whitespace-nowrap">
              {labels.sandboxCompact}
            </span>
          </div>

          <div
            role="group"
            aria-label="Output language"
            className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 border border-slate-200 shrink-0"
          >
            {LANGUAGE_OPTIONS.map((option) => {
              const isActive = language === option.code;
              return (
                <button
                  key={option.code}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onLanguageChange(option.code)}
                  className={`px-1.5 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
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

          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 sm:px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <BookOpen className="h-3.5 w-3.5 text-slate-600 shrink-0" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only whitespace-nowrap">
              {labels.guideButton}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 sm:px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <User className="h-3.5 w-3.5 text-slate-600 shrink-0" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only whitespace-nowrap">
              {labels.profileButton}
            </span>
            <span className="inline-flex items-center justify-center rounded-full bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 tabular-nums shrink-0">
              {skillCount}
            </span>
          </button>

          {authSession.isAnonymous ? (
            <>
              <span
                className="hidden md:inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 whitespace-nowrap shrink-0"
                title="Isolated Supabase Anonymous Session"
              >
                <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Guest / Demo Session</span>
              </span>
              <button
                type="button"
                onClick={onOpenUpgradeAccount}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white transition-colors shrink-0 whitespace-nowrap"
              >
                <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">
                  Create Your Free Account
                </span>
                <span className="sm:hidden">Save Account</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                title="Exit Guest Mode"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 sm:px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-rose-700 transition-colors shrink-0"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline whitespace-nowrap">
                  Exit Guest Mode
                </span>
              </button>
            </>
          ) : (
            <>
              <span
                className="hidden md:inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-medium text-emerald-800 max-w-[165px] truncate shrink-0"
                title={userIdentityLabel}
              >
                <span className="truncate">{userIdentityLabel}</span>
              </span>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign Out"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 sm:px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-rose-700 transition-colors shrink-0"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline whitespace-nowrap">
                  Sign Out
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
