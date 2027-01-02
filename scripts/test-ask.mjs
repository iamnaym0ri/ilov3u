// The question game (src/lib/ask.js): the same order on both phones, nothing twice, and nothing of a covered answer before both are there.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ASK, BELL_REST, SETS, SET_KEYS, TEXT_MAX, askBody, askedOf, bellBody, bookOf, comingOf, countsOf, createBook, isAsk, isBell, isVote, keyAt, mayBeNew, newsOf,
  openedOf, orderOf, questionOf, seeing, seedOf, setOf, settle, sit, waitingOf, withoutCoveredAsks,
} from "../src/lib/ask.js";

const T = Date.parse("2027-03-01T10:00:00Z") / 1000;
const A = "11111111-0000-4000-8000-00000000000a", B = "11111111-0000-4000-8000-00000000000b";
const seed = seedOf(A, B);
const SECRET = "the lighthouse with the blue door";
let n = 0;
/** An item by "a" or "b". Each phone learns it in its own order (`place`). */
const say = (author, question, more = {}, at = T + ++n) => ({ id: `i-${String(++n).padStart(5, "0")}`, kind: ASK, author, state: "open", createdAt: at, updatedAt: at, place: n, body: { question, ...(isVote(setOf(question)) ? { pick: setOf(question) === "ml" ? "i" : "a" } : { text: setOf(question) === "pc" ? "12" : "a word" }), setAt: at, ...more } });
const bell = (author, tell = { n: 3, open: false }, at = T + ++n) => ({ id: `b-${String(++n).padStart(5, "0")}`, kind: ASK, author, state: "open", createdAt: at, updatedAt: at, place: n, body: { tell, setAt: at } });
/** The same items as each of the two phones holds them. */
const on = (who, items) => items.map(({ author, ...item }) => ({ ...item, mine: author === who }));
const card = (who, items, key) => bookOf(on(who, items)).cards.get(key);

test("the couple's order: everything once, the same on both phones, another one for another couple", () => {
  assert.equal(seedOf(A, B), seedOf(B, A));
  assert.equal(seedOf(A, null), null);
  for (const set of SET_KEYS) {
    const order = orderOf(set, seed);
    assert.equal(order.length, SETS[set].words.length);
    assert.equal(new Set(order).size, order.length);
    for (const key of order) assert.ok(questionOf(key) && setOf(key) === set, key);
    assert.notDeepEqual(order, orderOf(set, seedOf(A, "somebody else")));
    assert.notDeepEqual(order, order.map((_, i) => keyAt(set, i)), "shuffled");
  }
  const mix = orderOf("mix", seed);
  assert.equal(mix.length, SET_KEYS.reduce((sum, set) => sum + SETS[set].words.length, 0));
  assert.equal(new Set(mix).size, mix.length);
});
test("a new edition only adds to the end, in every set and in the mix", () => {
  const words = (set, size) => Array.from({ length: size }, (_, i) => `${set} ${i}`);
  const lib = (more) => Object.fromEntries(["ml", "tt", "wr", "fn", "us", "dp", "cl"].map((set, i) => { const editions = [40 + i, ...(more?.[set] ?? [])]; return [set, { words: words(set, editions.reduce((a, b) => a + b)), editions }]; }));
  const before = lib(), after = lib({ ml: [30], dp: [9, 4] });
  for (const set of [...Object.keys(before), "mix"]) {
    const [old, now] = [orderOf(set, seed, before), orderOf(set, seed, after)];
    assert.deepEqual(now.slice(0, old.length), old, set);
    assert.equal(new Set(now).size, now.length);
  }
  assert.equal(orderOf("ml", seed, after).length, 70);
});
test("a mix: taps and words by turns, never the same set twice in a row, nothing deep to begin with", () => {
  const sets = Object.fromEntries(["ml", "tt", "wr", "fn", "us", "dp", "cl"].map((set) => [set, { words: Array(60).fill("x"), editions: [60] }]));
  for (const who of ["x", "y", "z"]) {
    const order = orderOf("mix", seedOf(A, who), sets).slice(0, 200).map(setOf);
    for (let i = 1; i < order.length; i += 1) assert.notEqual(order[i], order[i - 1], `${i}`);
    for (let round = 0; round < 20; round += 1) {
      const ten = order.slice(round * 10, round * 10 + 10);
      assert.equal(ten.filter(isVote).length, 6);
      assert.ok(isVote(ten[0]) && ["fn", "us"].includes(ten[1]));
    }
  }
  // Playing one set by itself leaves the mix its own share of it: it comes from the other end.
  const alone = new Set(orderOf("ml", seed).slice(0, 100));
  assert.ok(orderOf("mix", seed).slice(0, 100).every((key) => !alone.has(key)));
});

