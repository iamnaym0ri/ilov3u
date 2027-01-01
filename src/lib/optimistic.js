// request 445 A5: everything happens at once. A tap shows its result in the same frame, with its
// animation, before any network work; the core and the server catch up behind it, one change at a
// time and in order. Only if something fails does it gently undo and say so, with a retry.
//
// Each screen's list (a query's data) is its last read from the core (`base`) with the changes
// still on their way laid over it (`overlay`): every fresh read lays them over again, so a refresh
// mid-way never takes one back for a moment. Changes carry a key: the same change again while one is
// on its way (a second tap, a retry, a slow answer) is the same change, never two.
import { useSyncExternalStore } from "react";

const clock = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

// ---------- what didn't save (shared/UndoNote.jsx shows it) ----------

let trouble = null;
const troubleListeners = new Set();
/**
 * Says that a change didn't save (it's undone already): `words`, and `retry` to try it again. Several at
 * once (the shrine's editor saves up to six things): one note, and "try again" tries them all.
 */
export function tellTrouble(next) {
  const before = next?.retry ? trouble?.retry : null;
  trouble = next ? { ...next, ...(before ? { retry: () => (before(), next.retry()) } : {}), at: Date.now() } : null;
  troubleListeners.forEach((listener) => listener());
}
const subscribeTrouble = (listener) => {
  troubleListeners.add(listener);
  return () => troubleListeners.delete(listener);
};
export const troubleNow = () => trouble;
export const useTrouble = () => useSyncExternalStore(subscribeTrouble, () => trouble, () => trouble);

// ---------- tap-to-visible, measured (development builds and the flow runs read it) ----------

/** The last few actions: `visible` (ms to the frame that showed it) and `confirmed` (ms to the core's answer). */
export const timings = [];
const timingListeners = new Set();
function noteTiming(entry) {
  timings.push(entry);
  if (timings.length > 30) timings.shift();
  timingListeners.forEach((listener) => listener());
}
export const useTimings = () =>
  useSyncExternalStore(
    (listener) => {
      timingListeners.add(listener);
      return () => timingListeners.delete(listener);
    },
    () => timings.length,
    () => 0,
  );

// ---------- the overlay ----------

const tempPrefix = "local-";
export const isTemp = (id) => typeof id === "string" && id.startsWith(tempPrefix);
const newTemp = () => `${tempPrefix}${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

/**
 * One screen's optimistic list. `read()` is the real read (the core's items); `put(list)` puts what
 * the screen shows (the query's data). `act({ what, key, apply, work })`: `apply(list, temp)` is the
 * change as the screen shows it (pure, with a temporary id for anything new); `work(real)` does it,
 * after every change before it (`real(id)`: a temporary id's real one, once it's made). Resolves at
 * once with the temporary id; a failure is undone and told (`words`, with a retry). `before()`: something
 * long it waits for first (a film on its way up), beside the other changes instead of in front of them. An
 * error may bring its own `words`, and `isFinal` when trying again wouldn't help.
 */
export function createOptimistic({ read, put, current = () => null, words = "that didn’t save" }) {
  let base = null;
  const ops = [];
  const real = new Map();
  const keys = new Map();
  let chain = Promise.resolve();
  const over = (list) => ops.reduce((acc, op) => op.apply(acc, op.temp), list ?? []);
  const show = () => put(over(base ?? (current() ?? []).filter((item) => !isTemp(item?.id))));
  const realId = (id) => real.get(id) ?? id;

  /** A fresh read, with what's on its way laid over it. */
  async function refresh() {
    const fresh = await read();
    base = fresh;
    return over(fresh);
  }

  function act({ what = "change", key = null, apply, before = null, work, failWords = words }) {
    if (key && keys.has(key)) return keys.get(key);
    const started = clock();
    // The real list as it is before this change (before any read here, the screen's own).
    if (base === null) base = (current() ?? []).filter((item) => !isTemp(item?.id));
    const op = { apply, temp: newTemp() };
    ops.push(op);
    show();
    // The frame that shows it: after the next paint.
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => requestAnimationFrame(() => (op.visible = Math.round(clock() - started))));
    const undone = async (error) => {
      ops.splice(ops.indexOf(op), 1);
      show();
      await refresh().then(put, () => {});
      tellTrouble({ words: error?.words ?? failWords, retry: error?.isFinal ? null : () => act({ what, key, apply, before, work, failWords }) });
      throw error;
    };
    const turn = () =>
      (chain = chain
        .catch(() => {})
        .then(() => work(realId, op.temp))
        .then(async (made) => {
          if (typeof made === "string" && made) real.set(op.temp, made);
          ops.splice(ops.indexOf(op), 1);
          await refresh().then(put, show);
          noteTiming({ what, visible: op.visible ?? null, confirmed: Math.round(clock() - started) });
          return made;
        }, undone));
    const run = before ? Promise.resolve().then(before).then(turn, undone) : turn();
    run.catch(() => {});
    const answer = Promise.resolve(op.temp);
    if (key) {
      keys.set(key, answer);
      const forget = () => setTimeout(() => keys.delete(key), 4000);
      run.then(forget, forget);
    }
    return answer;
  }

  return {
    act,
    refresh,
    /** A read for the query itself (its interval, a pull): the same overlay. */
    read: refresh,
    /** The real list (without what's on its way): what the work reads. */
    // Before the first read here: what the screen has (its cache), without anything on its way.
    base: () => base ?? (current() ?? []).filter((item) => !isTemp(item?.id)),
    pending: () => ops.length,
    /** Once every change asked for so far is done (or undone). */
    settled: () => chain.catch(() => {}),
  };
}

const stable = (value) =>
  Array.isArray(value)
    ? `[${value.map(stable).join(",")}]`
    : value && typeof value === "object"
      ? `{${Object.keys(value)
          .sort()
          .map((k) => `${JSON.stringify(k)}:${stable(value[k])}`)
          .join(",")}}`
      : JSON.stringify(value ?? null);

/** A stable key for a change: its kind and body, without its times and tilt. */
export function keyOf(kind, body) {
  const { setAt: _setAt, tilt: _tilt, ...rest } = body ?? {};
  return `${kind}:${stable(rest)}`;
}
