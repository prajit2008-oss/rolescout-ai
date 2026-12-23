"use client";

import { AlertOctagon, RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-[#E5E4DE] rounded-lg p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="h-9 w-9 rounded-md bg-[#FAF0F0] border border-[#E5C3C3] text-[#8F2828] flex items-center justify-center shrink-0">
            <AlertOctagon className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-[#171715]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#5C5B57] mt-1 leading-relaxed">
              RoleScout AI encountered an unexpected rendering error. Your saved profile and tracked applications remain safe.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={reset}
          className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#1B4D3E] px-4 py-2 text-sm font-medium text-white hover:bg-[#143B2F] transition-colors"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Reload Workspace</span>
        </button>
      </div>
    </div>
  );
}
