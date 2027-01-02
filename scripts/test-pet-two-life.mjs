// One pet for two, on the screen: its name as somebody calls it, how it goes over to the other one and comes in from there, and
// how it's glad with them. Who it's with is test-pet-two.mjs. node --test scripts/test-pet-two-life.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { BREEDS, breedOf } from "../src/world/pet/body/breeds.js";
import { calling, longest } from "../src/world/pet/live/calling.js";
import { Life } from "../src/world/pet/live/life.js";

const how = (body = "well", mood = "fine") => ({ body, mood, hours: { food: 20, water: 10, company: 3, play: 3 }, needs: {}, settled: false });
const SIDE = { y: 620, x0: 30, x1: 360, el: { card: 1 } };
function begin(breed, state = how(), x = 200) {
  const said = [];
  const life = new Life(breedOf(breed), { hour: () => 14, x, say: (what, more) => said.push([what, more]) });
  life.room = { width: 390, height: 844, top: 92, tall: 662, base: 754, floor: 754, ledge: null, busy: [], ledges: [SIDE], shut: false, asked: false };
  life.y = 754;
  life.setHow(state);
  for (let i = 0; i < 90; i++) life.tick(1 / 60);
  return Object.assign(life, { said });
}
const live = (life, seconds, until) => {
  for (let i = 0; i < seconds * 60; i++) if ((life.tick(1 / 60), until?.())) return i / 60;
  return seconds;
};
const has = (life, what) => life.said.some(([one]) => one === what);
const words = (name) => calling(name).map(({ one }) => one).join("");

test("its name goes on where somebody would draw it out", () => {
  assert.equal(words("biscuit"), "biscuiiit!");
  assert.equal(words("mochi"), "mochiii!");
  assert.equal(words("Miso"), "Misooo!");
  assert.equal(words("duke"), "duuuke!");
  assert.equal(words("teddy"), "teddyyy!");
  assert.equal(words("chloe"), "chloeee!");
  assert.equal(words("José"), "Joséé" + "é!");
  assert.equal(words("もち"), "もち!");
  assert.equal(words("🐶"), "🐶!");
  assert.equal(words("bartholomew"), "bartholomeew!");
  assert.deepEqual(calling(""), []);
  assert.equal(longest(["m", "r"]), -1);
  for (const name of ["biscuit", "x", "bartholomew", "もち"]) for (const { big, up } of calling(name)) assert.ok(big >= 0.5 && big <= 1.2 && Math.abs(up) < 0.3);
});

for (const breed of Object.keys(BREEDS))
  test(`${breed}: over to the other one, and back in from there`, () => {
    for (const way of [-1, 1]) {
      const life = begin(breed);
      life.goesOver(way, true);
      const t = live(life, 6, () => has(life, "crossed"));
      assert.ok(t < 3, `gone within three seconds: ${t}`);
      assert.ok(way > 0 ? life.x > 390 + 40 : life.x < -40, `${life.x}`);
      life.isElsewhere();
      live(life, 3);
      assert.equal(life.job, "over");
      // Called back to the card: it comes in from that side, and up onto it.
      life.comesBack(way, { x: 200, y: 600 });
      assert.equal(Math.sign(life.x - 195), way);
      const back = live(life, 9, () => life.room.el === SIDE.el && !life.air);
      assert.ok(back < 5 && life.room.el === SIDE.el, `${back}`);
      assert.equal(life.elsewhere, false);
    }
  });
test("nobody called: it says goodbye first, goes more slowly, and comes in to sit down", () => {
  const life = begin("corgi");
  life.goesOver(0, false);
  assert.ok(live(life, 9, () => has(life, "crossed")) > 1);
  life.isElsewhere();
  life.comesBack(1);
  live(life, 6, () => life.job === "come" && life.rig.end === "sit");
  assert.equal(life.rig.end, "sit");
  assert.ok(life.x > 30 && life.x < 360);
});
test("from a card: off its end, and out", () => {
  const life = begin("tabby");
  life.call(200, 600);
  live(life, 8, () => life.room.el === SIDE.el && !life.air);
  life.goesOver(1, true);
  assert.ok(live(life, 6, () => has(life, "crossed")) < 3);
  assert.ok(life.x > 420 && !life.room.ledge);
});
test("weak it goes slowly, and comes on the ground", () => {
  const life = begin("golden", how("weak"));
  life.goesOver(-1, true);
  const t = live(life, 30, () => has(life, "crossed"));
  assert.ok(t > 3 && t < 30, `${t}`);
  life.isElsewhere();
  life.comesBack(-1, { x: 120, y: 300 });
  live(life, 30, () => ["chin", "sit"].includes(life.rig.end));
  assert.equal(life.room.el ?? null, null);
  assert.ok(Math.abs(life.x - 120) < 12, `${life.x}`);
});
test("on its way out and wanted back: it turns round", () => {
  const life = begin("husky");
  life.goesOver(1, true);
  live(life, 0.7);
  life.comesBack(1, { x: 90, y: 750 });
  live(life, 6, () => life.job !== "called");
  assert.ok(Math.abs(life.x - 90) < 60 && !life.elsewhere, `${life.x}`);
});
test("it hears its name from over there: it turns to it, and when it stays it's with you again after that", () => {
  for (const breed of ["shiba", "calico"]) {
    const life = begin(breed);
    life.turn(1);
    live(life, 1);
    life.hearsFrom({ x: 50, y: 500 }, { goes: false, dear: false });
    live(life, 1);
    assert.equal(life.dir, -1);
    live(life, 8, () => life.job === "idle");
    assert.equal(life.job, "idle");
  }
});
test("on two screens at once: it stays on the ground, one phone says where it goes, the other one goes along", () => {
  const first = begin("beagle" in BREEDS ? "beagle" : "corgi");
  first.two = true;
  live(first, 240, () => has(first, "goes"));
  const [, to] = first.said.find(([what]) => what === "goes");
  assert.ok(to.x > 0 && to.x < 390);
  const other = begin("corgi", how(), 60);
  other.two = other.led = true;
  live(other, 100);
  assert.ok(!has(other, "goes"), "it never says anything itself");
  other.run("idle", (function* () { yield 1e6; })());
  other.goesAlong(300, "walk");
  live(other, 12, () => Math.abs(other.x - 300) < 30);
  assert.ok(Math.abs(other.x - 300) < 72, `${other.x}`);
});
test("glad with them: about two seconds, on the spot; weak only its head; over there not at all", () => {
  for (const breed of Object.keys(BREEDS)) {
    const life = begin(breed);
    const x = life.x;
    assert.equal(life.cheer(200), true);
    let high = 0;
    const t = live(life, 9, () => ((high = Math.max(high, 754 - life.y)), life.job !== "cheer"));
    assert.ok(t > 1.4 && t < 6.5, `${breed} ${t}`);
    assert.ok(high > 8 && Math.abs(life.x - x) < 6, `${breed} ${high}`);
    const weak = begin(breed, how("weak"));
    live(weak, 4);
    weak.cheer(200);
    assert.ok(live(weak, 8, () => weak.job !== "cheer" || weak.air) > 1);
    assert.ok(!weak.air);
  }
  const gone = begin("corgi");
  gone.isElsewhere();
  assert.equal(gone.cheer(100), false);
  const eats = begin("corgi");
  eats.feed(false);
  assert.equal(eats.cheer(100), false);
});
