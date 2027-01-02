// Where it goes: the whole screen is its playground. Seven times in ten it keeps clear of what somebody may want, three times it goes
// where it likes, and on something it's only visiting. node --test scripts/test-pet-places.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { BREEDS, breedOf } from "../src/world/pet/body/breeds.js";
import { REACH } from "../src/world/pet/body/reach.js";
import { Life } from "../src/world/pet/live/life.js";
import { isTap, press, thingAt } from "../src/world/pet/live/page.js";
import { boxesAt, covers, fitsAt, peekFrom, shapeOf, shuffled, spotFor } from "../src/world/pet/live/places.js";

const FRAME = 1 / 60;
const U = 0.72;
const how = (body = "well", mood = "fine") => ({ body, mood, hours: { food: 20, water: 10, company: 3, play: 3 }, needs: {}, settled: false });
const room = (busy = [], ledges = []) => ({ width: 390, height: 844, top: 92, tall: 662, base: 754, floor: 754, ledge: null, busy, ledges, shut: false, asked: false });
/** The same chances every time. */
function lucky(seed, run) {
  const was = Math.random;
  let s = seed * 7919 + 1;
  Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  try {
    return run();
  } finally {
    Math.random = was;
  }
}
/** A page as they are: words, buttons, two faces (and room on top of them), cards from the ground up to the top bar. */
const PAGE = () => room(
  [[20, 700, 96, 726], [240, 716, 300, 744], [44, 640, 170, 662], [60, 566, 210, 590], [250, 560, 340, 604], [44, 430, 200, 470], [220, 395, 372, 440], [30, 150, 160, 262], [232, 150, 362, 262], [60, 300, 330, 330], [44, 500, 330, 520]],
  [{ y: 680, x0: 56, x1: 334 }, { y: 552, x0: 42, x1: 348 }, { y: 474, x0: 60, x1: 150 }, { y: 385, x0: 42, x1: 348 }, { y: 268, x0: 80, x1: 310 }, { y: 190, x0: 170, x1: 220 }, { y: 147, x0: 89, x1: 101 }, { y: 147, x0: 291, x1: 303 }].map((one, n) => ({ ...one, el: { name: `card ${n}` } })),
);
/** A whole row of words over the ground. */
const FULL = [[0, 690, 390, 720]];
const EDGE = { el: { name: "a card" }, y: 560, x0: 42, x1: 348 };
function begin(breed, page, state = how()) {
  const life = new Life(breedOf(breed), { hour: () => 14, x: 200 });
  life.room = page;
  life.y = page.floor;
  life.setHow(state);
  return life;
}
const live = (life, seconds, each) => {
  for (let i = 0; i < seconds * 60; i++) life.tick(FRAME), each?.(i);
};
const TAKES = { sit: "neat", lie: "lie", chin: "lie", loaf: "small", curl: "small", side: "big", back: "big" };
/** It rests: nothing moves it from one place to another. */
const resting = (life) => !life.goal && !life.air && !life.target && !life.rig.walking && !life.rig.way.length && TAKES[life.rig.end];

test("every breed is measured", () => assert.deepEqual(Object.keys(REACH).sort(), Object.keys(BREEDS).sort()));

test("a shape turns with it, and its bowl has to be in the picture", () => {
  const shape = shapeOf(breedOf("corgi"), "weak");
  const [right, left] = [boxesAt(shape, 100, 700, 1, 1), boxesAt(shape, 100, 700, -1, 1)];
  assert.equal(right[0][2] - 100, 100 - left[0][0]);
  assert.ok(fitsAt(shape, { x: 200, y: 700, dir: 1, u: U, busy: [], wide: 390 }));
  assert.ok(!fitsAt(shape, { x: 360, y: 700, dir: 1, u: U, busy: [], wide: 390 }));
  assert.ok(fitsAt(shape, { x: 360, y: 700, dir: -1, u: U, busy: [], wide: 390 }));
});

