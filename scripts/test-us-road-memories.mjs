// What they kept along the whole road (round 13): everything at its own day, in order, close when it was close, and the road
// never without an end.
import test from "node:test";
import assert from "node:assert/strict";
import { milestones } from "../src/world/me/us/milestones.js";
import { MOST, clockWords, daysApart, daysOf, halves, layKept, piecesAlong, standWords, standsOf, upNow, whenWords } from "../src/world/me/us/roadKept.js";
import { keyOf, rowsOf, sideIn, spotIn, steady } from "../src/world/me/us/roadRows.js";
import { WIDE, pointsOf } from "../src/world/me/us/roadWay.js";

const place = { lat: 51.5, lon: 0 };
const START = "2023-06-07";
const DAY = 86_400_000;
const sizes = (row) => (row.big ? { w: 136, h: 128, foot: 10 } : { w: 66, h: 61, foot: 5 });
const on = (n) => new Date(Date.parse(`${START}T12:00:00Z`) + (n - 1) * DAY).toISOString().slice(0, 10);
let seed = 7;
const luck = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let id = 0;
const memory = (n, parts = ["image"], hour = 12) => ({ parent: `m${String((id += 1)).padStart(4, "0")}`, kind: "message", createdAt: "2030-01-01T00:00:00Z", snapshot: { kind: "image", sender: id % 2 ? "me" : "them", at: `${on(n)}T${String(hour).padStart(2, "0")}:00:00Z`, media: { items: parts.map((type, part) => ({ type, part, duration: 9 })) } } });
const utc = (iso) => iso.slice(0, 10);
const roadOf = (day, memories, more = {}) => {
  const list = milestones(START, day + 400);
  const pictures = piecesAlong(memories, "me", utc);
  return { list, day, pictures, rows: rowsOf({ list, day, opened: more.opened ?? new Set(), place, pictures, sizes, sure: more.sure ?? "" }) };
};
const standsIn = (rows) => rows.flatMap((row, i) => (row.along ?? row.kept ?? []).map((stand) => ({ ...stand, i, row })));
const some = (n, day) => Array.from({ length: n }, () => memory(1 + Math.floor(luck() * day), luck() < 0.2 ? ["image", "video", "image"] : ["image"]));
const all = [
  ["none", 730, []], ["three in two years", 730, [memory(80), memory(400, ["video"]), memory(700)]],
  ["forty", 730, some(40, 730)], ["four hundred", 730, some(400, 730)], ["forty on one day", 730, Array.from({ length: 40 }, () => memory(341))],
  ["the first week", 6, some(9, 6)], ["the first day", 1, some(3, 1)], ["years of it", 2600, some(900, 2600)], ["before they began", 300, [memory(-40), memory(1), memory(2)]],
].flatMap(([name, day, memories]) => [new Set(), new Set(milestones(START, day + 400).map((m) => m.day))].map((opened) => ({ name, memories, ...roadOf(day, memories, { opened }) })));

test("each photo and film by itself, in the order it was sent, nothing else", () => {
  const bundle = memory(5, ["image", "video", "gif", "sticker", "image"]);
  const later = memory(5, ["image"], 13), word = { parent: "w", kind: "message", createdAt: "2023-06-08T00:00:00Z", snapshot: { kind: "text", body: "hi" } };
  const pieces = piecesAlong([later, word, bundle], "me", utc);
  assert.deepEqual(pieces.map((piece) => [piece.memory.parent, piece.item.part, piece.kind]), [[bundle.parent, 0, "photo"], [bundle.parent, 1, "video"], [bundle.parent, 4, "photo"], [later.parent, 0, "photo"]]);
  assert.ok(pieces.every((piece) => piece.on === on(5)));
  assert.deepEqual([pieces[0].mine, pieces[3].mine].sort(), [false, true]);
  const locked = { parent: "l", kind: "message", createdAt: "2023-06-08T00:00:00Z", snapshot: { kind: "image", locked: true } };
  assert.deepEqual(piecesAlong([locked], "me", utc), []);
});

