import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "../env.js";

// The operations key (docs/phase-3.md, 3d): what opens /api/admin/*. The config holds only its
// SHA-256 (OPS_KEY_SHA256); the request sends the key itself as `Authorization: Bearer <key>`.
// It is never a person's session: a signed-in member gets the same 401 as anyone else, and no
// session lookup happens here at all. With no hash configured the routes don't exist (404).

const HEX64 = /^[0-9a-f]{64}$/i;

/** Whether `header` carries the key whose SHA-256 is `hash`, compared in constant time. */
export function opsKeyOk(header, hash = env.opsKeySha256) {
  if (typeof hash !== "string" || !HEX64.test(hash)) return false;
  if (typeof header !== "string" || !header.startsWith("Bearer ")) return false;
  const key = header.slice("Bearer ".length);
  if (key.length < 32 || key.length > 200) return false;
  const digest = createHash("sha256").update(key, "utf8").digest();
  return timingSafeEqual(digest, Buffer.from(hash, "hex"));
}

/** The gate in front of /api/admin/*. */
export function requireOpsKey() {
  return async (c, next) => {
    if (!env.opsKeySha256 || !HEX64.test(env.opsKeySha256)) return c.json({ error: "not_found", message: "Nothing lives at this address." }, 404);
    c.header("Cache-Control", "private, no-store");
    if (!opsKeyOk(c.req.header("authorization"))) return c.json({ error: "ops_key_required", message: "This needs the operations key." }, 401);
    await next();
  };
}
