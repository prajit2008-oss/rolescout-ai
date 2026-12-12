"use client";

import { useEffect } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { UiLabels } from "@/lib/i18n/labels";
import type { LanguageCode } from "@/lib/schemas/agent";

interface GuideDrawerProps {
  labels: UiLabels["guideDrawer"];
  onSelectExample: (prompt: string, language: LanguageCode) => void;
  onClose: () => void;
}

export function GuideDrawer({
  labels,
  onSelectExample,
  onClose,
}: GuideDrawerProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-drawer-heading"
    >
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg bg-white shadow-2xl border-l border-slate-200 flex flex-col h-full">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="guide-drawer-heading"
                className="text-base font-semibold text-slate-900 tracking-tight"
              >
                {labels.title}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {labels.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <X className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* 3-Step Workflow */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {labels.howItWorksTitle}
            </h3>
            <div className="space-y-2.5">
              {labels.howItWorksSteps.map((step) => (
                <div
                  key={step.title}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <p className="text-sm font-semibold text-slate-900">
                    {step.title}
                  </p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Fit Score Formula */}
          <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className="h-4 w-4 text-indigo-600 shrink-0"
                aria-hidden="true"
              />
              <h3 className="text-sm font-semibold text-slate-900">
                {labels.scoreTitle}
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {labels.scoreDescription}
            </p>
          </section>

          {/* Safe Preview Guarantee */}
          <section className="rounded-xl border border-slate-200 border-l-4 border-l-emerald-600 bg-slate-50 p-4 space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="h-4 w-4 text-emerald-600 shrink-0"
                aria-hidden="true"
              />
              <h3 className="text-sm font-semibold text-slate-900">
                {labels.sandboxTitle}
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {labels.sandboxDescription}
            </p>
          </section>

          {/* 1-Click Examples */}
          <section className="space-y-3">
            <div className="flex items-center gap-1.5">
              <Sparkles
                className="h-3.5 w-3.5 text-indigo-600 shrink-0"
                aria-hidden="true"
              />
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {labels.examplesTitle}
              </h3>
            </div>
            <div className="space-y-2.5">
              {labels.examples.map((example) => (
                <div
                  key={example.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {example.badge}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onSelectExample(example.prompt, example.language)
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                    >
                      <span>{labels.tryExampleButton}</span>
                      <ArrowRight
                        className="h-3 w-3 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                  <p className="text-sm font-medium text-slate-900">
                    {example.title}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {example.prompt}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
