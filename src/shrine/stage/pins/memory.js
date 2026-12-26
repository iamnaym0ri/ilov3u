// What this phone remembers about the pins (round 3): which cards it scratched, which number a calendar showed last,
// which drawings it has seen drawn. By the pin's id, on this phone only; the oldest are let go.
const KEY = "ilov3u.pins";
const MOST = 80;
const read = () => {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return kept && typeof kept === "object" && !Array.isArray(kept) ? kept : {};
  } catch {
    return {};
  }
};
/** What it remembers of `about` ("scratched", "days", "drawn") for `id`, or undefined. */
export const recall = (about, id) => read()[`${about} ${id}`];
export function remember(about, id, value = 1) {
  try {
    const kept = read();
    const key = `${about} ${id}`;
    delete kept[key]; // (last in, last out)
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([...Object.entries(kept), [key, value]].slice(-MOST))));
  } catch {
    // private mode: it happens again next time
  }
}

/** A small whole number from any words, always the same for the same ones. */
export function hash(text) {
  let h = 2166136261;
  for (const char of String(text)) h = Math.imul(h ^ char.codePointAt(0), 16777619);
  return h >>> 0;
}
/** Numbers from 0 to 1, one after another, always the same for the same seed. */
export function dice(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
