// How the board shares its cards out (lists/72; round 3): two columns that end on one line. A card that has its own
// size keeps it, always one column wide; paper may be a little longer than its words. What's still left over goes
// evenly round the cards of the shorter column, so it stands beside the other one instead of hanging from the top.
// One card too many for that stands alone in the last row, in the middle.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { still } from "../items/motion.js";

export const GAP = 16;
/** Always one column wide, also when nothing stands beside it. */
export const NARROW = new Set(["photo", "strip", "drawing", "countdown", "scratch", "openwhen", "coupons", "places"]);
/** Paper: it may be a little longer than what's written on it. */
const PAPER = new Set(["favourites", "says", "cheer", "wishlist", "firsts", "note"]);
export const kindOnBoard = (pin) => (pin.type === "photo" ? "photo" : (pin.about ?? "note"));

const MORE = 40; // at most this much blank paper at the foot of one card
const WIDER = 12; // and this much more between two cards

/** The best way to share `tall` (heights, each with its gap) out: `{ off, right: Set of places }`; the first stands left. */
function halves(tall) {
  const n = tall.length;
  const all = tall.reduce((a, b) => a + b, 0);
  if (n < 2) return { off: all, right: new Set() };
  if (n > 14) {
    // Too many to try every way: each goes to the shorter side, and one or two change over if that's evener.
    const right = new Set();
    let [a, b] = [0, 0];
    tall.forEach((h, i) => (i === 0 || a <= b ? (a += h) : ((b += h), right.add(i))));
    for (let turn = 0; turn < n; turn += 1) {
      let best = null;
      for (let i = 1; i < n; i += 1) {
        const off = Math.abs(all - 2 * (b + (right.has(i) ? -tall[i] : tall[i])));
        if (off < Math.abs(a - b) - 1 && (!best || off < best.off)) best = { off, i };
      }
      if (!best) break;
      if (right.delete(best.i)) b -= tall[best.i];
      else (b += tall[best.i]), right.add(best.i);
      a = all - b;
    }
    return { off: Math.abs(a - b), right };
  }
  let best = null;
  for (let mask = 1; mask < 1 << (n - 1); mask += 1) {
    // (bit i: card i + 1 stands on the right)
    let right = 0;
    let swaps = 0;
    for (let i = 1; i < n; i += 1) {
      const on = (mask >> (i - 1)) & 1;
      if (on) right += tall[i];
      if (on === i % 2) swaps += 1;
    }
    const off = Math.abs(all - 2 * right);
    const cost = off - swaps * 3; // (left, right, left, right, where that's as good)
    if (!best || cost < best.cost) best = { cost, off, mask };
  }
  return { off: best.off, right: new Set(tall.map((_, i) => i).filter((i) => i > 0 && (best.mask >> (i - 1)) & 1)) };
}

const TOO_UNEVEN = 104;
/**
 * `{ sides: [cards, cards], tail: card or null, off }`. `heightOf(card)`: measured, or as good as known. The same cards
 * always fall the same way.
 */
export function shareOut(cards, heightOf) {
  const tall = cards.map((card) => heightOf(card) + GAP);
  if (cards.length < 2) return { sides: [cards, []], tail: null, off: 0 };
  const whole = halves(tall);
  let best = { ...whole, tail: -1, cost: whole.off };
  if (cards.length > 2 && whole.off > TOO_UNEVEN)
    for (let i = cards.length - 1; i > 0; i -= 1) {
      if (!NARROW.has(kindOnBoard(cards[i]))) continue;
      const rest = halves(tall.filter((_, j) => j !== i));
      const cost = rest.off + TOO_UNEVEN - 20 + (cards.length - 1 - i) * 6; // (the last one, if it can be)
      if (cost < best.cost) best = { ...rest, tail: i, cost };
    }
  const others = cards.filter((_, i) => i !== best.tail);
  return { sides: [others.filter((_, i) => !best.right.has(i)), others.filter((_, i) => best.right.has(i))], tail: cards[best.tail] ?? null, off: best.off };
}

/** What's left under the shorter column, given out: `{ more: { [id]: px }, gap: px, lead: px }` for each side. */
export function fillUp(sides, heightOf) {
  const long = sides.map((cards) => cards.reduce((sum, card) => sum + heightOf(card), 0) + Math.max(0, cards.length - 1) * GAP);
  return sides.map((cards, side) => {
    let left = Math.max(0, long[1 - side] - long[side]);
    const more = {};
    if (!cards.length || !left) return { more, gap: GAP, lead: 0 };
    const paper = cards.filter((card) => PAPER.has(kindOnBoard(card)));
    const each = paper.length ? Math.min(MORE, left / paper.length) : 0;
    for (const card of paper) more[card.id] = Math.round(each * 2) / 2;
    left -= each * paper.length;
    const wider = cards.length > 1 ? Math.min(WIDER, left / (cards.length - 1)) : 0;
    left -= wider * (cards.length - 1);
    return { more, gap: GAP + wider, lead: left < 1 ? 0 : left / 2 };
  });
}