test("what's sent: a vote, a side or words; nothing else", () => {
  assert.deepEqual(askBody({ question: "ml-0001", pick: "you" }, 5000), { question: "ml-0001", pick: "you", setAt: 5 });
  assert.deepEqual(askBody({ question: "tt-0001", pick: "a", text: "  because. " }, 5000), { question: "tt-0001", pick: "a", text: "because.", setAt: 5 });
  assert.equal(askBody({ question: "dp-0001", text: "é".repeat(600) }).text.length, TEXT_MAX);
  assert.deepEqual(askBody({ question: "dp-0001", pick: "skip", text: "x" }, 5000), { question: "dp-0001", pick: "skip", setAt: 5 });
  for (const bad of [{ question: "ml-0001", pick: "a" }, { question: "tt-0001", pick: "i" }, { question: "ml-0001", text: "x" }, { question: "dp-0001", text: "  " }, { question: "dp-0001" }, { question: "ml-1", pick: "i" }, { pick: "i" }]) assert.equal(askBody(bad), null, JSON.stringify(bad));
  assert.deepEqual(bellBody({ n: 99, open: 1 }, 5000), { tell: { n: 50, open: true }, setAt: 5 });
  assert.ok(isBell(on("a", [bell("a")])[0]) && !isAsk(on("a", [bell("a")])[0]));
});

test("covered: not a word of theirs leaves before this person has answered, then both are open on both phones", () => {
  const first = say("b", "dp-0003", { text: SECRET });
  const waits = card("a", [first], "dp-0003");
  assert.deepEqual([waits.theirs, waits.open, waits.waits, waits.mine], [{ covered: true }, false, "me", null]);
  assert.ok(!JSON.stringify([...bookOf(on("a", [first])).cards]).includes("lighthouse"));
  assert.equal(card("b", [first], "dp-0003").waits, "them");
  const both = [first, say("a", "dp-0003", { text: "rain" })];
  const [mine, theirs] = [card("a", both, "dp-0003"), card("b", both, "dp-0003")];
  assert.equal(mine.theirs.text, SECRET);
  assert.deepEqual([mine.mine.text, theirs.theirs.text], ["rain", "rain"]);
  assert.equal(mine.parent, first.id);
  assert.equal(theirs.parent, first.id, "kept under the same one on both");
});
test("a vote means the same person on both phones", () => {
  const same = [say("a", "ml-0002", { pick: "i" }), say("b", "ml-0002", { pick: "you" })];
  const [a, b] = [card("a", same, "ml-0002"), card("b", same, "ml-0002")];
  assert.deepEqual([a.mine.who, a.theirs.who, a.same], ["me", "me", true]);
  assert.deepEqual([b.mine.who, b.theirs.who, b.same], ["them", "them", true]);
  assert.equal(card("a", [say("a", "ml-0002", { pick: "i" }), say("b", "ml-0002", { pick: "i" })], "ml-0002").same, false);
  assert.equal(card("a", [say("a", "tt-0002", { pick: "b" }), say("b", "tt-0002", { pick: "b" })], "tt-0002").same, true);
  assert.equal(card("a", [say("a", "dp-0002"), say("b", "dp-0002")], "dp-0002").same, null);
});
test("put away: gone for both, and an answer that was there stays covered", () => {
  for (const pick of ["skip", "said"]) {
    const items = [say("b", "dp-0004", { text: SECRET }), say("a", "dp-0004", { pick, text: undefined })];
    const [a, b] = [card("a", items, "dp-0004"), card("b", items, "dp-0004")];
    assert.deepEqual([a.gone, a.goneBy, a.open, a.waits, a.theirs], [pick, "me", false, null, { covered: true }]);
    assert.deepEqual([b.gone, b.goneBy, b.theirs, b.mine.text], [pick, "them", null, SECRET]);
  }
  // Skipped, then answered after all: as if nothing had been.
  const back = card("a", [say("b", "dp-0004", { text: SECRET }), say("a", "dp-0004", { text: "yes" })], "dp-0004");
  assert.ok(back.open);
});

