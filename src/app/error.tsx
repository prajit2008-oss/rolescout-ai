"use client";

import { AlertOctagon, RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-lg bg-[#0B1530] text-white flex items-center justify-center shrink-0">
            <AlertOctagon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-[#172033]">
              Something went wrong
            </h1>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              RoleScout AI encountered an unexpected rendering error. Your saved profile and tracked applications remain safe.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={reset}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Reload Workspace</span>
        </button>
      </div>
    </div>
  );
}