const idOf = (node) => node.dataset.pin ?? "list";
const placeIn = (root, node) => {
  let [x, y] = [0, 0];
  for (let at = node; at && at !== root; at = at.offsetParent) [x, y] = [x + at.offsetLeft, y + at.offsetTop];
  return { x, y };
};
const keyOf = (cards) => cards.map((card) => card.id).join(" ");
const remembered = new Map(); // the cards of a board → how tall they were, so coming back it stands at once and nothing is measured before
const alike = (a, b) => Boolean(a && b) && a.size === b.size && [...a].every(([id, h]) => Math.abs((b.get(id) ?? -99) - h) < 1.2);

/**
 * The board's plan for `cards`: `{ sides, tail, fill }`, first by `guess(card)`, then, before anything is painted, by
 * how tall they really are. Which card stands where is only thought over when the cards themselves change (or the
 * width, or the faces have come): a form that opens in one of them never sends it to the other side.
 * When a card comes, grows or goes, the others glide to where they stand now (`glides`), and `onLaid` is told.
 */
export function useBoard(grid, cards, guess, glides, onLaid = null) {
  const own = !onLaid; // (the editor lays a copy of the board over the page, where cards change all the time: that one measures as it goes, and leaves the page's heights alone)
  const [last] = useState(() => (own && remembered.get(keyOf(cards))) || null);
  const [heights, setHeights] = useState(last); // as it was decided by
  const [now, setNow] = useState(last); // as they are
  const [, look] = useState(0);
  const shared = useMemo(() => shareOut(cards, (card) => heights?.get(card.id) ?? guess(card)), [cards, heights]); // eslint-disable-line react-hooks/exhaustive-deps
  const fill = useMemo(() => fillUp(shared.sides, (card) => now?.get(card.id) ?? heights?.get(card.id) ?? guess(card)), [shared, now]); // eslint-disable-line react-hooks/exhaustive-deps
  const decided = useRef({ cards: null, width: 0, faces: false });
  const was = useRef({ cards: null, places: null });
  const check = useRef(null);
  const cardsNow = useRef(cards);
  cardsNow.current = cards;
  const trusted = useRef(Boolean(last)); // it stands as it stood: looked at once it's laid out (the watch below), not before
  /** True once everything stands where it should. */
  check.current = () => {
    const root = grid.current;
    if (!(root?.offsetWidth > 200)) return false; // (not laid out, or squeezed to nothing for a moment)
    const nodes = [...root.querySelectorAll(".shrine-pin")];
    const tall = new Map(nodes.map((node) => [idOf(node), node.offsetHeight - fill.reduce((sum, side) => sum + (side.more[idOf(node)] ?? 0), 0) + (parseFloat(getComputedStyle(node).marginBottom) || 0)]));
    const d = decided.current;
    const faces = document.fonts?.status !== "loading";
    if (d.cards !== cards || d.width !== root.offsetWidth || d.faces !== faces) {
      decided.current = { cards, width: root.offsetWidth, faces };
      if (!alike(tall, heights)) {
        setHeights(tall);
        setNow(tall);
        return false;
      }
    }
    if (!alike(tall, now)) {
      setNow(tall);
      return false;
    }
    if (own && faces) remembered.set(keyOf(cards), tall);
    return true;
  };
  // (Its section was hidden, KeptTabs.jsx: when it's back, it stands as it stood.)
  useLayoutEffect(() => () => void (trusted.current = own && remembered.has(keyOf(cardsNow.current))), []);
  useLayoutEffect(() => {
    if (trusted.current && typeof ResizeObserver !== "undefined") return;
    if (!check.current()) return;
    const nodes = [...grid.current.querySelectorAll(".shrine-pin")];
    const { cards: before, places } = was.current;
    was.current = { cards, places: new Map(nodes.map((node) => [idOf(node), placeIn(grid.current, node)])) };
    if (before !== cards) onLaid?.();
    if (!places || before === cards || !glides || still()) return;
    for (const node of nodes) {
      const [from, to] = [places.get(idOf(node)), was.current.places.get(idOf(node))];
      if (!from || Math.abs(from.x - to.x) + Math.abs(from.y - to.y) < 1.5) continue;
      // (Added to whatever it is doing: one that is still on its way goes on from there.)
      node.animate?.([{ transform: `translate3d(${from.x - to.x}px, ${from.y - to.y}px, 0)` }, { transform: "translate3d(0, 0, 0)" }], { duration: 480, easing: "cubic-bezier(.22, 1, .36, 1)", composite: "add" });
    }
  });
  // (The hand arrives late, the phone is turned, a form opens in a card.)
  const sizes = useRef(new WeakMap()); // each as it was when it was last looked at
  useLayoutEffect(() => {
    if (!grid.current || typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver((all) => {
      const same = all.filter(({ target, contentRect: { width, height } }) => {
        const size = `${width} ${height}`;
        return sizes.current.get(target) === size || void sizes.current.set(target, size);
      }).length === all.length;
      if (!trusted.current) return void check.current();
      trusted.current = false;
      if (same && was.current.cards === cardsNow.current) return; // (back from another section, and nothing moved meanwhile)
      flushSync(() => look((n) => n + 1)); // (the effect above, now that it costs nothing; and before it's painted)
    });
    watch.observe(grid.current);
    for (const node of grid.current.children) watch.observe(node);
    return () => watch.disconnect();
  }, [grid, shared]);
  // (Looked at with them already: then it needn't be again each time its section is back.)
  useEffect(() => void (decided.current.faces || document.fonts?.ready.then(() => check.current())), []);
  return { ...shared, fill };
}
