// The sketchbook (round 3): one plane with two windows (src/world/sketchbook/strokes.js), what a phone gets of a
// drawing, and a kept page's strokes inside its own picture (inPicture.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeStroke } from "../shared/duo/drawing.js";
import { INKS, drawingBody, readDrawing } from "../src/world/draw/ink.js";
import { BOOK_PAGE, PENS, boundsOf, colouredIn, fitStrokes, nearestInk, noteWindow, ontoPhone, pageWindow, phoneWindow, shapeEdge, toInk, visible } from "../src/world/sketchbook/strokes.js";
import { rowsOf, tiltOf } from "../src/world/sketchbook/rows.js";
import { inkIn, withInk } from "../src/world/sketchbook/inPicture.js";

const line = (more = {}) => ({ tool: "ink", color: INKS[1], size: PENS[0], points: [[100, 100], [200, 160], [300, 90], [400, 200]], t: [0, 40, 90, 160], gap: 300, done: true, ...more });
const pointsOf = (strokes) => strokes.flatMap((stroke) => decodeStroke(stroke).points);

test("a line of the love pen goes to a phone as it was drawn: ink, pen, times", () => {
  const { strokes, simpler } = toInk([line()], pageWindow());
  assert.equal(simpler, false);
  const stroke = decodeStroke(strokes[0]);
  assert.deepEqual([stroke.ink, stroke.size, stroke.gap], [1, 0, 30]);
  assert.deepEqual(stroke.points[0], [125, 125, 0]);
  assert.deepEqual(stroke.points.at(-1), [500, 250, 16]);
  const body = drawingBody({ strokes, on: "lock", h: 2174 });
  assert.deepEqual(Object.keys(body).sort(), ["h", "on", "strokes", "v", "w"]);
  assert.equal(readDrawing(body).strokes.length, 1);
});

test("the page has its place on the phone: under the clock, as wide as the screen", () => {
  const win = phoneWindow(BOOK_PAGE, 2174);
  assert.equal(win.w, 800);
  assert.ok(-win.y / win.h > 0.22 && -win.y / win.h < 0.32, "below the clock");
  assert.ok(win.y + win.h > 800 * BOOK_PAGE, "and above the bottom");
  const { strokes } = toInk([line()], win);
  assert.equal(pointsOf(strokes)[0][1], Math.round((100 - win.y) * 1.25));
  // The same from a drawing that's kept.
  const kept = toInk([line()], pageWindow()).strokes;
  assert.deepEqual(ontoPhone({ strokes: kept, h: 1250 }, 2174).map((s) => decodeStroke(s).points[0][1]), strokes.map((s) => decodeStroke(s).points[0][1]));
});

test("a fresh page hides what was before it; the rubber cuts lines", () => {
  assert.equal(visible([line(), { tool: "clear" }, line()]).length, 1);
  const long = line({ points: [[100, 300], [700, 300]], t: [0, 600] });
  const { strokes } = toInk([long, { tool: "eraser", size: 40, points: [[400, 200], [400, 400]] }], pageWindow());
  assert.equal(strokes.length, 2, "one line in two");
  const xs = strokes.map((s) => decodeStroke(s).points.map(([x]) => x));
  assert.ok(Math.max(...xs[0]) < 480 && Math.min(...xs[1]) > 520, JSON.stringify(xs));
  assert.equal(toInk([long, { tool: "eraser", size: 40, points: [[0, 300], [800, 300]] }], pageWindow()).strokes.length, 0);
  assert.equal(toInk([{ tool: "eraser", size: 40, points: [[400, 200], [400, 400]] }, long], pageWindow()).strokes.length, 1, "only what was there before it");
});

test("shapes are lines, filled ones coloured in; a paint of one's own goes as the nearest ink, and it says so", () => {
  const heart = { tool: "heart", color: INKS[1], size: PENS[1], points: [[200, 200], [600, 560]], fill: true };
  const { strokes, simpler } = toInk([heart], pageWindow());
  assert.equal(simpler, false);
  assert.ok(strokes.length >= 2 && strokes.length < 12);
  const inside = pointsOf(strokes);
  assert.ok(inside.every(([x, y]) => x > 200 && x < 800 && y > 200 && y < 720));
  assert.ok(colouredIn(shapeEdge(heart), 12).length >= 1);
  assert.deepEqual(nearestInk("#f0649a"), { ink: 1, exact: true });
  assert.equal(nearestInk("#ee5f90").ink, 1);
  assert.equal(toInk([line({ color: "#365dd7" })], pageWindow()).simpler, true);
  assert.equal(toInk([line({ tool: "crayon" })], pageWindow()).simpler, true);
  assert.equal(toInk([line({ mirror: true })], pageWindow()).strokes.length, 2);
});

test("ink from the whole of their screen fits on a page of the book, and stays where it is if it already does", () => {
  const strokes = [line()];
  assert.equal(fitStrokes(strokes, pageWindow()), strokes);
  const tall = [line({ points: [[100, -400], [700, 1200]] })];
  const box = boundsOf(fitStrokes(tall, pageWindow()));
  assert.ok(box.y >= 0 && box.y + box.h <= 1000 && box.x >= 0 && box.x + box.w <= 800);
  assert.equal(noteWindow(1.25).h, 1000);
  assert.equal(noteWindow(1.25).w, 1000);
});

test("a kept page carries its strokes inside its picture; another picture has none", () => {
  const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
  assert.equal(inkIn(png), null);
  const { strokes } = toInk([line()], pageWindow());
  const both = withInk(png, { h: 1250, strokes, plain: true });
  assert.deepEqual(inkIn(both), { h: 1250, strokes, plain: true });
  assert.deepEqual([...both.subarray(-12)], [...png.subarray(-12)], "it still ends as a PNG does");
  assert.equal(withInk(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9]), { h: 1, strokes }).length, 9);
  assert.equal(inkIn(new Uint8Array(40)), null);
});

test("the book's pages: every row but the last fills the page, in order, nothing lost", () => {
  const ratios = [0.8, 1, 0.48, 0.8, 0.8, 0.48, 0.48, 1, 0.8, 1.33, 0.8];
  const rows = rowsOf(ratios, { width: 350, gap: 16, tall: 226 });
  assert.deepEqual(rows.flatMap((row) => row.items), ratios.map((_, i) => i));
  for (const row of rows) {
    const wide = row.items.reduce((sum, i) => sum + ratios[i] * row.high, 16 * (row.items.length - 1));
    assert.ok(wide <= 350.5, `${wide}`);
    if (!row.loose) assert.ok(wide > 300 || row.high >= 226, `${wide}`);
    assert.ok(row.high > 90 && row.high <= 226 * 1.25 + 0.5, `${row.high}`);
  }
  for (const few of [[0.8], [1], [0.48], [0.8, 1], [0.48, 0.48], [1, 1, 1], [0.8, 0.8, 0.48]]) assert.deepEqual(rowsOf(few, { width: 350 }).flatMap((row) => row.items).length, few.length);
  assert.equal(tiltOf("abc"), tiltOf("abc"));
  assert.ok(Math.abs(tiltOf("abd")) <= 1.6);
});
