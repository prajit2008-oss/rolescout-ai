import crypto from "node:crypto";
import { getConfirmationSecret } from "@/lib/agent/confirmationStore";

const SESSION_COOKIE_NAME = "rolescout_sid";
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ResolvedWorkspaceSession {
  sessionId: string;
  isNew: boolean;
  setCookieHeader: string | null;
}

function signSessionId(sessionId: string): string {
  return crypto
    .createHmac("sha256", getConfirmationSecret())
    .update(`rolescout-session:${sessionId}`)
    .digest("hex");
}

function parseCookies(cookieHeader: string | null): Map<string, string> {
  const cookies = new Map<string, string>();
  if (!cookieHeader) {
    return cookies;
  }

  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }
    const name = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    try {
      cookies.set(name, decodeURIComponent(rawValue));
    } catch {
      cookies.set(name, rawValue);
    }
  }

  return cookies;
}

function verifySignedToken(token: string): string | null {
  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0) {
    return null;
  }

  const sessionId = token.slice(0, dotIndex).trim();
  const providedSig = token.slice(dotIndex + 1).trim();

  if (!UUID_REGEX.test(sessionId) || providedSig.length === 0) {
    return null;
  }

  const expectedSig = signSessionId(sessionId);
  if (!/^[0-9a-f]+$/i.test(providedSig) || providedSig.length !== expectedSig.length) {
    return null;
  }

  const a = Buffer.from(expectedSig, "hex");
  const b = Buffer.from(providedSig, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  return sessionId;
}

function buildSetCookieHeader(sessionId: string): string {
  const token = `${sessionId}.${signSessionId(sessionId)}`;
  const secureFlag = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(
    token
  )}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SEC}${secureFlag}`;
}

export function resolveWorkspaceSession(
  req: Request
): ResolvedWorkspaceSession {
  const cookies = parseCookies(req.headers.get("cookie"));
  const existingToken = cookies.get(SESSION_COOKIE_NAME);

  if (existingToken) {
    const verifiedSessionId = verifySignedToken(existingToken);
    if (verifiedSessionId) {
      return {
        sessionId: verifiedSessionId,
        isNew: false,
        setCookieHeader: null,
      };
    }
  }

  const freshSessionId = crypto.randomUUID();
  return {
    sessionId: freshSessionId,
    isNew: true,
    setCookieHeader: buildSetCookieHeader(freshSessionId),
  };
}
