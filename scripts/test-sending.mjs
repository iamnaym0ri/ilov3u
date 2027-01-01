// Round 13: photos and films that send themselves (src/lib/sendJobs.js, src/lib/chat.js). The phone is a stand-in that only
// says what the test tells it to; the chat's own functions run here with the real queries. A message is in the chat before
// anybody has answered anything, its ring never runs back, what's still on its way is there again after a start, and nothing
// of a film's bytes comes past the page. The shrine's own film (src/lib/ownFilm.js, src/lib/shrine.js) goes the same way, but
// becomes an item the look names: nothing in the chat, and nothing in the shrine waits for it.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test, { after, beforeEach } from "node:test";

const ears = new Map();
const say = (name, data) => (ears.get(name) ?? []).forEach((fn) => fn(structuredClone(data)));
const listener = { addListener: async (name, fn) => (ears.set(name, [...(ears.get(name) ?? []), fn]), { remove() {} }) };
const calls = [];
const answers = {};
let store = [];
const phone = new Proxy(listener, { get: (own, key) => own[key] ?? (key === "then" ? undefined : async (args) => (calls.push([key, args]), (await answers[key]?.(args)) ?? {})) });
const coreEars = new Map();
const core = {
  addListener: async (name, fn) => (coreEars.set(name, [...(coreEars.get(name) ?? []), fn]), { remove() {} }),
  configure: async () => ({ joined: true }),
  status: async () => ({ joined: true, unread: 0 }),
  items: async ({ kinds, ids, limit } = {}) => ({ items: structuredClone(store.filter((item) => (!kinds || kinds.includes(item.kind)) && (!ids || ids.includes(item.id))).slice(-(limit ?? 999))) }),
  sending: async () => ({ items: [] }),
};
const quiet = new Proxy({}, { get: (_, key) => (key === "then" ? undefined : async () => ({})) });
const plugins = { AppSend: phone, AppCore: new Proxy(core, { get: (own, key) => own[key] ?? (key === "then" ? undefined : async () => ({})) }) };
globalThis.testPhone = { plugin: (name) => plugins[name] ?? quiet };
const PHONE = `data:text/javascript,${encodeURIComponent('export const Capacitor = { isNativePlatform: () => true, isPluginAvailable: (name) => name === "AppCore" || name === "AppSend", getPlatform: () => "ios", convertFileSrc: (u) => u }; export const registerPlugin = (name) => globalThis.testPhone.plugin(name); export const CapacitorHttp = {}; export const SystemBars = {}; export const WebPlugin = class {};')}`;
// The shrine's actions are a hook: called by themselves here.
const HOOKS = `data:text/javascript,${encodeURIComponent("export const useEffect = () => {}; export const useMemo = (fn) => fn(); export const useQuery = () => ({}); export const useQueryClient = () => globalThis.testClient;")}`;
registerHooks({
  resolve: (name, context, next) =>
    name === "@capacitor/core" ? { url: PHONE, shortCircuit: true } : (name === "react" || name === "@tanstack/react-query") && context.parentURL?.endsWith("/src/lib/shrine.js") ? { url: HOOKS, shortCircuit: true } : next(name, context),
  load: (url, context, next) => {
    const made = next(url, context);
    return /\/src\/[^?]*\.jsx?$/.test(url) ? { ...made, source: `import.meta.env ??= {};${made.source}` } : made;
  },
});
const events = new EventTarget();
for (const name of ["addEventListener", "removeEventListener", "dispatchEvent"]) globalThis[name] ??= events[name].bind(events);
const kept = new Map();
const room = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key), key: () => null, length: 0 };
Object.assign(globalThis, { window: globalThis, requestAnimationFrame: (fn) => setTimeout(fn, 0), cancelAnimationFrame: clearTimeout });
for (const [name, value] of Object.entries({ localStorage: room, sessionStorage: room, document: Object.assign(new EventTarget(), { visibilityState: "visible", hidden: false }), location: new URL("capacitor://localhost/world") })) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

const { QueryClient } = await import("@tanstack/react-query");
const jobs = await import("../src/lib/sendJobs.js");
const chat = await import("../src/lib/chat.js");
const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

