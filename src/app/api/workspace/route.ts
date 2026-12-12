import { NextResponse } from "next/server";
import { getWorkspaceSnapshot } from "@/lib/db/repository";
import { toSafeErrorPayload } from "@/lib/errors";
import { resolveWorkspaceSession } from "@/lib/security/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<NextResponse> {
  let setCookieHeader: string | null = null;
  try {
    const session = resolveWorkspaceSession(req);
    setCookieHeader = session.setCookieHeader;
    const snapshot = await getWorkspaceSnapshot(session.sessionId);
    const res = NextResponse.json(snapshot, { status: 200 });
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
