// Request 574: for their lock screen one draws in the card itself (src/world/draw/lockFrame.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { decodeStroke, encodeStroke } from "../shared/duo/drawing.js";
import { INKS, SIZES, drawingBody, inkBounds, readDrawing } from "../src/world/draw/ink.js";
import { LOCK_CARD, asOnCard, drawnInCard, inkGate, isIn, lockFrame, lockInk, underInCard } from "../src/world/draw/lockFrame.js";
import { halfDrawn, readDraft, writeDraft } from "../src/world/sketchbook/draft.js";
import { BOOK_PAGE, NOTE_PAGE, PENS, cardWindow, intoCard, phoneWindow, toInk } from "../src/world/sketchbook/strokes.js";

globalThis.requestAnimationFrame ??= () => 1;
globalThis.cancelAnimationFrame ??= () => {};
const { createPen } = await import("../src/world/sketchbook/pen.js");
const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");
const inside = (box, ink, by = 0.5) => isIn({ x: box.x - by, y: box.y - by, w: box.w + by * 2, h: box.h + by * 2 }, [ink.x, ink.y]) && isIn({ x: box.x - by, y: box.y - by, w: box.w + by * 2, h: box.h + by * 2 }, [ink.x + ink.w, ink.y + ink.h]);
const TALL = 2164;

test("the card is where the owner's iPhone 11 has it", () => {
  assert.deepEqual(lockFrame(TALL), { x: 34, y: 1446, w: 932, h: 384 });
});

/** One finger over the canvas, through the gate, to the strokes that are sent. */
function drawn(points, size = PENS[1], aspect = NOTE_PAGE, tall = TALL) {
  const win = phoneWindow(aspect, tall);
  const box = cardWindow(win, tall);
  const half = size / 2;
  const pen = createPen();
  const gate = inkGate({ x: box.x + half, y: box.y + half, w: box.w - size, h: box.h - size }, { begin: (p) => pen.begin(p, p[2], { tool: "ink", color: INKS[1], size }), move: pen.move, end: pen.end });
  const [first, ...rest] = points.map(([x, y], i) => [win.x + x * 0.8, win.y + y * 0.8, 1000 + i * 16]);
  gate.begin(first);
  for (const point of rest) gate.move([point], [point]);
  gate.end(5000);
  return toInk(pen.strokes, win).strokes;
}

test("ink never leaves the card: a line stops at its edge, and goes on where the finger comes back", () => {
  for (const [name, points, count] of [
    ["out at the top", [[500, 1600], [500, 1500], [500, 1200], [500, 900]], 1],
    ["out and back in", [[300, 1600], [300, 1200], [700, 1200], [700, 1600]], 2],
    ["straight through, never inside at a point", [[500, 1000], [500, 2100]], 1],
    ["from outside", [[500, 2000], [500, 1700]], 1],
    ["never in it", [[100, 300], [900, 800]], 0],
    ["a dot at the very edge", [[40, 1450]], 1],
    ["across", [[0, 1640], [400, 1500], [1000, 1700]], 1],
  ]) {
    for (const size of PENS) {
      const strokes = drawn(points, size);
      assert.equal(strokes.length, count, name);
      if (count) assert.ok(inside(lockInk(TALL), inkBounds(strokes), 1), name);
    }
  }
  const scribble = Array.from({ length: 600 }, (_, i) => [500 + Math.sin(i * 1.7) * 620, 1640 + Math.cos(i * 2.3) * 700]);
  assert.ok(inside(lockInk(TALL), inkBounds(drawn(scribble)), 1));
});

test("it lands at least as large as it was drawn, and across the frame it fills the card", () => {
  const box = lockInk(TALL);
  const full = drawn([[0, 1640], [500, 1480], [500, 1900], [500, 1640], [1000, 1640]]);
  const small = drawn([[400, 1600], [500, 1650]]);
  for (const strokes of [full, small]) assert.ok(asOnCard({ strokes, h: TALL }).k >= 0.995);
  assert.ok(asOnCard({ strokes: full, h: TALL }).k < 1.02 && inkBounds(full).w > box.w - 4 && inkBounds(full).h > box.h - 30);
  assert.match(read("../ios/App/Widgets/LoveNote/LoveNoteActivity.swift"), /padding: 12, minWidth/, "12 points of air: 29 units on an iPhone 11");
  assert.equal(Math.round((12 / 414) * 1000), LOCK_CARD.air);
});

const curve = (size, x, y, w, h) => encodeStroke({ ink: 1, size, gapMs: 100, points: Array.from({ length: 30 }, (_, i) => [Math.round(x + (w / 2) * (1 + Math.cos(i / 4.6))), Math.round(y + (h / 2) * (1 + Math.sin(i / 4.6))), i * 20]) });
const old = { on: "lock", h: 2174, strokes: [curve(1, 380, 300, 240, 800), curve(0, 350, 1200, 300, 800)] };

