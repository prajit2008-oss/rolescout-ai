import { NextResponse } from "next/server";
import { runRoleScoutAgent } from "@/lib/agent/orchestrator";
import { ValidationError, toSafeErrorPayload } from "@/lib/errors";
import {
  AgentRunRequestSchema,
  AgentRunResponseSchema,
} from "@/lib/schemas/agent";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request): Promise<NextResponse> {
  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new ValidationError("Request body must be valid JSON.");
    }

    const parsed = AgentRunRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0]?.message ?? "Invalid request parameters."
      );
    }

    const result = await runRoleScoutAgent(parsed.data);
    const validatedResult = AgentRunResponseSchema.parse(result);

    return NextResponse.json(validatedResult, { status: 200 });
  } catch (err: unknown) {
    const payload = toSafeErrorPayload(err);
    return NextResponse.json(payload, { status: payload.statusCode });
  }
}