test("any order of arriving gives the same, and so does one at a time", () => {
  const items = [];
  const keys = orderOf("mix", seed).slice(0, 30);
  keys.forEach((key, i) => {
    if (i % 3 !== 1) items.push(say("a", key, i % 7 === 0 ? { pick: "skip", text: undefined } : {}));
    if (i % 4 !== 2) items.push(say("b", key));
  });
  const words = (book) => JSON.stringify([...book.cards.values()].sort((x, y) => (x.key < y.key ? -1 : 1)));
  const whole = words(bookOf(on("a", items)));
  assert.equal(words(bookOf(on("a", [...items].reverse()))), whole);
  const slow = createBook();
  const mine = on("a", items);
  for (let i = 1; i <= mine.length; i += 1) slow.take(mine.slice(0, i));
  assert.equal(words(slow.now()), whole);
  // The same again: the very same book. One new answer: every other card is the same object.
  const was = slow.now();
  assert.equal(slow.take(mine), was);
  const more = slow.take([...mine, ...on("a", [say("b", keys[1], {})])]);
  for (const [key, one] of was.cards) if (key !== keys[1]) assert.equal(more.cards.get(key), one);
  // Everything goes (another store): nothing stays.
  assert.equal(slow.take([]).cards.size, 0);
});
test("two phones of one person: one answer counts, the newest, the same one on both sides", () => {
  const items = [say("a", "tt-0005", { pick: "a", setAt: T }, T), say("a", "tt-0005", { pick: "b", setAt: T + 5 }, T + 5), say("b", "tt-0005", { pick: "b" }, T + 9)];
  assert.equal(card("a", items, "tt-0005").mine.pick, "b");
  assert.equal(card("b", items, "tt-0005").theirs.pick, "b");
  assert.equal(card("a", items, "tt-0005").parent, card("b", items, "tt-0005").parent);
  const level = [say("a", "tt-0006", { pick: "a", setAt: T }, T), say("a", "tt-0006", { pick: "b", setAt: T }, T), say("b", "tt-0006", {}, T)];
  assert.equal(card("a", level, "tt-0006").mine.pick, card("b", [...level].reverse(), "tt-0006").theirs.pick);
});
test("an older library: what it doesn't have waits quietly, counted apart", () => {
  const items = [say("b", "ml-9000"), say("b", "zz-0001", { text: "x" }), say("b", "ml-0001")];
  const book = bookOf(on("a", items));
  assert.equal(book.cards.get("ml-9000").question, null);
  const counts = countsOf(book);
  assert.deepEqual([counts.waiting, counts.beyond, counts.sets.ml.waiting], [1, 2, 1]);
  assert.deepEqual(waitingOf(book).map((one) => one.key), ["ml-0001"]);
});
test("nonsense from anywhere is as if it weren't there", () => {
  const bad = [{ kind: ASK, state: "open", body: null }, { kind: "chat", state: "open", body: { question: "ml-0001", pick: "i" } }, { kind: ASK, state: "waiting", body: null }, { kind: ASK, state: "open", body: { question: "ml-0001", pick: "a", setAt: 1 } }, { kind: ASK, state: "open", body: { question: "dp-0001", text: 7 } }];
  assert.equal(bookOf(bad.map((item, i) => ({ id: `x${i}`, mine: false, ...item }))).cards.size, 0);
});

