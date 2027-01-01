// The question game on a phone (src/lib/askStore.js): a tap shows at once, every tap arrives once, a failure is told and put right,
// and the partner hears of it once. Two phones with a core that only passes items on; no React.
import assert from "node:assert/strict";
import test from "node:test";
import { createAsks } from "../src/lib/askStore.js";

/** Two phones. `slow`: ms a write takes; `fails`: the next writes that fail; `line`: what's said between them, which can be cut. */
function couple() {
  let n = 0, clock = Date.parse("2027-03-01T10:00:00Z");
  const phones = {};
  const held = [];
  const line = { on: true, pushes: [] };
  const deliver = (to, item) => phones[to].store.set(item.id, { ...structuredClone(item), mine: false, place: phones[to].store.get(item.id)?.place ?? ++phones[to].places });
  const pass = (from, item, push) => {
    const to = from === "a" ? "b" : "a";
    if (!line.on) return held.push([to, structuredClone(item)]);
    if (push) line.pushes.push({ to, tell: item.body.tell });
    return deliver(to, item);
  };
  for (const who of ["a", "b"]) {
    const phone = (phones[who] = { store: new Map(), places: 0, slow: 0, fails: 0, sent: 0, edits: 0, trouble: [], shown: null });
    const busy = async () => {
      await new Promise((done) => setTimeout(done, phone.slow));
      if (phone.fails > 0 && phone.fails--) throw new Error("no room");
    };
    const core = {
      items: async () => [...phone.store.values()],
      send: async (kind, body) => {
        assert.equal(kind, "ask");
        await busy();
        phone.sent += 1;
        const at = Math.floor(clock / 1000);
        const item = { id: `${who}${String(++n).padStart(4, "0")}`, kind, mine: true, state: "open", body: structuredClone(body), createdAt: at, updatedAt: at, place: ++phone.places };
        phone.store.set(item.id, item);
        pass(who, item, Boolean(body.tell));
        return item.id;
      },
      edit: async (id, body) => {
        await busy();
        phone.edits += 1;
        const item = { ...phone.store.get(id), body: structuredClone(body), updatedAt: Math.floor(clock / 1000) };
        phone.store.set(id, item);
        pass(who, item, false);
      },
    };
    phone.asks = createAsks({ core: () => core, put: (book) => (phone.shown = book), trouble: (told) => phone.trouble.push(told), now: () => clock });
    phone.card = async (key) => (await phone.asks.read()).cards.get(key);
  }
  return { ...phones, line, later: (ms) => (clock += ms), online: () => { line.on = true; held.splice(0).forEach(([to, item]) => deliver(to, item)); } };
}

test("a tap shows at once and stays; theirs opens it", async () => {
  const { a, b } = couple();
  a.slow = 30;
  const done = a.asks.say("ml-0001", { pick: "i" });
  assert.equal(a.shown.cards.get("ml-0001").mine.pick, "i", "before anything is saved");
  assert.equal(a.sent, 0);
  assert.equal(await done, true);
  assert.equal(a.sent, 1);
  assert.deepEqual((await b.card("ml-0001")).theirs, { covered: true });
  await b.asks.say("ml-0001", { pick: "you" });
  assert.equal((await a.card("ml-0001")).same, true);
  assert.equal((await b.card("ml-0001")).same, true);
});
test("thirty taps in a minute, as fast as they come: each is one item, and each arrives", async () => {
  const { a, b } = couple();
  a.slow = 5;
  const keys = Array.from({ length: 30 }, (_, i) => `ml-${String(i + 1).padStart(4, "0")}`);
  await a.asks.read();
  await Promise.all(keys.map((key) => a.asks.say(key, { pick: "i" })));
  assert.equal(a.sent, 30);
  assert.equal(a.edits, 0);
  await b.asks.read();
  assert.ok(keys.every((key) => b.asks.now().cards.get(key)?.waits === "me"));
});
test("the same tap twice is one answer; another one right after it changes it", async () => {
  const { a } = couple();
  a.slow = 10;
  const both = [a.asks.say("tt-0001", { pick: "a" }), a.asks.say("tt-0001", { pick: "a" })];
  await Promise.all(both);
  assert.equal(a.sent, 1);
  await Promise.all([a.asks.say("tt-0002", { pick: "a" }), a.asks.say("tt-0002", { pick: "b" }), a.asks.say("tt-0002", { pick: "a", text: "no, a" })]);
  assert.deepEqual([a.sent, a.edits], [2, 2], "one item, changed");
  const card = await a.card("tt-0002");
  assert.deepEqual([card.mine.pick, card.mine.text], ["a", "no, a"]);
  assert.equal(a.trouble.length, 0);
});
test("it couldn't be saved: back as it was, told once, and trying again does it", async () => {
  const { a, b } = couple();
  await b.asks.say("dp-0001", { text: "the sea" });
  await a.asks.read();
  a.fails = 1;
  assert.equal(await a.asks.say("dp-0001", { text: "rain" }), false);
  const card = a.shown.cards.get("dp-0001");
  assert.deepEqual([card.mine, card.theirs, card.open], [null, { covered: true }, false]);
  assert.deepEqual(a.trouble.map((one) => one.words), ["that didn’t save"]);
  await a.trouble[0].retry();
  assert.equal(a.shown.cards.get("dp-0001").theirs.text, "the sea");
});
test("both are open: my answer stays as they've read it", async () => {
  const { a, b } = couple();
  await a.asks.say("dp-0002", { text: "one" });
  await b.asks.say("dp-0002", { text: "two" });
  await a.asks.read();
  await a.asks.say("dp-0002", { text: "something else" });
  assert.equal((await a.card("dp-0002")).mine.text, "one");
  assert.equal(a.edits, 0);
});
test("changed before they answered: they only ever see the last one", async () => {
  const { a, b } = couple();
  await a.asks.say("dp-0003", { text: "one" });
  await a.asks.say("dp-0003", { text: "two" });
  await b.asks.say("dp-0003", { text: "mine" });
  assert.equal((await b.card("dp-0003")).theirs.text, "two");
  assert.deepEqual([a.sent, a.edits], [1, 1]);
});
test("both at the same moment, and a day without a line: both open on both phones", async () => {
  const { a, b, line, online, later } = couple();
  line.on = false;
  await Promise.all([a.asks.say("us-0001", { text: "a" }), b.asks.say("us-0001", { text: "b" }), a.asks.say("us-0002", { pick: "skip" }), b.asks.say("us-0002", { text: "b" })]);
  later(26 * 3600_000);
  await a.asks.say("us-0003", { text: "a" });
  assert.equal((await a.card("us-0001")).waits, "them");
  online();
  const [mine, theirs] = [await a.card("us-0001"), await b.card("us-0001")];
  assert.ok(mine.open && theirs.open);
  assert.equal(mine.parent, theirs.parent);
  assert.deepEqual([(await a.card("us-0002")).gone, (await b.card("us-0002")).gone], ["skip", "skip"]);
  assert.equal((await b.card("us-0003")).waits, "me");
});

