// Shared by the table games (paper boats, somewhere between, meet in the middle): which
// reveal this phone has already played, so a splash, a dial swing or a 3-2-1 plays once, including
// for a move that happened while the game was closed. One small entry per game and name, for the
// newest match only; storage that isn't there (private mode) just means the reveal plays again.
import { useCallback, useRef } from "react";
import { localStore } from "../../../../../lib/deviceUser.js";

// Under the frame's own prefix, so the board's guard clears it too if the board ever breaks.
const keyFor = (game, name) => `ilov3u-duo:${game}:seen:${name}`;

export function readSeen(game, match, name) {
  try {
    const raw = localStore.getItem(keyFor(game, name));
    if (!raw) return null;
    const [id, value] = raw.split("|");
    return id === match ? Number(value) : null;
  } catch {
    return null;
  }
}

export function writeSeen(game, match, name, value) {
  try {
    localStore.setItem(keyFor(game, name), `${match}|${value}`);
  } catch {
    // Nothing to remember it in; the reveal may play once more next time.
  }
}

/**
 * How many of something (shots, rounds) this phone has shown, for one match. `fallback` is used the
 * first time this phone sees the match (usually "all but the newest", so the newest still plays).
 */
export function useSeen(game, match, name, fallback) {
  const ref = useRef({ match: null, value: 0 });
  if (ref.current.match !== match) ref.current = { match, value: readSeen(game, match, name) ?? fallback };
  const mark = useCallback(
    (value) => {
      if (ref.current.match !== match || value <= ref.current.value) return;
      ref.current.value = value;
      writeSeen(game, match, name, value);
    },
    [game, match, name],
  );
  // `value` is read live (a getter), so effects never act on a stale count.
  const box = useRef(null);
  if (!box.current || box.current.mark !== mark)
    box.current = {
      get value() {
        return ref.current.value;
      },
      mark,
    };
  return box.current;
}

export const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
