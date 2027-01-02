// A double tap calls the pet, and nothing else has to suffer for it: what's a call, what waits for the second tap and how long,
// what never does. node --test scripts/test-pet-call.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { BREEDS, breedOf } from "../src/world/pet/body/breeds.js";
import { bounds, planned } from "../src/world/pet/live/call.js";
import { AGAIN, Taps, kindOf, listenForCalls, waitFor } from "../src/world/pet/live/callTap.js";
import { Life } from "../src/world/pet/live/life.js";

const tap = (taps, x, y, t, kind = "page", held = 80) => (taps.down(1, x, y, t, kind), taps.up(1, x, y, t + held));

test("two short taps in the same place are a call", () => {
  const taps = new Taps();
  assert.equal(tap(taps, 100, 300, 0), "tap");
  assert.equal(tap(taps, 112, 308, 210), "call");
  // More of them right behind it are still the same call, then it's over.
  assert.equal(tap(taps, 110, 306, 420), "more");
  assert.equal(tap(taps, 110, 306, 1400), "tap");
});
test("too late, too far, too long, a scroll, two fingers, a thing with a double tap of its own: no call", () => {
  for (const second of [[100, 300, 81 + AGAIN], [140, 300, 200], [100, 300, 200, "own"]]) {
    const taps = new Taps();
    tap(taps, 100, 300, 0);
    assert.notEqual(tap(taps, ...second), "call", JSON.stringify(second));
  }
  let taps = new Taps();
  tap(taps, 100, 300, 0);
  assert.equal(tap(taps, 100, 300, 200, "page", 500), null);
  taps = new Taps();
  tap(taps, 100, 300, 0, "own");
  assert.equal(tap(taps, 100, 300, 200), "tap");
  taps = new Taps();
  tap(taps, 100, 300, 0);
  assert.equal(taps.down(1, 100, 300, 200, "page"), true);
  assert.equal(taps.move(1, 100, 330), true);
  assert.equal(taps.up(1, 100, 330, 260), null);
  taps = new Taps();
  tap(taps, 100, 300, 0);
  taps.down(1, 100, 300, 200, "page");
  taps.down(2, 200, 300, 220, "page");
  assert.equal(taps.up(1, 100, 300, 260), null);
});
test("an opening waits less the longer the finger lay there, and never long", () => {
  assert.equal(waitFor(80), 160);
  assert.ok(waitFor(0) <= 170 && waitFor(400) === 110);
});

// ---------- on a page ----------
/** Just enough of an element: what it answers to, and what it lies in. */
class Thing extends EventTarget {
  constructor(name, parent = null) {
    super();
    Object.assign(this, { name, parent, isConnected: true, clicks: 0 });
  }
  matches(selector) {
    return selector.split(",").some((one) => one.trim() === this.name);
  }
  closest(selector) {
    for (let it = this; it; it = it.parent) if (it.matches(selector)) return it;
    return null;
  }
}
test("what a tap there means", () => {
  const card = new Thing("button");
  card.matches = (s) => s.split(",").some((one) => ["button", ".mm-tile"].includes(one.trim()));
  assert.equal(kindOf(new Thing("img", card)), "opens");
  assert.equal(kindOf(new Thing("button")), "own");
  assert.equal(kindOf(new Thing("a[href]")), "opens");
  assert.equal(kindOf(new Thing("a[href]", new Thing(".app-tabs"))), "own");
  assert.equal(kindOf(new Thing("span", new Thing("[role=dialog]"))), "own");
  assert.equal(kindOf(new Thing("p")), "page");
  assert.equal(kindOf(new Thing("canvas")), "own");
  assert.equal(kindOf(null), "page");
});