/** One message still on its way from before the app was closed: the phone says so when the page starts. */
const LEFT = {
  clientId: "left-1", body: JSON.stringify({ type: "image", text: "our hills", clientId: "left-1", album: [{ part: 0, type: "video" }] }), viewOnce: false, note: JSON.stringify({ behind: { place: 1, ids: [] } }),
  at: Date.parse("2026-12-30T10:00:00Z"), state: "going", why: null, progress: 41,
  files: [{ id: "f-0", type: "video", width: 1080, height: 1920, duration: 24, thumb: "ilov3u-media://stage/f-0/thumb", progress: 41 }],
};
const words = (id, place, text) => ({ id, kind: "chat", place, version: 1, mine: false, state: "open", viewOnce: false, createdAt: 1_767_000_000 + place, body: { text, clientId: `c-${id}` }, files: [] });
store = [words("i-1", 1, "one"), words("i-2", 2, "two")];
/** A film for the shrine that went while nobody was there to write it down. */
const PICK = (n) => `AAAAAAAA-0000-4000-8000-00000000000${n}`;
const ITEM = (n) => `bbbbbbbb-0000-4000-8000-00000000000${n}`;
const WENT = { clientId: "film-0", kind: "media", id: ITEM(0), body: "{}", viewOnce: false, note: JSON.stringify({ what: "backdrop", pick: PICK(0) }), at: Date.now() - 9000, state: "going", why: null, progress: 100, files: [] };
answers.start = () => ({ jobs: [structuredClone(LEFT), structuredClone(WENT)] });

const client = new QueryClient();
const shown = () => chat.flatten(client.getQueryData(chat.chatKey));
const of = (clientId) => shown().find((m) => m.clientId === clientId);
const { onMutate, mutationFn, onError } = chat.sendMessageOptions(client, "me");
/** What a tap on send does: in the chat now, the rest behind it. */
const send = (message) => {
  onMutate(message);
  return mutationFn(message).catch((error) => onError(error, message));
};
beforeEach(() => (calls.length = 0));
after(() => {
  client.clear();
  setTimeout(() => process.exit(process.exitCode ?? 0), 50).unref?.();
});

test("What was still on its way is there again after a start, where it was sent, with its picture and its ring", async () => {
  await chat.prefetchChat(client);
  assert.deepEqual(shown().map((m) => m.body), ["one", "our hills", "two"]);
  const film = of("left-1");
  assert.equal(film.pending, true);
  assert.equal(film.media.items[0].progress, 41);
  assert.equal(film.media.items[0].under, LEFT.files[0].thumb);
  assert.equal(film.media.items[0].duration, 24);
});

test("Its ring never runs back, and isn't full before it went; then the real message takes its place", async () => {
  say("job", { clientId: "left-1", state: "going", why: null, progress: 63, files: [{ id: "f-0", type: "video" }] });
  assert.equal(of("left-1").media.items[0].progress, 63);
  say("job", { clientId: "left-1", state: "going", why: null, progress: 12, files: [{ id: "f-0", type: "video" }] });
  assert.equal(of("left-1").media.items[0].progress, 63);
  assert.equal(of("left-1").media.items[0].duration, 24, "what was known stays known");
  say("job", { clientId: "left-1", state: "resting", why: "offline", progress: 63, files: [{ id: "f-0", type: "video" }] });
  assert.equal(of("left-1").waits, "offline");
  assert.equal(of("left-1").failed, false);
  say("job", { clientId: "left-1", state: "going", why: null, progress: 100, files: [{ id: "f-0", type: "video", full: "ilov3u-media://stage/f-0/full" }] });
  assert.equal(of("left-1").media.items[0].progress, 99);
  store.push({ ...words("i-3", 3, "our hills"), mine: true, body: JSON.parse(LEFT.body), files: [{ role: "full", part: 0, mime: "video/mp4", size: 9 }] });
  say("sent", { clientId: "left-1", id: "i-3" });
  await wait(5);
  assert.equal(shown().filter((m) => m.clientId === "left-1").length, 1, "it never blinks away in between");
  // The core's own news of the item comes right behind (lib/appLive.js reads it again then).
  const news = { all: false, ids: ["i-3"], kinds: ["chat"] };
  (coreEars.get("changed") ?? []).forEach((fn) => fn(news));
  await chat.refreshLatest(client, news);
  assert.equal(shown().filter((m) => m.clientId === "left-1").length, 1, "once, not twice");
  assert.equal(of("left-1").id, "i-3");
  assert.equal(of("left-1").pending, undefined);
  // This phone goes on showing its own file, also when the message is read once more.
  for (let again = 0; again < 2; again++) {
    assert.equal(of("left-1").media.items[0].localUrl, "ilov3u-media://stage/f-0/full");
    assert.equal(of("left-1").media.items[0].under, "ilov3u-media://stage/f-0/thumb");
    await chat.refreshLatest(client, news);
  }
});

