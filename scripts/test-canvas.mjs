// The canvas's own rules (round 11): two fingers bring the page closer (lens.js), a line held still becomes a clean one
// (guess.js), shapes and stamps go to a phone as lines (strokes.js), and one step back is always one thing (pen.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeStroke } from "../shared/duo/drawing.js";
import { INKS, drawingBody, readDrawing } from "../src/world/draw/ink.js";
import { MOST, WHOLE, partOf, pinched, settled } from "../src/world/sketchbook/lens.js";
import { guess } from "../src/world/sketchbook/guess.js";
import { createPen } from "../src/world/sketchbook/pen.js";
import { PENS, pageWindow, toInk } from "../src/world/sketchbook/strokes.js";
import { SHAPES, STAMPS, boxOf } from "../src/world/studio/forms.js";

const room = { w: 375, h: 420 }, page = { x: 30, y: 20, w: 320, h: 380 };
const round = (cx, cy, rx, ry, wobble = 0) => Array.from({ length: 48 }, (_, i) => { const a = (i / 46) * Math.PI * 2 - 1; return [cx + Math.cos(a) * (rx + Math.sin(i * 2.3) * wobble), cy + Math.sin(a) * (ry + Math.cos(i * 1.7) * wobble)]; });
const kit = { tool: "ink", color: INKS[1], size: PENS[1], fill: true };
const drawn = (pen, points, more = {}) => { pen.begin([...points[0], 0], 0, { ...kit, ...more }); pen.move(points.slice(1).map(([x, y], i) => [x, y, (i + 1) * 12])); };

test("the point between two fingers stays under them", () => {
  const view = { z: 2, x: -100, y: -80 }, from = { x: 150, y: 200, d: 90 }, to = { x: 180, y: 170, d: 160 };
  const next = pinched(view, from, to);
  const under = [(from.x - view.x) / view.z, (from.y - view.y) / view.z];
  assert.ok(Math.abs(under[0] * next.z + next.x - to.x) < 1e-6 && Math.abs(under[1] * next.z + next.y - to.y) < 1e-6);
});

test("never smaller than the whole page, never closer than six times, and nobody loses it", () => {
  assert.equal(settled({ z: 0.7, x: 40, y: 40 }, page, room), WHOLE);
  assert.equal(settled({ z: 9, x: -900, y: -900 }, page, room).z, MOST);
  const lost = settled({ z: 3, x: 4000, y: -9000 }, page, room);
  assert.ok(page.x * 3 + lost.x < room.w / 2 && (page.y + page.h) * 3 + lost.y > room.h / 2);
});

test("close up the canvas shows a part of the page, and is never bigger than the stage", () => {
  const { box, win } = partOf({ z: 5, x: -700, y: -900 }, page, pageWindow(380 / 320), room);
  assert.ok(box.w <= room.w + 1 && box.h <= room.h + 1);
  assert.ok(Math.abs(win.w - (box.w * 800) / (page.w * 5)) < 0.01);
});

test("held still: a rough circle, box, heart and line come clean; a scribble stays a scribble", () => {
  assert.equal(guess(round(300, 300, 120, 118, 5)).kind, "ellipse");
  const box = [[100, 100], [250, 104], [400, 98], [404, 220], [398, 340], [250, 344], [102, 338], [98, 220], [101, 106]];
  assert.equal(guess(box).kind, "rectangle");
  const three = [[200, 100], [260, 200], [322, 298], [200, 304], [82, 300], [140, 200], [198, 104]];
  assert.equal(guess(three).kind, "triangle");
  assert.equal(guess([[100, 100], [200, 103], [300, 98], [420, 101]]).kind, "line");
  assert.equal(guess([[100, 100], [300, 140], [120, 200], [320, 240], [130, 300], [330, 330], [110, 110]]), null);
});

test("a clean one is two steps back: first as it was drawn, then gone", () => {
  const pen = createPen(), rough = round(300, 300, 120, 118, 5);
  drawn(pen, rough);
  const clean = guess(rough);
  pen.clean(clean.points, clean.kind);
  pen.end(700);
  assert.equal(pen.strokes.length, 1);
  assert.ok(pen.strokes[0].was, "it remembers how it was drawn");
  pen.undo();
  assert.deepEqual([pen.strokes.length, pen.strokes[0].was, pen.strokes[0].points.length], [1, undefined, rough.length]);
  pen.redo();
  assert.deepEqual([pen.strokes.length, Boolean(pen.strokes[0].was)], [1, true]);
  pen.undo();
  pen.undo();
  assert.equal(pen.strokes.length, 0);
});

test("a second finger takes the line back that the first one began", () => {
  const pen = createPen();
  drawn(pen, [[10, 10], [60, 60]]);
  pen.cancel();
  assert.deepEqual([pen.strokes.length, pen.busy], [0, false]);
});

test("a shape can be moved and turned until the next line; one step back takes it whole", () => {
  const pen = createPen();
  drawn(pen, [[100, 100], [240, 260]], { tool: "heart" });
  pen.end(300);
  assert.equal(pen.held?.tool, "heart");
  pen.adjust({ turn: 0.5, points: pen.held.points.map(([x, y, p]) => [x + 40, y, p]) });
  pen.settle();
  assert.equal(pen.strokes[0].turn, 0.5);
  assert.ok(boxOf(pen.strokes[0]).w > 40);
  drawn(pen, [[10, 10], [60, 60]]);
  assert.equal(pen.held, null);
  pen.end(600);
  pen.undo();
  pen.undo();
  assert.equal(pen.strokes.length, 0);
});

test("every shape and stamp goes to their phone as lines any version can read", () => {
  for (const { id } of [...SHAPES, ...STAMPS])
    for (const fill of [true, false]) {
      const form = { tool: id, color: INKS[1], size: PENS[1], fill, points: [[200, 200, 0.5], [420, 400, 0.5]], t: [0, 80], gap: 0, done: true };
      const { strokes } = toInk([form], pageWindow());
      assert.ok(strokes.length > 0, id);
      const read = readDrawing(drawingBody({ strokes, on: "lock", h: 2174 }));
      assert.equal(read.strokes.length, strokes.length, id);
      assert.ok(strokes.every((one) => decodeStroke(one).points.length > 0), id);
    }
});