globalThis.MouseEvent ??= class extends Event {
  constructor(name, init) {
    super(name, init);
    Object.assign(this, { clientX: init.clientX, clientY: init.clientY, detail: init.detail });
  }
};
function page(here = true) {
  let now = 0;
  const on = { fns: {}, addEventListener: (name, fn) => (on.fns[name] = fn), removeEventListener: (name) => delete on.fns[name] };
  const calls = [];
  const how = [];
  const heard = listenForCalls({ here: () => here, call: (at, more) => (calls.push(at), how.push(more)), on, clock: () => now });
  const fire = (name, target, x, y, more) => {
    const event = { type: name, target, clientX: x, clientY: y, pointerId: 1, button: 0, isTrusted: true, stopped: false, preventDefault() {}, stopImmediatePropagation: () => (event.stopped = true), ...more };
    on.fns[name]?.(event);
    return event;
  };
  return {
    calls, how, heard, fire, go: (ms) => (now += ms),
    /** A whole tap. True: the thing itself got its click at once. */
    tap(target, x = 100, y = 300, held = 80) {
      fire("pointerdown", target, x, y);
      now += held;
      fire("pointerup", target, x, y);
      const click = fire("click", target, x, y);
      if (!click.stopped) target.clicks++;
      return !click.stopped;
    },
  };
}
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const link = () => {
  const one = new Thing("a[href]");
  one.addEventListener("click", () => one.clicks++);
  return one;
};

test("one tap on a card: it opens, once, a moment later. Two: nothing opens, and it's called", async () => {
  const p = page();
  const card = link();
  assert.equal(p.tap(card), false);
  await wait(230);
  assert.equal(card.clicks, 1);
  p.go(900);
  p.tap(card);
  p.go(120);
  p.tap(card);
  await wait(230);
  assert.equal(card.clicks, 1);
  assert.deepEqual(p.calls, [{ x: 100, y: 300 }]);
  p.heard.stop();
});
test("the second tap comes late, and the card is open by then: it's a call all the same, and what lies there now doesn't feel it", async () => {
  const p = page();
  const card = link();
  p.tap(card);
  await wait(200);
  assert.equal(card.clicks, 1, "it has opened");
  p.go(230);
  const sheet = new Thing("[role=dialog]");
  const down = p.fire("pointerdown", sheet, 104, 302);
  assert.ok(down.stopped);
  p.go(50);
  p.fire("pointerup", sheet, 104, 302);
  assert.ok(p.fire("click", sheet, 104, 302).stopped);
  assert.deepEqual([p.calls, p.how], [[{ x: 104, y: 302 }], [{ card: true, opened: true, stays: false, step: null }]]);
  // Later than that, or somewhere else, it's a finger on what has opened.
  for (const [ms, x] of [[AGAIN + 40, 100], [200, 180]]) {
    p.go(2000);
    p.tap(card);
    await wait(200);
    p.go(ms);
    assert.ok(!p.fire("pointerdown", sheet, x, 300).stopped);
    p.go(50);
    p.fire("pointerup", sheet, x, 300);
    assert.ok(!p.fire("click", sheet, x, 300).stopped);
  }
  assert.equal(p.calls.length, 1);
  p.heard.stop();
});
test("a letter nobody has read yet is never closed again", async () => {
  const p = page();
  const letter = link();
  letter.closest = ((was) => (selector) => was.call(letter, selector) ?? (selector.includes("[data-unread]") ? letter : null))(letter.closest);
  p.tap(letter);
  await wait(200);
  p.go(200);
  p.tap(new Thing("[role=dialog]"));
  assert.deepEqual(p.how, [{ card: true, opened: true, stays: true, step: null }]);
  p.heard.stop();
});
test("the pet isn't here: nothing waits, a double tap calls all the same", () => {
  const p = page(false);
  const card = link();
  assert.equal(p.tap(card), true);
  p.go(900);
  const bare = new Thing("p");
  p.tap(bare);
  p.go(120);
  p.tap(bare);
  assert.equal(p.calls.length, 1);
});
test("a card and at once something else: the card opens now; a scroll right behind it: it opens, too", () => {
  const p = page();
  const card = link();
  p.tap(card);
  p.go(60);
  p.fire("pointerdown", new Thing("p"), 300, 700);
  assert.equal(card.clicks, 1);
  p.go(900);
  p.fire("pointerup", new Thing("p"), 300, 700);
  p.go(900);
  p.tap(card);
  p.go(60);
  p.fire("pointerdown", card, 100, 300);
  assert.equal(card.clicks, 1);
  p.fire("pointermove", card, 100, 340);
  assert.equal(card.clicks, 2);
  assert.equal(p.calls.length, 0);
});
test("the bars and VoiceOver never wait", () => {
  const p = page();
  const tab = new Thing("a[href]", new Thing(".app-tabs"));
  assert.equal(p.tap(tab), true);
  p.go(100);
  assert.equal(p.tap(tab), true);
  assert.equal(p.calls.length, 0);
  // A click without a finger: VoiceOver, a key.
  p.go(900);
  assert.equal(p.fire("click", link(), 100, 300).stopped, false);
});

