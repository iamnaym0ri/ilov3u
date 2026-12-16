// A half-made move, kept on this phone as it's made (request 481 A): where the needle is, the cups
// swapped so far, the tiles slid, the answers picked. Closing the app in the middle comes back to
// exactly that. One value per game and name, for one match (or "maker") and round: the next one
// starts afresh. Never words: what's typed but not sent stays out of web storage, and what's sent is
// sealed by the core (lib/gameSeal.js).
import { useCallback, useState } from "react";
import { localStore } from "../../../../../lib/deviceUser.js";

// Under the frame's own prefix, so the board's guard clears it too if the board ever breaks.
const keyFor = (game, name) => `ilov3u-duo:${game}:kept:${name}`;

export function readKept(game, id, name) {
  try {
    const kept = JSON.parse(localStore.getItem(keyFor(game, name)) ?? "null");
    return kept?.id === id ? kept.value : undefined;
  } catch {
    return undefined;
  }
}

export function writeKept(game, id, name, value) {
  try {
    if (value === undefined || value === null) localStore.removeItem(keyFor(game, name));
    else localStore.setItem(keyFor(game, name), JSON.stringify({ id, value }));
  } catch {
    // No room or no storage: it just isn't there next time.
  }
}

/**
 * useState that's kept: `initial` (a value or a function) unless `fits(kept)` says what was kept can
 * be used. When `id` changes (the next round), it starts from there again.
 */
export function useKept(game, id, name, initial, fits = () => true) {
  const first = () => {
    const kept = readKept(game, id, name);
    if (kept !== undefined && kept !== null) {
      try {
        if (fits(kept)) return kept;
      } catch {
        // Not something this version can use.
      }
    }
    return typeof initial === "function" ? initial() : initial;
  };
  const [held, setHeld] = useState(() => ({ id, value: first() }));
  let now = held;
  if (held.id !== id) setHeld((now = { id, value: first() }));
  const set = useCallback(
    (next) =>
      setHeld((before) => {
        const value = typeof next === "function" ? next(before.value) : next;
        writeKept(game, id, name, value);
        return { id, value };
      }),
    [game, id, name],
  );
  return [now.value, set];
}