test("the nearest free place, with a little air, looking the way it fits", () => {
  const shapes = [shapeOf(breedOf("tabby"), "neat")];
  const words = [[150, 700, 260, 730]];
  const at = spotFor(shapes, { y: 754, x0: 30, x1: 360, busy: words, near: 200, u: U });
  assert.ok(at && !covers(boxesAt(shapes[0], at.x, 754, at.dir, U), words, 3));
  assert.equal(spotFor(shapes, { y: 754, x0: 30, x1: 360, busy: FULL, near: 200, u: U }), null);
  // (Words higher than its ears are in nobody's way.)
  assert.equal(spotFor(shapes, { y: 754, x0: 30, x1: 360, busy: [[0, 600, 390, 640]], near: 200, u: U }).x, 200);
});

test("the ground first, then an edge, then the side", () => {
  assert.equal(begin("corgi", room([], [EDGE])).find().on.el, null);
  assert.equal(begin("corgi", room(FULL, [EDGE])).find().on.el, EDGE.el);
  assert.equal(begin("corgi", room(FULL, [])).find(), null);
  // Weak it doesn't jump any more.
  assert.equal(begin("corgi", room(FULL, [EDGE]), how("weak")).find(), null);
});

test("a careful card: up onto the card where there's room, and it stays there", () => {
  const life = begin("tabby", room(FULL, [EDGE]));
  life.draw = () => "c";
  live(life, 12);
  assert.equal(life.room.el, EDGE.el);
  assert.equal(life.y, 560);
  assert.ok(life.x >= 42 && life.x <= 348 && !life.misplaced);
});

test("nowhere at all: only its face looks in, for as long as it's careful", () => {
  for (const state of [how(), how("hungry"), how("weak"), how("curled"), how("well", "huddled"), how("well", "hiding")]) {
    const life = begin("golden", room(FULL), state);
    life.draw = () => "c";
    live(life, 25);
    assert.ok(life.aside, `${state.body} ${state.mood}`);
    assert.ok(life.x < 4 || life.x > 386, `${state.body} ${state.mood}: ${life.x}`);
  }
  // A free card: in it comes all the same, for a visit.
  const life = begin("golden", room(FULL));
  life.draw = () => "c";
  live(life, 12);
  assert.ok(life.aside);
  life.draw = () => "f";
  let inside = false;
  live(life, 40, () => (inside ||= resting(life) && !life.aside && life.misplaced && life.x > 20 && life.x < 370));
  assert.ok(inside);
});

// ---------- seven in ten ----------
test("a pack of ten: seven careful ones, three free ones, never three free ones running", () =>
  lucky(5, () => {
    let all = "";
    for (let n = 0; n < 2000; n++) {
      const pack = shuffled(all.slice(-2));
      assert.equal(pack.filter((one) => one === "f").length, 3);
      all += pack.join("");
    }
    assert.ok(!all.includes("fff"));
    // Every place in the pack is as likely to be a free one.
    for (let at = 0; at < 10; at++) assert.ok(Math.abs([...all].filter((one, n) => n % 10 === at && one === "f").length / 2000 - 0.3) < 0.05, `card ${at}`);
  }));

test("seven choices in ten keep clear of everything, whatever the chances: a careful one covers nothing, with some air", () => {
  const sum = { careful: 0, free: 0, onSomething: 0 };
  for (let seed = 1; seed <= 24; seed++)
    lucky(seed, () => {
      const life = begin(["corgi", "tabby", "golden", "british"][seed % 4], PAGE());
      const mine = { careful: 0, free: 0 };
      const somewhere = life.somewhere.bind(life);
      life.somewhere = (free) => {
        const to = somewhere(free);
        mine[free ? "free" : "careful"]++;
        if (!to) return to;
        const covered = to.want ? !to.want.every((kind) => fitsAt(life.shape(kind), { x: to.x, y: to.on.y, dir: to.dir, u: life.scale, busy: life.room.busy, wide: 390, pad: 3.9 })) : !fitsAt(life.shape("neat"), { x: to.x, y: to.on.y, dir: to.dir, u: life.scale, busy: life.room.busy, wide: 390 });
        if (free) sum.onSomething += covered;
        else assert.ok(!covered, `seed ${seed}: careful, and it covers something at ${to.x.toFixed()}, ${to.on.y}`);
        return to;
      };
      live(life, 60 * 25);
      const share = mine.careful / (mine.careful + mine.free);
      assert.ok(mine.careful + mine.free > 30, `it does go somewhere: ${mine.careful + mine.free} times`);
      assert.ok(share > 0.58 && share < 0.82, `seed ${seed}: ${share.toFixed(2)}`);
      sum.careful += mine.careful;
      sum.free += mine.free;
    });
  const share = sum.careful / (sum.careful + sum.free);
  assert.ok(Math.abs(share - 0.7) < 0.02, `${share.toFixed(3)} of ${sum.careful + sum.free}`);
  assert.ok(sum.onSomething / sum.free > 0.4, `a free one does go onto things: ${(sum.onSomething / sum.free).toFixed(2)}`);
});