test("the bell: once after a sitting, after the answers; nothing for what they saw themselves", async () => {
  const { a, b, line, later } = couple();
  a.slow = 5;
  a.asks.say("ml-0001", { pick: "i" });
  a.asks.say("ml-0002", { pick: "i" });
  a.asks.say("ml-0003", { pick: "skip" });
  await Promise.all([a.asks.ring(), a.asks.ring()]); // (closed, and the page went too)
  assert.deepEqual(line.pushes, [{ to: "b", tell: { n: 2, open: false } }]);
  later(60_000);
  await a.asks.say("ml-0004", { pick: "i" });
  await a.asks.ring();
  assert.equal(line.pushes.length, 1, "a minute later: nothing more");
  // The partner answers two of them, and tells.
  await b.asks.read();
  later(60_000);
  await b.asks.say("ml-0001", { pick: "i" });
  await b.asks.say("ml-0002", { pick: "you" });
  await b.asks.ring();
  assert.deepEqual(line.pushes[1], { to: "a", tell: { n: 2, open: true } });
  // They're both in it now: no bell, and none for it afterwards either once the other has answered.
  later(60_000);
  await a.asks.say("ml-0005", { pick: "i" });
  await a.asks.ring({ here: true });
  assert.equal(line.pushes.length, 2);
  later(1000);
  await b.asks.say("ml-0005", { pick: "i" });
  await b.asks.say("ml-0004", { pick: "i" });
  await a.asks.ring();
  assert.equal(line.pushes.length, 2);
  // No bell ever has a question in it.
  for (const phone of [a, b]) for (const item of phone.store.values()) if (item.body.tell) assert.deepEqual(Object.keys(item.body).sort(), ["setAt", "tell"]);
});
test("a bell that can't ring is nobody's trouble, and the next one counts for it", async () => {
  const { a, line } = couple();
  await a.asks.say("ml-0001", { pick: "i" });
  a.fails = 1;
  await a.asks.ring();
  assert.deepEqual([line.pushes.length, a.trouble.length], [0, 0]);
  await a.asks.ring();
  assert.deepEqual(line.pushes[0].tell, { n: 1, open: false });
});
test("signed out in the middle of it: nothing is written for the next one", async () => {
  const { a } = couple();
  await a.asks.read();
  a.slow = 20;
  const one = a.asks.say("ml-0001", { pick: "i" }), two = a.asks.say("ml-0001", { pick: "you" });
  a.asks.forget();
  assert.deepEqual([await one, await two], [false, false]);
  assert.equal(a.asks.now().cards.size, 0);
  assert.equal(a.trouble.length, 0);
  assert.equal(a.edits, 0);
});