// ---------- where it goes ----------
const edge = (name, y, x0, x1) => ({ el: { name }, y, x0, x1 });
const GROUND = { el: null, y: 754, x0: 30, x1: 360 };
const [LOW, MID, SIDE, HIGH] = [edge("low", 600, 40, 350), edge("mid", 420, 40, 180), edge("side", 420, 220, 350), edge("high", 190, 40, 350)];
const LEVELS = [GROUND, LOW, MID, SIDE, HIGH];
const names = (to) => to.way.map((one) => one.el?.name ?? "ground").join(" ");

test("it goes to what's nearest to the finger, right under it", () => {
  const to = planned({ x: 300, y: 400 }, { levels: LEVELS, x: 80 });
  assert.equal(to.on, SIDE);
  assert.equal(to.x, 300);
  assert.equal(to.up, false);
  // Where the edge ends it stands at its end, not in the air.
  assert.equal(planned({ x: 208, y: 400 }, { levels: LEVELS, x: 80 }).x, 232);
  assert.equal(names(planned({ x: 120, y: 740 }, { levels: LEVELS, x: 300 })), "");
});
test("in one or two bounds", () => {
  assert.equal(names(planned({ x: 100, y: 580 }, { levels: LEVELS, x: 80 })), "low");
  const far = planned({ x: 300, y: 170 }, { levels: LEVELS, x: 80 });
  assert.equal(far.way.length, 2);
  assert.equal(far.way[1], HIGH);
  // And down again at once.
  assert.equal(names(planned({ x: 200, y: 740 }, { levels: [HIGH, GROUND, LOW, MID, SIDE], x: 200 })), "ground");
});
test("too high with nothing on the way: as near as it gets, and it looks up", () => {
  const sky = edge("sky", 110, 40, 350);
  const to = planned({ x: 100, y: 90 }, { levels: [GROUND, sky], x: 300 });
  assert.equal(to.up, true);
  assert.equal(to.on, GROUND);
  assert.equal(to.x, 100);
});
test("hungry it takes smaller bounds, weak it stays on the ground", () => {
  const low = planned({ x: 300, y: 400 }, { levels: LEVELS, x: 80, reach: "low" });
  assert.equal(low.way.length, 2);
  assert.ok(bounds({ y: 754, x: 80, el: null }, SIDE, [SIDE], true) === null);
  const weak = planned({ x: 300, y: 170 }, { levels: LEVELS, x: 80, reach: "ground" });
  assert.deepEqual([weak.way.length, weak.on, weak.x, weak.up], [0, GROUND, 300, true]);
  // (Up on a card: along it, or down, whatever is nearer.)
  assert.equal(names(planned({ x: 300, y: 170 }, { levels: [LOW, GROUND, HIGH], x: 80, reach: "ground" })), "");
  assert.equal(names(planned({ x: 300, y: 740 }, { levels: [LOW, GROUND, HIGH], x: 80, reach: "ground" })), "ground");
});
test("a page full of edges is worked out in no time", () => {
  const many = [GROUND, ...Array.from({ length: 60 }, (_, n) => edge(`e${n}`, 720 - n * 10, (n * 37) % 200, 200 + ((n * 53) % 170)))];
  const from = performance.now();
  for (let n = 0; n < 200; n++) planned({ x: (n * 31) % 390, y: 100 + ((n * 17) % 600) }, { levels: many, x: 200 });
  assert.ok((performance.now() - from) / 200 < 1, `${(performance.now() - from) / 200} ms each`);
});

