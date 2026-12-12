// Server-side model failover configuration.
// Do NOT import this module into any "use client" component.

export const GEMINI_MODEL_CHAIN = [
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.8-flash",
  "gemini-4-hydrogen",
] as const;

export const GROQ_MODEL_CHAIN = [
  "openai/gpt-oss-20b",
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
] as const;

export const LLM_TIMEOUT_MS = 15000;
export const MAX_GROQ_PROMPT_CHARS = 12000;

export type GeminiModelId = (typeof GEMINI_MODEL_CHAIN)[number];
export type GroqModelId = (typeof GROQ_MODEL_CHAIN)[number];

const PLACEHOLDER_PREFIXES = ["your_", "replace_with_", "optional_"] as const;

export function isConfiguredSecret(value: string | undefined): value is string {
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

/**
 * Returns configured Gemini API keys in priority order (`GEMINI_API_KEY_1`, then `GEMINI_API_KEY_2`),
 * filtering out empty or placeholder values.
 */
export function getGeminiApiKeys(): string[] {
  const candidates = [
    process.env.GEMINI_API_KEY_1,
    process.env.GEMINI_API_KEY_2,
  ];

  const validKeys: string[] = [];
  for (const candidate of candidates) {
    if (isConfiguredSecret(candidate)) {
      validKeys.push(candidate.trim());
    }
  }

  return validKeys;
}
