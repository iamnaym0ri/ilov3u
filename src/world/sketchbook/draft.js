// What's half drawn stays half drawn (round 3): each kind of page keeps its draft on this phone, for the person signed
// in. The book's draft lives where the sketchbook always kept it, in the same words ({ drawing: { strokes, undone },
// aspect, paper, ink, custom, size, tool, … }), with a few more that an older version doesn't look at: `place` ("page",
// or "phone" for the card), `at` (when), and each stroke's `t` and `gap` (its times).
import { readJson, writeJson } from "../play/games/artsy/_kit/store.js";
import { visible } from "./strokes.js";

/** "book" is the sketchbook's; "card" the one for their lock screen; "note" the chat's little note; "back" the answer to one drawing (`back`: its id). */
export const slotKey = { book: "sketchbook", card: "sketchbook:card", note: "sketchbook:note", back: "sketchbook:back" };
const CHANGED = "ilov3u:sketch-draft";

const tidy = (stroke) => (stroke.points ? { ...stroke, points: stroke.points.map(([x, y, p = 0.5]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(p * 100) / 100]), ...(stroke.t ? { t: stroke.t.map(Math.round) } : {}) } : stroke);

/** Until round 5 the book and the card were one drawing: one that was left on their phone is the card's. */
function apart() {
  const old = readJson(slotKey.book, null);
  if (old?.place !== "phone") return;
  if (!old.kept && !readJson(slotKey.card, null)) writeJson(slotKey.card, old);
  writeJson(slotKey.book, { drawing: { strokes: [], undone: [] }, custom: old.custom, kept: true, place: "page" });
}

export function readDraft(slot, back = null) {
  if (slot === "book" || slot === "card") apart();
  const draft = readJson(slotKey[slot], null);
  if (!draft || !Array.isArray(draft.drawing?.strokes)) return null;
  if (slot === "back" && draft.back !== back) return null;
  return draft;
}
export function writeDraft(slot, draft) {
  if (!draft) writeJson(slotKey[slot], undefined);
  else {
    const { strokes = [], undone = [] } = draft.drawing ?? {};
    // Back to the last fresh page but one, and thirty steps of redo: enough, and small.
    const pages = strokes.reduce((list, stroke, i) => (stroke.tool === "clear" ? [...list, i] : list), []);
    writeJson(slotKey[slot], { ...draft, drawing: { strokes: strokes.slice(pages.length > 1 ? pages.at(-2) : 0).map(tidy), undone: undone.slice(-30).map(tidy) } });
  }
  globalThis.window?.dispatchEvent(new CustomEvent(CHANGED, { detail: slot }));
}
/** The card or the book's page with ink on it that isn't sent or kept yet (the later one), or null. */
export function halfDrawn() {
  const [last] = ["book", "card"]
    .map((slot) => readDraft(slot))
    .filter((draft) => draft && !draft.kept && visible(draft.drawing.strokes).some((stroke) => stroke.tool !== "eraser"))
    .sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
  return last ?? null;
}
export function onDraft(fn) {
  const heard = (event) => ["book", "card"].includes(event.detail) && fn();
  window.addEventListener(CHANGED, heard);
  return () => window.removeEventListener(CHANGED, heard);
}

/** Something this phone was shown once. */
export const readFlag = (key) => readJson(`sketchbook:seen:${key}`, false) === true;
export const writeFlag = (key) => writeJson(`sketchbook:seen:${key}`, true);
