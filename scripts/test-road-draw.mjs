// What of the whole road is drawn next (src/world/me/us/roadNext.js).
import test from "node:test";
import assert from "node:assert/strict";
import { firstOnes, nextOf } from "../src/world/me/us/roadNext.js";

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
  assert.deepEqual(nextOf(down, ...view, 3, false), { key: "h18", what: "draw", now: true, off: 0, far: 933 });
});
test("nobody sees one that isn't there: whatever can be seen comes before everything else", () => {
  const all = road(40, (i) => ({ drawn: i !== 12, far: i === 9 }));
  for (const quiet of [true, false]) assert.equal(nextOf(all, ...view, 0, quiet).now, true);
});
test("far ones are put away, while it moves only very far ones, and come back long before they're seen", () => {
  const all = road(40, () => ({ drawn: true }));
  const away = (quiet) => nextOf(all, ...view, 0, quiet);
  assert.deepEqual([away(true).what, away(false).what], ["away", "away"]);
  assert.ok(away(true).off > 1500 && away(true).off < 1800);
  assert.ok(away(false).off > 3000);
  const back = road(40, (i) => ({ drawn: true, far: i > 16 }));
  assert.deepEqual([nextOf(back, ...view, 0, false).key, nextOf(back, ...view, 0, false).what], ["h17", "lay"]);
  assert.equal(nextOf(road(21, (i) => ({ drawn: true, far: i > 18 })), ...view, 0, false), null); // (1133 off: not yet …)
  assert.equal(nextOf(road(21, (i) => ({ drawn: true, far: i > 18 })), ...view, 2, false).key, "h19"); // (… but soon, as it's coming)
});
test("it always comes to an end, with everything drawn and only what's near laid out", () => {
  const all = road(60);
  let n = 0;
  for (let one; (one = nextOf(all, ...view, 0, true)); n += 1) {
    const it = all.find((x) => x.key === one.key);
    if (one.what === "draw") it.drawn = true;
    else it.far = one.what === "away";
    assert.ok(n < 400);
  }
  assert.ok(all.every((one) => one.drawn));
  assert.ok(all.every((one) => one.far === (Math.max(0, one.top - view[1], view[0] - one.foot) > 1500)));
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
