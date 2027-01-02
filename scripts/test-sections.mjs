// From one section to the next (src/shared/glide.js, shelf.js), on a few stand-in pages: the bar knows at once, of many quick taps only
// the last is worked out, the old page lies under the new one and is put away, and nothing of the movement stays behind.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { askTogether } from "../src/shared/askTogether.js";
import { isOver, placeOf, sectionOf } from "../src/world/places.js";

// ---------- a page that only knows what's asked of it ----------
class Style {
  constructor() { this.all = new Map(); }
  setProperty(name, value) { this.all.set(name, value); }
  removeProperty(name) { this.all.delete(name); }
  getPropertyValue(name) { return this.all.get(name) ?? ""; }
  get display() { return this.getPropertyValue("display"); }
  set display(value) { value ? this.setProperty("display", value) : this.removeProperty("display"); }
  set top(value) { this.setProperty("top", value); }
  get top() { return this.getPropertyValue("top"); }
  set zIndex(value) { this.setProperty("z-index", String(value)); }
}
globalThis.CSSStyleDeclaration = Style;
const running = new Set();
class Node {
  constructor(className = "", children = []) { Object.assign(this, { className, children, style: new Style(), marks: new Set(), isConnected: true }); }
  hasAttribute(name) { return this.marks.has(name); }
  setAttribute(name) { this.marks.add(name); }
  removeAttribute(name) { this.marks.delete(name); }
  matches(selector) { return selector === `.${this.className}`; }
  contains(node) { return node === this || this.children.includes(node); }
  getElementsByTagName() { return this.children.flatMap((node) => [node, ...node.getElementsByTagName()]); }
  before(node) { main.children.splice(main.children.indexOf(this), 0, node); node.parent = main; }
  remove() { main.children = main.children.filter((one) => one !== this); }
  animate(frames, options) {
    const one = { id: options.id, node: this, frames, options, playState: "running", pause: () => (one.playState = "paused"), play: () => (one.playState = "running") };
    one.finished = new Promise((ok, no) => Object.assign(one, { finish: () => ok(one), cancel: () => ((one.playState = "idle"), running.delete(one), no(new Error("cancelled"))) }));
    one.finished.catch(() => {});
    running.add(one);
    return one;
  }
}
let main = new Node("main");
const frames = [];
const heard = {};
globalThis.window = { scrollY: 0, addEventListener: (name, tell) => (heard[name] = tell) };
globalThis.document = { hidden: false, documentElement: { dataset: {} }, getElementById: () => main, querySelector: () => null, querySelectorAll: () => [], createElement: () => new Node() };
globalThis.requestAnimationFrame = (then) => frames.push(then);
globalThis.MessageChannel = class {
  constructor() { this.port1 = { close() {} }; this.port2 = { postMessage: () => setTimeout(() => this.port1.onmessage()) }; }
};
globalThis.getComputedStyle = (node, pseudo) => (pseudo ? { content: node.ground ? '""' : "none", position: "fixed" } : { translate: "none", opacity: "1" });
globalThis.location = { pathname: "/world/home", search: "" };
let little = false;
globalThis.matchMedia = () => ({ matches: little });
const { arrived, gliding, goToTab, handOver, onGoing, onStands, pageShown, passing, setGo } = await import("../src/shared/glide.js");
const { isOut, makeReady, putAway, takeOut } = await import("../src/shared/shelf.js");
const { rest } = await import("../src/shared/rest.js");

const tick = () => new Promise((go) => setTimeout(go, 5));
/** The next picture goes to the screen. */
const picture = async () => { frames.splice(0).forEach((then) => then()); await tick(); };
const finish = async (id) => { [...running].filter((one) => one.id === id).forEach((one) => one.finish()); await tick(); };
const KEYS = ["home", "mail", "chat", "play", "me"];
let pages, asked, told, at;
/** React puts the page up that was asked for, and hides the other one. */
const react = (key = asked.at(-1)) => {
  const [was, now] = [pages[at], pages[key]];
  const from = at;
  const left = pageShown();
  was.style.setProperty("display", "none", "important");
  now.style.display = "";
  at = key;
  handOver(left, now, from, key);
  arrived(key);
};
beforeEach(async () => {
  for (let i = 0; i < 9 && gliding(); i++) { await picture(); if (gliding()) { react(); await finish("sx-in"); } }
  pages = Object.fromEntries(KEYS.map((key) => [key, Object.assign(new Node(`p-${key}`, [new Node("head"), new Node("body")]), { ground: key !== "play" })]));
  main = new Node("main", Object.values(pages));
  KEYS.slice(1).forEach((key) => pages[key].style.setProperty("display", "none"));
  [asked, told, at] = [[], [], "home"];
  running.clear();
  arrived("home");
  setGo((key) => (asked.push(key), (location.pathname = `/world/${key}`)));
});
onGoing((key) => told?.push(key));