test("what comes next: what waits for me, the oldest first, then the first nobody has touched", () => {
  const order = orderOf("dp", seed);
  const items = [say("b", order[4], {}, T + 900), say("b", order[9], {}, T + 100), say("a", order[0]), say("a", order[1], { pick: "skip", text: undefined }), say("b", "ml-0007")];
  const book = bookOf(on("a", items));
  assert.deepEqual(comingOf(book, "dp", { seed, count: 5 }), [order[9], order[4], order[2], order[3], order[5]]);
  assert.deepEqual(comingOf(book, "dp", { seed, count: 2, aloud: true }), [order[2], order[3]], "out loud: nothing that's written already");
  assert.deepEqual(comingOf(book, "waiting", { seed, count: 9 }), [order[9], order[4], "ml-0007"].sort((x, y) => book.cards.get(x).came - book.cards.get(y).came));
  assert.equal(comingOf(book, "mix", { seed, count: 3 }).length, 3);
  // Both walk the same way: what one of them has answered is what the other gets, then they go on together.
  assert.deepEqual(comingOf(bookOf([]), "dp", { seed, count: 9999 }), [...order]);
});
test("nothing ever comes twice, to the very end, and then it's over", () => {
  for (const set of ["tt", "mix"]) {
    const all = orderOf(set, seed);
    const had = new Set();
    const items = [], said = new Set();
    const book = { a: createBook(), b: createBook() };
    for (let turn = 0; had.size < all.length; turn += 1) {
      const who = turn % 3 ? "a" : "b";
      const next = comingOf(book[who].take(on(who, items)), set, { seed, count: 7 });
      if (next.length) for (const key of next) {
        assert.ok(!said.has(who + key), key);
        said.add(who + key);
        had.add(key);
        items.push(say(who, key));
      }
      assert.ok(turn < 2000);
    }
    for (const who of ["a", "b"]) for (let next; (next = comingOf(book[who].take(on(who, items)), set, { seed, count: 50 })).length; ) next.forEach((key) => items.push(say(who, key)));
    assert.equal(items.length, all.length * 2);
    const counts = countsOf(bookOf(on("a", items)));
    assert.equal(counts.both, all.length);
    if (set === "mix") assert.ok(Object.values(counts.sets).every((one) => one.left === 0));
  }
});

