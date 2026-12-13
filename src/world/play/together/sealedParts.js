// The two-player games' sealed parts, opened (phase 7a; ENCRYPTION.md decision 11): a typed word,
// a clue, a card of your own, a name or a drawing is a sealed `play` item and the board holds its
// id. Each phone opens the ids it's shown, once each (src/lib/gameSeal.js), and the game draws them
// as before. The server never holds the words.
import { useEffect, useState } from "react";
import { openPart } from "../../../lib/gameSeal.js";

const bodies = new Map();
const listeners = new Set();

function load(id) {
  if (bodies.has(id)) return;
  bodies.set(id, undefined);
  openPart(id).then(
    (body) => {
      bodies.set(id, body ?? null);
      for (const listener of listeners) listener();
    },
    () => bodies.delete(id),
  );
}

/** Opens `ids` (strings; anything else is skipped); returns `body(id)`: its body, or null until it's open. */
export function useSealedParts(ids) {
  const [, bump] = useState(0);
  useEffect(() => {
    const listener = () => bump((n) => n + 1);
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);
  const key = [...new Set(ids.filter((id) => typeof id === "string" && id))].join(",");
  useEffect(() => {
    if (key) key.split(",").forEach(load);
  }, [key]);
  return (id) => (typeof id === "string" ? (bodies.get(id) ?? null) : null);
}

/** A sealed part this phone just made: known at once, without opening it again. */
export function rememberPart(id, body) {
  if (id) bodies.set(id, body);
}

export const textOf = (body) => (typeof body?.text === "string" ? body.text : null);
export const strokesOf = (body) => (Array.isArray(body?.strokes) ? body.strokes.filter(Array.isArray) : null);