// ---------- a visitor ----------
test("on something it's a visitor: 5 to 12 seconds, awake, without a toy, a bowl or a bed", () => {
  const visits = [];
  for (let seed = 1; seed <= 16; seed++)
    lucky(seed, () => {
      const life = begin(["corgi", "tabby", "golden", "british"][seed % 4], PAGE(), how("well", seed % 5 ? "fine" : "seeks"));
      let since = null;
      live(life, 60 * 20, () => {
        const there = life.visit != null && !life.goal && !life.air && !life.target && !life.aside && life.misplaced;
        if (there) {
          since ??= life.time;
          assert.ok(!life.rig.sleeps, "it doesn't sleep there");
          for (const key of ["ball", "yarn", "bowl", "basket", "cushion"]) assert.ok(!life.toys[key]?.want, `no ${key} there`);
          assert.ok(!["side", "back", "curl"].includes(life.rig.end), life.rig.end);
        } else if (since != null) {
          visits.push(life.time - since);
          since = null;
        }
      });
    });
  // (The others looked up, and went.)
  const long = visits.filter((s) => s > 3);
  assert.ok(long.length > 100, `${long.length}`);
  assert.ok(Math.max(...long) < 12.5, `the longest: ${Math.max(...long).toFixed(1)} s`);
  assert.ok(long.filter((s) => s < 4.8).length / long.length < 0.06, `too short: ${long.filter((s) => s < 4.8).map((s) => s.toFixed(1))}`);
});

test("something comes to lie under it: it doesn't jump up. Seven times it looks about first and goes, three times it stays a little", () => {
  let [stays, goes] = [0, 0];
  for (let seed = 1; seed <= 120; seed++)
    lucky(seed, () => {
      const life = begin("corgi", room([], []));
      live(life, 3);
      life.next();
      live(life, 0.5);
      life.room = room([[life.x - 60, 690, life.x + 60, 730]]);
      const from = life.time;
      life.next(); // (as the page does: PetLayer.jsx, `measure`)
      let off = null;
      live(life, 14, () => (off ??= life.goal || life.target ? life.time - from : null));
      assert.ok(off > 0.45 && off < 12.5, `seed ${seed}: ${off}`);
      if (off > 4.8) stays++;
      else goes++;
    });
  assert.ok(stays / 120 > 0.18 && stays / 120 < 0.42, `${stays} of ${stays + goes}`);
});

// ---------- the whole screen ----------
test("every third of the page gets its visits, and it never takes a leap it can't", () => {
  const seen = [0, 0, 0];
  let most = 0;
  for (let seed = 1; seed <= 12; seed++)
    lucky(seed, () => {
      const life = begin(["corgi", "tabby"][seed % 2], PAGE());
      const jump = life.jump.bind(life);
      life.jump = (x, up, more) => ((most = Math.max(most, life.y - life.room.floor)), jump(x, up, more));
      const mine = [0, 0, 0];
      live(life, 60 * 15, () => resting(life) && !life.aside && mine[Math.min(2, Math.floor(((754 - life.y) / 662) * 3))]++);
      assert.ok(mine[2] > 0, `seed ${seed} never came to the top`);
      mine.forEach((n, k) => (seen[k] += n));
    });
  const all = seen[0] + seen[1] + seen[2];
  assert.ok(seen.every((n) => n / all > 0.12), seen.map((n) => (n / all).toFixed(2)).join(" "));
  assert.ok(most <= 230, `${most}`);
});

