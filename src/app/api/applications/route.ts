import { NextResponse } from "next/server";
import {
  getWorkspaceSnapshot,
  upsertTrackedApplication,
} from "@/lib/db/repository";
import { ValidationError, toSafeErrorPayload } from "@/lib/errors";
import { CreateApplicationInputSchema } from "@/lib/schemas/agent";
import {
  enforceRateLimit,
  readBoundedJsonBody,
} from "@/lib/security/rateLimit";
import { resolveWorkspaceSession } from "@/lib/security/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<NextResponse> {
  let setCookieHeader: string | null = null;

  try {
    const session = resolveWorkspaceSession(req);
    setCookieHeader = session.setCookieHeader;
    const snapshot = await getWorkspaceSnapshot(session.sessionId);
    const res = NextResponse.json(
      { applications: snapshot.applications },
      { status: 200 }
    );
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

export async function POST(req: Request): Promise<NextResponse> {
  let setCookieHeader: string | null = null;

  try {
    const session = resolveWorkspaceSession(req);
    setCookieHeader = session.setCookieHeader;
    enforceRateLimit(req, "applications-write", session.sessionId, 40, 60 * 1000);
    const rawBody = await readBoundedJsonBody(req, 32 * 1024);
    const parsed = CreateApplicationInputSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0]?.message ?? "Invalid application payload."
      );
    }

    const application = await upsertTrackedApplication(
      session.sessionId,
      parsed.data
    );
    const res = NextResponse.json({ application }, { status: 201 });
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
