import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { runRoleScoutAgent } from "@/lib/agent/orchestrator";
import { recordSearchRunAndOpportunities } from "@/lib/db/repository";
import { ValidationError, toSafeErrorPayload } from "@/lib/errors";
import {
  AgentRunRequestSchema,
  AgentRunResponseSchema,
} from "@/lib/schemas/agent";
import {
  attachAuthCookies,
  resolveAuthenticatedContext,
} from "@/lib/security/authContext";
import {
  enforceRateLimit,
  readBoundedJsonBody,
} from "@/lib/security/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_RUN_BODY_BYTES = 32 * 1024;
const ANON_RUN_RATE_LIMIT_MAX = 8;
const USER_RUN_RATE_LIMIT_MAX = 20;
const RUN_RATE_LIMIT_WINDOW_MS = 60 * 1000;

export async function POST(req: Request): Promise<NextResponse> {
  let setCookieHeaders: string[] = [];

  try {
    const auth = await resolveAuthenticatedContext(req);
    setCookieHeaders = auth.setCookieHeaders;
    const rateLimitMax = auth.isAnonymous
      ? ANON_RUN_RATE_LIMIT_MAX
      : USER_RUN_RATE_LIMIT_MAX;
    enforceRateLimit(
      req,
      "agent-run",
      auth.userId,
      rateLimitMax,
      RUN_RATE_LIMIT_WINDOW_MS
    );

    const rawBody = await readBoundedJsonBody(req, MAX_RUN_BODY_BYTES);
    const parsed = AgentRunRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0]?.message ?? "Invalid request parameters."
      );
    }

    const result = await runRoleScoutAgent(parsed.data, {
      sessionId: auth.userId,
    });
    const validatedResult = AgentRunResponseSchema.parse(result);

    try {
      const topRole = validatedResult.results[0];
      await recordSearchRunAndOpportunities(
        auth.userId,
        {
          id: validatedResult.pendingAction?.actionId ?? crypto.randomUUID(),
          timestamp: new Date().toISOString(),
          prompt: parsed.data.prompt.trim(),
          language: parsed.data.language,
          tone: parsed.data.tone,
          status: validatedResult.status,
          resultCount: validatedResult.results.length,
          topCompany: topRole?.company ?? null,
          topFitScore: topRole?.fitScore ?? null,
        },
        validatedResult.results,
        {
          supabase: auth.supabase,
          isAnonymous: auth.isAnonymous,
        }
      );
    } catch {
      // Do not fail a completed AI search if auxiliary history logging fails
    }

    const res = NextResponse.json(validatedResult, { status: 200 });
    return attachAuthCookies(res, setCookieHeaders);
  } catch (err: unknown) {
    const payload = toSafeErrorPayload(err);
    const res = NextResponse.json(payload, { status: payload.statusCode });
    return attachAuthCookies(res, setCookieHeaders);
  }
}
