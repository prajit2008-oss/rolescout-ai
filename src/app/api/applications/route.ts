import { NextResponse } from "next/server";
import {
  getWorkspaceSnapshot,
  upsertTrackedApplication,
} from "@/lib/db/repository";
import { ValidationError, toSafeErrorPayload } from "@/lib/errors";
import { CreateApplicationInputSchema } from "@/lib/schemas/agent";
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

export async function GET(req: Request): Promise<NextResponse> {
  let setCookieHeaders: string[] = [];

  try {
    const auth = await resolveAuthenticatedContext(req);
    setCookieHeaders = auth.setCookieHeaders;
    const snapshot = await getWorkspaceSnapshot(auth.userId, {
      supabase: auth.supabase,
      isAnonymous: auth.isAnonymous,
    });
    const res = NextResponse.json(
      { applications: snapshot.applications },
      { status: 200 }
    );
    return attachAuthCookies(res, setCookieHeaders);
  } catch (err: unknown) {
    const payload = toSafeErrorPayload(err);
    const res = NextResponse.json(payload, { status: payload.statusCode });
    return attachAuthCookies(res, setCookieHeaders);
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  let setCookieHeaders: string[] = [];

  try {
    const auth = await resolveAuthenticatedContext(req);
    setCookieHeaders = auth.setCookieHeaders;
    enforceRateLimit(req, "applications-write", auth.userId, 40, 60 * 1000);
    const rawBody = await readBoundedJsonBody(req, 32 * 1024);
    const parsed = CreateApplicationInputSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0]?.message ?? "Invalid application payload."
      );
    }

    const application = await upsertTrackedApplication(
      auth.userId,
      parsed.data,
      {
        supabase: auth.supabase,
        isAnonymous: auth.isAnonymous,
      }
    );
    const res = NextResponse.json({ application }, { status: 201 });
    return attachAuthCookies(res, setCookieHeaders);
  } catch (err: unknown) {
    const payload = toSafeErrorPayload(err);
    const res = NextResponse.json(payload, { status: payload.statusCode });
    return attachAuthCookies(res, setCookieHeaders);
  }
}
