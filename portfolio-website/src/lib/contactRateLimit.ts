const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const MAX_TRACKED_IPS = 1000;

const ipHits = new Map<string, number[]>();

export function resetContactRateLimitForTests() {
  ipHits.clear();
}

export function isContactRateLimited(ip: string, now = Date.now()): boolean {
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (ipHits.get(ip) ?? []).filter((ts) => ts > cutoff);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipHits.set(ip, recent);
    return true;
  }

  recent.push(now);
  if (!ipHits.has(ip) && ipHits.size >= MAX_TRACKED_IPS) {
    const oldestKey = ipHits.keys().next().value;
    if (oldestKey !== undefined) {
      ipHits.delete(oldestKey);
    }
  }
  ipHits.set(ip, recent);
  return false;
}
