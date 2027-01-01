// Round 13: the page's half of the app's own viewer (viewer.js, viewerNative.js), with a stand-in for the phone: what it's
// given, what comes back, closing in every order, and what's to be seen once.
import assert from "node:assert/strict";
import * as nodeModule from "node:module";
import test from "node:test";

const calls = [];
let ear = null;
let opens = () => Promise.resolve();
globalThis.__phone = {
  plugin: {
    addListener: async (name, fn) => ((ear = fn), assert.equal(name, "viewer")),
    ...Object.fromEntries(["update", "add", "say", "close", "save", "share"].map((name) => [name, async (data) => void calls.push([name, data])])),
    open: (data) => (calls.push(["open", data]), opens(data)),
  },
};
const page = new EventTarget();
Object.assign(page, { innerWidth: 393, innerHeight: 852 });
Object.assign(globalThis, { window: page, innerWidth: 393, innerHeight: 852, getComputedStyle: (node) => ({ borderTopLeftRadius: `${node.round}px` }) });

const stand = {
  "@capacitor/core": "export const Capacitor = { isPluginAvailable: (name) => name === 'AppViewer' }; export const registerPlugin = () => globalThis.__phone.plugin;",
  "/lib/native.js": "export const isNativeApp = () => true; export const haptic = () => {};",
  "/lib/touches.js": "export const touchesOn = () => true;",
  "./viewerPage.js": "export const openPage = () => { throw new Error('the page\\'s own'); }; export const filmFromTap = () => null;",
};
const can = typeof nodeModule.registerHooks === "function";
if (can)
  nodeModule.registerHooks({
    resolve(asked, context, next) {
      const own = Object.keys(stand).find((one) => asked === one || (one.startsWith("/") && asked.endsWith(one)));
      return own ? { url: `data:text/javascript,${encodeURIComponent(stand[own])}`, shortCircuit: true } : next(asked, context);
    },
  });
const { closeViewer, openViewer, refreshViewer, viewerOpen } = can ? await import("../src/world/chat/viewer.js") : {};

const id = "0b1f7c1e-9d53-4a27-8b6e-0f1f2a3b4c5d";
const slide = (n, type = "image") => ({ type, src: `ilov3u-media://item/${id}/full/${n}`, thumb: `ilov3u-media://item/${id}/thumb/${n}`, width: 1200, height: 900, item: { secret: "stays here" } });
const tile = (x) => ({
  isConnected: true, round: 12, parentElement: null, worn: new Set(),
  getBoundingClientRect: () => ({ left: x, top: 100, width: 90, height: 60, right: x + 90, bottom: 160 }),
  setAttribute(name) { this.worn.add(name); },
  removeAttribute(name) { this.worn.delete(name); },
  scrollIntoView() {},
});
const soon = () => new Promise((resolve) => setTimeout(resolve, 5));
const of = (name) => calls.filter((one) => one[0] === name).map((one) => one[1]);
const ending = async () => (ear({ id: of("open").at(-1).id, type: "closed" }), await soon(), (calls.length = 0));
const only = { skip: !can && "this Node has no registerHooks" };

test("It gets addresses, places and words, never what's in an item", only, async () => {
  calls.length = 0;
  const tiles = [tile(10), tile(110), tile(210)];
  let closed = 0;
  const viewer = await openViewer([0, 1, 2].map((n) => slide(n, n === 1 ? "video" : "image")), 1, {
    place: (i) => tiles[i], about: (i) => ({ who: "mochi", when: `at ${i}` }), mark: (i) => i === 2, onClose: () => (closed += 1),
    actions: () => ({ main: [{ id: "heart", icon: "heart", label: "give it a heart", on: false }], more: [] }),
  });
  assert.ok(viewer && viewerOpen());
  const [sent] = of("open");
  assert.equal(sent.index, 1);
  assert.deepEqual(sent.kept, [2]);
  assert.deepEqual(sent.around[1].place, { x: 110, y: 100, w: 90, h: 60, r: 12 });
  assert.equal(sent.around[0].about.when, "at 0");
  assert.ok(!JSON.stringify(sent).includes("stays here"));
  assert.ok(tiles[1].worn.has("data-pv-away"), "its tile is empty while its picture is up there");
  ear({ id: sent.id, type: "at", index: 2 });
  assert.ok(!tiles[1].worn.size && tiles[2].worn.size);
  ear({ id: "another", type: "at", index: 0 });
  assert.ok(tiles[2].worn.size, "a word from another one is nobody's");
  await ending();
  assert.equal(closed, 1);
  assert.ok(!viewerOpen() && !tiles[2].worn.size);
});

