interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// Cleanup expired entries every 5 minutes to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (now > entry.resetAt) {
      store.delete(key);
    }
  }
}, 5 * 60 * 1000);

function getKey(ip: string, route: string): string {
  return `${ip}:${route}`;
}

/**
 * Check whether the given IP is within rate limit for a route.
 * Returns true if the request is allowed, false if limit exceeded.
 */
export function checkRateLimit(
  ip: string,
  route: string,
  limit: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const key = getKey(ip, route);
  const entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count < limit) {
    entry.count++;
    return true;
  }

  return false;
}

/**
 * Returns rate limit response headers for the given IP/route combination.
 */
export function getRateLimitHeaders(
  ip: string,
  route: string,
  limit: number,
  windowMs: number
): Record<string, string> {
  const now = Date.now();
  const key = getKey(ip, route);
  const entry = store.get(key);
  const resetAt = entry ? entry.resetAt : now + windowMs;
  const retryAfter = Math.ceil((resetAt - now) / 1000);

  return {
    "Retry-After": String(retryAfter),
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": "0",
    "X-RateLimit-Reset": String(Math.ceil(resetAt / 1000)),
  };
}

/**
 * Extract real client IP from NextRequest headers.
 * Handles X-Forwarded-For for reverse proxy / load balancer setups.
 */
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return headers.get("x-real-ip") ?? "unknown";
}
