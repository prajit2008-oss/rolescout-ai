import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import {
  GEMINI_MODEL_CHAIN,
  GROQ_MODEL_CHAIN,
  LLM_TIMEOUT_MS,
  MAX_GROQ_PROMPT_CHARS,
  getGeminiApiKeys,
  isConfiguredSecret,
} from "@/lib/config/models";
import { AppError } from "@/lib/errors";

export type LlmProviderUsed = "gemini-key-1" | "gemini-key-2" | "groq";

export interface StructuredJsonResult<T> {
  data: T;
  providerUsed: LlmProviderUsed;
  modelUsed: string;
  fallbackTriggered: boolean;
}

const GROQ_CHAT_COMPLETIONS_URL =
  "https://api.groq.com/openai/v1/chat/completions";

const GroqResponseSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().nullable().optional(),
        }),
      })
    )
    .min(1),
});

function stripMarkdownCodeFence(text: string): string {
  const trimmed = text.trim();
  if (!trimmed.startsWith("```")) {
    return trimmed;
  }

  const firstNewline = trimmed.indexOf("\n");
  if (firstNewline === -1) {
    return trimmed;
  }

  const withoutOpening = trimmed.slice(firstNewline + 1);
  const lastFence = withoutOpening.lastIndexOf("```");
  if (lastFence === -1) {
    return withoutOpening.trim();
  }

  return withoutOpening.slice(0, lastFence).trim();
}

function repairCommonJsonGlitches(text: string): string {
  // Strip ASCII control chars except tab/newline/carriage return and remove trailing commas before } or ]
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/,\s*([}\]])/g, "$1");
}

