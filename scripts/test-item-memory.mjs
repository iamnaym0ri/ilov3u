// What the core already said, kept by kind (src/lib/itemMemory.js, round 12): a kind crosses the bridge once, and after that only what
// the news names. node --test scripts/test-item-memory.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
// (The page's own event says "locked": this stands in for the page.)
globalThis.window ??= new EventTarget();
const { createCore } = await import("../src/lib/core.js");

/** A small core: items by place, its news, and a list of what it was asked. */
function phone({ deaf = false } = {}) {
  const items = [];
  const asked = [];
  let hear = null;
  let place = 0;
  const add = (kind, body = {}, more = {}) => {
    const item = { id: more.id ?? `${kind}-${++place}`, kind, body, state: "open", mine: false, place: ++place, updatedAt: place, ...more };
    items.push(item);
    return item;
  };
  const copy = (value) => structuredClone(value);
  const backend = {
    ...(deaf ? {} : { addListener: async (_event, fn) => ((hear = fn), { remove() {} }) }),
    items: async ({ kinds, limit, before = Infinity } = {}) => {
      asked.push(["items", (kinds ?? []).join("+"), limit ?? null]);
      const found = items.filter((item) => item.place < before && (!kinds || kinds.includes(item.kind ?? item.teaser?.kind)));
      return copy({ items: limit ? found.slice(-limit) : found });
    },
    open: async ({ id }) => (asked.push(["open", id]), copy({ item: items.find((item) => item.id === id) ?? null })),
    send: async ({ kind, body }) => ({ id: add(kind, body, { mine: true }).id }),
    edit: async ({ id, body }) => (Object.assign(items.find((item) => item.id === id), { body }), {}),
    delete: async ({ id }) => {
      for (let i = items.length - 1; i >= 0; i -= 1) if (items[i].id === id || items[i].body?.parent === id) items.splice(i, 1);
      return {};
    },
    react: async ({ parent, reaction }) => {
      const at = items.findIndex((item) => item.kind === "reaction" && item.mine && item.body.parent === parent);
      if (at >= 0) items.splice(at, 1);
      return { id: reaction ? add("reaction", { parent, reaction }, { mine: true }).id : null };
    },
    sync: async () => (asked.push(["sync"]), {}),
    wipe: async () => (items.splice(0), {}),
    signOut: async () => ({}),
    leave: async () => ({}),
    startOver: async () => ({}),
    restore: async () => ({}),
  };
  const core = createCore(backend);
  const say = (...changed) => hear({ all: false, ids: changed.map((item) => item.id), kinds: [...new Set(changed.map((item) => item.kind ?? ""))] });
  return { core, items, add, asked, say, all: () => hear({ all: true, ids: [], kinds: [] }), since: () => asked.splice(0) };
}
const ids = (list) => list.map((item) => item.id);

test("a kind is read once, whoever asks and with whichever others; at the same time counts as once", async () => {
  const { core, add, since } = phone();
  for (let i = 0; i < 50; i += 1) add(i % 2 ? "note" : "reaction");
  const [mail, hearts] = await Promise.all([core.items({ kinds: ["note", "reaction"] }), core.items({ kinds: ["reaction"] })]);
  assert.equal(mail.length, 50);
  assert.equal(hearts.length, 25);
  assert.deepEqual(since(), [["items", "note+reaction", null]]);
  const again = await core.items({ kinds: ["reaction", "note"] });
  assert.deepEqual(since(), []);
  assert.deepEqual(ids(again), ids(mail), "in the order this phone learned them");
  assert.notEqual(again, mail, "a list of its own");
  assert.equal(again[3], mail[3], "of the same objects");
});

test("news bring only what they name: something new with one question, something changed by its id, something gone is gone", async () => {
  const { core, add, items, say, since } = phone();
  const first = add("note", { text: "one" });
  for (let i = 0; i < 9; i += 1) add("note");
  await core.items({ kinds: ["note"] });
  since();
  const made = add("note", { text: "new" });
  say(made);
  assert.equal((await core.items({ kinds: ["note"] })).at(-1).body.text, "new");
  assert.deepEqual(since(), [["items", "note", 1]]);

  first.body = { text: "changed" };
  say(first);
  assert.equal((await core.items({ kinds: ["note"] }))[0].body.text, "changed");
  assert.deepEqual(since(), [["items", "note", 1], ["open", first.id]]);

  items.splice(items.indexOf(first), 1);
  say(first);
  assert.equal((await core.items({ kinds: ["note"] })).some((item) => item.id === first.id), false);
  since();
  // Of a kind nobody has read: nothing to do.
  say(add("chat"));
  await core.items({ kinds: ["note"] });
  assert.deepEqual(since(), []);
});

