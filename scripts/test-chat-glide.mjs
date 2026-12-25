// How the chat moves (request 481 B, src/world/chat/glide.js), on a few stand-in elements: rows glide
// from where they really were, a second change takes them on from mid-glide, Reduce Motion moves
// nothing, and what's sent lifts out of the field as a copy that hands over when it lands.
import test from "node:test";
import assert from "node:assert/strict";

let reduce = false;
globalThis.window = { innerHeight: 800 };
globalThis.matchMedia = () => ({ matches: reduce });
const { glide, launch, places } = await import("../src/world/chat/glide.js");

function node({ top = 0, height = 40, left = 0, width = 100 } = {}) {
  const self = {
    hidden: false,
    isConnected: true,
    dataset: {},
    style: {},
    children: [],
    parentElement: null,
    clientLeft: 0,
    clientTop: 0,
    box: { top, height, left, width },
    attrs: new Set(),
    classList: { add() {} },
    animations: [],
    getBoundingClientRect() {
      const b = self.box;
      // What an animation is doing right now shows in the box, like the real thing.
      const dy = self.animations.filter((a) => !a.done).reduce((sum, a) => sum + a.now, 0);
      return { top: b.top + dy, bottom: b.top + b.height + dy, left: b.left, right: b.left + b.width, width: b.width, height: b.height };
    },
    animate(frames, options) {
      const from = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(frames[0].transform ?? "");
      const motion = { frames, options, now: from ? Number(from[2]) : 0, done: false, cancel() { motion.done = true; motion.oncancel?.(); }, finish() { motion.done = true; motion.onfinish?.(); } };
      self.animations.push(motion);
      return motion;
    },
    append(child) {
      child.parentElement = self;
      self.children.push(child);
    },
    remove() {
      const list = self.parentElement?.children;
      if (list) list.splice(list.indexOf(self), 1);
      self.isConnected = false;
    },
    setAttribute(name) {
      self.attrs.add(name);
    },
    removeAttribute(name) {
      self.attrs.delete(name);
    },
    get firstElementChild() {
      return self.children[0] ?? null;
    },
  };
  return self;
}

function list(...tops) {
  const content = node();
  for (const top of tops) content.append(node({ top }));
  return content;
}

test("each row glides from where it was to where it is now", () => {
  reduce = false;
  const content = list(100, 140, 180);
  const before = places(content);
  assert.equal(before.size, 3);
  for (const row of content.children) row.box.top -= 30;
  glide(content, before);
  for (const row of content.children) {
    assert.equal(row.animations.length, 1);
    assert.equal(row.animations[0].frames[0].transform, "translate3d(0px, 30px, 0)");
    assert.equal(row.animations[0].frames[1].transform, "none");
  }
});

test("a change halfway takes each row on from where it is at that moment", () => {
  reduce = false;
  const content = list(100);
  const [row] = content.children;
  let before = places(content);
  row.box.top = 60;
  glide(content, before);
  // Halfway: it's 20 above where it started gliding from.
  row.animations[0].now = 20;
  before = places(content);
  assert.equal(before.get(row).top, 80);
  row.box.top = 20;
  glide(content, before);
  assert.equal(row.animations[0].done, true, "the first glide stops");
  assert.equal(row.animations[1].frames[0].transform, "translate3d(0px, 60px, 0)", "nothing jumps back");
});

test("with Reduce Motion everything is simply in its place", () => {
  reduce = true;
  const content = list(100, 140);
  assert.equal(places(content).size, 0);
  const before = new Map(content.children.map((row) => [row, { top: row.box.top + 50 }]));
  glide(content, before);
  assert.ok(content.children.every((row) => row.animations.length === 0));
  reduce = false;
});

test("what's sent lifts out of the field as a copy, and the bubble shows again when it lands", () => {
  reduce = false;
  const host = node({ top: 0, height: 800, width: 400 });
  const row = node({ top: 600, height: 40, width: 400 });
  const line = node({ top: 600, height: 40, width: 400 });
  const bubble = node({ top: 600, height: 40, left: 280, width: 110 });
  line.append(bubble);
  line.cloneNode = () => node();
  bubble.cloneNode = () => node();
  row.querySelector = () => bubble;
  assert.equal(launch(row, { left: 20, bottom: 760 }, host), true);
  assert.equal(row.dataset.launching, "", "the bubble waits unseen");
  const ghost = host.children[0];
  assert.ok(ghost, "its copy flies over the composer");
  const motion = ghost.firstElementChild.animations[0];
  assert.equal(motion.frames[0].transform, "translate3d(-260px, 120px, 0) scale(1)");
  motion.finish();
  assert.equal(host.children.length, 0);
  assert.equal(row.dataset.launching, undefined);
  assert.equal(row.dataset.launched, "", "and it doesn't arrive a second time");
  reduce = true;
  assert.equal(launch(row, { left: 20, bottom: 760 }, host), false);
  reduce = false;
});
