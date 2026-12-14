// lists/66 U8: the UI tests' still mode. The Debug app started with `--ui-test-still` takes its
// Reduce Motion path and shows a "scene settled" flag (src/lib/still.js); the two-phone flow starts
// it that way and its tests wait on the flag instead of on XCTest's idle wait.
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { BUSY, SETTLED, SETTLE_MS, STILL_CSS, isSettled, isStill, startStill, stillMatchMedia } from "../src/lib/still.js";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");

class FakeNode {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.parent = null;
    this.dataset = {};
    this.textContent = "";
  }
  append(child) {
    child.parent = this;
    this.children.push(child);
  }
  contains(node) {
    for (let at = node; at; at = at.parent) if (at === this) return true;
    return false;
  }
  get isConnected() {
    let at = this;
    while (at.parent) at = at.parent;
    return at.tag === "html";
  }
}

function fakePage({ still = true } = {}) {
  const html = new FakeNode("html");
  const head = new FakeNode("head");
  const body = new FakeNode("body");
  html.append(head);
  html.append(body);
  const observers = [];
  let clock = 1000;
  const timers = [];
  const win = {
    ...(still ? { __ILOV3U_STILL__: true } : {}),
    matchMedia: (query) => ({ matches: false, media: query, passedOn: true }),
    MutationObserver: class {
      constructor(callback) {
        this.callback = callback;
        observers.push(this);
      }
      observe(target, options) {
        this.target = target;
        this.options = options;
      }
    },
  };
  let animations = [];
  const doc = {
    documentElement: html,
    head,
    body,
    createElement: (tag) => new FakeNode(tag),
    getAnimations: () => animations,
  };
  const options = { now: () => clock, every: (fn) => timers.push(fn) };
  return {
    win,
    doc,
    options,
    observers,
    tick(ms) {
      clock += ms;
      for (const fn of timers) fn();
    },
    setAnimations(list) {
      animations = list;
    },
    flag: () => body.children.find((child) => child.className === "still-flag"),
  };
}

test("off unless the app asked: nothing changes in a browser or a Release build", () => {
  const page = fakePage({ still: false });
  const matchMedia = page.win.matchMedia;
  assert.equal(isStill(page.win), false);
  assert.equal(startStill(page.win, page.doc, page.options), false);
  assert.equal(page.win.matchMedia, matchMedia, "matchMedia untouched");
  assert.deepEqual(page.doc.documentElement.dataset, {});
  assert.equal(page.doc.head.children.length, 0, "no style");
  assert.equal(page.flag(), undefined, "no flag");
  assert.equal(isStill({ __ILOV3U_STILL__: "1" }), false, "only the boolean the app sets");
});

test("Reduce Motion everywhere the app asks; other questions passed on", () => {
  const original = (query) => ({ matches: false, media: query, passedOn: true });
  const matchMedia = stillMatchMedia(original);
  assert.equal(matchMedia("(prefers-reduced-motion: reduce)").matches, true);
  assert.equal(matchMedia("(prefers-reduced-motion)").matches, true, "motion's own question");
  assert.equal(matchMedia("(prefers-reduced-motion: no-preference)").matches, false);
  const list = matchMedia("(prefers-reduced-motion: reduce)");
  for (const method of ["addListener", "removeListener", "addEventListener", "removeEventListener"]) assert.equal(typeof list[method], "function", method);
  assert.equal(matchMedia("(max-width: 400px)").passedOn, true);
});

test("the still styles: every animation and transition in 1 ms, once (their end events still fire)", () => {
  assert.match(STILL_CSS, /animation-duration:1ms!important/);
  assert.match(STILL_CSS, /animation-iteration-count:1!important/);
  assert.match(STILL_CSS, /transition-duration:1ms!important/);
  assert.match(STILL_CSS, /scroll-behavior:auto!important/);
  assert.doesNotMatch(STILL_CSS, /animation:none|transition:none/, "not removed: code waiting for animationend/transitionend must still hear it");
  assert.match(STILL_CSS, /\.still-flag\{[^}]*clip-path:inset\(50%\)/, "the flag is visually hidden but in the accessibility tree (not display:none)");
  assert.doesNotMatch(STILL_CSS, /\.still-flag\{[^}]*display:none/);
});

test("settled: quiet for 250 ms and no finite animation running", () => {
  assert.equal(isSettled({ quietFor: SETTLE_MS - 1 }), false);
  assert.equal(isSettled({ quietFor: SETTLE_MS }), true);
  const running = { playState: "running", effect: { getTiming: () => ({ iterations: 1 }) } };
  const looping = { playState: "running", effect: { getTiming: () => ({ iterations: Infinity }) } };
  const finished = { playState: "finished", effect: { getTiming: () => ({ iterations: 1 }) } };
  assert.equal(isSettled({ quietFor: 1000, animations: [running] }), false);
  assert.equal(isSettled({ quietFor: 1000, animations: [finished, looping] }), true, "a script's endless animation can't hold the flag forever");
  // lists/123: the opening's cover over the sign-in (html.opening-active) keeps it busy, heartbeat and all.
  assert.equal(isSettled({ quietFor: 1000, animations: [looping], opening: true }), false);
});

