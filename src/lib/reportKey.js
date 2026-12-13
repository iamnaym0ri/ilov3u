// The key a report is sealed to (phase 6d, QC6 F5). A server that could hand out a key of its own
// could read every new report, so the app pins the moderation public key in shared/brand.js
// (BRAND.moderation.publicKey, which the signed app and its signed updates carry) and seals only to
// it. The server's answer to GET /reports/key only says whether reporting is switched on, and must
// name the same key; a different one keeps reporting off. With no pin yet, only a development
// server's key is taken (the local test servers make one per run): an app that talks to production
// never seals to a key the server picked.
//
// The override (2b U1, phase 7b): a development or flow build (Vite's "development" mode: `npm run
// dev`, and the bundle scripts/ios-flow.mjs builds) that talks to a server other than production
// may seal to the key that server serves even when it differs from the pin, so the local test
// servers' throwaway keys work end to end. A production build never overrides, and no build
// overrides while it talks to production: there, only the pin.
import { BRAND } from "../../shared/brand.js";

/** Whether this build may take a non-production server's key over the pin: development mode only. */
export function moderationOverride(env) {
  return env?.MODE === "development" && env?.PROD !== true;
}

/**
 * `{ available, publicKey, mismatch }` from the server's `{ available, publicKey }`.
 * `production`: whether the app talks to the production server. `override`: moderationOverride().
 */
export function reportKey(answer, { production, pinned = BRAND.moderation.publicKey, override = false } = {}) {
  const served = answer?.available && typeof answer.publicKey === "string" ? answer.publicKey : null;
  if (pinned) {
    if (!served) return { available: false, publicKey: null, mismatch: false };
    if (served !== pinned && override === true && production === false) return { available: true, publicKey: served, mismatch: false };
    if (served !== pinned) return { available: false, publicKey: null, mismatch: true };
    return { available: true, publicKey: pinned, mismatch: false };
  }
  if (production || !served) return { available: false, publicKey: null, mismatch: false };
  return { available: true, publicKey: served, mismatch: false };
}