test("A pick is known the moment the picker closes, and what's said of it before that isn't lost", async () => {
  answers.pick = () => {
    say("pick", { id: "p-1", type: "video", state: "loading", progress: 30, thumb: "ilov3u-media://stage/p-1/thumb", width: 1080, height: 1920, duration: 12 });
    say("pick", { id: "p-3", state: "failed", why: "unread" });
    return { picks: [{ id: "p-1", type: "video" }, { id: "p-2", type: "image" }, { id: "p-3", type: "image" }] };
  };
  const news = [];
  const stop = jobs.onPick((pick) => news.push(pick));
  const picked = await jobs.pickPhotos(10);
  assert.deepEqual(calls.filter(([name]) => name === "pick"), [["pick", { limit: 10 }]]);
  assert.deepEqual(picked.map((p) => [p.id, p.type, p.getting]), [["p-1", "video", true], ["p-2", "image", true]]);
  assert.equal(picked[0].previewUrl, "ilov3u-media://stage/p-1/thumb");
  assert.equal(picked[1].previewUrl, null, "there before its picture is");
  news.length = 0;
  say("pick", { id: "p-1", type: "video", state: "loading", progress: 20 });
  say("pick", { id: "p-1", type: "video", state: "ready", progress: 100 });
  assert.deepEqual(news.map((p) => [p.progress, p.getting]), [[30, true], [100, false]]);
  stop();
});

test("Sent while it's still being got ready: in the chat before the phone has answered, and only names go over", async () => {
  let answer;
  answers.send = () => new Promise((resolve) => (answer = resolve));
  const attachments = [
    { id: "p-1", native: true, type: "video", getting: true, progress: 30, previewUrl: "ilov3u-media://stage/p-1/thumb", width: 1080, height: 1920, duration: 12 },
    { id: "p-2", native: true, type: "image", getting: true, progress: 0, previewUrl: null },
  ];
  const going = send({ clientId: "new-1", kind: "image", body: "look", attachments });
  // (Nothing was waited for: this is still the tap.)
  const mine = of("new-1");
  assert.equal(shown().at(-1), mine);
  assert.deepEqual(mine.media.items.map((i) => [i.type, i.progress, i.duration]), [["video", 0, 12], ["image", 0, undefined]]);
  assert.equal(mine.failed, false);
  await wait(5);
  const [, given] = calls.find(([name]) => name === "send");
  assert.deepEqual(given.files, ["p-1", "p-2"]);
  assert.equal(typeof given.body, "string");
  assert.equal(JSON.parse(given.body).clientId, "new-1");
  assert.deepEqual(JSON.parse(given.body).album.map((a) => a.type), ["video", "image"]);
  assert.equal(JSON.parse(given.note).behind.place, 3);
  assert.ok(JSON.stringify(given).length < 1200, "words and names, no file");
  answer({});
  await going;
  assert.equal(of("new-1").failed, false);
});

test("Words sent with it go behind it, by the phone too; other words go at once as ever", async () => {
  answers.send = () => ({});
  await send({ clientId: "new-2", kind: "text", body: "from our walk", behindPhotos: true });
  const [, given] = calls.find(([name]) => name === "send");
  assert.deepEqual(given.files, []);
  assert.equal(JSON.parse(given.body).text, "from our walk");
  assert.deepEqual(JSON.parse(given.note).behind.ids, ["new-1"], "right behind it");
});

test("It didn't go: said kindly, with try again; that starts one new ring; taking it back ends it", async () => {
  say("job", { clientId: "new-1", state: "going", why: null, progress: 70, files: [] });
  say("job", { clientId: "new-1", state: "failed", why: "failed", progress: 70, files: [] });
  assert.equal(of("new-1").failed, true);
  assert.equal(of("new-1").media.items[0].progress, undefined);
  assert.equal(chat.canRetry(of("new-1")), true);
  assert.equal(chat.canRetry({ ...of("new-1"), failure: "long" }), false, "a film that's too long stays too long");
  const again = send({ clientId: "new-1", kind: "image", body: "look" });
  assert.equal(of("new-1").failed, false);
  assert.equal(of("new-1").media.items[0].progress, 0);
  await again;
  assert.deepEqual(calls.map(([name]) => name), ["retry"], "the same message, not a second one");
  say("job", { clientId: "new-1", state: "going", why: null, progress: 8, files: [] });
  assert.equal(of("new-1").media.items[0].progress, 8);
  calls.length = 0;
  chat.takeBack(client, "new-1");
  assert.equal(of("new-1"), undefined, "gone with the tap");
  await wait(5);
  assert.deepEqual(calls, [["takeBack", { clientId: "new-1" }]]);
  say("job", { clientId: "new-1", state: "going", why: null, progress: 9, files: [] });
  assert.equal(of("new-1"), undefined, "a late word doesn't bring it back");
});

