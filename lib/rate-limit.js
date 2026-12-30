import crypto from 'node:crypto';

/**
 * Lightweight serverless-safe rate limiter.
 * - Uses fast per-instance in-memory sliding window.
 * - Optional Firestore transaction backing for cross-instance enforcement on money paths.
 */

const buckets = new Map();
const MAX_LOCAL_KEYS = 2000;

function cleanupExpired(nowMs) {
  if (buckets.size < MAX_LOCAL_KEYS) return;
  for (const [key, entry] of buckets.entries()) {
    if (!entry || entry.resetAt <= nowMs) {
      buckets.delete(key);
    }
  }
}

export function extractClientKey(request) {
  const fwd = request?.headers?.get?.('x-forwarded-for') || '';
  const realIp = request?.headers?.get?.('x-real-ip') || '';
  const raw = (fwd.split(',')[0] || realIp || 'unknown').trim();
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 20);
}

/**
 * Pure sliding-window check against in-memory buckets (unit-testable).
 */
export function checkRateLimitMemory(key, { limit = 15, windowMs = 60_000, nowMs = Date.now() } = {}) {
  cleanupExpired(nowMs);
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= nowMs) {
    const resetAt = nowMs + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSec: 0,
      resetAt,
    };
  }

  existing.count += 1;
  buckets.set(key, existing);

  if (existing.count > limit) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
      resetAt: existing.resetAt,
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSec: 0,
    resetAt: existing.resetAt,
  };
}

export function resetRateLimitMemory() {
  buckets.clear();
}

/**
 * Enforce rate limit on an API route.
 * Returns a NextResponse(429) if blocked, or null if allowed.
 */
export async function enforceRateLimit(
  request,
  { route = 'default', limit = 15, windowMs = 60_000, db = null } = {}
) {
  const clientHash = extractClientKey(request);
  const key = `${route}:${clientHash}`;
  const nowMs = Date.now();

  const memResult = checkRateLimitMemory(key, { limit, windowMs, nowMs });
  if (!memResult.allowed) {
    return Response.json(
      { error: 'Too many requests. Please wait a moment and try again.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(memResult.retryAfterSec),
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  // Optional Firestore cross-instance guard (fails open on transient DB errors).
  if (db) {
    try {
      const ref = db.collection('_rate_limits').doc(key.replace(/[^a-zA-Z0-9:_-]/g, '_'));
      const allowed = await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.exists ? snap.data() : null;
        if (!data || Number(data.resetAtMs) <= nowMs) {
          tx.set(ref, { count: 1, resetAtMs: nowMs + windowMs });
          return { ok: true, retryAfterSec: 0 };
        }
        const nextCount = (Number(data.count) || 0) + 1;
        tx.set(ref, { count: nextCount, resetAtMs: Number(data.resetAtMs) });
        if (nextCount > limit) {
          return {
            ok: false,
            retryAfterSec: Math.max(1, Math.ceil((Number(data.resetAtMs) - nowMs) / 1000)),
          };
        }
        return { ok: true, retryAfterSec: 0 };
      });
      if (!allowed.ok) {
        return Response.json(
          { error: 'Too many requests. Please wait a moment and try again.' },
          {
            status: 429,
            headers: {
              'Retry-After': String(allowed.retryAfterSec),
              'Cache-Control': 'no-store',
            },
          }
        );
      }
    } catch {
      // Fail open so legitimate buyers are never blocked by a limiter error.
    }
  }

  return null;
}
