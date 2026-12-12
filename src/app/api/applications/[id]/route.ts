import { NextResponse } from "next/server";
import {
  deleteTrackedApplication,
  updateTrackedApplication,
} from "@/lib/db/repository";
import { ValidationError, toSafeErrorPayload } from "@/lib/errors";
import { UpdateApplicationInputSchema } from "@/lib/schemas/agent";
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

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  let setCookieHeaders: string[] = [];

  try {
    const auth = await resolveAuthenticatedContext(req);
    setCookieHeaders = auth.setCookieHeaders;
    enforceRateLimit(req, "applications-write", auth.userId, 40, 60 * 1000);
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
      auth.userId,
      id.trim(),
      parsed.data,
      {
        supabase: auth.supabase,
        isAnonymous: auth.isAnonymous,
      }
    );
    const res = NextResponse.json({ application }, { status: 200 });
    return attachAuthCookies(res, setCookieHeaders);
  } catch (err: unknown) {
    const payload = toSafeErrorPayload(err);
    const res = NextResponse.json(payload, { status: payload.statusCode });
    return attachAuthCookies(res, setCookieHeaders);
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  let setCookieHeaders: string[] = [];

  try {
    const auth = await resolveAuthenticatedContext(req);
    setCookieHeaders = auth.setCookieHeaders;
    enforceRateLimit(req, "applications-write", auth.userId, 40, 60 * 1000);
    const { id } = await context.params;
    if (!id || id.trim().length === 0) {
      throw new ValidationError("Application ID is required.");
    }

    await deleteTrackedApplication(auth.userId, id.trim(), {
      supabase: auth.supabase,
      isAnonymous: auth.isAnonymous,
    });
    const res = NextResponse.json({ deleted: true }, { status: 200 });
    return attachAuthCookies(res, setCookieHeaders);
  } catch (err: unknown) {
    const payload = toSafeErrorPayload(err);
    const res = NextResponse.json(payload, { status: payload.statusCode });
    return attachAuthCookies(res, setCookieHeaders);
  }
}
