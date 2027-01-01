// The shrine's centre stage (lists/69, 71, 72, 74, 75): each person has a shrine their partner makes.
// This phone designs the partner's ("theirs") from its own items and visits its own ("mine"), made of
// the partner's. The candle ledge (lit 24 hours, a wordless notice at once), offerings (a heart
// accepts them), the pins about the person (sealed pins; a few types free), plain letters in the
// design fields, the free plan's gates (off for now), the frame switch, and the shrine's
// notification title with previews hidden. The page's parts render in test-shrine.mjs.
import { registerHooks } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CANDLE_HOURS, FONTS, FRAMES, BACKGROUNDS, HEART_REACTION, NOTICE, PIN, TICK, WISH, foldShrine } from "../shared/shrine.js";
import { LIMITS_ON, SHRINE_LIMITS, countShrine, shrineAllows, shrineFree } from "../shared/limits.js";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../shared/plainLetters.js";

// Round 13: shrine.js now reaches api.js, which reads Vite's import.meta.env: empty here.
registerHooks({
  load: (url, context, next) => {
    const made = next(url, context);
    return /\/src\/[^?]*\.jsx?$/.test(url) ? { ...made, source: `import.meta.env ??= {};${made.source}` } : made;
  },
});
const { flushShrineNotices, shrineKey, useShrineActions } = await import("../src/lib/shrine.js");

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const cp = (...codes) => String.fromCodePoint(...codes);
// Noon, local time: "today" is the phone's own day.
const NOON = new Date(2026, 11, 13, 12).getTime();
const HOUR = 3_600_000;

let place = 0;
const item = (kind, body, { mine = true, id = `i${++place}` } = {}) => ({ id, kind, body, mine, state: "open", createdAt: Math.floor(NOON / 1000) + place, place: ++place });
/** The same items as the partner's phone sees them. */
const otherPhone = (items) => items.map((i) => ({ ...i, mine: !i.mine }));

function fakeCore(seed = []) {
  const list = [...seed];
  const sent = [];
  let n = 0;
  return {
    list,
    sent,
    sync: async () => null,
    items: async () => list,
    send: async (kind, body) => {
      const id = `s${++n}`;
      sent.push({ op: "send", kind, body, id });
      list.push({ id, kind, body, mine: true, state: "open", createdAt: Math.floor(NOON / 1000) + n, place: 500 + n });
      return id;
    },
    edit: async (id, body) => {
      sent.push({ op: "edit", id, body });
      const found = list.find((i) => i.id === id);
      if (found) found.body = body;
    },
    delete: async (id) => sent.push({ op: "delete", id }),
    react: async (parent, reaction) => {
      sent.push({ op: "react", parent, reaction });
      if (reaction) list.push({ id: `r${++n}`, kind: "reaction", body: { parent, reaction }, mine: true, state: "open", createdAt: 0, place: 900 + n });
    },
  };
}
/** The shrine's actions, as the page gets them, over a fake core. */
function actionsFor(core) {
  const client = new QueryClient();
  client.setQueryData(shrineKey, core.list);
  let actions;
  const Grab = () => {
    actions = useShrineActions({ core });
    return null;
  };
  renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(Grab)));
  return actions;
}

