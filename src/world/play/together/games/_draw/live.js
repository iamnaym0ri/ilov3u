// Live ink: while both are in the game, the drawer's strokes stream to the other phone as quick,
// unsaved signals (useDuo's `signal`, over Ably only), so they can watch it appear. The posted
// drawing (a real move) is always the truth; this is only the bonus.
//
// Signals are throttled per kind and only the latest one is sent, so every "ink" message stands on
// its own: how many strokes are finished (n), the last few of them (from `from` on), and the stroke
// in progress. A watcher who missed more than that asks with "ink-hello" and gets "ink-all".
//   "ink"       { r, n, from, tail: [strokes from..n-1], live: stroke in progress | null }
//   "ink-hello" { r }                      (the watcher, just in or behind)
//   "ink-all"   { r, all: [every stroke] }  (the drawer's answer)
// `r` names the drawing (a match and round), so ink from an old one is never mixed in.

/** How many finished strokes ride along with every message. */
export const TAIL = 4;

export const emptyInk = (r = null) => ({ r, strokes: [], live: null, behind: false });

/** The drawer's message for the strokes so far and the one in progress. */
export function inkMessage(r, strokes, live = null) {
  const from = Math.max(0, strokes.length - TAIL);
  return { r, n: strokes.length, from, tail: strokes.slice(from), live: Array.isArray(live) ? live : null };
}

/** The watcher's picture after one message. `behind`: strokes were missed, ask for them all. */
export function applyInk(state, message) {
  if (!message || message.r == null) return state;
  const base = message.r === state.r ? state : emptyInk(message.r);
  if (Array.isArray(message.all)) return { r: message.r, strokes: message.all.filter(Array.isArray), live: null, behind: false };
  if (!Number.isInteger(message.n) || message.n < 0) return base;
  const from = Number.isInteger(message.from) && message.from >= 0 ? message.from : 0;
  const tail = Array.isArray(message.tail) ? message.tail.filter(Array.isArray) : [];
  const live = Array.isArray(message.live) ? message.live : null;
  if (base.strokes.length < from || from + tail.length !== message.n) return { ...base, live, behind: true };
  return { r: message.r, strokes: [...base.strokes.slice(0, from), ...tail], live, behind: false };
}