test("The phone couldn't write it down: it says so, and nothing hangs", async () => {
  answers.send = () => {
    throw Object.assign(new Error("no"), { code: "disk" });
  };
  await send({ clientId: "new-3", kind: "image", body: "", attachments: [{ id: "p-9", native: true, type: "image" }] });
  assert.equal(of("new-3").failed, true);
  assert.equal(of("new-3").failure, "disk");
  assert.equal(jobs.jobOf("new-3"), null);
});

test("What's on its way stands where it was sent, however long it takes", () => {
  const at = (place, clientId) => ({ place, clientId });
  const there = [at(1, "a"), at(2, "b"), at(4, "d")];
  const names = (list) => list.map((m) => m.clientId);
  assert.deepEqual(names(chat.inPlace(there, [{ clientId: "film", pending: true, behind: { place: 2, ids: [] } }])), ["a", "b", "film", "d"]);
  // Words sent right behind a film stay behind it, also when it isn't up yet.
  assert.deepEqual(names(chat.inPlace(there, [{ clientId: "film", pending: true, behind: { place: 2, ids: [] } }, { clientId: "words", pending: true, behind: { place: 2, ids: ["film"] } }])), ["a", "b", "film", "words", "d"]);
  assert.deepEqual(names(chat.inPlace([], [{ clientId: "film", pending: true, behind: { place: 0, ids: [] } }])), ["film"]);
  assert.deepEqual(names(chat.inPlace(there, [{ clientId: "plain", pending: true }])), ["a", "b", "d", "plain"]);
});

// ---------- the shrine's own film ----------

const { shrineKey, useShrineActions } = await import("../src/lib/shrine.js");
const { filmPicked, filmTrouble } = await import("../src/lib/ownFilm.js");
const { tellTrouble, troubleNow } = await import("../src/lib/optimistic.js");
globalThis.testClient = client;
const look = { id: "look-1", kind: "shrine_look", mine: true, state: "open", createdAt: 1, place: 1, body: { background: "lilac", font: "flourish", colour: "plum", animation: "none", name: "mochi", setAt: 1 } };
let shrineItems = [look];
const wrote = [];
const shrineCore = {
  __test: true,
  items: async () => structuredClone(shrineItems),
  send: async (kind, body) => {
    const id = `made-${wrote.length}`;
    wrote.push(["send", kind, body]);
    shrineItems.push({ id, kind, body, mine: true, state: "open", createdAt: 2, place: 2 });
    return id;
  },
  edit: async (id, body) => {
    wrote.push(["edit", id, body]);
    shrineItems = shrineItems.map((item) => (item.id === id ? { ...item, body } : item));
  },
  delete: async (id) => void wrote.push(["delete", id]),
};
const shrine = useShrineActions({ core: shrineCore });
const lookIn = (list) => list.find((item) => item.kind === "shrine_look").body;
const seen = () => lookIn(client.getQueryData(shrineKey));
const saved = () => lookIn(shrineItems);
const stage = (n) => `ilov3u-media://stage/${PICK(n)}/full`;
const pickFilm = (n) => filmPicked({ id: PICK(n), native: true, type: "video", getting: true, progress: 10, previewUrl: null, full: null }, {});
const name = (what) => calls.filter(([called]) => called === what).map(([, args]) => args);

test("The shrine's film went while the app was closed: the look hears of it as it starts, and the chat never does", async () => {
  await jobs.begin();
  assert.equal(jobs.waitingJobs().some((job) => job.kind), false);
  assert.equal(shown().some((m) => m.clientId === "film-0"), false);
  await shrine.filmGoesOn();
  await wait(5);
  assert.deepEqual(saved().backdrop, { media: `media:${ITEM(0)}`, kind: "video" });
  assert.equal(saved().background, "custom");
  assert.equal(saved().name, "mochi", "the rest of the look stays");
  assert.deepEqual(name("heard"), [{ clientId: "film-0" }], "only then the phone may forget it");
  await shrine.filmGoesOn();
  assert.equal(name("heard").length, 1);
});