test("whose shrine: this phone designs the partner's from its own items, and visits its own, made of the partner's", () => {
  const items = [
    item("shrine_hero", { photo: "media:aaaa", frame: "vine", setAt: 1 }),
    item("shrine_hero", { photo: "media:bbbb", frame: "plain", setAt: 2 }, { mine: false }),
    item("shrine_look", { name: "mochi", font: "flourish", setAt: 1 }),
    item("pin", { type: "note", about: "reasons", items: ["your laugh"] }),
    item("pin", { type: "note", about: "favourites", items: ["tea"] }, { mine: false }),
  ];
  const theirs = foldShrine(items, { whose: "theirs" });
  const mine = foldShrine(items, { whose: "mine" });
  assert.deepEqual([theirs.whose, theirs.hero.photo, theirs.hero.frame, theirs.look.name, theirs.look.font], ["theirs", "media:aaaa", "vine", "mochi", "flourish"]);
  assert.deepEqual(theirs.pins.map((p) => p.about), ["reasons"]);
  assert.deepEqual([mine.whose, mine.hero.photo, mine.look.name, mine.look.font], ["mine", "media:bbbb", null, "flourish"], "nothing of mine decorates my own");
  assert.deepEqual(mine.pins.map((p) => p.about), ["favourites"]);
  // The page: the pencil, the editor and every "add" are the designer's, in the partner's shrine only.
  const page = read("../src/shrine/ProfilePage.jsx");
  assert.match(page, /designer=\{!own\}/);
  assert.match(page, /<EditButton [\s\S]*?data-only="theirs" inert=\{whose === "mine" \? true : undefined\} \/>/);
  assert.match(page, /\{tab && !own && <Decorate [^>]*shrine=\{query\.theirs\}/);
  assert.match(page, /params\.get\("whose"\) === "mine" \? "mine" : "theirs"/, "it opens on the partner's; a shrine notice opens one's own");
  assert.match(page, /<WhoseSwitch whose=\{whose\} partner=\{partner\}/);
  // Round 2's order: name → portrait → caption → ledge → song → board, and the switch stays outside the swipe.
  const order = ["<ShrineName", "<Portrait", "<Caption", "<Ledge", "<SongCard", "<AboutBoard"].map((tag) => page.indexOf(tag));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.ok(order.every((at) => at > 0));
  const stage = page.slice(page.indexOf("const partner ="));
  assert.doesNotMatch(stage, /<Notices|<GlanceCard|ShrineNumbers|days together/, "no notices, glance or numbers on the stage");
});

test("a candle: lit for 24 hours, received on the other phone, thanked with a heart; one a day is free", () => {
  const candle = item("pin", { type: "note", ledge: "candle", candle: "cream", board: false, setAt: NOON });
  let theirs = foldShrine([candle], { whose: "theirs", now: NOON + HOUR });
  assert.deepEqual(theirs.ledge.candles.map((c) => [c.candle, c.lit, c.mine, c.thanked]), [["cream", true, true, false]]);
  assert.deepEqual([theirs.ledge.lit, theirs.ledge.litToday, theirs.pins.length], [1, 1, 0], "on the ledge, never on the board");
  // Received: on the partner's phone it's in their own shrine.
  const received = foldShrine(otherPhone([candle]), { whose: "mine", now: NOON + HOUR });
  assert.deepEqual(received.ledge.candles.map((c) => [c.lit, c.mine]), [[true, false]]);
  assert.equal(foldShrine(otherPhone([candle]), { whose: "theirs", now: NOON + HOUR }).ledge.candles.length, 0, "not in the one they make");
  // Burnt down after 24 hours.
  const later = foldShrine([candle], { whose: "theirs", now: NOON + CANDLE_HOURS * HOUR + 1 });
  assert.deepEqual([later.ledge.candles[0].lit, later.ledge.lit, later.ledge.litToday], [false, 0, 0]);
  assert.equal(foldShrine([candle], { whose: "theirs", now: NOON + CANDLE_HOURS * HOUR - 1 }).ledge.candles[0].lit, true);
  // Thanked: the person in the frame's heart (their own heart on it counts, the lighter's doesn't).
  const thanks = item("reaction", { parent: candle.id, reaction: HEART_REACTION }, { mine: false });
  theirs = foldShrine([candle, thanks], { whose: "theirs", now: NOON + HOUR });
  assert.equal(theirs.ledge.candles[0].thanked, true);
  assert.equal(foldShrine([candle, { ...thanks, mine: true }], { whose: "theirs", now: NOON + HOUR }).ledge.candles[0].thanked, false);
  // The free plan: one a day, cream; counted, never stopped while the switch is off.
  assert.equal(SHRINE_LIMITS.candlesPerDay, 1);
  assert.equal(shrineAllows(foldShrine([], { whose: "theirs" }), "candle", "cream", { on: true }), true);
  assert.equal(shrineAllows(theirs, "candle", "cream", { on: true }), false, "the second today");
  assert.equal(shrineAllows(foldShrine([], { whose: "theirs" }), "candle", "lavender", { on: true }), false, "a plus colour");
  assert.equal(shrineAllows(theirs, "candle", "cream"), true, "LIMITS_ON is false: nothing stops");
  const two = foldShrine([candle, item("pin", { type: "note", ledge: "candle", board: false, setAt: NOON + 60_000 })], { whose: "theirs", now: NOON + HOUR });
  assert.deepEqual([countShrine(two).over.candles, countShrine(two).blocked], [true, []]);
});

test("an offering: left on the ledge (round 3: each may carry a note), accepted with a heart; a flower, a note, tea and cake are free", () => {
  const flower = item("pin", { type: "note", ledge: "offering", offering: "flower", board: false, setAt: NOON });
  const note = item("pin", { type: "note", ledge: "offering", offering: "note", text: "for you", board: false, setAt: NOON + 1 });
  const tea = item("pin", { type: "note", ledge: "offering", offering: "tea", text: "drink up", board: false, setAt: NOON + 2 });
  const theirs = foldShrine([flower, note, tea], { whose: "theirs", now: NOON + HOUR });
  assert.deepEqual(theirs.ledge.offerings.map((o) => [o.offering, o.text, o.accepted]), [["flower", "", false], ["note", "for you", false], ["tea", "drink up", false]]);
  const accepted = item("reaction", { parent: flower.id, reaction: HEART_REACTION }, { mine: false });
  assert.equal(foldShrine([flower, accepted], { whose: "theirs" }).ledge.offerings[0].accepted, true);
  // Seen on the partner's phone: in their own shrine, theirs to accept.
  assert.deepEqual(foldShrine(otherPhone([flower]), { whose: "mine" }).ledge.offerings.map((o) => [o.offering, o.mine]), [["flower", false]]);
  assert.deepEqual([shrineFree("offering", "flower"), shrineFree("offering", "note"), shrineFree("offering", "tea"), shrineFree("offering", "tulips")], [true, true, true, false]);
  assert.equal(countShrine(theirs).over.offerings, false);
  assert.equal(countShrine(foldShrine([item("pin", { type: "note", ledge: "offering", offering: "tulips", board: false, setAt: NOON })], { whose: "theirs", now: NOON + HOUR })).over.offerings, true, "a plus offering is counted");
});

test("the gestures notify at once, wordless: a candle or an offering is a sealed pin and a notice of its type, nothing more", async () => {
  const core = fakeCore();
  const actions = actionsFor(core);
  const temp = await actions.lightCandle({ candle: "cream" });
  // #445 A5: on the shrine in the same frame (a temporary id); the core's send follows.
  assert.ok(temp.startsWith("local-"));
  await actions.settled();
  const id = core.sent[0].id;
  assert.deepEqual(core.sent.map((s) => [s.op, s.kind]), [["send", PIN], ["send", NOTICE]], "no waiting for the session's notice");
  assert.deepEqual(core.sent[0].body, { type: "note", ledge: "candle", candle: "cream", board: false, setAt: core.sent[0].body.setAt });
  const notice = core.sent[1].body;
  assert.deepEqual(Object.keys(notice).sort(), ["action", "part", "ref", "setAt", "type"]);
  assert.deepEqual([notice.part, notice.action, notice.ref, notice.type], ["pin", "lit", id, "candle"], "the partner's phone words it (NOTIFICATIONS.md 1.3)");
  await actions.leaveOffering({ offering: "note", text: "a little thing" });
  await actions.settled();
  const [pin, told] = core.sent.slice(2).map((s) => s.body);
  assert.deepEqual([pin.ledge, pin.offering, pin.text], ["offering", "note", "a little thing"]);
  assert.deepEqual([told.part, told.action, told.type, "text" in told], ["pin", "left", "offering", false], "the note's words stay in the sealed pin");
  // Thanks and wishes: reactions and the person's own pin; no notice of their own.
  const before = core.sent.length;
  await actions.thank(id, true);
  await actions.addWish("a picnic");
  await actions.tickWish("w1", true);
  await actions.settled();
  assert.deepEqual(core.sent.slice(before).map((s) => [s.op, s.reaction ?? s.body?.about]), [["react", HEART_REACTION], ["send", WISH], ["react", TICK]]);
  await flushShrineNotices();
  assert.equal(core.sent.filter((s) => s.kind === NOTICE).length, 2, "the ledge's two, and nothing for thanks or wishes");
});

test("round 3: a phone whose core knows them says a note is with a gift, a note came later, a coupon was used, and names the new pins", async () => {
  const book = item("pin", { type: "note", about: "coupons", items: ["one long hug"] }, { mine: false, id: "book" });
  for (const knows of [true, false]) {
    const core = { ...fakeCore([book]), knows: async (what) => knows && what === "pin-kinds" };
    const actions = actionsFor(core);
    const run = async (what) => {
      const from = core.sent.length;
      await what();
      await actions.settled();
      await flushShrineNotices();
      return core.sent.slice(from).filter((s) => s.kind === NOTICE).map(({ body: { setAt, ref, ...rest } }) => rest); // eslint-disable-line no-unused-vars
    };
    assert.deepEqual(await run(() => actions.lightCandle({ candle: "rose", text: "for you" })), [{ part: "pin", action: "lit", type: "candle", ...(knows ? { gift: "rose", noted: true } : {}) }]);
    assert.deepEqual(await run(() => actions.leaveOffering({ offering: "tea" })), [{ part: "pin", action: "left", type: "offering" }], "no words, no note");
    const tea = core.sent.filter((s) => s.body?.offering === "tea").at(-1).id;
    assert.deepEqual(await run(() => actions.noteThing(tea, "drink up")), knows ? [{ part: "pin", action: "noted", type: "offering", gift: "tea", noted: true }] : []);
    assert.deepEqual(await run(() => actions.useCoupon("book", 0)), knows ? [{ part: "pin", action: "used", type: "coupon" }] : []);
    assert.deepEqual(core.sent.filter((s) => s.body?.about === "used").map((s) => [s.body.ref, s.body.index, s.body.items, s.body.board]), [["book", 0, ["one long hug"], false]]);
    assert.deepEqual(await run(() => actions.addPin({ type: "note", about: "scratch", items: ["look up"] })), [{ part: "pin", action: "added", ...(knows ? { type: "scratch" } : {}) }]);
  }
});

test("pins about the person: sealed pins with their type in the notice; a few types and 8 slots free, plus has the rest", async () => {
  const core = fakeCore();
  const actions = actionsFor(core);
  await actions.addPin({ type: "note", about: "amazing", items: ["tiny drawings", cp(0x1d4eb, 0x1d4fe, 0x1d4f7)] });
  await actions.settled();
  const [sent] = core.sent;
  assert.deepEqual([sent.kind, sent.body.about, sent.body.items], [PIN, "amazing", ["tiny drawings", "bun"]], "a pin's words take plain letters");
  await flushShrineNotices();
  assert.deepEqual(core.sent.at(-1).body.type, "amazing", "NOTIFICATIONS.md 1.2: the pin's own line");
  // The free types and slots (lists/72).
  const empty = foldShrine([], { whose: "theirs" });
  for (const type of ["reasons", "favourites", "cheer", "photo", "amazing", "says", "wishlist"]) assert.equal(shrineAllows(empty, "pin", type, { on: true }), true, type);
  const full = foldShrine(Array.from({ length: 8 }, () => item("pin", { type: "note", about: "reasons", items: ["x"] })), { whose: "theirs" });
  assert.equal(shrineAllows(full, "pin", "reasons", { on: true }), false, "the 9th slot");
  assert.equal(shrineAllows(full, "pin", "amazing", { on: true, paid: true }), true, "plus");
  assert.equal(shrineAllows(full, "pin", "amazing"), true, "LIMITS_ON is false: nothing stops");
  assert.equal(LIMITS_ON, false);
  // Ticking a line of one's own list edits it forward; only who pinned it can.
  const list = fakeCore([item("pin", { type: "note", about: "cheer", items: ["tea", "a walk"] }, { id: "cheer1" })]);
  const listActions = actionsFor(list);
  await listActions.tickLine("cheer1", 1, true);
  await listActions.settled();
  assert.deepEqual(list.sent[0].body.done, [1]);
  await assert.rejects(actionsFor(fakeCore([item("pin", { about: "cheer", items: ["x"] }, { id: "p", mine: false })])).tickLine("p", 0), /Only who pinned it/);
});

test("the wishlist: the person adds wishes to their own shrine, the designer ticks them off", () => {
  const list = item("pin", { type: "note", about: "wishlist", items: ["a kite"] });
  const wish = item("pin", { type: "note", about: WISH, text: "a picnic", board: false }, { mine: false });
  const tick = item("reaction", { parent: wish.id, reaction: TICK });
  const theirs = foldShrine([list, wish, tick], { whose: "theirs" });
  assert.deepEqual(theirs.wishes.map((w) => [w.text, w.mine, w.ticked]), [["a picnic", false, true]]);
  assert.deepEqual(theirs.pins.map((p) => p.about), ["wishlist"], "a wish isn't a pin of its own");
  // On the person's own phone: their wish, ticked by the designer.
  assert.deepEqual(foldShrine(otherPhone([list, wish, tick]), { whose: "mine" }).wishes.map((w) => [w.mine, w.ticked]), [[true, true]]);
});

test("lists/152: a gift's place is saved with it the first time: one item, one notice; moving it keeps its hour and tells nobody", async () => {
  const core = fakeCore();
  const actions = actionsFor(core);
  await actions.leaveOffering({ offering: "globe", spot: "frame", slot: 4 });
  await actions.lightCandle({ candle: "cream", slot: 0 });
  await actions.settled();
  assert.deepEqual(core.sent.map((s) => [s.op, s.kind]), [["send", PIN], ["send", NOTICE], ["send", PIN], ["send", NOTICE]], "nothing is saved twice");
  assert.deepEqual([core.sent[0].body.slot, core.sent[0].body.spot, core.sent[2].body.slot], [4, "frame", 0]);
  const at = NOON - HOUR;
  const candle = item(PIN, { type: "note", ledge: "candle", candle: "cream", board: false, setAt: at });
  const other = fakeCore([candle]);
  const there = actionsFor(other);
  await there.editPin(candle.id, { slot: 5, since: at });
  await there.settled();
  await flushShrineNotices();
  assert.deepEqual(other.sent.map((s) => s.op), ["edit"], "no notice");
  const moved = foldShrine([{ ...candle, body: { ...other.sent[0].body, setAt: NOON } }], { whose: "theirs", now: NOON + 1000 }).ledge.candles[0];
  assert.deepEqual([moved.slot, moved.at], [5, at], "`since` is when it was lit");
  // A place that isn't one, and the four new keepsakes.
  assert.equal("slot" in foldShrine([item(PIN, { type: "note", ledge: "candle", candle: "cream", slot: 7, setAt: at })], { whose: "theirs", now: NOON }).ledge.candles[0], false);
  for (const key of ["crane", "fireflies", "bunny", "globe"]) assert.equal(foldShrine([item(PIN, { type: "note", ledge: "offering", offering: key, setAt: at })], { whose: "theirs", now: NOON }).ledge.offerings[0].offering, key);
});

test("plain letters in the design fields (lists/71): fancy letters out; accents, every script, emoji and flags kept", () => {
  const overlay = (word, mark) => [...word].map((c) => c + cp(mark)).join("");
  const fancy = [
    cp(0x1d4eb, 0x1d4fe, 0x1d4f7), // bold script
    cp(0x1d41b, 0x1d42e, 0x1d427), // bold
    cp(0xff42, 0xff55, 0xff4e), // fullwidth
    cp(0x24d1, 0x24e4, 0x24dd), // circled
    cp(0x299, 0x1d1c, 0x274), // small capitals
    cp(0x1f151, 0x1f164, 0x1f15d), // negative circled
    overlay("bun", 0x336), // struck through
    overlay("bun", 0x332), // underlined
    overlay("bun", 0x20dd), // enclosed
  ];
  for (const text of fancy) {
    assert.equal(plainLetters(text), "bun", `${[...text].map((c) => c.codePointAt(0).toString(16)).join(" ")}`);
    assert.equal(hadFancyLetters(text), true);
  }
  const kept = ["Zoë", cp(0x674e), "محمد", cp(0x1f1eb, 0x1f1f7), cp(0x2764, 0xfe0f), `1${cp(0xfe0f, 0x20e3)}`, cp(0x1f171, 0xfe0f), "bun ♡"];
  for (const text of kept) {
    assert.equal(plainLetters(text), text, text);
    assert.equal(hadFancyLetters(text), false, text);
  }
  assert.equal(FANCY_HINT, "fancy letters come from fonts: pick one in style");
  // Where it applies: the name, the caption and its place, a pin's words, a wish, a note's words.
  const lib = read("../src/lib/shrine.js");
  for (const field of [/next\.name = plainLetters\(look\.name/, /plainLetters\(String\(line\)\)/, /plainLetters\(place/, /text: plainLetters\(pin\.text/, /plainLetters\(String\(text/, /const noteOf = \(text\) => .*plainLetters\(line\)/]) assert.match(lib, field);
  // lists/152: the editor's fields: the name, every line (the caption's and a pin's), a photo's words.
  const editor = read("../src/shrine/editor/WordTools.jsx") + read("../src/shrine/editor/PinsTools.jsx");
  assert.match(editor, /hadFancyLetters\(raw\) \? \{ name: plainLetters\(raw\)/);
  assert.match(editor, /text: plainLetters\(event\.target\.value\)/);
  assert.match(read("../src/shrine/editor/LineComposer.jsx"), /const fancy = hadFancyLetters\(raw\);\s*const parts = \(fancy \? plainLetters\(raw\) : raw\)/);
  // The profile's name (the Us sheet, and signing up) is one too.
  for (const file of ["../src/world/me/us/rings/DressUp.jsx", "../src/world/onboarding/AccountGate.jsx"]) {
    const code = read(file);
    assert.match(code, /if \(hadFancyLetters\(raw\)\) setFancy\(true\);/, file);
    assert.match(code, /hadFancyLetters\(raw\) \? plainLetters\(raw\) : raw/, file);
    assert.match(code, /FANCY_HINT/, file);
  }
  // The chat never: messages, letters and notes keep what was typed.
  assert.doesNotMatch(read("../src/world/chat/Composer.jsx"), /plainLetters/);
});

test("the free lists: 3 static frames and 8 animated, 3 backdrops, 3 fonts; a plus font is stopped only when limits are on, and only at saving", () => {
  assert.deepEqual(FRAMES.filter((f) => f.free).map((f) => f.key), ["plain", "ribbon", "crochet"]);
  assert.ok(FRAMES.filter((f) => f.animated).length >= 8);
  assert.ok(FRAMES.every((f) => f.free !== f.animated), "a free frame is still, a plus one moves");
  assert.deepEqual([SHRINE_LIMITS.frames, SHRINE_LIMITS.backgrounds, SHRINE_LIMITS.fonts], [3, 3, 3]);
  assert.deepEqual(BACKGROUNDS.filter((b) => b.free).map((b) => b.key), ["lilac", "cream", "city"]);
  // Request 417: Allura ("flourish") is the free default script; Parisienne ("script") stays, with plus.
  assert.deepEqual(FONTS.filter((f) => f.free).map((f) => f.key), ["flourish", "handwritten", "rounded"]);
  const shrine = foldShrine([], { whose: "theirs" });
  assert.equal(shrine.look.font, "flourish", "a readable script by default");
  for (const font of ["flourish", "handwritten", "rounded"]) assert.equal(shrineAllows(shrine, "font", font, { on: true }), true, font);
  for (const font of ["script", "pixel", "blackletter"]) {
    assert.equal(shrineAllows(shrine, "font", font, { on: true }), false, font);
    assert.equal(shrineAllows(shrine, "font", font, { on: true, paid: true }), true, `${font}, plus`);
    assert.equal(shrineAllows(shrine, "font", font), true, `${font}, while off`);
  }
  // Everything can be put on the live shrine; the editor asks once, before it saves.
  assert.match(read("../src/shrine/editor/Studio.jsx"), /if \(latest\.current\.before && \(!\(await latest\.current\.before\(\)\) \|\| !latest\.current\.dirty\)\) return/);
  assert.match(read("../src/shrine/editor/gate.jsx"), /if \(!gate\.on\) return null;/, "with the limits off there is nothing to ask");
});

test("a frame switch edits the hero forward, keeps the photo, and tells the partner the frame changed", async () => {
  const core = fakeCore([item("shrine_hero", { photo: "media:0b9c4f8e-1d8a-4c5e-9f1a-2b3c4d5e6f70", frame: "plain", focus: "center", setAt: 1 }, { id: "hero1" })]);
  const actions = actionsFor(core);
  await actions.setHero({ photo: "media:0b9c4f8e-1d8a-4c5e-9f1a-2b3c4d5e6f70", frame: "fairy-lights" });
  await actions.settled();
  assert.deepEqual(core.sent.map((s) => [s.op, s.id]), [["edit", "hero1"]], "the same item, no new photo");
  await flushShrineNotices();
  assert.deepEqual(core.sent.at(-1).body, { part: "hero", action: "framed", ref: "hero1", type: "frame", setAt: core.sent.at(-1).body.setAt });
  assert.equal(foldShrine(core.list, { whose: "theirs" }).hero.frame, "fairy-lights");
  assert.equal(foldShrine(otherPhone(core.list), { whose: "mine" }).hero.frame, "fairy-lights", "seen in the partner's own");
});

test("round 6: the line and the words under the name are kept in the look, and only once they aren't the first ones", async () => {
  const core = fakeCore([item("shrine_look", { background: "stars", font: "pen", colour: "plum", animation: "none", name: "mochi", setAt: 1 }, { id: "look1" })]);
  const body = () => { const { setAt, ...rest } = core.list.find((i) => i.id === "look1").body; return rest; };
  const save = async (look) => { const actions = actionsFor(core); await actions.setLook(look); await actions.settled(); };
  const kept = { background: "stars", font: "pen", colour: "plum", animation: "none", name: "mochi" };
  await save({ nameLine: "thread", story: "favourite", storyText: "" });
  assert.deepEqual(body(), kept, "the first ones: nothing to write down");
  await save({ nameLine: "cat", story: "own", storyText: "  mine for {n} " });
  assert.deepEqual(body(), { ...kept, nameLine: "cat", story: "own", storyText: "mine for {n}" });
  await flushShrineNotices();
  assert.deepEqual([core.sent.at(-1).body.part, core.sent.at(-1).body.type], ["look", "name"], "told as a change of the name");
  // Another change of the look leaves them be, on both phones.
  await save({ background: "city" });
  assert.deepEqual(body(), { ...kept, background: "city", nameLine: "cat", story: "own", storyText: "mine for {n}" });
  assert.equal(foldShrine(otherPhone(core.list), { whose: "mine" }).look.storyText, "mine for {n}");
  // Words of their own that were rubbed out again: no words. Then back to the first ones.
  await save({ story: "own", storyText: " " });
  assert.deepEqual(body(), { ...kept, background: "city", nameLine: "cat", story: "none" });
  await save({ nameLine: "thread", story: "favourite" });
  assert.deepEqual(body(), { ...kept, background: "city" });
  await flushShrineNotices();
  // A photo of their own behind the page writes the look anew: they go with it.
  assert.match(read("../src/lib/shrine.js"), /background: "custom"[^\n]*\.\.\.nameWords\(current\)/);
});

test("the shrine's notification: the partner's name is its title, so it shows with previews hidden (NOTIFICATIONS.md 2.2)", () => {
  const nse = read("../ios/App/NotificationService/NotificationService.swift");
  // N1 (the partner's picture) reads the name for the partner's other pushes too.
  assert.match(nse, /if outcome\.category == "SHRINE" \|\| PartnerAvatar\.shows\([^{]*\) \{\s*opened\.partner = RustCore\.snapshot\(host\)\?\.partnerName/);
  assert.match(nse, /if outcome\.category == "SHRINE", let name = opened\.partner, !name\.isEmpty, let line = outcome\.title \{\s*content\.title = name\s*content\.subtitle = line\s*\}/);
  assert.match(nse, /case "shrine_notice": return "\/world\?whose=mine"/, "a tap opens one's own shrine");
  assert.match(read("../ios/App/App/Notifications.swift"), /category\("SHRINE", \[\], hidden: "did something in your shrine ✧", showTitle: true\)/);
  // The core words both gestures (NOTIFICATIONS.md 1.3) and lets their notice through.
  const notify = read("../core/crates/ilov3u-core/src/notify.rs");
  assert.match(notify, /\("candle", \[\s*\("a candle for you 🕯", "\{name\} lit a candle for you\. go see it glow"\)/);
  assert.match(notify, /\("offering", \[\s*\("a little offering ✧"/);
});

test("lists/101: a candle's and an offering's notification carry 'light one back' and 'say thank you', answered from the lock screen", () => {
  const nse = read("../ios/App/NotificationService/NotificationService.swift");
  const app = read("../ios/App/App/Notifications.swift");
  const core = read("../ios/App/Shared/Core.swift");
  // The extension reads the notice (its type and the candle or offering it's about) from the store.
  assert.match(core, /static let ledgeCategories: \[String: String\] = \["candle": "SHRINE_CANDLE", "offering": "SHRINE_OFFERING"\]/);
  assert.match(nse, /outcome\.kind == "shrine_notice", !outcome\.locked,[\s\S]*?RustCore\.shrineNotice\(itemId, host: host\)[\s\S]*?RustCore\.ledgeCategory\(noticeType: notice\.type, opened: outcome\.opened, locked: outcome\.locked\)/);
  assert.match(nse, /content\.categoryIdentifier = category/);
  assert.match(nse, /if let category = opened\.screen \? "SCREEN_DRAWING" : opened\.ownSignal \? "TAP_OWN" : opened\.later \? "LETTER_LATER" : opened\.ledge\?\.category \?\? outcome\.category/);
  assert.match(nse, /if let ref = opened\.ledge\?\.ref \{ info\["ref"\] = ref \}/);
  // Both categories keep the shrine's hidden line and title; no button unlocks the phone.
  assert.match(app, /category\("SHRINE_CANDLE", \[lightBack, thank\], hidden: "did something in your shrine ✧", showTitle: true\)/);
  assert.match(app, /category\("SHRINE_OFFERING", \[thank, lightBack\], hidden: "did something in your shrine ✧", showTitle: true\)/);
  assert.match(app, /identifier: Self\.lightBack, title: "light one back 🕯", options: \[\]/);
  assert.match(app, /identifier: Self\.thank, title: "say thank you ♡", options: \[\]/);
  // Thank you: the ledge's heart on that candle or offering. Light one back: the web's two items.
  assert.match(app, /case AppNotificationCategories\.thank:[\s\S]*?info\["ref"\][\s\S]*?RustCore\.react\(ref, reaction: "heart"/);
  assert.match(app, /case AppNotificationCategories\.lightBack:[\s\S]*?RustCore\.lightCandle\(host:/);
  assert.match(core, /kind: "pin", json: try json\(\["type": "note", "ledge": "candle", "candle": "cream", "board": false, "setAt": at\]\)/);
  assert.match(core, /kind: "shrine_notice", json: try json\(\["part": "pin", "action": "lit", "ref": pin, "type": "candle", "setAt": at\]\)/);
  const web = read("../src/lib/shrine.js");
  assert.match(web, /lightCandle\(\{ candle = "cream", slot, text = "" \} = \{\}\) \{[\s\S]*?const body = \{ type: "note", ledge: "candle", candle, board: false, \.\.\.\(words \? \{ text: words \} : \{\}\), \.\.\.placeOf\(slot\), setAt: now\(\) \};[\s\S]*?core\.send\(PIN, body\)/, "the same candle the ledge lights");
  assert.match(web, /core\.send\(NOTICE, \{ part: "pin", action: "lit", ref: id, type: "candle", [^\n]*setAt: now\(\) \}\)/);
});

test("build 6: with locked notifications, or a push that couldn't be opened, a candle or offering shows no buttons", () => {
  const nse = read("../ios/App/NotificationService/NotificationService.swift");
  const core = read("../ios/App/Shared/Core.swift");
  // The one rule (CardTests' testLedgeButtonsOnlyOnAnOpenedUnlockedNotice runs it): opened and not locked.
  assert.match(core, /static func ledgeCategory\(noticeType: String\?, opened: Bool, locked: Bool\) -> String\? \{\s*guard opened, !locked, let noticeType else \{ return nil \}\s*return ledgeCategories\[noticeType\]\s*\}/);
  // A push that didn't open stops before the ledge is read, and present() leaves its content alone.
  const open = nse.slice(nse.indexOf("static func openContentPush"), nse.indexOf("static let cardKinds"));
  assert.ok(open.indexOf("guard let outcome = handled.outcome, outcome.opened else { return opened }") < open.indexOf("opened.ledge ="));
  const present = nse.slice(nse.indexOf("static func present("), nse.indexOf("static func communicate("));
  assert.match(present, /^[^]*?guard let opened, let outcome = opened\.handled\.outcome, outcome\.opened else \{ return \}/);
  // Locked: the neutral words, LOCKED only for a card's kinds, and it returns before any category or ref.
  const locked = present.slice(present.indexOf("if outcome.locked || hidden {"), present.indexOf("if let title = outcome.title"));
  assert.match(locked, /return\s*\}\s*$/);
  assert.doesNotMatch(locked, /ledge|SHRINE/);
  assert.ok(present.indexOf("opened.ledge?.category") > present.indexOf("if outcome.locked || hidden {"));
  // The neutral push itself names no category (server/push/content.js): no buttons before it opens.
  assert.doesNotMatch(read("../server/push/content.js"), /category/);
});

test("the band's bow is drawn, not an emoji", () => {
  const ribbon = read("../src/shared/play/DailyRibbon.jsx").replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, "");
  // An emoji picture (its own colour glyph, a box where the font has none); text glints like ♥ ✧ stay.
  assert.doesNotMatch(ribbon, /\p{Emoji_Presentation}|\ufe0f/u);
  assert.match(ribbon, /function RibbonBow\(\)/);
});

test("the portrait shows a photo the page already holds, and the ledge's heart keeps its own size", () => {
  const stage = read("../src/shrine/stage/Stage.jsx");
  const portrait = stage.slice(stage.indexOf("export function Portrait("), stage.indexOf("const dayIndex"));
  // A flag reset in an effect after mount would hide a photo that loaded first (WebKit's memory cache).
  assert.doesNotMatch(portrait, /setLoadedSrc\(null\)/);
  assert.match(portrait, /const loaded = src !== null && loadedSrc === src;/);
  assert.match(portrait, /img\?\.complete && img\.naturalWidth > 0/);
  // The thing's art size is for its own drawing only: the thank-you heart beside it stays small.
  const css = read("../src/shrine/stage/items.css");
  assert.match(css, /\.ledge-thing__heart\.ledge-thing__heart \{[^}]*width: 1\dpx/);
});
