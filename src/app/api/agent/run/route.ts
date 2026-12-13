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

async function persistRunBestEffort(
  auth: Awaited<ReturnType<typeof resolveAuthenticatedContext>>,
  prompt: string,
  language: "en" | "ta" | "hi",
  tone: "concise" | "warm" | "direct",
  validatedResult: ReturnType<typeof AgentRunResponseSchema.parse>
): Promise<void> {
  try {
    const topRole = validatedResult.results[0];
    await recordSearchRunAndOpportunities(
      auth.userId,
      {
        id: validatedResult.pendingAction?.actionId ?? crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        prompt: prompt.trim(),
        language,
        tone,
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
}

export async function POST(req: Request): Promise<NextResponse | Response> {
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

    const wantsStream =
      req.headers.get("accept")?.includes("text/event-stream") ?? false;

    if (!wantsStream) {
      const result = await runRoleScoutAgent(parsed.data, {
        sessionId: auth.userId,
      });
      const validatedResult = AgentRunResponseSchema.parse(result);

      await persistRunBestEffort(
        auth,
        parsed.data.prompt,
        parsed.data.language,
        parsed.data.tone,
        validatedResult
      );

      const res = NextResponse.json(validatedResult, { status: 200 });
      return attachAuthCookies(res, setCookieHeaders);
    }

    const encoder = new TextEncoder();
    const requestData = parsed.data;

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const sendEvent = (eventName: string, data: unknown) => {
          const payload = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
          controller.enqueue(encoder.encode(payload));
        };

        try {
          const result = await runRoleScoutAgent(requestData, {
            sessionId: auth.userId,
            onProgress: (progress) => {
              sendEvent("progress", progress);
            },
          });
          const validatedResult = AgentRunResponseSchema.parse(result);

          await persistRunBestEffort(
            auth,
            requestData.prompt,
            requestData.language,
            requestData.tone,
            validatedResult
          );

          sendEvent("complete", validatedResult);
        } catch (err: unknown) {
          sendEvent("error", toSafeErrorPayload(err));
        } finally {
          controller.close();
        }
      },
    });

    const headers = new Headers({
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    for (const cookieHeader of setCookieHeaders) {
      headers.append("Set-Cookie", cookieHeader);
    }

    return new Response(stream, { status: 200, headers });
  } catch (err: unknown) {
    const payload = toSafeErrorPayload(err);
    const res = NextResponse.json(payload, { status: payload.statusCode });
    return attachAuthCookies(res, setCookieHeaders);
  }
}
