"use client";

import { useState } from "react";
import { UserCheck, X } from "lucide-react";
import {
  DEFAULT_BLUEPRINT_PLAN,
  type LanguageCode,
  type OutreachTone,
} from "@/lib/schemas/agent";
import { Header } from "@/components/Header";
import { RequestForm } from "@/components/RequestForm";
import { ExecutionTrace } from "@/components/ExecutionTrace";
import { ResultsWorkspace } from "@/components/ResultsWorkspace";

export function RoleScoutShell() {
  const [prompt, setPrompt] = useState<string>("");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [tone, setTone] = useState<OutreachTone>("concise");
  const [notice, setNotice] = useState<string | null>(null);
  const [showProfileNotice, setShowProfileNotice] = useState<boolean>(false);

  const handleApplyPreset = (
    presetPrompt: string,
    presetLanguage?: LanguageCode
  ) => {
    setPrompt(presetPrompt);
    if (presetLanguage) {
      setLanguage(presetLanguage);
    }
  };

  const handleSubmitRequest = () => {
    setNotice("Stage 1 UI ready — backend agent pipeline connects in Stage 3.");
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        language={language}
        onLanguageChange={setLanguage}
        showProfileNotice={showProfileNotice}
        onToggleProfileNotice={() =>
          setShowProfileNotice((previous) => !previous)
        }
      />

      <main className="max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-6 flex-1 space-y-6">
        {showProfileNotice ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-xs"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <UserCheck
                className="h-4 w-4 text-indigo-600 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <p className="leading-snug">
                <span className="font-medium text-slate-900">
                  Profile &amp; Memory Drawer:
                </span>{" "}
                Candidate profile persistence (skills, preferred locations, and
                default outreach preferences) connects in Stage 5.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowProfileNotice(false)}
              aria-label="Close profile notice"
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-6">
            <RequestForm
              prompt={prompt}
              onPromptChange={setPrompt}
              tone={tone}
              onToneChange={setTone}
              onApplyPreset={handleApplyPreset}
              onSubmitRequest={handleSubmitRequest}
              isSubmitting={false}
            />
            <ExecutionTrace steps={DEFAULT_BLUEPRINT_PLAN} />
          </div>

          <div className="lg:col-span-7">
            <ResultsWorkspace
              statusNotice={notice}
              onDismissStatusNotice={() => setNotice(null)}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
