// What's half drawn stays half drawn (round 3): each kind of page keeps its draft on this phone, for the person signed
// in. The book's draft lives where the sketchbook always kept it, in the same words ({ drawing: { strokes, undone },
// aspect, paper, ink, custom, size, tool, … }), with a few more that an older version doesn't look at: `place` ("page"
// or "phone"), `on` (which screen), and each stroke's `t` and `gap` (its times).
import { readJson, writeJson } from "../play/games/artsy/_kit/store.js";
import { visible } from "./strokes.js";

/** "book" is the sketchbook's; "note" the chat's love note; "back" the answer to one drawing (`back`: its id). */
export const slotKey = { book: "sketchbook", note: "sketchbook:note", back: "sketchbook:back" };
const CHANGED = "ilov3u:sketch-draft";

const tidy = (stroke) => (stroke.points ? { ...stroke, points: stroke.points.map(([x, y, p = 0.5]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(p * 100) / 100]), ...(stroke.t ? { t: stroke.t.map(Math.round) } : {}) } : stroke);

export function readDraft(slot, back = null) {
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
/** The book's page with ink on it that isn't kept or sent yet, or null. */
export function halfDrawn() {
  const draft = readDraft("book");
  return draft && !draft.kept && visible(draft.drawing.strokes).some((stroke) => stroke.tool !== "eraser") ? draft : null;
}
export function onDraft(fn) {
  const heard = (event) => event.detail === "book" && fn();
  window.addEventListener(CHANGED, heard);
  return () => window.removeEventListener(CHANGED, heard);
}
