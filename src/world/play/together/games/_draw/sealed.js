// Drawings in the two-player games are sealed items (phase 7a; ENCRYPTION.md decision 11): the
// drawer's phone checks the strokes (shared/duo/drawing.js checkDrawing), seals them as a `play`
// item and the move names it by id. The other phone opens it (together/sealedParts.js); the server
// never sees a stroke.
import { sealPart } from "../../../../../lib/gameSeal.js";
import { rememberPart, strokesOf, useSealedParts } from "../../sealedParts.js";

/** Seals a drawing (or a fold's strip, `part: "strip"`) of `game`; resolves with its item id. */
export async function sealDrawing(game, strokes, { part = "drawing" } = {}) {
  const id = await sealPart(game, part, { strokes });
  rememberPart(id, { game, part, strokes });
  return id;
}

/** A sealed drawing by id: { strokes } (an array once it's open, null until then). */
export function useSealedDrawing(id) {
  const body = useSealedParts([id]);
  return { strokes: strokesOf(body(id)) };
}
