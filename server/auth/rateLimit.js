// In-memory rate limits (ACCOUNTS.md section 11): sign-in 10 a minute per IP, the API 300 a minute
// per device. One Railway instance for now, so memory is enough; invites and reports count in
// Postgres instead (lib/invites.js, lib/reports.js).

import { createHmac } from "node:crypto";
import { env } from "../env.js";

const windows = new Map();
let lastSweep = 0;

/** True when `key` has made `limit` or more hits in the last `ms`; otherwise counts this one. */
export function limited(key, limit, ms, now = Date.now()) {
  if (now - lastSweep > 60_000) {
    lastSweep = now;
    for (const [k, hits] of windows) if (!hits.length || now - hits[hits.length - 1] > 3_600_000) windows.delete(k);
  }
  const hits = (windows.get(key) ?? []).filter((t) => now - t < ms);
  if (hits.length >= limit) {
    windows.set(key, hits);
    return true;
  }
  hits.push(now);
  windows.set(key, hits);
  return false;
}

/** Forgets every window (the tests). */
export const resetLimits = () => windows.clear();

/**
 * The client's address from what reached us. Each proxy in front of the server appends the address
 * it was called from to X-Forwarded-For, so the trustworthy entry is `hops` from the right (the one
 * our own edge appended); everything to its left came from the client and may be made up.
 * X-Real-IP is never read (a client can send it too). Fewer entries than `hops`, or `hops` 0: the
 * socket's own peer address.
 */
export function clientIpFrom(forwarded, socketAddress, hops) {
  const entries = (forwarded ?? "").split(",").map((entry) => entry.trim());
  if (hops > 0 && forwarded && entries.length >= hops) {
    const ip = entries[entries.length - hops];
    if (ip) return ip;
  }
  return socketAddress || "unknown";
}

/** The caller's IP (TRUST_PROXY_HOPS proxies in front: 1 on Railway, its edge). */
export const clientIp = (c) => clientIpFrom(c.req.header("x-forwarded-for"), c.env?.incoming?.socket?.remoteAddress, env.trustProxyHops);

/** The caller's IP, hashed with the server secret: only for counting, never stored plain. */
export function clientIpHash(c) {
  return createHmac("sha256", env.sessionSecret).update(`ip:${clientIp(c)}`).digest("base64url").slice(0, 22);
}

export const tooMany = (c, message = "That’s a lot of tries. Wait a minute and try again.") => {
  c.header("Retry-After", "60");
  return c.json({ error: "rate_limited", message }, 429);
};
