/**
 * A small in-memory, per-IP fixed-window limiter for the view counter route.
 *
 * Why not lib/rate-limit.ts's check_rate_limit buckets: that RPC accepts a
 * CLOSED list of scopes (a typo must fail loudly), none of which is for
 * views, and a database round trip per page view is the wrong cost for a
 * counter. This is per server process, which is fine for the single
 * container that serves production: it only has to blunt a script hammering
 * record_story_view, not be exact. The view counts themselves store no
 * visitor data.
 */
export const VIEW_WINDOW_MS = 60_000;
export const VIEW_IP_LIMIT = 60;
const MAX_TRACKED = 5_000;

const hits = new Map<string, { count: number; resetAt: number }>();

export function checkViewRateLimit(
  key: string | null,
  now: number = Date.now(),
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  // Unknown address (local development): not throttled, as for every IP
  // bucket in lib/rate-limit.ts.
  if (!key) return { allowed: true };

  if (hits.size > MAX_TRACKED) {
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    if (hits.size > MAX_TRACKED) hits.clear();
  }

  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + VIEW_WINDOW_MS });
    return { allowed: true };
  }
  entry.count += 1;
  if (entry.count > VIEW_IP_LIMIT) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { allowed: true };
}

export function resetViewRateLimit(): void {
  hits.clear();
}
