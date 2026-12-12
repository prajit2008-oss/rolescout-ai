"use client";

import { Compass, ShieldCheck, User } from "lucide-react";
import type { LanguageCode } from "@/lib/schemas/agent";

interface HeaderProps {
  language: LanguageCode;
  onLanguageChange: (language: LanguageCode) => void;
  showProfileNotice: boolean;
  onToggleProfileNotice: () => void;
}

const LANGUAGE_OPTIONS: ReadonlyArray<{ code: LanguageCode; label: string }> = [
  { code: "en", label: "EN" },
  { code: "ta", label: "தமிழ்" },
  { code: "hi", label: "हिंदी" },
];

export function Header({
  language,
  onLanguageChange,
  showProfileNotice,
  onToggleProfileNotice,
}: HeaderProps) {
  return (
    <header className="h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left brand lockup */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <Compass className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold tracking-tight text-slate-900 truncate leading-tight">
              RoleScout AI
            </h1>
            <p className="text-xs text-slate-500 hidden sm:block truncate leading-tight mt-0.5">
              Autonomous Career Agent
            </p>
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <div
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-medium text-emerald-700 shrink-0"
            title="Sandbox Mode — outreach emails are staged for preview and never sent to external recipients"
          >
            <ShieldCheck
              className="h-3.5 w-3.5 text-emerald-600 shrink-0"
              aria-hidden="true"
            />
            <span className="hidden md:inline whitespace-nowrap">
              Sandbox Mode • No Real Emails Sent
            </span>
            <span className="md:hidden whitespace-nowrap">Sandbox</span>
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
            aria-expanded={showProfileNotice}
            onClick={onToggleProfileNotice}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2 sm:px-3 py-1.5 text-xs font-medium transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
              showProfileNotice
                ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only whitespace-nowrap">
              Profile &amp; Memory
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
