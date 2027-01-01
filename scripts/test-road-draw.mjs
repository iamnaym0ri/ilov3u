// What of the whole road is drawn next (src/world/me/us/roadNext.js).
import test from "node:test";
import assert from "node:assert/strict";
import { firstOnes, nextOf, speedOf } from "../src/world/me/us/roadNext.js";

const road = (n, more = () => ({})) => Array.from({ length: n }, (_, i) => ({ key: `h${i}`, top: i * 200, foot: i * 200 + 200, drawn: false, old: false, far: false, ...more(i) }));
const view = [2000, 2667];

test("in the quiet the nearest one comes first, up or down the road", () => {
  const all = road(40, (i) => ({ drawn: i >= 7 && i <= 15 }));
  const one = nextOf(all, ...view, 0, true);
  assert.deepEqual([one.key, one.what, one.now, one.off], ["h16", "draw", false, 533]); // (h6 is 600 off)
});
test("while it moves only what's about to be seen is drawn, and further ahead the faster it goes", () => {
  const all = road(40, (i) => ({ drawn: i >= 8 && i <= 17 }));
  assert.equal(nextOf(all, ...view, 0, false)?.key, "h7");
  const down = road(40, (i) => ({ drawn: i <= 17 }));
  assert.equal(nextOf(down, ...view, 0, false), null);
  assert.deepEqual(nextOf(down, ...view, 2, false), { key: "h18", what: "draw", now: true, off: 0, far: 933 });
});
/** Which ones it makes, one after another, `speed` points a ms, on a phone that needs `takes` ms for one. */
const orderOf = (all, at, speed, takes, n) => {
  const order = [];
  for (let one; order.length < n && (one = nextOf(all, ...at, speed, false, takes)); order.push(+one.key.slice(1))) all.find((x) => x.key === one.key).drawn = true;
  return order;
};
test("under a hard flick the nearest that can still be ready comes first, and what would be too late comes last", () => {
  // (At 6 points a ms, 50 ms for one: what's less than 300 points away would be in sight before it's there. h14 begins at 2800, h15 at 3000.)
  const order = orderOf(road(60, (i) => ({ drawn: i < 12 })), view, 6, 50, 40);
  assert.deepEqual(order.slice(0, 4), [15, 16, 17, 18]);
  assert.ok(order.includes(28), "all the way to where the flick ends");
  assert.deepEqual(order.slice(-3).sort((a, b) => a - b), [12, 13, 14]);
  // (A faster phone begins nearer, and up the road it's just the same.)
  assert.equal(orderOf(road(60, (i) => ({ drawn: i < 12 })), view, 6, 16, 1)[0], 14);
  assert.deepEqual(orderOf(road(60, (i) => ({ drawn: i > 33 })), [6000, 6667], -6, 50, 3), [27, 26, 25]);
});
test("once it's slow enough to be looked at, what's in sight comes first again", () => {
  assert.equal(orderOf(road(60, (i) => ({ drawn: i < 12 })), view, 2, 50, 1)[0], 12);
});
test("how fast a flick goes, and so where it ends, comes out the same however long the page was busy", () => {
  const where = (t) => 10 * 500 * (1 - Math.exp(-t / 500)); // (10 points a ms, as an iPhone slows it down)
  for (const gap of [8, 60, 300, 700]) {
    const end = where(400 + gap) + speedOf(where(400 + gap) - where(400), gap) * 500;
    assert.ok(Math.abs(end - 5000) < 1, `${gap} ms: ${end}`);
  }
  assert.ok(Math.abs(speedOf(20, 5000)) < 0.01, "after a rest it's as good as still");
});
test("nobody sees one that isn't there: whatever can be seen comes before everything else", () => {
  const all = road(40, (i) => ({ drawn: i !== 12, far: i === 9 }));
  for (const quiet of [true, false]) assert.equal(nextOf(all, ...view, 0, quiet).now, true);
});
test("far ones are put away, while it moves only very far ones, and come back long before they're seen", () => {
  const all = road(80, () => ({ drawn: true }));
  const away = (quiet) => nextOf(all, ...view, 0, quiet);
  assert.deepEqual([away(true).what, away(false).what], ["away", "away"]);
  assert.ok(away(true).off > 4800 && away(true).off < 5100);
  assert.ok(away(false).off > 9600);
  const back = road(40, (i) => ({ drawn: true, far: i > 16 }));
  assert.deepEqual([nextOf(back, ...view, 0, false).key, nextOf(back, ...view, 0, false).what], ["h17", "lay"]);
  assert.equal(nextOf(road(21, (i) => ({ drawn: true, far: i > 18 })), ...view, 0, false), null); // (1133 off: not yet …)
  assert.equal(nextOf(road(21, (i) => ({ drawn: true, far: i > 18 })), ...view, 2, false).key, "h19"); // (… but soon, as it's coming)
});
test("it always comes to an end, with everything drawn and what a flick can reach laid out", () => {
  const all = road(60);
  let n = 0;
  for (let one; (one = nextOf(all, ...view, 0, true)); n += 1) {
    const it = all.find((x) => x.key === one.key);
    if (one.what === "draw") it.drawn = true;
    else it.far = one.what === "away";
    assert.ok(n < 400);
  }
  assert.ok(all.every((one) => one.drawn));
  assert.ok(all.every((one) => one.far === (Math.max(0, one.top - view[1], view[0] - one.foot) > 4800)));
});
test("a new light goes from where one looks outwards", () => {
  const all = road(40, () => ({ drawn: true, old: true }));
  const one = nextOf(all, ...view, 0, true);
  assert.deepEqual([one.what, one.now], ["draw", true]);
});
test("as it opens: as many as can be seen, at least one", () => {
  const rows = [325, 193, 215, 230].map((h) => ({ h }));
  assert.equal(firstOnes(rows, 0.96, 667), 2);
  assert.equal(firstOnes(rows, 1, 932), 2);
  assert.equal(firstOnes(rows.slice(0, 1), 1, 932), 1);
});