test("a sitting: nothing moves up to the card on top; for a skipped one another comes at the end", () => {
  const order = orderOf("dp", seed);
  let book = bookOf([]);
  const start = sit(book, { set: "dp", size: 5, seed });
  assert.deepEqual(start.keys, order.slice(0, 5));
  assert.equal(settle(start, book), start, "nothing happened: the same");
  // Answering changes nothing about the cards laid out.
  const items = [say("a", order[0])];
  book = bookOf(on("a", items));
  assert.equal(settle(start, book), start);
  // The second isn't for them: it stays where it lay, and one more comes.
  items.push(say("a", order[1], { pick: "skip", text: undefined }));
  book = bookOf(on("a", items));
  const skipped = settle({ ...start, at: 1 }, book);
  assert.deepEqual([skipped.keys, skipped.at], [order.slice(0, 6), 1]);
  assert.equal(settle(skipped, book), skipped, "only one comes for it");
  // The partner, at the same moment, puts away the one that's on top by now (it stays, and says so) and one further on (it goes).
  items.push(say("b", order[2], { pick: "skip", text: undefined }), say("b", order[4], { pick: "said", text: undefined }));
  book = bookOf(on("a", items));
  const live = settle({ ...skipped, at: 2 }, book);
  assert.deepEqual(live.keys, [order[0], order[1], order[2], order[3], order[5], order[6]]);
  assert.equal(book.cards.get(order[2]).goneBy, "them");
  assert.equal(settle(live, book), live);
});
test("a sitting at the end of a set: fewer cards, and it ends", () => {
  const order = orderOf("dp", seed);
  const items = order.slice(0, -2).map((key) => say("a", key));
  const last = sit(bookOf(on("a", items)), { set: "dp", size: 10, seed });
  assert.deepEqual(last.keys, order.slice(-2));
  const book = bookOf(on("a", [...items, say("a", order.at(-2), { pick: "skip", text: undefined })]));
  assert.equal(settle(last, book), last, "nothing left that could come for it");
  // The partner puts away the only one that's left: it's over.
  const over = settle(last, bookOf(on("a", [...items, say("b", order.at(-1), { pick: "skip", text: undefined })])));
  assert.deepEqual(over.keys, [order.at(-2)]);
});
test("out loud: what was talked about counts as a card, and is gone for both", () => {
  const order = orderOf("dp", seed);
  const start = sit(bookOf([]), { set: "dp", size: 3, seed, aloud: true });
  const book = bookOf(on("a", [say("a", order[0], { pick: "said", text: undefined })]));
  assert.equal(settle(start, book), start);
  assert.ok(!comingOf(bookOf(on("b", [say("a", order[0], { pick: "said", text: undefined })])), "dp", { seed, count: 9999 }).includes(order[0]));
});
test("out loud: one further on that the partner has answered meanwhile leaves; what this person did stays, also behind them", () => {
  const order = orderOf("dp", seed), said = { pick: "said", text: undefined };
  const mine = [say("a", order[0], said), say("a", order[1], said)], theirs = [say("b", order[2]), say("b", order[3])];
  const third = { ...sit(bookOf([]), { set: "dp", size: 5, seed, aloud: true }), at: 2 };
  const book = bookOf(on("a", [...mine, ...theirs]));
  assert.deepEqual(settle(third, book).keys, [order[0], order[1], order[2], order[4], order[5]], "the one being read out stays, the next one goes back for reading");
  const back = { ...third, at: 0 };
  assert.deepEqual(settle(back, bookOf(on("a", mine))), back, "going back takes nothing away");
  // With the phones apart an answered one is what one came for: it stays.
  const apart = sit(bookOf([]), { set: "dp", size: 5, seed });
  assert.deepEqual(settle(apart, book).keys, apart.keys);
});
test("left halfway: the next sitting goes on where the last one stopped", () => {
  const order = orderOf("dp", seed);
  const book = bookOf(on("a", order.slice(0, 4).map((key) => say("a", key))));
  assert.deepEqual(sit(book, { set: "dp", size: 3, seed }).keys, order.slice(4, 7));
  // And the partner begins with those four.
  const theirs = bookOf(on("b", order.slice(0, 4).map((key) => say("a", key))));
  assert.deepEqual(sit(theirs, { set: "dp", size: 6, seed }).keys, order.slice(0, 6));
});

