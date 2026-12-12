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
  enforceRateLimit,
  readBoundedJsonBody,
} from "@/lib/security/rateLimit";
import { resolveWorkspaceSession } from "@/lib/security/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_RUN_BODY_BYTES = 32 * 1024;
const RUN_RATE_LIMIT_MAX = 15;
const RUN_RATE_LIMIT_WINDOW_MS = 60 * 1000;

export async function POST(req: Request): Promise<NextResponse> {
  let setCookieHeader: string | null = null;

  try {
    const session = resolveWorkspaceSession(req);
    setCookieHeader = session.setCookieHeader;
    enforceRateLimit(
      req,
      "agent-run",
      session.sessionId,
      RUN_RATE_LIMIT_MAX,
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
      sessionId: session.sessionId,
    });
    const validatedResult = AgentRunResponseSchema.parse(result);

    try {
      const topRole = validatedResult.results[0];
      await recordSearchRunAndOpportunities(
        session.sessionId,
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
        validatedResult.results
      );
    } catch {
      // Do not fail a completed AI search if auxiliary history logging fails
    }

    const res = NextResponse.json(validatedResult, { status: 200 });
    if (setCookieHeader) {
      res.headers.set("Set-Cookie", setCookieHeader);
    }
    return res;
  } catch (err: unknown) {
    const payload = toSafeErrorPayload(err);
    const res = NextResponse.json(payload, { status: payload.statusCode });
    if (setCookieHeader) {
      res.headers.set("Set-Cookie", setCookieHeader);
    }
    return res;
  }
}
