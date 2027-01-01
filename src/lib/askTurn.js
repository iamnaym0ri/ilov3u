// The question game's light side (round 14): what the rest of the app needs of it without loading the library of questions. Whether this phone has the
// game, its one sign on the play tab, what was seen of it on this phone, and whether it's open right now. The game itself: useAsk.js.
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { ASK, mayBeNew } from "./askItems.js";
import { coreAvailable, defaultCore } from "./core.js";
import { localStore } from "./deviceUser.js";
import { fromStore } from "./fromStore.js";

/** The core must know the kind `ask` (a newer app build; an older one would send it as something unknown). */
export async function askReady() {
  if (!coreAvailable()) return false;
  return (await defaultCore().knows?.("ask")) === true;
}
export const useAskReady = () => useQuery({ queryKey: ["core", "ask-ready"], enabled: coreAvailable(), staleTime: Infinity, meta: { persist: false, kinds: [] }, queryFn: askReady }).data === true;

// ---------- is it open? ----------
let open = 0;
/** Whether this person is in the game right now (useAsk.js useSitting says so): then nothing has to tell them of it. */
export const atAsk = () => open > 0;
export const enterAsk = () => ((open += 1), () => void (open -= 1));

// ---------- what was seen on this phone ----------
// { since, keys }: the cards seen turned over (ask.js seeing). `looked`: up to when they've seen what came from the partner.
const MARKS = "ask-seen";
const markers = new Set();
const read = () => {
  try {
    return localStore.getItem(MARKS);
  } catch {
    return null;
  }
};
const marksOf = (raw) => {
  try {
    const kept = JSON.parse(raw ?? "null");
    return kept && Number.isFinite(kept.since) && Array.isArray(kept.keys) ? { looked: 0, ...kept } : null;
  } catch {
    return null;
  }
};
/** What was seen, or null on a phone that never had the game open. */
export const askMarks = () => marksOf(read());
/** Changes some of it. The first time everything from before counts as seen. */
export function mark(change) {
  const raw = read();
  const next = JSON.stringify({ since: Math.floor(Date.now() / 1000), keys: [], looked: 0, ...marksOf(raw), ...change });
  if (next === raw) return;
  try {
    localStore.setItem(MARKS, next);
  } catch {
    return; // Storage refused: it's news once more next time.
  }
  markers.forEach((fn) => fn());
}
const watch = (fn) => (markers.add(fn), () => markers.delete(fn));
export function useAskMarks() {
  const raw = useSyncExternalStore(watch, read, () => null);
  return useMemo(() => marksOf(raw), [raw]);
}

// ---------- the sign on the play tab ----------
/** How long after the start of the app it's read. */
const CALM_MS = 2500;
/** As many of the newest answers say whether it's worth reading all of them. */
const LAST = 80;
const started = Date.now();
let whole = null;
/** useAsk.js is here and keeps the whole game: from now on it says so itself. */
export const keepsAsks = (turn) => void (whole = turn);

/**
 * Whether something in the game waits for this person that they haven't seen: an answer of the partner's, or theirs to one of this person's.
 * One sign for the whole game, like a duo game waiting for a move.
 */
export function useAskTurn() {
  const [calm, setCalm] = useState(() => Date.now() - started >= CALM_MS);
  useEffect(() => {
    if (calm) return undefined;
    const timer = setTimeout(() => setCalm(true), CALM_MS);
    return () => clearTimeout(timer);
  }, [calm]);
  const marks = useAskMarks();
  return (
    useQuery({
      queryKey: ["core", "ask-turn", marks],
      enabled: calm && coreAvailable(),
      ...fromStore([ASK]),
      placeholderData: (before) => before,
      queryFn: async () => {
        if (!(await askReady())) return false;
        if (whole) return whole();
        const last = await defaultCore().items({ kinds: [ASK], limit: LAST });
        if (!mayBeNew(last, marks, LAST)) return false;
        await import("./useAsk.js");
        return whole();
      },
    }).data === true
  );
}