test("it rests, too: most of the time it goes nowhere", () =>
  lucky(3, () => {
    const life = begin("corgi", PAGE());
    let [moving, times, was] = [0, 0, false];
    live(life, 60 * 30, () => {
      const now = Boolean(life.target);
      moving += now;
      times += now && !was;
      was = now;
    });
    assert.ok(moving / (60 * 60 * 30) < 0.3, `${(moving / 108000).toFixed(2)} of the time on its way`);
    assert.ok(times / 30 > 1.4 && times / 30 < 5, `${(times / 30).toFixed(1)} times a minute`);
  }));

test("its card is scrolled away: it comes in from the nearer side, straight to where it wants to be", () => {
  for (let seed = 1; seed <= 30; seed++)
    lucky(seed, () => {
      const life = begin(["corgi", "tabby"][seed % 2], PAGE());
      const cards = [];
      const draw = life.draw.bind(life);
      life.draw = () => (cards.push(draw()), cards.at(-1));
      life.comeIn();
      assert.ok(life.x === -60 || life.x === 450);
      live(life, 1);
      const to = life.target;
      assert.ok(to && Math.abs(to.x - life.x) < 270);
      if (cards[0] === "c") assert.ok(to.want);
      live(life, 25, () => assert.ok(life.x > -62 && life.x < 452));
      assert.ok(life.x > 20 && life.x < 370);
    });
});

test("when it gets hungry in the middle of a leap it lands first, and then goes where it's in nobody's way", () => {
  let many = 0;
  for (let seed = 1; seed <= 60; seed++)
    lucky(seed, () => {
      const life = begin(["corgi", "tabby"][seed % 2], PAGE());
      for (let n = 0; n < 30 * 120 && !life.air; n++) life.tick(1 / 30);
      for (let n = 0; n < seed % 9; n++) life.tick(1 / 30);
      if (!life.air) return;
      many++;
      life.setHow({ body: "hungry", mood: "fine", hours: { food: 20, water: 10, company: 3, play: 3 }, needs: {}, settled: false });
      live(life, 20);
      for (let n = 0; n < 600 && (life.target || life.air); n++) life.tick(1 / 30);
      assert.ok(!life.misplaced, `seed ${seed}: ${life.rig.end}`);
      assert.ok(!["land", "crouch", "leap", "drop"].includes(life.rig.end), life.rig.end);
    });
  assert.ok(many > 40, String(many));
});

test("while somebody leafs through the page it makes short ways only: no climbing, and it doesn't set off just because it wants to", () => {
  let stayed = 0;
  for (let seed = 1; seed <= 70; seed++)
    lucky(seed, () => {
      const life = begin(["corgi", "tabby"][seed % 2], PAGE());
      live(life, 3);
      life.leafed();
      assert.ok(!life.leafing, "once is nothing");
      live(life, 8);
      life.leafed();
      assert.ok(life.leafing);
      const from = life.y;
      for (const free of [true, false]) {
        const to = life.somewhere(free);
        if (to?.on.el) assert.ok(Math.abs(to.on.y - from) <= 230);
      }
      if (!life.misplaced && !life.target && !life.aside && !life.air) {
        life.rests = 0;
        stayed++;
        const [x, y] = [life.x, life.y];
        // (A few steps to have a sniff are fine.)
        live(life, 8, () => assert.ok(life.y === y && Math.abs(life.x - x) < 100, "it stays about where it is"));
        live(life, 2);
      } else live(life, 10);
      assert.ok(!life.leafing, "they've stayed: everything is open to it again");
    });
  assert.ok(stayed > 10, String(stayed));
});

