import { PayloadTooLargeError, RateLimitError, ValidationError } from "@/lib/errors";

interface RateBucket {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateBucket>();

export interface RateLimitCheckResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number,
  nowMs = Date.now()
): RateLimitCheckResult {
  const cutoff = nowMs - windowMs;
  const existing = rateBuckets.get(bucketKey);
  const recent = existing
    ? existing.timestamps.filter((ts) => ts > cutoff)
    : [];

  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + windowMs - nowMs) / 1000)
    );
    rateBuckets.set(bucketKey, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
    };
  }

  recent.push(nowMs);
  rateBuckets.set(bucketKey, { timestamps: recent });

  if (rateBuckets.size > 2000) {
    for (const [key, value] of rateBuckets.entries()) {
      if (value.timestamps.every((ts) => ts <= cutoff)) {
        rateBuckets.delete(key);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - recent.length),
    retryAfterSec: 0,
  };
}

export function enforceRateLimit(
  req: Request,
  scope: string,
  sessionId: string,
  maxRequests: number,
  windowMs: number
): void {
  const forwarded = req.headers.get("x-forwarded-for");
  const clientIp =
    forwarded?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "local";
  const key = `${scope}:${sessionId}:${clientIp}`;

  const result = checkRateLimit(key, maxRequests, windowMs);
  if (!result.allowed) {
    throw new RateLimitError(
      `Too many requests. Please wait ${result.retryAfterSec}s before trying again.`,
      scope
    );
  }
}

export async function readBoundedJsonBody(
  req: Request,
  maxBytes: number
): Promise<unknown> {
  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      throw new PayloadTooLargeError(
        `Request payload exceeds ${Math.round(maxBytes / 1024)}KB limit.`
      );
    }
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    throw new ValidationError("Unable to read request body.");
  }

  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    throw new PayloadTooLargeError(
      `Request payload exceeds ${Math.round(maxBytes / 1024)}KB limit.`
    );
  }

  try {
    return JSON.parse(rawText) as unknown;
  } catch {
    throw new ValidationError("Request body must be valid JSON.");
  }
}

export function resetRateLimitBucketsForTest(): void {
  rateBuckets.clear();
}