test("the bar knows at once, the page that was there just stays, and the work only begins after the next picture", async () => {
  const done = goToTab("mail");
  assert.deepEqual(told, ["mail"]);
  assert.equal(running.size, 0, "nothing half-way is seen while the new one is put together");
  assert.deepEqual(asked, []);
  await picture();
  assert.deepEqual(asked, ["mail"]);
  react();
  assert.ok(pages.home.hasAttribute("data-sx-old"), "it lies under the new one");
  assert.equal(pages.home.style.display, "", "and is seen there, whatever React thinks");
  assert.equal(pageShown(), pages.mail);
  await finish("sx-in");
  assert.equal(await done, true);
  assert.equal(running.size, 0);
  assert.ok(!pages.home.hasAttribute("data-sx-old") && !isOut(pages.home));
  assert.deepEqual(told, ["mail", null]);
});

test("of two quick taps only the second is worked out", async () => {
  const first = goToTab("mail");
  const second = goToTab("me");
  assert.equal(await first, false);
  await picture();
  assert.deepEqual(asked, ["me"]);
  react();
  await finish("sx-in");
  assert.equal(await second, true);
});

test("one that's only passed isn't put up: nobody needs to see it", async () => {
  goToTab("mail");
  await picture();
  assert.equal(passing("mail"), false);
  goToTab("chat");
  assert.deepEqual(asked, ["mail", "chat"], "on the way already: no more waiting");
  assert.equal(passing("mail"), true);
  assert.equal(passing("chat"), false);
  assert.equal(passing("home"), false, "the one that stands isn't passed");
});

test("put up after all, the passed one is covered by the next, and nothing of it stays", async () => {
  goToTab("play");
  await picture();
  goToTab("home");
  react("play");
  assert.ok(gliding());
  react("home");
  assert.equal(pageShown(), pages.home);
  await finish("sx-in");
  assert.ok(!gliding());
  assert.equal(running.size, 0);
  assert.equal(main.children.length, 5, "the ground it was lent is gone");
  assert.ok(!isOut(pages.play));
});

test("called back before anything has changed, the page only comes home", async () => {
  goToTab("mail");
  const home = goToTab("home");
  await finish("sx-out");
  await picture();
  assert.equal(await home, true);
  assert.deepEqual(asked, []);
  assert.equal(running.size, 0);
});

test("the new page comes all at once, in a breath, and nothing of it moves", async () => {
  goToTab("mail");
  await picture();
  react();
  const coming = [...running].filter((one) => one.id === "sx-in");
  const ground = coming.filter((one) => one.options.pseudoElement);
  const words = coming.filter((one) => !one.options.pseudoElement);
  assert.equal(ground.length, 1);
  assert.equal(words.length, 2);
  for (const one of coming) assert.ok(!one.options.delay && one.options.duration === ground[0].options.duration && one.options.duration <= 180);
  for (const one of running) for (const frame of one.frames) assert.ok(Object.keys(frame).every((name) => ["opacity", "easing"].includes(name)));
});

test("it's drawn first and comes up then, also when the next tap is faster; what was called off stays off", async () => {
  const ins = () => [...running].filter((one) => one.id === "sx-in");
  goToTab("mail");
  await picture();
  react();
  assert.ok(ins().length && ins().every((one) => one.playState === "paused" && (one.frames[0].opacity ?? 1) > 0));
  await picture();
  assert.ok(ins().every((one) => one.playState === "running"));
  await finish("sx-in");
  assert.equal(gliding(), false);
  goToTab("chat");
  await picture();
  react();
  const chat = ins();
  goToTab("me");
  await picture();
  react();
  assert.ok(chat.every((one) => one.playState !== "paused"));
  const me = ins().filter((one) => !chat.includes(one));
  me.forEach((one) => one.cancel());
  await picture();
  assert.ok(me.every((one) => one.playState === "idle"));
});

test("where the page was scrolled to, the old one stays where it's seen", async () => {
  window.scrollY = 800;
  heard.scroll();
  goToTab("mail");
  await picture();
  window.scrollY = 120; // (the new page is put where it was left)
  react();
  assert.equal(pages.home.style.top, "-680px");
  window.scrollY = 300;
  heard.scroll();
  assert.equal(pages.home.style.top, "-500px");
  await finish("sx-in");
  assert.equal(pages.home.style.top, "");
  window.scrollY = 0;
  heard.scroll();
});

