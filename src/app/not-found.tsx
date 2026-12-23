import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-16 bg-[var(--rs-bg)] text-[var(--rs-ink)]">
      <div className="max-w-md w-full rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-7 text-center space-y-5 shadow-xs">
        <div className="mx-auto h-11 w-11 rounded-lg bg-[var(--rs-accent)] text-white flex items-center justify-center">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--rs-ink-subtle)]">
            404 · Page Not Found
          </p>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--rs-ink)]">
            This route does not exist
          </h1>
          <p className="text-sm text-[var(--rs-ink-muted)] leading-relaxed">
            The link you opened may have moved or expired. Head back to RoleScout AI to continue discovering verified opportunities.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--rs-accent)] hover:bg-[var(--rs-accent-hover)] px-4 py-2.5 text-sm font-medium text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Back to RoleScout AI</span>
        </Link>
      </div>
    </main>
  );
}
