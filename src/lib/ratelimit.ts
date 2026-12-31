// Rate limiting for /api/chat and /api/contact. Shared across every serverless instance through Upstash Redis when
// its env vars are set; otherwise an in-memory sliding window (fine locally, per instance on Vercel).
import { Ratelimit, type Duration } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, KV_REST_API_URL, KV_REST_API_TOKEN } from 'astro:env/server';

export type Window = { limit: number; window: Duration; ms: number };
export type Result = { ok: true } | { ok: false; retryAfter: number };

// Use one complete pair, never a URL from one and a token from the other. The Vercel Upstash
// integration sets KV_REST_API_URL/KV_REST_API_TOKEN (preferred); a database made directly on
// upstash.com gives UPSTASH_REDIS_REST_URL/UPSTASH_REDIS_REST_TOKEN. Neither set: in-memory.
const pair =
  KV_REST_API_URL && KV_REST_API_TOKEN
    ? { url: KV_REST_API_URL, token: KV_REST_API_TOKEN }
    : UPSTASH_REDIS_REST_URL && UPSTASH_REDIS_REST_TOKEN
      ? { url: UPSTASH_REDIS_REST_URL, token: UPSTASH_REDIS_REST_TOKEN }
      : null;
const redis = pair ? new Redis(pair) : null;
export const limiterMode = redis ? 'redis' : 'memory';

// One Upstash limiter per window, created once per instance and reused.
const limiters = new Map<string, Ratelimit>();
const limiterFor = (name: string, w: Window) => {
  const id = `${name}:${w.limit}/${w.window}`;
  let l = limiters.get(id);
  if (!l) {
    l = new Ratelimit({
      redis: redis!,
      limiter: Ratelimit.slidingWindow(w.limit, w.window),
      prefix: `portfolio:chat:${id}`,
      ephemeralCache: new Map(), // remembers blocked keys in this instance: no Redis call for them
      timeout: 1500, // if Redis is slow, fall back to the local count below instead of waiting
      analytics: false,
    });
    limiters.set(id, l);
  }
  return l;
};

// In-memory fallback (and backstop when Redis is unreachable).
const hits = new Map<string, number[]>();
function local(key: string, windows: Window[], now = Date.now()): Result {
  const longest = Math.max(...windows.map((w) => w.ms));
  const list = (hits.get(key) || []).filter((t) => now - t < longest);
  for (const w of windows) {
    const inWindow = list.filter((t) => now - t < w.ms);
    if (inWindow.length >= w.limit) {
      hits.set(key, list);
      return { ok: false, retryAfter: Math.ceil((w.ms - (now - inWindow[0])) / 1000) };
    }
  }
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < longest)) hits.delete(k);
  return { ok: true };
}

/** Counts one request for `key` against every window; refuses if any window is full. */
export async function check(name: string, key: string, windows: Window[]): Promise<Result> {
  if (!redis) return local(`${name}:${key}`, windows);
  try {
    const results = await Promise.all(windows.map((w) => limiterFor(name, w).limit(key)));
    const blocked = results.filter((r) => !r.success);
    if (blocked.length) {
      const reset = Math.max(...blocked.map((r) => r.reset));
      return { ok: false, retryAfter: Math.max(1, Math.ceil((reset - Date.now()) / 1000)) };
    }
    // A timed-out Redis call is let through by Upstash; keep the local count as a backstop.
    if (results.some((r) => r.reason === 'timeout')) return local(`${name}:${key}`, windows);
    return { ok: true };
  } catch (err) {
    console.error('[ratelimit] Redis unavailable, counting locally', err instanceof Error ? err.message : err);
    return local(`${name}:${key}`, windows);
  }
}