// ---------- always careful ----------
for (const breed of ["dachshund", "corgi", "golden", "longhair", "british"])
  test(`${breed}: not well, told to stay, or a question on the page: never resting on anything`, () => {
    const words = [[20, 700, 96, 726], [240, 716, 300, 744], [0, 640, 390, 662]];
    const always = [["hungry"], ["weak"], ["curled"], ["well", "huddled"], ["well", "hiding"], ["well", "fine", { stays: true }], ["well", "fine", { asked: true }], ["peckish", "seeks", { asked: true }]];
    for (const [body, mood = "fine", { stays = false, asked = false } = {}] of always) {
      const life = begin(breed, { ...room(words, [EDGE]), asked }, how(body, mood));
      life.stays = stays;
      life.pack = [..."ffffffffff"]; // (it doesn't even look at the cards)
      live(life, 100, (i) => {
        if (i < 60 * 15 || !resting(life) || life.aside || life.rig.move) return;
        const kind = life.takes ?? TAKES[life.rig.end];
        assert.ok(life.fits(kind), `${body} ${mood}: ${kind} at ${life.x.toFixed()} looking ${life.dir}, ${(i / 60).toFixed(1)} s`);
      });
      assert.equal(life.pack.length, 10);
    }
  });

test("somebody writes: it goes, and only comes back when they've finished, always to a free place", () => {
  const life = begin("corgi", PAGE());
  life.pack = [..."ffffffffff"];
  live(life, 2);
  life.room = { ...life.room, shut: true };
  life.leave();
  live(life, 4);
  assert.ok(life.x < -20 || life.x > 410);
  live(life, 30, () => assert.ok(life.x < -20 || life.x > 410));
  life.room = PAGE();
  live(life, 3);
  assert.ok(life.x > 20 && life.x < 370 && !life.misplaced);
});

test("a bowl never stands on something, however much there is to read down here", () => {
  for (let seed = 1; seed <= 20; seed++)
    lucky(seed, () => {
      const life = begin("corgi", room(FULL, [{ ...EDGE, y: 640 }]));
      life.pack = [..."ffffffffff"];
      live(life, 3 + seed);
      life.feed(false);
      let stood = false;
      live(life, 14, () => {
        if (!life.toys.bowl?.want || life.goal || life.air) return;
        stood = true;
        assert.ok(life.room.el === EDGE.el, `seed ${seed}: on the ground, over the words`);
      });
      assert.ok(stood);
    });
});

// ---------- a finger on it, where a button lies under it ----------
/** Just enough of a page: a button under the pet, and everything it's told. */
function under(what) {
  const told = [];
  const stage = { closest: () => stage };
  const el = {
    tagName: "BUTTON", disabled: false, ...what,
    getBoundingClientRect: () => ({ left: 100, top: 700, right: 200, bottom: 744, width: 100, height: 44, ...what?.box }),
    matches: (css) => Boolean(what?.field) && css.includes("input"),
    closest: (css) => (css.includes("data-companion-stage") ? null : what?.nothing ? null : el),
    dispatchEvent: (event) => told.push(event.type),
    focus: () => told.push("focus"),
  };
  globalThis.innerWidth = 390;
  globalThis.window = globalThis;
  globalThis.document = { elementsFromPoint: () => [stage, el] };
  globalThis.MouseEvent ??= class extends Event {};
  return { el, told };
}
test("a short tap goes to the button under it, a stroke and a held finger stay with the pet", () => {
  const at = { x: 150, y: 720 };
  const { el, told } = under();
  // A tap, also of a finger that trembles.
  assert.ok(isTap({ at, since: 0, moved: false, held: false }, 150, 720, 120));
  assert.ok(isTap({ at, since: 0, moved: true, held: false }, 156, 724, 180));
  // A stroke: further, or longer. A held finger: never.
  assert.ok(!isTap({ at, since: 0, moved: true, held: false }, 176, 722, 180));
  assert.ok(!isTap({ at, since: 0, moved: true, held: false }, 153, 722, 700));
  assert.ok(!isTap({ at, since: 0, moved: false, held: true }, 150, 720, 500));
  const thing = thingAt(150, 720);
  assert.equal(thing.el, el);
  press(thing, 150, 720);
  assert.deepEqual(told, ["click"]);
  // A field is written in, a button that's switched off isn't pressed, and where there's nothing it's the pet's tap.
  const field = under({ field: true });
  press(thingAt(150, 720), 150, 720);
  assert.deepEqual(field.told, ["focus", "click"]);
  under({ disabled: true });
  assert.equal(thingAt(150, 720), null);
  under({ nothing: true });
  assert.equal(thingAt(150, 720), null);
});