test("an old tall drawing fits whole into the card, as the layer under an answer", () => {
  const under = underInCard(old, TALL);
  assert.equal(under.length, old.strokes.length);
  const [was, now] = [inkBounds(old.strokes), inkBounds(under)];
  assert.ok(inside(lockInk(TALL), now, 1));
  assert.ok(Math.abs(was.w / was.h - now.w / now.h) < 0.06, "not squeezed");
  assert.deepEqual(under.map((s) => decodeStroke(s).points.length), old.strokes.map((s) => decodeStroke(s).points.length), "nothing cut");
  // One drawn in the card stays where and as large as it was, on a taller screen as far from the bottom.
  const fresh = { on: "lock", h: TALL, strokes: drawn([[200, 1550], [800, 1700]]) };
  assert.deepEqual(underInCard(fresh, TALL), fresh.strokes);
  assert.equal(decodeStroke(underInCard(fresh, TALL + 10)[0]).points[0][1], decodeStroke(fresh.strokes[0]).points[0][1] + 10);
  assert.ok(drawnInCard(fresh) && !drawnInCard(old) && !drawnInCard({ ...fresh, on: "home" }));
});

test("a draft from before, or a page of the book, comes into the card whole; one that's in it isn't touched", () => {
  for (const aspect of [NOTE_PAGE, BOOK_PAGE]) {
    const win = phoneWindow(aspect, TALL);
    const card = cardWindow(win, TALL);
    const tall = [{ tool: "ink", color: INKS[0], size: PENS[1], points: [[300, win.y + 100], [500, win.y + win.h - 60]], t: [0, 90] }, { tool: "ink", mirror: true, color: INKS[2], size: PENS[0], points: [[100, 200], [160, 260]], t: [0, 50] }, { tool: "eraser", size: 40, points: [[790, 0]], t: [0] }];
    const fitted = intoCard(tall, card);
    assert.equal(fitted.length, 4, "a mirrored line is two");
    assert.ok(inside(lockFrame(TALL), inkBounds(toInk(fitted, win).strokes)));
    assert.equal(intoCard(fitted, card), fitted, "once is enough");
  }
});

test("what's sealed has the form it always had", () => {
  const strokes = drawn([[200, 1550], [800, 1700]]);
  const plain = drawingBody({ strokes, on: "lock", h: TALL });
  assert.deepEqual(plain, { v: 1, w: 1000, h: TALL, on: "lock", strokes });
  const back = drawingBody({ strokes, on: "lock", h: TALL, under: underInCard(old, TALL), back: "a1" });
  assert.deepEqual(Object.keys(back).sort(), ["back", "h", "on", "strokes", "under", "v", "w"]);
  assert.equal(readDrawing(back).under.length, 2);
  for (const stroke of [...back.under, ...back.strokes]) assert.ok(stroke.every(Number.isInteger) && SIZES[stroke[0] & 1]);
});

// ---------- round 5: two pages, the card and the sketchbook ----------

test("two pages and nothing to choose: the card and a page of the sketchbook, a swipe apart", () => {
  const easel = read("../src/world/sketchbook/Easel.jsx");
  assert.match(easel, /\[\["card", CardMark\], \["doodle", PageMark\]\]/);
  assert.doesNotMatch(easel, /which screen|"home"|isFull|where shall it go/);
  for (const gone of ["draw/WholeScreen.jsx", "draw/wholeScreen.js", "draw/wholeArt.jsx", "draw/WallShell.jsx", "sketchbook/Where.jsx"]) assert.equal(fs.existsSync(new URL(`../src/world/${gone}`, import.meta.url)), false, gone);
});

test("a half-drawn card and a half-drawn page wait side by side; an old draft for their phone becomes the card's", () => {
  const kept = new Map();
  const box = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  const before = globalThis.localStorage;
  Object.defineProperty(globalThis, "localStorage", { value: box, configurable: true, writable: true });
  try {
    assert.equal(halfDrawn(), null);
    const strokes = [{ tool: "ink", color: INKS[1], size: PENS[0], points: [[1, 2], [30, 40]], t: [0, 9], done: true }];
    writeDraft("book", { drawing: { strokes }, place: "phone" });
    assert.equal(halfDrawn().place, "phone");
    assert.equal(readDraft("book").drawing.strokes.length, 0, "it isn't a page of the book");
    assert.equal(readDraft("card").drawing.strokes.length, 1);
    writeDraft("book", { drawing: { strokes: [...strokes, ...strokes] } });
    assert.equal(readDraft("card").drawing.strokes.length, 1, "the card stays as it was");
    assert.equal(readDraft("book").drawing.strokes.length, 2);
  } finally {
    Object.defineProperty(globalThis, "localStorage", { value: before, configurable: true, writable: true });
  }
});
