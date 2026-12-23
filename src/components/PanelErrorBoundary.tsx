"use client";

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface PanelErrorBoundaryProps {
  title?: string;
  children: React.ReactNode;
}

interface PanelErrorBoundaryState {
  hasError: boolean;
}

export class PanelErrorBoundary extends React.Component<
  PanelErrorBoundaryProps,
  PanelErrorBoundaryState
> {
  constructor(props: PanelErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): PanelErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(): void {
    // Error intentionally contained to this panel so the rest of the workspace stays usable.
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          className="rounded-xl border border-[var(--rs-error-border)] bg-[var(--rs-surface)] p-6 space-y-3"
        >
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-lg bg-[var(--rs-error-bg)] border border-[var(--rs-error-border)] text-[var(--rs-error-ink)] flex items-center justify-center shrink-0">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[var(--rs-ink)]">
                {this.props.title ?? "This panel encountered a display error"}
              </h2>
              <p className="text-xs text-[var(--rs-ink-muted)] leading-relaxed">
                Your saved profile and tracked applications are unaffected. Reset this panel to continue.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-3 py-1.5 text-xs font-medium text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Reset Panel</span>
          </button>
        </section>
      );
    }

    return this.props.children;
  }
}