test("every one stands on the road once, from day one up to today, in order", () => {
  for (const { name, pictures, rows } of all) {
    // The rows go down into the past; on one hill the older stands come first.
    const road = [...rows].reverse().flatMap((row) => (row.along ?? row.kept ?? []).flatMap((stand) => stand.pieces.map((piece) => piece.key)));
    assert.deepEqual(road, pictures.map((piece) => piece.key), name);
  }
});

test("between the places it belongs between, and on the day of a place at that place", () => {
  for (const { name, day, rows } of all)
    rows.forEach((row, i) => {
      if (row.kept) assert.ok(row.kept.length === 1 && row.kept[0].from === row.date && row.kept[0].to === row.date, name);
      if (!row.along) return;
      const [above, below] = [rows[i - 1], rows[i + 1]];
      assert.ok(!above?.along && !below.along, "never two hills of them next to each other");
      for (const { from, to } of row.along) {
        if (below.day !== 1) assert.ok(from >= below.from, `${name}: ${from} is over ${below.from}`);
        assert.ok(to < (above ? above.from : on(day + 1)), `${name}: ${to} is under ${above?.from}`);
      }
    });
});

test("a day is never torn apart, and a stand says what's on it", () => {
  for (const { rows } of all) {
    const seen = new Set();
    for (const stand of standsIn(rows)) for (const { on: day } of daysOf(stand.pieces)) assert.ok(!seen.has(day) && seen.add(day) && day >= stand.from && day <= stand.to);
  }
  const { rows } = all.find((one) => one.name === "forty on one day");
  const [stand, ...others] = standsIn(rows);
  assert.ok(!others.length && stand.pieces.length === 40);
});

test("where there are very many the road grows, but not without an end", () => {
  const high = (rows) => rows.reduce((sum, row) => sum + row.h, 0);
  const plain = high(all.find((one) => one.name === "none").rows);
  assert.ok(high(all.find((one) => one.name === "three in two years").rows) < plain * 1.1);
  for (const { rows } of all) for (const row of rows) if (row.along) assert.ok(row.along.length <= MOST && row.h < 290);
  assert.ok(high(roadOf(730, some(400, 730)).rows) < plain * 2);
  assert.ok(Math.abs(high(roadOf(730, some(4000, 730)).rows) - high(roadOf(730, some(400, 730)).rows)) < plain * 0.12, "ten times as many are no longer way");
});

test("those that share a stack were close to each other", () => {
  const days = daysOf([1, 2, 3, 40, 41, 80, 120, 160, 200].map((n, i) => ({ key: i, on: on(n) })));
  assert.deepEqual(standsOf(days, 6).map((stand) => stand.pieces.length), [3, 2, 1, 1, 1, 1]);
  assert.deepEqual(standsOf(days.slice(0, 3)).map((stand) => stand.pieces.length), [1, 1, 1]);
  // Parted where the longest time lies between them, at most three on a line.
  assert.deepEqual(halves(standsOf(daysOf([1, 2, 50, 51].map((n) => ({ on: on(n) }))))).map((half) => half.length), [2, 2]);
  assert.deepEqual(halves(standsOf(daysOf([1, 50, 51, 52].map((n) => ({ on: on(n) }))))).map((half) => half.length), [1, 3]);
  for (let n = 2; n <= MOST; n += 1) assert.ok(halves(standsOf(daysOf(Array.from({ length: n }, (_, i) => ({ on: on(1 + i * 9) }))))).every((half) => half.length >= 1 && half.length <= 3));
});