test("news that come while a kind is being read aren't lost", async () => {
  const { core, add, say } = phone();
  add("note");
  const reading = core.items({ kinds: ["note"] });
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
  const late = add("note", { text: "late" });
  await Promise.resolve();
  say(late);
  await reading;
  assert.equal((await core.items({ kinds: ["note"] })).some((item) => item.id === late.id), true);
});

test("what this page writes is there with the next read, before its own news", async () => {
  const { core, since } = phone();
  await core.items({ kinds: ["note", "reaction"] });
  const id = await core.send("note", { text: "mine" });
  assert.deepEqual(ids(await core.items({ kinds: ["note"] })), [id]);
  await core.edit(id, { text: "mine, better" });
  assert.equal((await core.items({ kinds: ["note"] }))[0].body.text, "mine, better");
  await core.react(id, "heart");
  assert.equal((await core.items({ kinds: ["reaction"] })).length, 1);
  await core.react(id, null);
  assert.equal((await core.items({ kinds: ["reaction"] })).length, 0, "a heart taken back has no id to go by");
  await core.react(id, "heart");
  await core.items({ kinds: ["reaction"] });
  await core.delete(id);
  assert.deepEqual([await core.items({ kinds: ["note"] }), await core.items({ kinds: ["reaction"] })], [[], []], "its heart goes with it");
  since();
});

test("a letter whose time has come is asked for again, without any news", async () => {
  const { core, items, since } = phone();
  const soon = Math.floor(Date.now() / 1000) + 1;
  items.push({ id: "held", kind: null, body: null, state: "held", teaser: { kind: "letter" }, visibleAt: soon, place: 1 });
  assert.equal((await core.items({ kinds: ["letter"] }))[0].state, "held");
  since();
  await core.items({ kinds: ["letter"] });
  assert.deepEqual(since(), []);
  Object.assign(items[0], { state: "open", kind: "letter", body: { text: "hello" } });
  await new Promise((done) => setTimeout(done, soon * 1000 - Date.now() + 20));
  assert.equal((await core.items({ kinds: ["letter"] }))[0].body.text, "hello");
});

test("a letter whose time has come while its words are still coming: a catch-up fetches them at once", async () => {
  const { core, items, since, say } = phone();
  const soon = Math.floor(Date.now() / 1000) + 1;
  items.push({ id: "held", kind: null, body: null, state: "held", teaser: { kind: "letter" }, visibleAt: soon, place: 1 });
  await core.items({ kinds: ["letter"] });
  Object.assign(items[0], { state: "waiting" });
  await new Promise((done) => setTimeout(done, soon * 1000 - Date.now() + 20));
  since();
  await core.items({ kinds: ["letter"] });
  await new Promise((done) => setTimeout(done, 10));
  assert.deepEqual(since(), [["items", "letter", 1], ["sync"]]);
  Object.assign(items[0], { state: "open", kind: "letter", body: { text: "hello" } });
  say(items[0]);
  assert.equal((await core.items({ kinds: ["letter"] }))[0].body.text, "hello");
});

test("an item that stays waiting: one catch-up every 5 seconds at most, six for it, then the core's own minute", async (t) => {
  let clock = Date.now();
  t.mock.method(Date, "now", () => clock); // (before the memory is made: it keeps Date.now)
  const { core, items, since, say } = phone();
  items.push({ id: "slow", kind: null, body: null, state: "waiting", teaser: { kind: "letter" }, visibleAt: 1, place: 1 });
  await core.items({ kinds: ["letter"] });
  const syncs = async (times, step) => {
    let n = 0;
    for (let i = 0; i < times; i += 1) {
      clock += step;
      since();
      say({ id: "slow", kind: "letter" });
      await core.items({ kinds: ["letter"] });
      await new Promise((done) => setTimeout(done, 10));
      n += since().filter(([what]) => what === "sync").length;
    }
    return n;
  };
  assert.equal(await syncs(5, 100), 1, "news after news within 5 s: one catch-up");
  assert.equal(await syncs(8, 5_000), 5, "every 5 s: up to six in all");
  assert.equal(await syncs(3, 60_000), 0, "then none: the core's own minute");
});

