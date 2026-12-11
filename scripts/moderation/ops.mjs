// The ops key's calls to the server (phase 6b), for hold.mjs and review-invite.mjs. Node's built-ins
// only, like the rest of this folder.
//
// The key is read from ILOV3U_OPS_KEY in the same terminal (never an argument, so it stays out of the
// shell's history; never printed), and sent as `Authorization: Bearer <key>` to ILOV3U_API (default
// https://ilov3u.love/api).
//
// isMain is here too: every tool with a command line (close, fetch, hold, review-invite) imports
// this file already.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Whether the module at `moduleUrl` (its import.meta.url) is the script node was started with: a
 * tool runs its command only then, and the tests can import it. Both sides are compared as real
 * paths, the way Node resolves the main module itself, so a folder whose path has a space, one
 * reached through a symlink (macOS's /tmp) and a Windows path (C:\..., whose URL is file:///C:/...)
 * all count. Comparing import.meta.url with `file://` + argv[1] missed all three, and the tool then
 * did nothing and exited 0 (setup 1).
 */
export function isMain(moduleUrl, argv1 = process.argv[1]) {
  if (!argv1) return false;
  try {
    return realpathSync(argv1) === realpathSync(fileURLToPath(moduleUrl));
  } catch {
    return false;
  }
}

export const apiRoot = (env = process.env) => (env.ILOV3U_API || "https://ilov3u.love/api").replace(/\/+$/, "");

/** POSTs (or GETs, with no body) one admin route; answers { status, data }. */
export async function opsCall(route, body, { env = process.env, fetchImpl = globalThis.fetch } = {}) {
  const key = env.ILOV3U_OPS_KEY;
  if (!key) throw new Error("Set ILOV3U_OPS_KEY in this terminal first (the ops key from your password manager).");
  const response = await fetchImpl(`${apiRoot(env)}/admin/${route}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { authorization: `Bearer ${key}`, "x-ilov3u": "1", ...(body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { text };
  }
  return { status: response.status, data };
}