test("they stand beside the road, on the page, the newer ones higher, further apart when more time lies between", () => {
  for (const { name, rows } of all)
    rows.forEach((row, i) => {
      if (!row.along) return;
      const [x, before, after] = [sideIn(rows, i), spotIn(rows, i - 1), spotIn(rows, i + 1)];
      const spots = layKept(row, x, before, after);
      const road = pointsOf(x, row.h, 0, before, after, 3);
      for (const { x: mid, y, w } of spots) {
        assert.ok(mid - w / 2 >= 6 && mid + w / 2 <= WIDE - 6, `${name}: on the page`);
        assert.ok(y + 8 < row.h && y > 90, `${name}: on its hill`);
        const near = Math.min(...road.filter(([, py]) => py > y - 78 && py < y).map(([px]) => Math.abs(px - mid)));
        assert.ok(near > w / 2 + 13, `${name}: ${Math.round(near)} from the road with ${w} wide`);
      }
      if (spots.length > 1) assert.ok(spots[0].y < spots[1].y && spots[0].side !== spots[1].side && spots[0].stands[0].from > spots[1].stands.at(-1).to);
    });
  const lay = (older, newer) => { const row = { since: on(1), until: on(101), halves: [[{ from: on(older), to: on(older) }], [{ from: on(newer), to: on(newer) }]] }; const [up, low] = layKept({ ...row, h: 190 }, 195, { x: 114, h: 160, low: 0 }, { x: 276, h: 160, low: 0 }); return [up.y, low.y]; };
  assert.ok(lay(10, 90)[1] - lay(10, 90)[0] > lay(48, 52)[1] - lay(48, 52)[0]);
  assert.ok(lay(10, 20)[0] > lay(10, 90)[0], "long before the place above: further below it");
});

test("while some are still to come only the road that's complete has any", () => {
  const memories = some(80, 700);
  const { rows } = roadOf(730, memories, { sure: on(400) });
  const whole = roadOf(730, memories).rows;
  for (const { from } of standsIn(rows)) assert.ok(from > on(400));
  // … and what's there already stays as it is when the others come.
  const above = rows.slice(0, rows.findIndex((row) => row.from <= on(400) && !row.along)).map(keyOf);
  assert.deepEqual(whole.slice(0, above.length).map(keyOf), above);
});

test("a hill that didn't change is the very same one, so it isn't drawn again", () => {
  const memories = some(60, 700);
  const had = roadOf(730, memories).rows;
  assert.ok(steady(roadOf(730, memories).rows, had).every((row, i) => row === had[i]));
  const more = steady(roadOf(730, [...memories, memory(500)]).rows, had);
  assert.ok(more.filter((row) => !had.includes(row)).length <= 4);
  assert.equal(new Set(more.map(keyOf)).size, more.length, "each has its own name");
});

test("the words", () => {
  assert.equal(whenWords({ from: "2026-11-12", to: "2026-11-12" }), "12 nov");
  assert.equal(whenWords({ from: "2026-09-03", to: "2026-09-09" }), "3–9 sep");
  assert.equal(whenWords({ from: "2026-10-30", to: "2026-11-02" }), "oct – nov");
  assert.equal(standWords({ from: "2026-11-12", to: "2026-11-12", pieces: [{ kind: "photo" }, { kind: "photo" }, { kind: "video" }] }), "2 photos and a video you kept, from 12 november 2026");
  assert.deepEqual([9, 71, 605, 0, undefined].map(clockWords), ["0:09", "1:11", "10:05", "", ""]);
});

test("which one is up, by what the viewer asks for: the page's own way and the phone's", () => {
  assert.equal(upNow([7, 7], 6), 7); // the page: turned to it
  assert.equal(upNow([7], 7), 7); // … and on its way back
  assert.equal(upNow([7, 7, 5, 6, 7, 8, 9], 6), 7); // the phone's: turned to it, with those beside it
  assert.equal(upNow([5, 6, 7, 8, 9], 7), 7); // … its words are asked for again
  assert.equal(upNow([0, 1, 2], 0), 0);
  assert.equal(upNow([8], 7), 8);
});
