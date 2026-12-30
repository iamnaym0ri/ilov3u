// The whole road (round 8): one long way that nothing stands on, and a bridge wherever a stream crosses it.
import test from "node:test";
import assert from "node:assert/strict";
import { milestones } from "../src/world/me/us/milestones.js";
import { rowsOf, sideIn, spotIn } from "../src/world/me/us/roadRows.js";
import { WIDE, besideOf, pointsOf, wayOf } from "../src/world/me/us/roadWay.js";

const place = { lat: 51.5, lon: 0 };
const START = "2023-06-07";
// (As large as the largest of each kind: landmarks.jsx.)
const sizes = (row) => (row.big ? (row.mood === "year" ? { w: 156, h: 150, foot: 12 } : { w: 136, h: 128, foot: 10 }) : { w: 66, h: 61, foot: 5 });
const roads = [1, 3, 9, 45, 130, 420, 900, 1300, 2600].flatMap((day) => {
  const list = milestones(START, day + 400);
  return [new Set(), new Set(list.map((m) => m.day))].map((opened) => ({ day, rows: rowsOf({ list, day, opened, place, sizes }) }));
});
const pointsAt = (rows, i, from) => { const s = spotIn(rows, i); return pointsOf(sideIn(rows, i), rows[i].h, s.low, spotIn(rows, i - 1), spotIn(rows, i + 1), 3, from, s.high); };

test("the road goes on over every edge: a hill's last point is the next one's first", () => {
  for (const { rows } of roads)
    for (let i = 0; i + 2 < rows.length; i += 1) {
      const [end] = pointsAt(rows, i).filter((p) => p[1] > rows[i].h - 6 && p[1] <= rows[i].h + 6).sort((a, b) => Math.abs(a[1] - rows[i].h) - Math.abs(b[1] - rows[i].h));
      const [start] = pointsAt(rows, i + 1).sort((a, b) => Math.abs(a[1] - (end[1] - rows[i].h)) - Math.abs(b[1] - (end[1] - rows[i].h)));
      assert.ok(Math.abs(end[0] - start[0]) < 6, `${end[0]} and ${start[0]} at ${i}`);
    }
});

test("nothing that stands beside the road stands on it", () => {
  const bad = [];
  for (const { day, rows } of roads)
    for (let i = 0; i + 1 < rows.length; i += 1) {
      const row = rows[i];
      if (row.fold) continue;
      const x = sideIn(rows, i);
      const dir = x > WIDE / 2 ? -1 : 1;
      const { w, h, foot } = row.size;
      const [mid, top] = [x + dir * besideOf(row), row.h / 2 + 19 - h + foot];
      const most = Math.max(0, ...pointsAt(rows, i).filter(([, y]) => y > top + h * 0.2 && y < top + h * 0.8).map(([px]) => w / 2 + 12 - Math.abs(px - mid)));
      if (most > 12) bad.push(`${day}: ${row.label} ${Math.round(most)}`);
    }
  assert.deepEqual(bad, []);
});

test("a stream has a bridge, streams keep apart, and a long enough road has some", () => {
  for (const { day, rows } of roads) {
    const fords = rows.map((row, i) => (row.ford ? i : -1)).filter((i) => i >= 0);
    for (const i of fords) assert.ok(rows[i - 1].brook && !rows[i].newSeason && !rows[i].fold && !rows[i - 1].fold && i < rows.length - 1);
    assert.equal(rows.filter((row) => row.brook).length, fords.length);
    assert.ok(fords.every((i, k) => !k || i - fords[k - 1] >= 3));
    if (day >= 45) assert.ok(fords.length > 0 || rows.some((row) => row.fold), `none in ${day} days`);
  }
});

test("the way is one line without a gap", () => {
  const { rows } = roads.at(-1);
  for (let i = 0; i + 1 < rows.length; i += 1) assert.equal(wayOf(sideIn(rows, i), rows[i].h, spotIn(rows, i).low, spotIn(rows, i - 1), spotIn(rows, i + 1)).match(/M/g).length, 1);
});
