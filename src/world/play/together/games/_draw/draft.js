// A drawing in progress survives closing the game (or the app): it's kept on this phone until it's
// posted. Storage can be missing or full (private mode); then drafts simply aren't kept. A draft
// that doesn't look right (an old format, a hand-edited value) is dropped, never drawn.
import { ERASER, checkDrawing } from "../../../../../../shared/duo/drawing.js";
import { localStore } from "../../../../../lib/deviceUser.js";

const PREFIX = "ilov3u-duo-draft:";
const KEEP_DAYS = 14;

/** The draft saved under `key`, checked against the page (`height`, `limits`), or null. */
export function loadDraft(key, { height, limits }) {
  try {
    const raw = localStore.getItem(PREFIX + key);
    if (!raw) return null;
    const draft = JSON.parse(raw);
    // A little room over the page's limits: what's checked is the shape, not the size.
    const roomy = { chars: limits.chars * 1.25, strokes: limits.strokes * 1.25, points: limits.points * 1.25 };
    const strokes = checkDrawing(draft?.strokes, { height, limits: roomy });
    const ink = Number.isInteger(draft.ink) && draft.ink >= 0 && draft.ink < ERASER ? draft.ink : 0;
    const size = draft.size === 1 ? 1 : 0;
    return { strokes, ink, size };
  } catch {
    try {
      localStore.removeItem(PREFIX + key);
    } catch {
      // No storage at all.
    }
    return null;
  }
}

export function saveDraft(key, value) {
  try {
    if (!value?.strokes?.length) localStore.removeItem(PREFIX + key);
    else localStore.setItem(PREFIX + key, JSON.stringify({ ...value, at: Date.now() }));
  } catch {
    // No room or no storage: the drawing just isn't kept.
  }
}

/** Forgets one draft (it was posted), and tidies drafts nobody came back to. */
export function dropDraft(key) {
  try {
    localStore.removeItem(PREFIX + key);
  } catch {
    return;
  }
  let names = [];
  try {
    names = localStore.keys().filter((name) => name.startsWith(PREFIX));
  } catch {
    return;
  }
  for (const name of names) {
    try {
      const at = JSON.parse(localStore.getItem(name) ?? "null")?.at;
      if (!Number.isFinite(at) || Date.now() - at > KEEP_DAYS * 86_400_000) localStore.removeItem(name);
    } catch {
      try {
        localStore.removeItem(name);
      } catch {
        // Leave it.
      }
    }
  }
}
