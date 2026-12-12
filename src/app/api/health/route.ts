import { NextResponse } from "next/server";
import {
  GEMINI_MODEL_CHAIN,
  GROQ_MODEL_CHAIN,
  isConfiguredSecret,
} from "@/lib/config/models";
import { getStorageDriverMode } from "@/lib/db/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const geminiKey1 = isConfiguredSecret(process.env.GEMINI_API_KEY_1);
  const geminiKey2 = isConfiguredSecret(process.env.GEMINI_API_KEY_2);
  const groq = isConfiguredSecret(process.env.GROQ_API_KEY);
  const tavily = isConfiguredSecret(process.env.TAVILY_API_KEY);
  const githubToken = isConfiguredSecret(process.env.GITHUB_TOKEN);
  const postgres = isConfiguredSecret(process.env.DATABASE_URL);

  const rawSecret = process.env.CONFIRMATION_SECRET;
  const confirmationSecret =
    isConfiguredSecret(rawSecret) && rawSecret.trim().length >= 16;

  const hasLlmProvider = geminiKey1 || geminiKey2 || groq;
  const status = hasLlmProvider && tavily ? "ok" : "degraded";

  return NextResponse.json(
    {
      status,
      storageMode: getStorageDriverMode(),
      providers: {
        geminiKey1,
        geminiKey2,
        groq,
        tavily,
        githubToken,
        confirmationSecret,
        postgres,
      },
      models: {
        geminiChain: GEMINI_MODEL_CHAIN,
        groqChain: GROQ_MODEL_CHAIN,
      },
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
