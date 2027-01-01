// What nobody can see stands still, without a style rule (src/shared/rest.js).
import assert from "node:assert/strict";
import { rest, restAll } from "../src/shared/rest.js";

const said = []; // every question and every change, in order
const motion = (name, target, state = "running") => ({
  animationName: name,
  effect: { target },
  state,
  get playState() { said.push("ask"); return this.state; },
  pause() { said.push("pause"); this.state = "paused"; },
  play() { said.push("play"); this.state = "running"; },
});
const box = (inside = null) => {
  const node = {
    marks: new Set(), motions: [], ears: new Map(), isConnected: true,
    hasAttribute: (name) => node.marks.has(name), setAttribute: (name) => node.marks.add(name), removeAttribute: (name) => node.marks.delete(name),
    getAnimations: () => node.motions, addEventListener: (kind, ear) => node.ears.set(kind, ear), removeEventListener: (kind) => node.ears.delete(kind),
    closest: () => { for (let one = node; one; one = inside && one === node ? inside : null) if (one.marks.has("data-resting")) return one; return null; },
  };
  return node;
};

// Two cards leave at once: first all questions, then all changes.
const [one, two] = [box(), box()];
one.motions = [motion("sway", one), motion("nod", one, "paused")];
two.motions = [motion("blink", two)];
restAll([one, two], true);
assert.deepEqual([one, two].map((node) => node.marks.has("data-resting")), [true, true]);
assert.ok(said.lastIndexOf("ask") < said.indexOf("pause"), "a question after a change costs the whole page's styles");
assert.deepEqual([...one.motions, ...two.motions].map((each) => each.state), ["paused", "paused", "paused"]);

// Many leave at once (the hills of the road): the page is asked once, not each of them.
{
  let asked = 0;
  const hills = [box(), box(), box(), box()];
  const part = (parentNode) => ({ parentNode, isConnected: true, closest: () => null });
  hills.forEach((hill, i) => ((hill.motions = [motion(`wind-${i}`, part(hill))]), (hill.getAnimations = () => assert.fail("asked one by one"))));
  const inner = part(hills[1]);
  hills[1].motions.push(motion("bird", inner, "paused"), { ...motion("swipe", inner), animationName: undefined });
  hills[0].ownerDocument = { getAnimations: () => ((asked += 1), [...hills.flatMap((hill) => hill.motions), motion("elsewhere", part(null))]) };
  restAll(hills, true);
  assert.equal(asked, 1);
  assert.ok(hills.every((hill) => hill.marks.has("data-resting") && hill.motions[0].state === "paused"));
  restAll(hills, false);
  assert.deepEqual(hills.flatMap((hill) => hill.motions.map((each) => each.state)), ["running", "running", "paused", "running", "running", "running"]);
}

// Back again: only what stood because of us goes on.
rest(one, false);
assert.deepEqual(one.motions.map((each) => each.state), ["running", "paused"]);
assert.equal(one.ears.size, 0);

// Its page was put away meanwhile: what ended with it isn't begun a second time.
two.motions[0].state = "idle";
rest(two, false);
assert.equal(two.motions[0].state, "idle");

// A card in a page that rests too: it stays still until the page is back.
const page = box();
const card = box(page);
card.motions = [motion("sway", card)];
page.motions = card.motions;
rest(card, true);
rest(page, true);
rest(card, false);
assert.equal(card.motions[0].state, "paused");
rest(page, false);
assert.equal(card.motions[0].state, "running");

// What begins while it rests stands too.
rest(card, true);
card.motions.push(motion("hop", card));
card.ears.get("animationstart")();
await new Promise((done) => setTimeout(done, 90));
assert.equal(card.motions[1].state, "paused");
rest(card, false);
assert.equal(card.motions[1].state, "running");
console.log("resting: ok");