export function parseJsonSafely(rawText: string): unknown {
  const cleaned = repairCommonJsonGlitches(stripMarkdownCodeFence(rawText));

  try {
    return JSON.parse(cleaned) as unknown;
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");

    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const candidate = repairCommonJsonGlitches(
        cleaned.slice(firstBrace, lastBrace + 1)
      );
      return JSON.parse(candidate) as unknown;
    }

    const firstBracket = cleaned.indexOf("[");
    const lastBracket = cleaned.lastIndexOf("]");
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      const candidate = repairCommonJsonGlitches(
        cleaned.slice(firstBracket, lastBracket + 1)
      );
      return JSON.parse(candidate) as unknown;
    }

    throw new Error("Response did not contain valid JSON");
  }
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`${label} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

export async function callGeminiJson(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey });

  const response = await withTimeout(
    ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    }),
    LLM_TIMEOUT_MS,
    `Gemini (${model})`
  );

  const text = response.text?.trim();
  if (!text) {
    throw new Error(`Gemini (${model}) returned an empty response`);
  }

  return text;
}

export async function callGroqJson(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const reinforcedSystemPrompt = systemPrompt.includes("Return valid JSON only.")
    ? systemPrompt
    : `${systemPrompt.trim()}\n\nReturn valid JSON only.`;

  let effectiveUserPrompt = userPrompt;
  if (
    reinforcedSystemPrompt.length + effectiveUserPrompt.length >
    MAX_GROQ_PROMPT_CHARS
  ) {
    const allowedUserChars = Math.max(
      200,
      MAX_GROQ_PROMPT_CHARS - reinforcedSystemPrompt.length - 40
    );
    effectiveUserPrompt = `${effectiveUserPrompt.slice(
      0,
      allowedUserChars
    )}\n[Truncated to fit prompt limit]`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, LLM_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: reinforcedSystemPrompt },
          { role: "user", content: effectiveUserPrompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.2,
      }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    throw new Error(`Groq (${model}) failed with HTTP ${response.status}`);
  }

  const rawJson = (await response.json()) as unknown;
  const parsed = GroqResponseSchema.safeParse(rawJson);
  if (!parsed.success) {
    throw new Error(`Groq (${model}) returned an unexpected response structure`);
  }

  const firstChoice = parsed.data.choices[0];
  const content = firstChoice?.message.content?.trim();
  if (!content) {
    throw new Error(`Groq (${model}) returned empty message content`);
  }

  return content;
}

interface GeminiKeyEntry {
  provider: "gemini-key-1" | "gemini-key-2";
  apiKey: string;
}

function buildGeminiKeyEntries(): GeminiKeyEntry[] {
  const validKeys = getGeminiApiKeys();
  const key1 = process.env.GEMINI_API_KEY_1?.trim();
  const key2 = process.env.GEMINI_API_KEY_2?.trim();

  const entries: GeminiKeyEntry[] = [];
  for (const key of validKeys) {
    if (key1 && key === key1 && !entries.some((e) => e.provider === "gemini-key-1")) {
      entries.push({ provider: "gemini-key-1", apiKey: key });
    } else if (key2 && key === key2) {
      entries.push({ provider: "gemini-key-2", apiKey: key });
    }
  }

  return entries;
}

function isAuthError(err: unknown): boolean {
  if (!(err instanceof Error)) {
    return false;
  }
  const msg = err.message.toLowerCase();
  if (msg.includes("quota") || msg.includes("rate limit") || msg.includes("429")) {
    return false;
  }
  return (
    msg.includes("401") ||
    msg.includes("api_key_invalid") ||
    msg.includes("api key not valid") ||
    msg.includes("unauthenticated")
  );
}

function summarizeError(err: unknown): string {
  if (err instanceof Error) {
    return err.message.slice(0, 180);
  }
  return "Unknown error";
}

export async function generateStructuredJson<T>(options: {
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
}): Promise<StructuredJsonResult<T>> {
  const geminiEntries = buildGeminiKeyEntries();
  const deadKeys = new Set<string>();
  let attemptIndex = 0;

  for (const model of GEMINI_MODEL_CHAIN) {
    for (const entry of geminiEntries) {
      if (deadKeys.has(entry.provider)) {
        continue;
      }

      const currentAttempt = attemptIndex;
      attemptIndex += 1;

      try {
        const rawText = await callGeminiJson(
          entry.apiKey,
          model,
          options.systemPrompt,
          options.userPrompt
        );
        const parsedJson = parseJsonSafely(rawText);
        const validated = options.schema.safeParse(parsedJson);

        if (validated.success) {
          return {
            data: validated.data,
            providerUsed: entry.provider,
            modelUsed: model,
            fallbackTriggered: currentAttempt > 0,
          };
        }

        console.warn(
          `[LLM] ${entry.provider} (${model}) schema validation failed`
        );
      } catch (err: unknown) {
        if (isAuthError(err)) {
          deadKeys.add(entry.provider);
        }
        console.warn(
          `[LLM] ${entry.provider} (${model}) failed: ${summarizeError(err)}`
        );
      }
    }
  }

  const rawGroqKey = process.env.GROQ_API_KEY;
  if (isConfiguredSecret(rawGroqKey)) {
    const groqKey = rawGroqKey.trim();

    for (const model of GROQ_MODEL_CHAIN) {
      try {
        const rawText = await callGroqJson(
          groqKey,
          model,
          options.systemPrompt,
          options.userPrompt
        );
        const parsedJson = parseJsonSafely(rawText);
        const validated = options.schema.safeParse(parsedJson);

        if (validated.success) {
          return {
            data: validated.data,
            providerUsed: "groq",
            modelUsed: model,
            fallbackTriggered: true,
          };
        }

        console.warn(`[LLM] groq (${model}) schema validation failed`);
      } catch (err: unknown) {
        console.warn(
          `[LLM] groq (${model}) failed: ${summarizeError(err)}`
        );
      }
    }
  }

  throw new AppError(
    "All configured AI providers failed or timed out. Please retry shortly.",
    {
      code: "LLM_ALL_FAILED",
      statusCode: 503,
      recoverable: true,
      toolName: "LLM Client",
    }
  );
}