test("an answer on its way is there at once, and its own item takes its place", () => {
  const book = createBook();
  const items = on("a", [say("b", "dp-0003", { text: SECRET })]);
  book.take(items);
  const body = askBody({ question: "dp-0003", text: "rain" }, T * 1000);
  const now = book.pend("dp-0003", body).cards.get("dp-0003");
  assert.deepEqual([now.open, now.theirs.text, now.mine.id, now.parent, now.late], [true, SECRET, null, null, false]);
  assert.equal(book.take(items).cards.get("dp-0003").open, true, "a read in between doesn't take it back");
  // It couldn't be saved: as before, and covered again.
  assert.deepEqual(book.drop("dp-0003", body).cards.get("dp-0003").theirs, { covered: true });
  book.pend("dp-0003", body);
  const own = { ...on("a", [say("a", "dp-0003", { text: "rain", setAt: T })])[0] };
  const kept = book.take([...items, own]).cards.get("dp-0003");
  assert.equal(kept.mine.id, own.id);
  assert.ok(kept.parent);
  assert.ok(book.isOpen("dp-0003"));
  book.drop("dp-0003", body);
  assert.ok(book.now().cards.get("dp-0003").open);
  // Somebody else signs in: nothing is left of it.
  book.pend("tt-0001", askBody({ question: "tt-0001", pick: "a" }));
  assert.equal(book.forget().cards.size, 0);
});

test("the bell: how many they haven't heard of; one for half an hour, until they've been here", () => {
  const hers = on("a", [say("a", "ml-0001", {}, T), say("a", "ml-0002", {}, T + 1), say("a", "ml-0003", { pick: "skip" }, T + 2)]);
  const book = createBook();
  book.take(hers);
  assert.deepEqual(book.bell(T * 1000), { n: 2, open: false });
  const rung = [...hers, ...on("a", [bell("a", { n: 2, open: false }, T + 3)])];
  book.take(rung);
  assert.equal(book.bell((T + 4) * 1000), null, "nothing new");
  const more = [...rung, ...on("a", [say("a", "ml-0004", {}, T + 60)])];
  book.take(more);
  assert.equal(book.bell((T + 61) * 1000), null, "told a minute ago");
  assert.deepEqual(book.bell((T + 3 + BELL_REST) * 1000), { n: 1, open: false });
  // They came meanwhile and answered one: the next bell may ring at once, and this time there's something to read.
  const back = [...more, ...on("a", [say("b", "ml-0001", {}, T + 70), say("b", "ml-0009", {}, T + 71), say("a", "ml-0009", {}, T + 80)])];
  book.take(back);
  assert.deepEqual(book.bell((T + 81) * 1000), { n: 2, open: true });
  // All of it answered by them after this person, live: they've seen it.
  const live = createBook();
  live.take(on("a", [say("a", "ml-0001", {}, T), say("b", "ml-0001", {}, T + 1)]));
  assert.equal(live.bell((T + 5) * 1000), null);
});

test("looking back: the newest first, in pages; hearts of numbers", () => {
  const items = Array.from({ length: 50 }, (_, i) => [say("a", keyAt("ml", i), { pick: i % 2 ? "i" : "you" }), say("b", keyAt("ml", i), { pick: i % 5 ? "you" : "i" })]).flat();
  const book = bookOf(on("a", items));
  const page = askedOf(book, "ml", { pages: 1, size: 30 });
  assert.deepEqual([page.cards.length, page.left, page.cards[0].key], [30, 20, keyAt("ml", 49)]);
  assert.equal(askedOf(book, "all", { pages: 2, size: 30 }).cards.length, 50);
  assert.equal(askedOf(book, "dp").cards.length, 0);
  const { ml } = countsOf(book).sets;
  assert.deepEqual([ml.both, ml.votes, ml.same, ml.me + ml.them], [50, 50, openedOf(book).filter((one) => one.same).length, ml.same]);
  const other = countsOf(bookOf(on("b", items))).sets.ml;
  assert.deepEqual([other.same, other.me, other.them], [ml.same, ml.them, ml.me], "the same on the other phone, the other way round");
});
test("news: what opened after I had answered, until I've looked", () => {
  const items = on("a", [say("a", "ml-0001", {}, T), say("b", "ml-0001", {}, T + 10), say("a", "ml-0002", {}, T), say("b", "ml-0002", {}, T + 20), say("b", "ml-0003", {}, T), say("a", "ml-0003", {}, T + 30)]);
  const book = bookOf(items);
  const seen = { since: 0, keys: [] };
  assert.deepEqual(newsOf(book, seen).map((one) => one.key), ["ml-0002", "ml-0001"]);
  const half = seeing(book, seen, ["ml-0002"]);
  assert.deepEqual(newsOf(book, half).map((one) => one.key), ["ml-0001"]);
  const all = seeing(book, half, ["ml-0001"]);
  assert.deepEqual(all, { since: T + 30, keys: [] }, "all seen: one number is enough");
  assert.equal(newsOf(book, all).length, 0);
  assert.equal(newsOf(book, null).length, 0, "a new phone: nothing of the past is news");
  const many = bookOf(on("a", Array.from({ length: 420 }, (_, i) => [say("a", keyAt("ml", i), {}, T), say("b", keyAt("ml", i), {}, T + i)]).flat()));
  let marks = { since: 0, keys: [] };
  for (const one of newsOf(many, marks).slice(0, -1).reverse()) marks = seeing(many, marks, [one.key]);
  assert.ok(marks.keys.length <= 400);
});