test("and then it hops aside: off the button within two seconds, and it stays off", () => {
  for (const breed of ["corgi", "tabby", "golden"])
    for (const page of [PAGE(), room(FULL, [EDGE]), room(FULL)]) {
      const life = begin(breed, page);
      live(life, 0.4);
      life.goal = life.target = null;
      life.x = 200;
      const box = [150, 690, 250, 734];
      life.hopAside(box);
      live(life, 4.5);
      live(life, 3, () => assert.ok(life.aside || life.goal || life.target || life.air || !covers(boxesAt(life.shape("neat"), life.x, life.y, life.dir, U), [box]), `${breed} at ${life.x.toFixed()}, ${life.y.toFixed()}`));
    }
});

test("a number that's a little wider every other second doesn't move it", () => {
  const life = begin("shiba", room([[150, 700, 260, 730]]));
  live(life, 12);
  life.sit();
  live(life, 6);
  const { x } = life;
  for (let i = 0; i < 20; i++) {
    life.room = room([[150 - (i % 2) * 3, 700, 260 + (i % 2) * 3, 730]]);
    assert.ok(!life.misplaced);
    live(life, 1);
  }
  assert.equal(life.x, x);
});

test("words come to lie under it: it gets up, walks, and sits again where it was told to stay", () => {
  const life = begin("corgi", room());
  life.sit();
  live(life, 4);
  life.room = room([[life.x - 40, 700, life.x + 40, 730]]);
  assert.ok(life.misplaced);
  life.next();
  let most = 0;
  let last = life.x;
  let sat = false; // (what it does after that, it chooses itself)
  live(life, 8, () => ((most = Math.max(most, Math.abs(life.x - last))), (last = life.x), (sat ||= !life.goal && !life.misplaced && life.rig.end === "sit")));
  assert.ok(sat && !life.misplaced && life.stays);
  assert.ok(most * 60 < 90, `unhurried: ${(most * 60).toFixed()} px a second`);
});

test("a card that's still sliding in when it sets off: it lands where the card is, never beside it", () => {
  const life = begin("tabby", room(FULL, [{ ...EDGE, y: 582 }]));
  life.draw = () => "c";
  live(life, 3);
  assert.ok(life.target);
  life.room = room(FULL, [EDGE]);
  live(life, 12);
  assert.equal(life.room.el, EDGE.el);
  assert.equal(life.y, 560);
  // And one that has gone in the meantime: it looks in from the side instead of sitting down on the words.
  const other = begin("tabby", room(FULL, [EDGE]));
  other.draw = () => "c";
  live(other, 3);
  other.room = room(FULL);
  live(other, 14);
  assert.ok(other.aside);
});

