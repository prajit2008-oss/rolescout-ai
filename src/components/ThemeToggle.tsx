"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "rolescout_theme_v1";
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

function getClientTheme(): ThemeMode {
  if (typeof document === "undefined") {
    return "light";
  }
  const attr = document.documentElement.getAttribute("data-theme");
  return attr === "dark" ? "dark" : "light";
}

function getServerTheme(): ThemeMode {
  return "light";
}

function subscribeTheme(callback: () => void): () => void {
  listeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY && (event.newValue === "light" || event.newValue === "dark")) {
      document.documentElement.setAttribute("data-theme", event.newValue);
      notify();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function applyTheme(next: ThemeMode): void {
  document.documentElement.setAttribute("data-theme", next);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage quota/private-browsing failures
  }
  notify();
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const theme = useSyncExternalStore(subscribeTheme, getClientTheme, getServerTheme);
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={() => applyTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--rs-border)] bg-[var(--rs-surface)] text-[var(--rs-ink-muted)] hover:bg-[var(--rs-surface-warm)] hover:text-[var(--rs-ink)] transition-colors shrink-0 ${
        compact ? "h-8 w-8" : "px-2 sm:px-2.5 py-1.5 text-xs font-medium"
      }`}
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {!compact ? (
        <span className="hidden xl:inline whitespace-nowrap">
          {isDark ? "Light" : "Dark"}
        </span>
      ) : null}
    </button>
  );
}
