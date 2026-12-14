// lists/125: the first run's journey (src/world/onboarding/journey/journey.js) keeps a step's picture
// up after React takes the step down, and removes it itself. React also runs a step's layout cleanup
// without taking its node down: when a Suspense boundary hides it for a moment (a lazy page loading
// under it) and in its development double run. The journey took that for "gone" and removed or moved
// a node React still had; React's own removal then threw ("The object can not be found here") and the
// whole app went blank after "compare later" (the two-phone flow, build 10). Now a node React still
// has is left alone. The real journey.js runs here with stand-ins for its stage and words
// (test-support/journey-*.mjs) and a small DOM.
import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./test-support/journey-hooks.mjs", import.meta.url);

class FakeElement {
  constructor(name) {
    this.name = name;
    this.parent = null;
    this.children = [];
    this.removed = 0;
    this.attrs = {};
    this.inert = false;
    this.style = {};
    this.scrollTop = 0;
    this.clientWidth = 0;
    this.clientHeight = 0;
    const classes = new Set();
    this.classList = { add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c) };
  }
  get isConnected() {
    for (let n = this; n; n = n.parent) if (n === globalThis.document.body) return true;
    return false;
  }
  append(...nodes) {
    for (const n of nodes) {
      n.detach();
      n.parent = this;
      this.children.push(n);
    }
  }
  detach() {
    if (!this.parent) return;
    this.parent.children.splice(this.parent.children.indexOf(this), 1);
    this.parent = null;
  }
  remove() {
    this.removed += 1;
    this.detach();
  }
  contains(n) {
    for (let m = n; m; m = m.parent) if (m === this) return true;
    return false;
  }
  // A step's own parts (ui.jsx Step): its words, what it asks, its foot, the stage's slot.
  querySelector(selector) {
    if (!/^\.jy-(words|asks|foot|slot|top)$/.test(selector) || /^jy-/.test(this.name)) return null;
    this.parts ??= {};
    if (!this.parts[selector]) {
      this.parts[selector] = new FakeElement(selector.slice(1));
      this.append(this.parts[selector]);
    }
    return this.parts[selector];
  }
  querySelectorAll() {
    return [];
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
  }
  removeAttribute(k) {
    delete this.attrs[k];
  }
  addEventListener() {}
  removeEventListener() {}
  getBoundingClientRect() {
    return { top: 0, left: 0, width: 0, height: 0 };
  }
  animate() {
    return { finished: Promise.resolve(), cancel() {} };
  }
  getAnimations() {
    return [];
  }
  focus() {}
  get offsetHeight() {
    return 0;
  }
  get offsetTop() {
    return 0;
  }
}
globalThis.FakeElement = FakeElement;
const body = new FakeElement("body");
globalThis.document = { body, activeElement: null, querySelector: () => null, getElementById: () => null };
globalThis.window = { addEventListener() {}, removeEventListener() {}, innerHeight: 800 };
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);
globalThis.getComputedStyle = () => ({ transform: "none" });
globalThis.DOMMatrix = class {
  a = 1;
  e = 0;
  f = 0;
};
globalThis.cancelAnimationFrame = (t) => clearTimeout(t);
let reduceMotion = true;
globalThis.matchMedia = () => ({ matches: reduceMotion });

// A fresh journey (its state is the module's own) for each test.
let n = 0;
const fresh = () => import(`../src/world/onboarding/journey/journey.js?run=${(n += 1)}`);
const settle = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
const app = () => {
  const root = new FakeElement("root");
  body.children.length = 0;
  body.append(root);
  return root;
};
const step = (root, name) => {
  const el = new FakeElement(name);
  root.append(el);
  return el;
};
const untouched = (el, root) => {
  assert.equal(el.parent, root, `${el.name} is still where React put it`);
  assert.equal(el.removed, 0, `${el.name} wasn't removed`);
  assert.equal(el.inert, false, `${el.name} isn't inert`);
  assert.equal(el.attrs["aria-hidden"], undefined, `${el.name} isn't hidden from VoiceOver`);
};

for (const motion of ["Reduce Motion", "motion"]) {
  test(`${motion}: a Suspense boundary hides the step for a moment and another step comes; React's node is left alone`, async () => {
    reduceMotion = motion === "Reduce Motion";
    const { enterStep } = await fresh();
    const root = app();
    const first = step(root, "both here");
    const hide = enterStep(first, { act: "still" });
    hide(); // React hides it (its layout cleanup runs); the node stays on the page
    const second = step(root, "opening…");
    enterStep(second, { act: "still", wait: true });
    await settle(250); // past the journey's own going-away time
    untouched(first, root);
  });

  test(`${motion}: hidden for a moment and nothing else comes; React's node is left alone`, async () => {
    reduceMotion = motion === "Reduce Motion";
    const { enterStep } = await fresh();
    const root = app();
    const first = step(root, "your safety code");
    enterStep(first, { act: "still" })();
    await settle(250);
    untouched(first, root);
  });

  test(`${motion}: hidden while the app's first screen mounts; the journey doesn't lift React's node away`, async () => {
    reduceMotion = motion === "Reduce Motion";
    const { enterStep, arrive } = await fresh();
    const root = app();
    const first = step(root, "your safety code");
    enterStep(first, { act: "still" })();
    arrive();
    await settle(1600);
    untouched(first, root);
  });
}

test("a step React really takes down still goes away the journey's way, and is gone after", async () => {
  reduceMotion = false;
  const { enterStep } = await fresh();
  const root = app();
  const first = step(root, "your name");
  const leave = enterStep(first, { act: "still" });
  leave();
  first.detach(); // React removes it, in the same commit as its cleanup
  const second = step(root, "a picture of you");
  enterStep(second, { act: "still" });
  assert.equal(first.parent, body, "the picture of the step before stays up while it steps aside");
  assert.equal(first.attrs["aria-hidden"], "true");
  await settle(250);
  assert.equal(first.isConnected, false, "then it's gone");
  assert.equal(second.parent, root);
});

test("React's development double run of a step: it stays, nothing goes", async () => {
  reduceMotion = true;
  const { enterStep } = await fresh();
  const root = app();
  const only = step(root, "your name");
  enterStep(only, { act: "still" })();
  enterStep(only, { act: "still" });
  await settle(50);
  untouched(only, root);
});

test("kept unseen while a moment is read, hidden by Suspense, shown again later: it's seen", async () => {
  reduceMotion = false;
  const { enterStep } = await fresh();
  const root = app();
  const moment = step(root, "your keys are ready");
  const leaveMoment = enterStep(moment, { act: "still", wait: 1100 }); // a moment of its own, read for 1.1 s
  leaveMoment();
  moment.detach(); // React takes it down
  const next = step(root, "a spare key, just in case");
  const hide = enterStep(next, { act: "still" }); // unseen until the moment has been read
  assert.equal(next.classList.contains("jy--unseen"), true);
  hide(); // a Suspense boundary hides it before that: its node stays
  await settle(1300);
  enterStep(next, { act: "still" }); // shown again, the moment long read
  assert.equal(next.classList.contains("jy--unseen"), false, "the step on screen can be seen");
});