test("a page nobody has been to is worked out under the one that shows, and waits on the shelf; a tap in the middle of it wins", async () => {
  globalThis.CSS = { supports: () => true };
  // (Piece by piece, from the top: first only its frame, and a picture for each.)
  const list = Array.from({ length: 20 }, () => new Node("card")), shown = () => list.filter((node) => node.style.display === "").length;
  pages.chat.children = [new Node("head"), new Node("body", [new Node("only", list)])];
  const ready = makeReady(pages.chat);
  assert.equal(shown(), 0);
  assert.ok(pages.chat.hasAttribute("data-sx-old") && pages.chat.style.display === "");
  assert.equal(pageShown(), pages.home);
  assert.equal(main.children.length, 6, "covered by a ground, for the page that has none");
  const steps = [];
  for (let i = 0; i < 9; i += 1) await picture(), steps.push(shown());
  assert.deepEqual(steps, [3, 6, 9, 12, 15, 18, 20, 20, 20]);
  assert.equal(await ready, true);
  assert.equal(main.children.length, 5);
  assert.ok(pages.chat.hasAttribute("data-sx-away") && pageShown() === pages.home);
  const cards = Array.from({ length: 4 }, () => new Node("card"));
  pages.me.children = [new Node("head"), new Node("body", cards)];
  const other = makeReady(pages.me);
  assert.ok(cards.every((node) => node.style.display === "none"));
  takeOut(pages.me); // (they've tapped on it)
  assert.ok(cards.every((node) => node.style.display === ""), "all of it is there at once");
  await picture(), await picture();
  assert.equal(await other, false);
  assert.ok(isOut(pages.me), "it stays where it's seen");
});

test("with Reduce Motion it simply changes", async () => {
  little = true;
  assert.equal(await goToTab("chat"), true);
  little = false;
  assert.deepEqual(asked, ["chat"]);
  assert.equal(running.size, 0);
  assert.ok(!gliding());
});

test("on the shelf React's own hiding does nothing, and back from it it does again", () => {
  const page = new Node("x");
  page.style.setProperty("display", "none");
  putAway(page);
  assert.ok(!isOut(page));
  assert.equal(page.style.display, "");
  page.style.setProperty("display", "none");
  assert.equal(page.style.display, "");
  page.style.setProperty("color", "red");
  assert.equal(page.style.getPropertyValue("color"), "red");
  takeOut(page);
  assert.ok(isOut(page));
  page.style.setProperty("display", "none");
  assert.ok(!isOut(page));
});

test("who waits for it to stand is called once it does", async () => {
  let times = 0;
  const off = onStands(() => (times += 1));
  goToTab("me");
  await picture();
  react();
  assert.equal(times, 0);
  await finish("sx-in");
  assert.equal(times, 1);
  off();
});

test("a page over its own section comes from the right, goes back there, and after the edge swipe simply stands", async () => {
  const over = new Node("p-settings", [new Node("head"), new Node("body")]);
  main.children.push(over);
  const turn = (left, now, way) => {
    left.style.setProperty("display", "none", "important");
    now.style.display = "";
    handOver(left, now, "home", "home", way);
    arrived("home");
  };
  const first = (id, node) => [...running].find((one) => one.id === id && one.node === node && one.frames[0].translate)?.frames.map((frame) => parseInt(frame.translate));
  turn(pages.home, over, 1);
  assert.ok(first("sx-in", over.children[0])[0] > 0);
  assert.ok(first("sx-out", pages.home.children[0])[1] < 0, "the one beneath gives way, it doesn't come home");
  await finish("sx-in");
  assert.ok(!gliding() && !isOut(pages.home));
  turn(over, pages.home, -1);
  assert.ok(first("sx-in", pages.home.children[0])[0] < 0);
  await finish("sx-in");
  turn(pages.home, over, 0);
  assert.ok(!gliding() && running.size === 0);
  assert.equal(pageShown(), over);
  turn(over, pages.home, 0);
});

