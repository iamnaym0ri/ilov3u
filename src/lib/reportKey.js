// The key a report is sealed to (phase 6d, QC6 F5). A server that could hand out a key of its own
// could read every new report, so the app pins the moderation public key in shared/brand.js
// (BRAND.moderation.publicKey, which the signed app and its signed updates carry) and seals only to
// it. The server's answer to GET /reports/key only says whether reporting is switched on, and must
// name the same key; a different one keeps reporting off. With no pin yet, only a development
// server's key is taken (the local test servers make one per run): an app that talks to production
// never seals to a key the server picked.
import { BRAND } from "../../shared/brand.js";

/**
 * `{ available, publicKey, mismatch }` from the server's `{ available, publicKey }`.
 * `production`: whether the app talks to the production server.
 */
export function reportKey(answer, { production, pinned = BRAND.moderation.publicKey } = {}) {
  const served = answer?.available && typeof answer.publicKey === "string" ? answer.publicKey : null;
  if (pinned) {
    if (!served) return { available: false, publicKey: null, mismatch: false };
    if (served !== pinned) return { available: false, publicKey: null, mismatch: true };
    return { available: true, publicKey: pinned, mismatch: false };
  }
  if (production || !served) return { available: false, publicKey: null, mismatch: false };
  return { available: true, publicKey: served, mismatch: false };
}
