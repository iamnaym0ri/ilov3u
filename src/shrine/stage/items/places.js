// Where everything stands: seven places along the ledge, six by the frame. Plain functions only.
// Somebody who leaves a thing can choose its place (the pin's `slot`); what has none (everything from
// before, and candles lit from the lock screen) is spread out from the middle, and the same things
// always end up in the same places.
import { CANDLE_HOURS, FRAME_SPOTS } from "../../../../shared/shrine.js";

export const LEDGE_PLACES = 7;
const CANDLE_MS = CANDLE_HOURS * 3_600_000;
/** A burnt-down candle stays this long after it went out, if there's room. */
const STUB_MS = 24 * 3_600_000;
const STUBS = 2;
const LIT_MOST = 5;

/** What `n` things look best in, left to right. */
const SPREAD = [[], [3], [2, 4], [1, 3, 5], [0, 2, 4, 6], [1, 2, 3, 4, 5], [0, 1, 2, 4, 5, 6], [0, 1, 2, 3, 4, 5, 6]];
/** By the frame: left top, right middle, left low, right top, left middle, right low. (0 to 2: left, top to bottom; 3 to 5: right.) */
const AROUND = [0, 4, 2, 3, 1, 5];

/** The same thing keeps the same name while its temporary id turns into a real one, so it's never drawn anew. */
export const thingKey = (thing) => `${thing.kind ?? "offering"}:${thing.at}`;

/** The gifts hung by the frame: the newest few left there; older ones stand on the ledge, so nothing left is hidden. */
export function frameGifts(ledge) {
  return (ledge?.offerings ?? []).filter((o) => o.spot === "frame").sort((a, b) => a.at - b.at).slice(-FRAME_SPOTS);
}

/** How much of a candle is left, 1 to 0, in twelfths (it's drawn again every two hours, not every minute). */
export const candleLeft = (at, now = Date.now()) => Math.max(0, Math.min(1, Math.ceil((1 - (now - at) / CANDLE_MS) * 12) / 12));
export const burnsUntil = (at) => at + CANDLE_MS;
export const burning = (candle, now = Date.now()) => candle.at <= now + 60_000 && now - candle.at < CANDLE_MS;

/**
 * What stands on the ledge, oldest to newest: the lit candles, the newest gifts, and what's left of a
 * burnt candle while there's room for it. Everything else stays in the space, as it was.
 */
export function ledgeThings(ledge, now = Date.now()) {
  const hung = new Set(frameGifts(ledge).map((o) => o.id));
  const candles = (ledge?.candles ?? []).map((c) => ({ ...c, kind: "candle", lit: burning(c, now) }));
  const lit = candles.filter((c) => c.lit).slice(-LIT_MOST);
  const gifts = (ledge?.offerings ?? [])
    .filter((o) => !hung.has(o.id))
    .map((o) => ({ ...o, kind: "offering", slot: o.spot === "frame" ? undefined : o.slot }))
    .slice(-(LEDGE_PLACES - lit.length));
  const out = candles.filter((c) => !c.lit && c.at <= now);
  // (one with a note waits longer: there may be somebody who hasn't read it)
  const recent = out.filter((c) => now - burnsUntil(c.at) < (c.text ? 3 : 1) * STUB_MS).slice(-STUBS);
  const room = Math.max(0, LEDGE_PLACES - 2 - lit.length - gifts.length);
  const stubs = lit.length + gifts.length === 0 ? out.slice(-1) : room > 0 ? recent.slice(-room) : [];
  return [...lit, ...gifts, ...stubs].sort((a, b) => a.at - b.at);
}

/** Puts things in places: a chosen one first (the newest wins it), then where it stood a moment ago, then the spread. */
function settle(things, count, ideal, slotOf, kept) {
  const at = new Map();
  const taken = new Map();
  const put = (thing, slot) => {
    at.set(thingKey(thing), slot);
    taken.set(slot, thing);
  };
  const valid = (slot) => Number.isInteger(slot) && slot >= 0 && slot < count && !taken.has(slot);
  for (const thing of [...things].reverse()) {
    const slot = slotOf(thing);
    if (valid(slot)) put(thing, slot);
  }
  for (const thing of things) {
    const key = thingKey(thing);
    if (!at.has(key) && kept && valid(kept.get(key))) put(thing, kept.get(key));
  }
  const rest = things.filter((thing) => !at.has(thingKey(thing)));
  const free = ideal.filter((slot) => valid(slot));
  for (const thing of rest) {
    const slot = free.shift();
    if (slot !== undefined) put(thing, slot);
  }
  if (kept) {
    kept.clear();
    for (const [key, slot] of at) kept.set(key, slot);
  }
  return { at, taken };
}

const fromMiddle = (a, b) => Math.abs(a - 3) - Math.abs(b - 3) || a - b;

/** `{ at: Map(thingKey -> place), taken: Map(place -> thing) }` for the ledge. `kept`: where each stood last time. */
export function layLedge(things, slotOf = (t) => t.slot, kept = null) {
  const shown = things.slice(-LEDGE_PLACES);
  const spread = SPREAD[shown.length] ?? [];
  const others = [0, 1, 2, 3, 4, 5, 6].filter((slot) => !spread.includes(slot)).sort(fromMiddle);
  return settle(shown, LEDGE_PLACES, [...spread, ...others], slotOf, kept);
}
/** The same by the frame. */
export function layFrame(gifts, slotOf = (t) => t.slot, kept = null) {
  return settle(gifts.slice(-FRAME_SPOTS), FRAME_SPOTS, AROUND, slotOf, kept);
}

/** The free place with the most room round it, nearest the middle; `null` when every one is taken. */
export function bestLedgePlace(taken) {
  const free = [0, 1, 2, 3, 4, 5, 6].filter((slot) => !taken.has(slot));
  if (!free.length) return null;
  const full = [...taken.keys()];
  const room = (slot) => (full.length ? Math.min(2, ...full.map((other) => Math.abs(other - slot))) : 2);
  return free.sort((a, b) => room(b) - room(a) || fromMiddle(a, b))[0];
}
export const bestFramePlace = (taken) => AROUND.find((slot) => !taken.has(slot)) ?? null;

const NTH = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh"];
export const placeWords = (where, n) =>
  where === "ledge" ? (n === 3 ? "in the middle of the ledge" : `${NTH[n]} place on the ledge`) : `by the frame, ${n < 3 ? "left" : "right"}, ${["top", "middle", "bottom"][n % 3]}`;

/** The season's gift (one at a time): from the phone's own month. */
export function season(now = new Date()) {
  const m = now.getMonth();
  return m === 11 || m <= 1 ? "winter" : m >= 8 && m <= 10 ? "autumn" : null;
}