test("what moves without end stops on the shelf, and goes on from there", async () => {
  const page = new Node("x");
  const made = (iterations) => ({ playState: "running", effect: { getTiming: () => ({ iterations }) }, pause() { this.playState = "paused"; }, play() { this.playState = "running"; } });
  const [endless, once] = [made(Infinity), made(1)];
  page.getAnimations = () => [endless, once];
  putAway(page);
  await new Promise((go) => setTimeout(go, 950));
  assert.deepEqual([endless.playState, once.playState], ["paused", "running"]);
  takeOut(page);
  assert.equal(endless.playState, "paused", "not while the page is on its way: to ask a drawing anything has all of it worked out");
  await new Promise((go) => setTimeout(go, 560));
  assert.equal(endless.playState, "running");
  // Back on the shelf before they've gone on: they rest, and go on when it stays.
  putAway(page);
  await new Promise((go) => setTimeout(go, 950));
  takeOut(page);
  putAway(page);
  await new Promise((go) => setTimeout(go, 560));
  assert.equal(endless.playState, "paused");
  takeOut(page);
  await new Promise((go) => setTimeout(go, 560));
  assert.equal(endless.playState, "running");
});

test("as they go on, all are asked before any is told, and what lies in a card that rests by itself stays still", async () => {
  const said = [], marks = new Set();
  const card = { hasAttribute: (name) => marks.has(name), setAttribute: (name) => marks.add(name), removeAttribute: (name) => marks.delete(name), addEventListener() {}, removeEventListener() {}, getAnimations: () => [inCard], isConnected: true };
  const target = { isConnected: true, closest: () => (marks.has("data-resting") ? card : null) };
  const made = (on) => ({ state: "running", animationName: "sway", effect: { target: on, getTiming: () => ({ iterations: Infinity }) }, get playState() { said.push("ask"); return this.state; }, pause() { this.state = "paused"; }, play() { said.push("play"); this.state = "running"; } });
  const free = [made({ closest: () => null }), made({ closest: () => null })];
  const inCard = made(target);
  const page = new Node("x");
  page.getAnimations = () => [free[0], inCard, free[1]];
  putAway(page);
  await new Promise((go) => setTimeout(go, 950));
  takeOut(page);
  rest(card, true); // (the eye says so as the page is back: the card is further down)
  said.length = 0;
  await new Promise((go) => setTimeout(go, 560));
  assert.deepEqual(said, ["ask", "ask", "ask", "play", "play"], "an answer after a change costs a pass over the whole page");
  assert.deepEqual([free[0].state, free[1].state, inCard.state], ["running", "running", "paused"]);
  rest(card, false);
  assert.equal(inCard.state, "running", "it goes on once it's seen");
});

test("the page that's left is held before the one that's back is touched: nothing is asked while React has it hidden", async () => {
  const was = [];
  const note = pages.mail.removeAttribute.bind(pages.mail);
  goToTab("mail"), await picture(), react(), await finish("sx-in");
  goToTab("home"), await picture(), react(), await finish("sx-in");
  assert.ok(pages.mail.hasAttribute("data-sx-away"));
  pages.mail.removeAttribute = (name) => (was.push(pages.home.style.display), note(name));
  goToTab("mail"), await picture(), react();
  assert.ok(was.length && was.every((display) => display !== "none"), "home lies under it already");
  await finish("sx-in");
});

test("a section's own pages are places of their own; a game only lies over the page", () => {
  const at = (path) => placeOf(new URL(path, "https://x.y"));
  assert.equal(at("/world"), "home");
  assert.equal(at("/world/me"), "me");
  assert.equal(at("/world/me/settings"), "me/settings");
  assert.equal(at("/world/play"), "play");
  assert.equal(at("/world/play?sketchbook=1"), "play");
  assert.equal(at("/world/play?game=x"), "play");
  assert.equal(at("/world/play?gallery=1"), "play/book");
  assert.equal(at("/world/play?gallery=1&sketchbook=1"), "play/book");
  assert.equal(at("/world/play?doodle=x"), "play/book");
  assert.equal(at("/world/play?drawings=1"), "play/drawings");
  assert.equal(sectionOf("play/book"), "play");
  assert.ok(isOver("play/book") && !isOver("play"));
});

test("many that come up at once are all asked before any is told, and what's too far down isn't asked", async () => {
  const said = [];
  const one = (name, far = false) => askTogether({ checkVisibility: () => !far }, () => (said.push(`ask ${name}`), () => said.push(`tell ${name}`)));
  one("a");
  one("b", true);
  one("c")(); // (gone again before it came to it)
  one("d");
  assert.deepEqual(said, []);
  await null;
  assert.deepEqual(said, ["ask a", "ask d", "tell a", "tell d"]);
});

test("the chat, left for another section, doesn't pull that page to its top (it still hears the page scroll for a moment)", async () => {
  const keyboard = await (await import("node:fs/promises")).readFile(new URL("../src/world/chat/keyboard.js", import.meta.url), "utf8");
  assert.match(keyboard, /const left = \(\) => root\.closest\("\[data-sx-old\], \[data-sx-away\]"\);\s*const settle = \(\) => !left\(\) && /);
});