test("looking in: over nothing at that side, else at the other, else as little as it can be", () => {
  const dog = breedOf("corgi");
  const shapes = { neat: shapeOf(dog, "neat"), lie: shapeOf(dog, "lie") };
  const look = (busy, left = true) => peekFrom(shapes, { y: 754, width: 390, busy, left, u: U });
  const covered = (to, busy) => covers(boxesAt(shapes[to.kind], to.x, 754, to.dir, U), busy);
  // Nothing there: most of its face, sitting.
  assert.deepEqual([look([]).kind, look([]).dir, look([]).x > -3], ["neat", 1, true]);
  // A heading that begins 32 px from the edge: a little further out, the same side, not a letter of it covered.
  const heading = [[32, 690, 180, 730]];
  assert.ok(look(heading).dir === 1 && look(heading).x < -3);
  assert.ok(!covered(look(heading), heading));
  // Words above its lying head only: it lies there and looks in under them. (A golden: a corgi lies no lower than it sits.)
  const gold = breedOf("golden"), low = { neat: shapeOf(gold, "neat"), lie: shapeOf(gold, "lie") };
  const high = [[0, 640, 200, 700]];
  const under = peekFrom(low, { y: 754, width: 390, busy: high, left: true, u: U });
  assert.equal(under.kind, "lie");
  assert.ok(!covers(boxesAt(low.lie, under.x, 754, under.dir, U), high));
  // That side is written on to the very edge: the other one.
  const row = [[0, 640, 240, 750]];
  assert.equal(look(row).dir, -1);
  assert.ok(!covered(look(row), row));
  // Both are: hardly more than an ear.
  const all = look([[0, 640, 390, 750]]);
  const reach = Math.max(...shapes[all.kind].map((one) => one[2])) * U - Math.max(-all.x, all.x - 390);
  assert.ok(all.over > 0 && reach < 15, `${reach}`);
});

test("its last day, and no room anywhere on a small phone: its face looks in, not only what it has packed", () => {
  for (const breed of Object.keys(BREEDS)) {
    const packs = shapeOf(breedOf(breed), "packs");
    const to = peekFrom({ packs }, { y: 611, width: 375, busy: [[0, 480, 375, 610]], left: false, u: 0.66 });
    const face = Math.max(...packs.filter((one) => !one[4]).map((one) => one[2])) * 0.66 - Math.max(-to.x, to.x - 375);
    assert.ok(face > 11 && face < 21, `${breed} ${face}`);
  }
});

test("looking in, and words come there: it goes to where it covers nothing, once", () => {
  const life = begin("corgi", room([[32, 690, 358, 720]]));
  life.draw = () => "c";
  life.x = 40;
  live(life, 12);
  assert.ok(life.aside && life.x < 0 && !life.peeksBadly);
  life.room = room([[4, 640, 352, 750]]);
  assert.ok(life.peeksBadly);
  life.next();
  live(life, 14);
  assert.ok(life.aside && life.x > 390 && !life.peeksBadly);
  // Where every place is as bad it doesn't go to and fro.
  life.room = room([[0, 640, 390, 750]]);
  life.next();
  live(life, 14);
  assert.ok(!life.peeksBadly);
});

test("somebody puts it down on something: a visitor there too, and then it goes", () => {
  for (let seed = 1; seed <= 20; seed++)
    lucky(seed, () => {
      const life = begin("corgi", room([[120, 690, 260, 720]]));
      live(life, 1);
      life.pickUp(190, 500);
      live(life, 0.6);
      life.putDown(754);
      const from = life.time;
      let off = null;
      live(life, 14, () => (off ??= life.target ? life.time - from : null));
      assert.ok(off > 4.5 && off < 12.8, `${off}`);
    });
  // Not well, it isn't left lying there: off at once.
  const weak = begin("corgi", room([[120, 690, 260, 720]]), how("hungry"));
  weak.pickUp(190, 500);
  live(weak, 0.6);
  weak.putDown(754);
  live(weak, 9);
  assert.ok(weak.aside || weak.fits("neat"));
});

test("Reduce Motion: it's simply there, on the card or looking in, without a step", () => {
  for (const [ledges, aside] of [[[EDGE], false], [[], true]]) {
    const life = new Life(breedOf("poodle"), { hour: () => 14, x: 200, calmly: true });
    life.room = room(FULL, ledges);
    life.y = 754;
    life.setHow(how());
    live(life, 3, () => assert.ok(!life.goal && !life.air));
    assert.equal(life.aside, aside);
    assert.equal(life.y, aside ? 754 : 560);
  }
});

test("on a card, and then a game is opened: its layer is gone before it's tidied up, and nothing may reach for it", async () => {
  const { readFileSync } = await import("node:fs");
  const layer = readFileSync(new URL("../src/world/pet/PetLayer.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(layer, /refs\.layer\.current\./, "always with ?.");
  assert.match(layer, /if \(!one \|\| !refs\.layer\.current\) return;/);
});
