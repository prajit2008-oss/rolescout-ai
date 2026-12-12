import { NextResponse } from "next/server";
import { getWorkspaceSnapshot } from "@/lib/db/repository";
import { toSafeErrorPayload } from "@/lib/errors";
import {
  attachAuthCookies,
  resolveAuthenticatedContext,
} from "@/lib/security/authContext";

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
      {
        ...snapshot,
        auth: {
          provider: auth.authProvider,
          userId: auth.userId,
          isAnonymous: auth.isAnonymous,
          email: auth.isAnonymous ? null : auth.email,
          displayName: auth.displayName,
        },
      },
      { status: 200 }
    );
    return attachAuthCookies(res, setCookieHeaders);
  } catch (err: unknown) {
    const payload = toSafeErrorPayload(err);
    const res = NextResponse.json(payload, { status: payload.statusCode });
    return attachAuthCookies(res, setCookieHeaders);
  }
}
