const PLACEHOLDER_PREFIXES = [
  "your_",
  "replace_with_",
  "optional_",
  "https://your-",
] as const;

export function hasValidPublicConfig(value: string | undefined): value is string {
  if (!value) {
    return false;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return false;
  }
  const lower = trimmed.toLowerCase();
  return !PLACEHOLDER_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

export function getSupabasePublicConfig(): {
  url: string;
  anonKey: string;
} | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!hasValidPublicConfig(url) || !hasValidPublicConfig(anonKey)) {
    return null;
  }

  return {
    url: url.trim(),
    anonKey: anonKey.trim(),
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabasePublicConfig() !== null;
}
