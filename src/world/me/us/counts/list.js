// How the countdown to their next meeting looks (round 6): one for both, either of them picks it (lib/pageLook.js `count`).
// The keys are what's saved; a phone that doesn't know one shows the red strip, as every phone did before.
export const COUNTS = Object.freeze([
  { key: "strip", label: "the red thread", kind: "quiet", free: true },
  { key: "ring", label: "one fine line", kind: "quiet", free: true },
  { key: "serif", label: "a page of a book", kind: "quiet", free: true },
  { key: "pebbles", label: "four pebbles", kind: "quiet" },
  { key: "ticket", label: "admit two", kind: "quiet" },
  { key: "pencil", label: "in pencil", kind: "quiet" },
  { key: "linen", label: "cross-stitch", kind: "quiet" },
  { key: "beads", label: "bracelet", kind: "quiet" },
  { key: "train", label: "the next train", kind: "alive", free: true },
  { key: "snails", label: "two snails", kind: "alive" },
  { key: "jar", label: "a jar of stars", kind: "alive" },
  { key: "tape", label: "mixtape", kind: "alive" },
  { key: "flower", label: "petal by petal", kind: "alive" },
  { key: "moon", label: "until it’s full", kind: "alive" },
  { key: "cat", label: "the cat’s clock", kind: "alive" },
  { key: "pixel", label: "loading you", kind: "alive" },
]);
const KEYS = new Set(COUNTS.map((one) => one.key));
/** A known design that isn't the red strip, else null. */
export const countOf = (key) => (KEYS.has(key) && key !== "strip" ? key : null);
export const isFreeCount = (key) => Boolean(COUNTS.find((one) => one.key === key)?.free);