// ---------- and it comes, in a life without a page ----------
const how = (body = "well", mood = "fine") => ({ body, mood, hours: { food: 20, water: 10, company: 3, play: 3 }, needs: {}, settled: false });
function begin(breed, state, x = 80) {
  const life = new Life(breedOf(breed), { hour: () => 14, x });
  life.room = { width: 390, height: 844, top: 92, tall: 662, base: 754, floor: 754, ledge: null, busy: [], ledges: LEVELS.slice(1), shut: false, asked: false };
  life.y = 754;
  life.setHow(state);
  for (let i = 0; i < 90; i++) life.tick(1 / 60);
  return life;
}
const live = (life, seconds, until) => {
  for (let i = 0; i < seconds * 60; i++) if ((life.tick(1 / 60), until?.())) return i / 60;
  return seconds;
};
for (const breed of Object.keys(BREEDS))
  test(`${breed} comes up onto that card, and stays a while`, () => {
    const life = begin(breed, how());
    life.call(300, 170);
    const took = live(life, 8, () => life.room.el === HIGH.el && !life.air && !life.goal && life.rig.end === "sit");
    assert.ok(took < 5, `${took} s`);
    assert.ok(Math.abs(life.x - 300) < 50, `${life.x}`);
    live(life, 6);
    assert.equal(life.room.el, HIGH.el);
  });
test("called again in the middle of a leap: the last one counts", () => {
  const life = begin("tabby", how());
  life.call(300, 170);
  live(life, 4, () => Boolean(life.air) && life.vy < -100);
  assert.ok(life.air);
  life.call(60, 740);
  live(life, 6, () => life.job !== "called");
  assert.equal(life.room.el ?? null, null);
  assert.ok(Math.abs(life.x - 60) < 50, `${life.x}`);
});
test("hungry it comes, too; weak it stays below; curled up it stays where it is", () => {
  const hungry = begin("corgi", how("hungry"));
  hungry.call(300, 400);
  live(hungry, 16, () => hungry.room.el === SIDE.el && !hungry.air);
  assert.equal(hungry.room.el, SIDE.el);
  const weak = begin("corgi", how("weak"), 200);
  live(weak, 3);
  const from = weak.x;
  weak.call(330, 400);
  live(weak, 30, () => Math.abs(weak.x - 330) < 50);
  assert.ok(Math.abs(weak.x - 330) < 50 && Math.abs(from - 330) > 60, `${from} to ${weak.x}`);
  assert.equal(weak.room.el ?? null, null);
  const curled = begin("tabby", how("curled"), 200);
  live(curled, 14); // (one foot after the other, onto its cushion)
  const [x, y] = [curled.x, curled.y];
  curled.call(330, 400);
  live(curled, 8);
  assert.ok(Math.abs(curled.x - x) < 1 && Math.abs(curled.y - y) < 1);
});
test("far down a page, up over one card onto the next: it leaps as high as that is, not by the whole page", () => {
  const PAGE = 1500;
  const LOW = { y: 520, x0: 30, x1: 360, el: { card: 1 } };
  const HIGH = { y: 250, x0: 30, x1: 360, el: { card: 2 } };
  const room = () => ({ width: 390, height: 844, top: 92, tall: 662, base: 754, floor: 754, ledge: null, busy: [], ledges: [LOW, HIGH], shut: false, asked: false });
  const life = new Life(breedOf("corgi"), { hour: () => 14, x: 200 });
  life.room = room();
  life.y = 754;
  let on = false;
  life.page = { on: () => (on ? 0 : ((on = true), PAGE)), off: () => ((on = false), { by: PAGE, room: room() }) };
  life.setHow({ body: "well", mood: "fine", hours: { food: 2, water: 2, company: 3, play: 3 }, needs: {}, settled: false });
  for (let i = 0; i < 90; i++) life.tick(1 / 60);
  life.call(200, 250);
  let top = Infinity, t = 0;
  for (; t < 9 * 60 && !(life.room.el === HIGH.el && !life.air); t++) life.tick(1 / 60), (top = Math.min(top, life.y - (on ? PAGE : 0)));
  assert.equal(life.room.el, HIGH.el);
  assert.ok(top > 120, `its highest: ${top}`);
  assert.ok(t < 5 * 60, `${t / 60} s`);
});