test("A heart shows at once, and goes back when it didn't work", only, async () => {
  let answer;
  await openViewer([slide(0)], 0, { actions: () => ({ main: [{ id: "heart", icon: "heart", label: "a heart", on: false }] }), onAction: () => new Promise((resolve) => (answer = resolve)) });
  ear({ id: of("open").at(-1).id, type: "action", action: "heart", index: 0 });
  await soon();
  assert.equal(of("update").at(-1).around[0].actions.main[0].on, true);
  answer(false);
  await soon();
  assert.equal(of("update").at(-1).around[0].actions.main[0].on, false);
  assert.equal(refreshViewer(), undefined, "nothing for an effect to take as its clean-up");
  await ending();
});

test("Closed while it's still opening it never stays, and says so once", only, async () => {
  let there, closed = 0;
  opens = () => new Promise((resolve) => (there = resolve));
  const coming = openViewer([slide(0)], 0, { onClose: () => (closed += 1) });
  await soon();
  closeViewer();
  there();
  assert.equal(await coming, null);
  assert.equal(of("close").at(-1).now, true);
  await ending();
  assert.equal(closed, 1);
  // The phone says no: nothing is open, nobody waits for ever.
  opens = () => Promise.reject(Object.assign(new Error("Not now"), { code: "busy" }));
  assert.equal(await openViewer([slide(0)], 0, { onClose: () => (closed += 1) }), null);
  assert.equal(closed, 2);
  assert.ok(!viewerOpen());
  opens = () => Promise.resolve();
  calls.length = 0;
});

test("Seen once: no actions, and it's seen when the phone says so", only, async () => {
  let seen = 0;
  await openViewer([slide(0)], 0, { once: true, onSeen: () => (seen += 1), actions: () => ({ main: [{ id: "save", label: "save" }] }) });
  const [sent] = of("open");
  assert.equal(sent.once, true);
  assert.deepEqual(sent.around[0].actions, { main: [], more: [] });
  assert.equal(seen, 0);
  ear({ id: sent.id, type: "seen" });
  assert.equal(seen, 1);
  await ending();
});

test("Among others the app can't open, it shows what it can and counts as the page does", only, async () => {
  const asked = [], done = [];
  const slides = [{ type: "image", src: "blob:x/1", width: 1, height: 1 }, slide(1), slide(2)];
  const viewer = await openViewer(slides, 2, { about: (i) => (asked.push(i), null), onAction: (what, i) => void done.push([what, i]) });
  const [sent] = of("open");
  assert.equal(sent.slides.length, 2);
  assert.equal(sent.index, 1);
  assert.deepEqual(asked, [1, 2]);
  ear({ id: sent.id, type: "action", action: "reply", index: 0 });
  await soon();
  assert.deepEqual(done, [["reply", 1]]);
  viewer.more([slide(3)]);
  assert.equal(of("add")[0].slides.length, 1);
  assert.ok(of("update").at(-1).around[2], "the new one has its words too");
  await ending();
});

test("What the page's island says is said over the picture", only, async () => {
  await openViewer([slide(0)], 0);
  page.dispatchEvent(new CustomEvent("ilov3u:said", { detail: { title: "kept in our memories", text: "for both of us" } }));
  assert.equal(of("say")[0].title, "kept in our memories");
  await ending();
  page.dispatchEvent(new CustomEvent("ilov3u:said", { detail: { title: "later" } }));
  assert.equal(of("say").length, 0);
});