test("Saved while it's still being made small: on the shrine at once, nothing waits for it, and only its name goes over", async () => {
  answers.send = () => ({});
  assert.equal(pickFilm(1), stage(1));
  wrote.length = 0;
  await shrine.setBackdrop({ file: { pick: PICK(1), type: "video/mp4" }, kind: "video" });
  assert.deepEqual(seen().backdrop, { media: stage(1), kind: "video" });
  await wait(5);
  const [given] = name("send");
  assert.equal(given.kind, "media");
  assert.deepEqual(given.files, [PICK(1)]);
  assert.ok(JSON.stringify(given).length < 500, "a name, no film");
  assert.equal(chat.flatten(client.getQueryData(chat.chatKey)).some((m) => m.clientId === given.clientId), false);
  assert.equal(wrote.length, 0, "the look doesn't name what isn't there yet");
  // Another change of the look meanwhile: saved at once, with the backdrop that's really there. The shrine shows both.
  await shrine.setLook({ name: "biscuit" });
  await wait(5);
  assert.equal(saved().name, "biscuit");
  assert.deepEqual(saved().backdrop, { media: `media:${ITEM(0)}`, kind: "video" }, "never an address of this phone's own");
  assert.equal(seen().name, "biscuit");
  assert.deepEqual(seen().backdrop, { media: stage(1), kind: "video" });
  say("job", { clientId: given.clientId, state: "resting", why: "offline", progress: 40, files: [] });
  say("sent", { clientId: given.clientId, id: ITEM(1) });
  await wait(10);
  assert.deepEqual(saved().backdrop, { media: `media:${ITEM(1)}`, kind: "video" });
  assert.equal(saved().name, "biscuit");
  assert.deepEqual(wrote.filter(([what]) => what === "delete"), [["delete", ITEM(0)]], "the one before it goes");
  assert.deepEqual(name("heard"), [{ clientId: given.clientId }]);
});

test("It didn't go: the shrine is as it was, said kindly, and try again tries the same one", async () => {
  tellTrouble(null);
  pickFilm(2);
  await shrine.setBackdrop({ file: { pick: PICK(2) }, kind: "video" });
  await wait(5);
  const { clientId } = name("send")[0];
  say("job", { clientId, state: "failed", why: "failed", progress: 60, files: [] });
  await wait(5);
  assert.deepEqual(seen().backdrop, { media: `media:${ITEM(1)}`, kind: "video" });
  assert.equal(troubleNow().words, "the video didn’t save");
  troubleNow().retry();
  await wait(5);
  assert.deepEqual(seen().backdrop, { media: stage(2), kind: "video" });
  assert.deepEqual([name("send").length, name("retry")], [1, [{ clientId }]]);
  say("sent", { clientId, id: ITEM(2) });
  await wait(10);
  assert.deepEqual(saved().backdrop, { media: `media:${ITEM(2)}`, kind: "video" });
});

test("Too long, found out after it was saved: no try again, and the phone lets it go", async () => {
  tellTrouble(null);
  pickFilm(3);
  await shrine.setBackdrop({ file: { pick: PICK(3) }, kind: "video" });
  await wait(5);
  const { clientId } = name("send")[0];
  say("job", { clientId, state: "failed", why: "long", progress: 3, files: [] });
  await wait(5);
  assert.equal(troubleNow().words, filmTrouble("long"));
  assert.equal(troubleNow().retry, null);
  assert.deepEqual(name("takeBack"), [{ clientId }]);
  assert.deepEqual(seen().backdrop, { media: `media:${ITEM(2)}`, kind: "video" });
});

test("A backdrop chosen later wins, also when the film has just gone", async () => {
  tellTrouble(null);
  pickFilm(4);
  await shrine.setBackdrop({ file: { pick: PICK(4) }, kind: "video" });
  await wait(5);
  await shrine.setLook({ background: "stars" });
  assert.equal(seen().background, "stars");
  await wait(10);
  assert.equal(saved().background, "stars");
  assert.deepEqual(saved().backdrop, { media: `media:${ITEM(2)}`, kind: "video" }, "their own of before is still there to choose");
  assert.equal(name("takeBack").length, 1);
  assert.equal(troubleNow(), null, "nothing went wrong");

  answers.takeBack = () => ({ gone: false });
  pickFilm(5);
  await shrine.setBackdrop({ file: { pick: PICK(5) }, kind: "video" });
  await wait(5);
  const { clientId } = name("send").at(-1);
  await shrine.setLook({ background: "city" });
  await wait(5);
  wrote.length = 0;
  say("sent", { clientId, id: ITEM(5) });
  await wait(10);
  assert.equal(saved().background, "city");
  assert.deepEqual(wrote, [["delete", ITEM(5)]], "an item nobody names doesn't stay");
  assert.ok(name("heard").some((args) => args.clientId === clientId));
  delete answers.takeBack;
});