test("too much news at once, or \"everything\": read whole again", async () => {
  const { core, add, say, all, since } = phone();
  await core.items({ kinds: ["mood"] });
  since();
  say(...Array.from({ length: 60 }, () => add("mood")));
  assert.equal((await core.items({ kinds: ["mood"] })).length, 60);
  assert.deepEqual(since(), [["items", "mood", null]]);
  all();
  await core.items({ kinds: ["mood"] });
  assert.deepEqual(since(), [["items", "mood", null]]);
});

test("one item by its id is opened once, until there are news of it", async () => {
  const { core, add, say, since } = phone();
  const photo = add("chat", { text: "the sea" });
  await core.known(photo.id);
  assert.equal((await core.known(photo.id)).body.text, "the sea");
  assert.deepEqual(since(), [["open", photo.id]]);
  photo.body = { text: "the sea, again" };
  say(photo);
  assert.equal((await core.known(photo.id)).body.text, "the sea, again");
  // `open` always asks: what's about to be changed is never taken from memory.
  since();
  await core.open(photo.id);
  assert.deepEqual(since(), [["open", photo.id]]);
});

test("the chat's messages, pages and everything at once are always the core's own answer", async () => {
  const { core, add, since } = phone();
  add("chat");
  await core.items({ kinds: ["chat"] });
  await core.items({ kinds: ["chat"] });
  await core.items({ kinds: ["note"], limit: 5 });
  await core.items();
  assert.deepEqual(since(), [["items", "chat", null], ["items", "chat", null], ["items", "note", 5], ["items", "", null]]);
});

test("nothing stays: a wiped store, and a core whose news can't be heard", async () => {
  const { core, add } = phone();
  add("note");
  await core.items({ kinds: ["note"] });
  await core.wipe();
  assert.deepEqual(await core.items({ kinds: ["note"] }), []);

  const deaf = phone({ deaf: true });
  deaf.add("note");
  await deaf.core.items({ kinds: ["note"] });
  await deaf.core.items({ kinds: ["note"] });
  assert.equal(deaf.asked.length, 2, "without news nothing is kept");
});

// ---------- the chat's newest ----------

test("the newest messages: read once for everybody who looks at them, then one question per message", async () => {
  const { core, add, say, since } = phone();
  for (let i = 0; i < 200; i += 1) add(i % 10 ? "chat" : "signal", { text: String(i) });
  const [mixed, chat] = await Promise.all([core.items({ kinds: ["chat", "signal"], limit: 26 }), core.items({ kinds: ["chat"], limit: 60 })]);
  assert.deepEqual(mixed.map((item) => item.body.text), Array.from({ length: 26 }, (_, i) => String(174 + i)));
  assert.equal(chat.length, 60);
  assert.deepEqual(since(), [["items", "chat", 60], ["items", "signal", 60]]);
  const made = add("chat", { text: "new" });
  say(made);
  assert.equal((await core.items({ kinds: ["chat", "signal"], limit: 26 })).at(-1).body.text, "new");
  assert.equal((await core.items({ kinds: ["chat"], limit: 60 })).at(-1).body.text, "new");
  assert.deepEqual([...(await core.named([made.id], ["chat"])).values()].map((item) => item.body.text), ["new"]);
  assert.deepEqual(since(), [["items", "chat", 1]]);
  // Further back, or more of them: the core's own answer.
  await core.items({ kinds: ["chat"], limit: 50, before: 100 });
  await core.items({ kinds: ["chat"], limit: 90 });
  assert.equal(since().length, 2);
});

test("one of the newest is edited, taken back or hearted by the other one; an old one far down changes nothing here", async () => {
  const { core, add, items, say } = phone();
  const old = add("chat", { text: "long ago" });
  for (let i = 0; i < 80; i += 1) add("chat", { text: String(i) });
  const last = async () => (await core.items({ kinds: ["chat"], limit: 60 })).map((item) => item.body.text);
  await last();
  items.at(-3).body = { text: "better" };
  say(items.at(-3));
  assert.deepEqual((await last()).slice(-3), ["better", "78", "79"]);
  const gone = items.at(-1);
  items.pop();
  say(gone);
  assert.deepEqual((await last()).slice(-2), ["better", "78"]);
  assert.equal((await last()).length, 60, "still as many as asked for");
  old.body = { text: "edited" };
  say(old);
  assert.equal((await last()).includes("edited"), false);
  await core.items({ kinds: ["reaction"] });
  say(add("reaction", { parent: items.at(-1).id, reaction: "heart" }));
  assert.equal((await core.items({ kinds: ["reaction"] })).length, 1);
});

