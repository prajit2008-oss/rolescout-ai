import { NextResponse } from "next/server";
import {
  deleteTrackedApplication,
  updateTrackedApplication,
} from "@/lib/db/repository";
import { ValidationError, toSafeErrorPayload } from "@/lib/errors";
import { UpdateApplicationInputSchema } from "@/lib/schemas/agent";
import {
  enforceRateLimit,
  readBoundedJsonBody,
} from "@/lib/security/rateLimit";
import { resolveWorkspaceSession } from "@/lib/security/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  let setCookieHeader: string | null = null;

  try {
    const session = resolveWorkspaceSession(req);
    setCookieHeader = session.setCookieHeader;
    enforceRateLimit(req, "applications-write", session.sessionId, 40, 60 * 1000);
    const { id } = await context.params;
    if (!id || id.trim().length === 0) {
      throw new ValidationError("Application ID is required.");
    }

    const rawBody = await readBoundedJsonBody(req, 24 * 1024);
    const parsed = UpdateApplicationInputSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0]?.message ?? "Invalid application update."
      );
    }

    const application = await updateTrackedApplication(
      session.sessionId,
      id.trim(),
      parsed.data
    );
    const res = NextResponse.json({ application }, { status: 200 });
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

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  let setCookieHeader: string | null = null;

  try {
    const session = resolveWorkspaceSession(req);
    setCookieHeader = session.setCookieHeader;
    enforceRateLimit(req, "applications-write", session.sessionId, 40, 60 * 1000);
    const { id } = await context.params;
    if (!id || id.trim().length === 0) {
      throw new ValidationError("Application ID is required.");
    }

    await deleteTrackedApplication(session.sessionId, id.trim());
    const res = NextResponse.json({ deleted: true }, { status: 200 });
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
