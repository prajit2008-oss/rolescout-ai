"use client";

import { AlertOctagon, RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#080C14] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#0F1623] border border-slate-800 rounded-xl shadow-2xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-center justify-center shrink-0">
            <AlertOctagon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-slate-50">
              Something went wrong
            </h1>
            <p className="text-sm text-slate-400 mt-1 leading-relaxed">
              RoleScout AI encountered an unexpected rendering error. Your saved profile and tracked applications remain safe.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={reset}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-[#04130D] hover:bg-emerald-400 transition-colors"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Reload Workspace</span>
        </button>
      </div>
    </div>
  );
}