test("on: data-still, the styles, and a flag that reads busy, then settled, then busy on a change", () => {
  const page = fakePage();
  assert.equal(startStill(page.win, page.doc, page.options), true);
  assert.equal(page.doc.documentElement.dataset.still, "1");
  assert.equal(page.doc.head.children[0].textContent, STILL_CSS);
  assert.equal(page.win.matchMedia("(prefers-reduced-motion: reduce)").matches, true);
  const flag = page.flag();
  assert.ok(flag, "placed in the body");
  assert.equal(flag.textContent, BUSY, "busy at first");
  const [observer] = page.observers;
  assert.equal(observer.target, page.doc.documentElement);
  assert.deepEqual(observer.options, { subtree: true, childList: true, attributes: true, characterData: true });
  page.tick(SETTLE_MS);
  assert.equal(flag.textContent, SETTLED);
  // The flag's own words changing isn't the page changing.
  observer.callback([{ type: "characterData", target: flag }, { type: "childList", target: page.doc.body, addedNodes: [flag], removedNodes: [] }]);
  page.tick(100);
  assert.equal(flag.textContent, SETTLED);
  // The page changing is.
  observer.callback([{ type: "attributes", target: page.doc.body }]);
  page.tick(100);
  assert.equal(flag.textContent, BUSY);
  page.tick(SETTLE_MS);
  assert.equal(flag.textContent, SETTLED);
  page.setAnimations([{ playState: "running", effect: { getTiming: () => ({ iterations: 1 }) } }]);
  page.tick(100);
  assert.equal(flag.textContent, BUSY, "busy while an animation runs");
});

test("wired: main.jsx first, the Debug app's launch argument, the flow's launches and the tests' waits", async () => {
  const main = await read("src/main.jsx");
  assert.ok(main.indexOf("startStill();") > 0 && main.indexOf("startStill();") < main.indexOf("startScheme();"), "before anything asks about motion");
  const swift = await read("ios/App/App/MainViewController.swift");
  assert.match(swift, /static let stillArgument = "--ui-test-still"/);
  assert.match(swift, /#if DEBUG[\s\S]*arguments\.contains\(Self\.stillArgument\)[\s\S]*window\.__ILOV3U_STILL__ = true;[\s\S]*atDocumentStart[\s\S]*#endif/, "Debug builds only, before the page's scripts");
  const flow = await read("scripts/ios-flow.mjs");
  const launches = flow.split("\n").filter((line) => /"simctl", "launch"/.test(line));
  assert.ok(launches.length >= 4, "the flow's launches");
  for (const line of launches) assert.match(line, /BUNDLE, \.\.\.(APP_ARGS|REAL_OPENING)\]/, `started still: ${line.trim()}`);
  // lists/123: only the opening's recordings start it for real, inside ILOV3U_FLOW_OPENING's block.
  assert.match(flow, /const REAL_OPENING = \[\];/);
  for (const line of flow.split("\n").filter((l) => /\.\.\.REAL_OPENING\]/.test(l))) assert.ok(flow.indexOf(line) > flow.indexOf("const record = async"), line.trim());
  assert.match(flow, /const APP_ARGS = STILL \? \["--ui-test-still"\] : \[\];/);
  assert.match(flow, /FLOW_STILL: STILL \? "1" : "0"/, "the tests know");
  assert.match(flow, /seconds: Math\.round/, "each step's time in results.json");
  const tests = await read("ios/FlowTests/Tests/FlowUITests.swift");
  // lists/125: and in the recorded runs (FLOW_NOIDLE: the app plays its real motion, so it never goes idle).
  assert.match(tests, /if settings\["FLOW_STILL"\] == "1" \|\| settings\["FLOW_NOIDLE"\] == "1" \{ StillMode\.skipIdleWaits\(\) \}/, "XCTest's idle wait off in still runs and recorded ones");
  assert.match(flow, /\.\.\.\(ONBOARD && !STILL \? \{ FLOW_NOIDLE: "1" \} : \{\}\)/, "only the onboarding's recorded runs skip it with the motion on");
  assert.match(tests, /label == %@", "scene settled"/, "the tests wait on the flag");
  const ready = tests.slice(tests.indexOf("private func ready("), tests.indexOf("private func settle("));
  assert.match(ready, /settle\(\)/, "every step's ready waits on it");
});