test("the few among many (the drawings): the chat is gone through once, then only what's new in it", async () => {
  const { core, add, items, say, since } = phone();
  for (let i = 0; i < 1000; i += 1) add("chat", i % 100 ? {} : { drawing: i });
  const trail = core.trail("chat", (item) => item.body.drawing != null);
  const first = await trail.read(2);
  assert.deepEqual(first.items.map((item) => item.body.drawing), [700, 800, 900]);
  assert.equal(since().length, 1);
  assert.equal((await trail.read(6)).items.length, 6, "further back from where it was");
  assert.equal(since().length, 1);
  assert.deepEqual((await trail.read(6)).items.length, 6);
  assert.equal(since().length, 0);
  const made = add("chat", { drawing: "new" });
  say(made, add("chat", {}));
  assert.equal((await trail.read(6)).items.at(-1).body.drawing, "new");
  items.splice(items.indexOf(made), 1);
  say(made);
  assert.equal((await trail.read(6)).items.at(-1).body.drawing, 900);
  const all = await trail.read(100);
  assert.equal(all.items.length, 10);
  assert.equal(all.until, 0, "to the very first");
  since();
  await trail.read(100);
  assert.equal(since().length, 0);
});

// ---------- the truth, from the other phone and after leaving ----------

test("from the other phone: an edit, a deletion with its heart, a heart given and taken back reach it at once", async () => {
  const { core, add, items, say } = phone();
  const note = add("note", { text: "one" });
  const kinds = ["note", "reaction"];
  await core.items({ kinds });
  const heart = add("reaction", { parent: note.id, reaction: "heart" });
  say(heart);
  assert.deepEqual(ids(await core.items({ kinds })), [note.id, heart.id]);
  note.body = { text: "two" };
  note.version = 2;
  say(note);
  assert.equal((await core.items({ kinds: ["note"] }))[0].body.text, "two");
  items.splice(items.indexOf(heart), 1);
  say(heart);
  assert.deepEqual(ids(await core.items({ kinds })), [note.id]);
  const again = add("reaction", { parent: note.id, reaction: "heart" });
  say(again);
  await core.items({ kinds });
  items.splice(0);
  say(note, again);
  assert.deepEqual(await core.items({ kinds }), []);
});

for (const [name, go] of Object.entries({
  "signing out": (core) => core.signOut(),
  leaving: (core) => core.leave(),
  "leaving and blocking": (core) => core.leave({ block: true }),
  "starting over": (core) => core.startOver("a"),
  "another person's store": (core) => core.restore("b"),
  "the lock (session.js forgetSession)": () => window.dispatchEvent(new Event("ilov3u:locked")),
}))
  test(`after ${name} nothing of before is left, not even what was still being read`, async () => {
    const { core, add, items, asked } = phone();
    add("note", { text: "ours" });
    const photo = add("chat", { drawing: 1 });
    const trail = core.trail("chat", (item) => item.body.drawing);
    await core.items({ kinds: ["note"] });
    await core.items({ kinds: ["chat"], limit: 5 });
    await core.known(photo.id);
    await trail.read(1);
    const late = core.items({ kinds: ["pin"] }); // (still on its way)
    await go(core);
    items.splice(0);
    await late;
    asked.splice(0);
    assert.deepEqual([await core.items({ kinds: ["note"] }), await core.items({ kinds: ["pin"] }), await core.items({ kinds: ["chat"], limit: 5 }), await core.known(photo.id), (await trail.read(1)).items], [[], [], [], null, []]);
    assert.deepEqual(asked.map(([what, of]) => `${what} ${of}`), ["items note", "items pin", "items chat", `open ${photo.id}`, "items chat"], "all asked for again");
  });

test("it is nowhere on the device: the memory writes to no storage, and the queries over it stay out of the kept copy", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../src/lib/itemMemory.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /localStorage|sessionStorage|indexedDB|idb-keyval|keychain|caches\./i);
  const { persistOptions } = await import("../src/lib/persist.js");
  const { fromStore } = await import("../src/lib/fromStore.js");
  for (const queryKey of [["core", "memories", "all"], ["core", "report-items"], ["core", "items"], ["core", "sketchbook", "drawn", 6]])
    assert.equal(persistOptions.dehydrateOptions.shouldDehydrateQuery({ queryKey, state: { status: "success" }, meta: fromStore(["note"]).meta }), false);
});