test("the sign on the play tab: the newest answers say whether the game has to be read for it", () => {
  const marks = { since: T + 10, keys: [], looked: T + 10 };
  const may = (items, seen = marks) => mayBeNew(on("a", items), seen, 80);
  assert.equal(may([]), false);
  assert.equal(may([say("b", "ml-0001", {}, T + 5)]), false, "seen in the game already");
  assert.equal(may([say("b", "ml-0001", {}, T + 20)]), true);
  assert.equal(may([say("b", "ml-0001", {}, T + 20), say("a", "ml-0001", {}, T + 21)]), false, "answered after theirs");
  const late = [say("a", "ml-0001", {}, T + 1), say("b", "ml-0001", {}, T + 20)];
  assert.equal(may(late), true, "theirs to one of mine");
  assert.equal(may(late, { ...marks, keys: ["ml-0001"] }), false, "seen turned over");
  assert.equal(may([say("b", "ml-0001", { pick: "skip" }, T + 20), bell("b", undefined, T + 30)]), false);
  assert.equal(may([say("b", "ml-0001", {}, T)], null), true, "a phone that never had the game open");
  assert.equal(mayBeNew(on("a", [say("a", "ml-0001"), say("a", "ml-0002")]), null, 2), true, "only mine are left of the newest: read it all once");
});

test("your data: a covered answer stays out, a bell of theirs too", () => {
  const items = on("a", [say("b", "dp-0001", { text: SECRET }), say("b", "dp-0002", { text: SECRET }), say("a", "dp-0002", { pick: "skip", text: undefined }), say("b", "dp-0003", { text: "mine is here" }), say("a", "dp-0003"), bell("b"), bell("a"), { ...say("b", "x"), kind: "chat" }]);
  const left = withoutCoveredAsks(items);
  assert.ok(!JSON.stringify(left).includes("lighthouse"));
  assert.equal(left.length, 5);
});

test("years of it stay quick", () => {
  const keys = orderOf("mix", seed);
  const lots = [];
  for (let i = 0; i < 4000; i += 1) {
    const key = keys[i] ?? `ml-${String(1000 + i).padStart(4, "0")}`;
    lots.push(say("a", key, {}, T + i), say("b", key, {}, T + i + 1));
  }
  const items = on("a", lots);
  const time = (fn) => { const from = performance.now(); fn(); return performance.now() - from; };
  const book = createBook();
  const first = time(() => book.take(items));
  const again = time(() => { for (let i = 0; i < 20; i += 1) book.take(items); }) / 20;
  const one = on("a", [say("b", "tt-0001", { pick: "b" })]);
  const more = time(() => countsOf(book.take([...items, ...one])));
  console.log(`8,000 items: first ${first.toFixed(1)} ms, nothing new ${again.toFixed(2)} ms, one more with the counts ${more.toFixed(1)} ms`);
  assert.ok(first < 400 && again < 15 && more < 60);
});
