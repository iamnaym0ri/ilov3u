// The daily question (src/lib/question.js): the same question on both phones, and nothing of a covered answer before both are there.
import assert from "node:assert/strict";
import { test } from "node:test";
import { KINDS, ORDER, SINCE, SPARE } from "../src/lib/questionOrder.js";
import { QUESTIONS } from "../src/lib/questions.js";
import { ANSWER_MAX, aheadOf, answerBody, beganOf, bookOf, dayAt, dayNumber, dayOf, freshOf, keyAt, keyFor, leftOf, monthsOf, otherFor, pagesOf, questionWords, withoutCovered } from "../src/lib/question.js";

let n = 0;
const T = Date.parse("2027-03-01T10:00:00Z") / 1000;
const make = (kind, body, author, createdAt = T, more = {}) => ({ id: `i-${String(++n).padStart(4, "0")}`, kind, body, author, state: "open", version: 1, createdAt, ...more });
/** The same items as each of the two phones holds them. */
const on = (who, items) => items.map(({ author, ...item }) => ({ ...item, mine: author === who }));
const cards = [make("profile", { name: "a" }, "a", T), make("profile", { name: "b" }, "b", T + 90_000)];
const answer = (day, text, author, more = {}, at = T) => make("day_answer", { day, question: "q-005", text, setAt: at, ...more }, author, at);
const SECRET = "the lighthouse with the blue door";

test("the list: 500 of them, none twice, each fit for the card", () => {
  assert.ok(QUESTIONS.length >= 500);
  assert.equal(new Set(QUESTIONS.map((q) => q.replace(/[^a-z]/g, ""))).size, QUESTIONS.length);
  for (const q of QUESTIONS) {
    assert.ok(q.length > 14 && q.length <= 100, q);
    assert.equal(q, q.toLowerCase());
    assert.doesNotMatch(q, /['"]|\s\s|^\s|\s$/, q);
    // Fit for every couple.
    assert.doesNotMatch(q, /\b(husband|wife|boyfriend|girlfriend|wedding|married|marry|our (kids|children|baby)|sex|sexy|naked|ex)\b/, q);
  }
});
test("a key is a place in the list for good, and one the core takes", () => {
  assert.equal(keyAt(0), "q-001");
  assert.equal(questionWords("q-001"), QUESTIONS[0]);
  assert.equal(questionWords(keyAt(365)), QUESTIONS[365]);
  for (const bad of ["q-000", "q-9999", "x", "", null, undefined, "q-1"]) assert.equal(questionWords(bad), null);
  QUESTIONS.forEach((_, i) => assert.match(keyAt(i), /^[a-z0-9-]{1,24}$/));
});
test("a day is a real day", () => {
  assert.equal(dayAt(dayNumber("2028-02-29")), "2028-02-29");
  assert.equal(dayNumber("2027-03-01") - dayNumber("2027-02-28"), 1);
  for (const bad of ["2027-02-29", "2027-13-01", "27-1-1", "", null]) assert.ok(Number.isNaN(dayNumber(bad)));
});

test("both phones begin on the same day, whoever's card is the older one, whatever order they come in", () => {
  const [mine, theirs] = [beganOf(on("a", cards)), beganOf(on("b", [...cards].reverse()))];
  assert.equal(mine, theirs);
  assert.equal(mine, Math.floor(T / 86_400) - 1);
  // A card changed later keeps the time it was first sent.
  assert.equal(beganOf(on("a", cards.map((card) => ({ ...card, version: 9, updatedAt: T + 9e6 })))), mine);
});
test("somebody without a name yet: the other one's card is enough, on both phones, and theirs changes nothing later", () => {
  const first = [...cards].sort((x, y) => x.createdAt - y.createdAt)[0];
  const alone = [beganOf(on("a", [first])), beganOf(on("b", [first]))];
  assert.deepEqual(alone, [beganOf(on("a", cards)), beganOf(on("a", cards))]);
  // A name given five days later: the list goes on as it was.
  const late = make("profile", {}, first === cards[0] ? "b" : "a", first.createdAt + 5 * 86_400);
  assert.equal(beganOf(on("a", [late, first])), alone[0]);
  assert.ok(dayOf(bookOf(on("b", [first])), "2027-03-02"));
  // Without any card, or with one that can't be read yet, nothing is asked.
  assert.equal(beganOf([]), null);
  assert.equal(beganOf(on("a", [{ ...first, state: "waiting", body: null }])), null);
});
test("no phone on earth is before the beginning, and each day has the next question", () => {
  for (const second of [0, 1, 43_200, 86_399]) {
    const at = Date.parse("2027-03-01T00:00:00Z") / 1000 + second;
    const began = beganOf(on("a", [make("profile", {}, "a", at), make("profile", {}, "b", at + 5)]));
    assert.equal(keyFor("2027-02-28", began), keyAt(ORDER[0])); // (still the evening before, in the west)
    assert.equal(keyFor("2027-03-01", began), keyAt(ORDER[1]));
    assert.equal(keyFor("2027-02-27", began), null);
    assert.equal(keyFor(dayAt(began + ORDER.length - 1), began), keyAt(ORDER.at(-1)));
    assert.equal(keyFor(dayAt(began + ORDER.length), began), keyAt(ORDER[0]));
  }
});
test("the order: every question once, in a week's days or among the spare ones, and no kind of day twice in a row", () => {
  assert.deepEqual([...ORDER, ...SPARE].sort((a, b) => a - b), QUESTIONS.map((_, i) => i));
  assert.equal(ORDER.length % 7, 0);
  const kind = (place) => Object.keys(KINDS).find((key) => KINDS[key].includes(place + 1));
  ORDER.forEach((place, i) => i && assert.notEqual(kind(place), kind(ORDER[i - 1]), questionWords(keyAt(place))));
  // (Somebody new: nothing heavy on the first days.)
  assert.ok(!ORDER.slice(0, 4).some((place) => kind(place) === "T"));
});
test("a couple from before SINCE keeps the questions it had, and gets none of them again", () => {
  const since = dayNumber(SINCE);
  for (const long of [1, 20, 300]) {
    const began = since - long;
    assert.equal(keyFor(dayAt(since - 1), began), keyAt(long - 1), "until then, one after the other");
    const had = new Set(Array.from({ length: long }, (_, i) => keyFor(dayAt(began + i), began)));
    const next = Array.from({ length: 434 - 300 }, (_, i) => keyFor(dayAt(since + i), began));
    assert.equal(new Set(next).size, next.length);
    assert.ok(next.every((key) => questionWords(key) && !had.has(key)));
    assert.ok(Array.from({ length: 80 }, (_, i) => otherFor(dayAt(since + i), began)).every((key) => questionWords(key) && !had.has(key)));
  }
});
test("ask us another: the same one on both phones, as long as nobody has answered", () => {
  const cards = [make("profile", {}, "a", 1_800_000_000), make("profile", {}, "b", 1_800_000_005)];
  const day = "2027-03-02", began = beganOf(on("a", cards)), other = otherFor(day, began);
  assert.notEqual(other, keyFor(day, began));
  assert.equal(other, otherFor(day, beganOf(on("b", cards))));
  assert.equal(dayOf(bookOf(on("a", cards)), day, true).question, other);
  assert.equal(dayOf(bookOf(on("a", cards)), day).free, true);
  // One of them answers the other one: from then on it is the day's question on both, whatever the second one had on the screen.
  const said = [...cards, make("day_answer", answerBody({ day, question: other, text: "the boat" }), "a", 1_800_100_000)];
  for (const [who, on_] of [["a", true], ["b", false]]) {
    const it = dayOf(bookOf(on(who, said)), day, on_);
    assert.equal(it.question, other);
    assert.equal(it.free, false);
  }
  // … and the other way round: the usual one was answered first.
  const usual = [...cards, make("day_answer", answerBody({ day, question: keyFor(day, began), text: "the boat" }), "a", 1_800_100_000)];
  assert.equal(dayOf(bookOf(on("b", usual)), day, true).question, keyFor(day, began));
});

test("until both have answered, no word of theirs leaves: not the text, not its length, not its id", () => {
  const items = [...cards, answer("2027-03-05", SECRET, "b")];
  const book = bookOf(on("a", items));
  assert.deepEqual(book.days["2027-03-05"].theirs, { covered: true });
  assert.equal(book.days["2027-03-05"].open, false);
  assert.ok(!JSON.stringify(book).includes("lighthouse") && !JSON.stringify(book).includes(items[2].id));
  assert.deepEqual(dayOf(book, "2027-03-05").theirs, { covered: true });
  // The writer sees their own.
  assert.equal(bookOf(on("b", items)).days["2027-03-05"].mine.text, SECRET);
  // An answer to another day opens nothing.
  assert.ok(!JSON.stringify(bookOf(on("a", [...items, answer("2027-03-04", "mine", "a")]))).includes("lighthouse"));
  // Neither does one that isn't open here, was taken back, or has no words.
  for (const no of [{ state: "waiting", body: null }, { state: "deleted" }]) assert.ok(!JSON.stringify(bookOf(on("a", [...items, { ...answer("2027-03-05", "x", "a"), ...no }]))).includes("lighthouse"));
  assert.ok(!JSON.stringify(bookOf(on("a", [...items, answer("2027-03-05", "  ", "a")]))).includes("lighthouse"));
});
test("with both there, both phones open the same two", () => {
  const items = [...cards, answer("2027-03-05", SECRET, "b"), answer("2027-03-05", "the boat", "a", {}, T + 60)];
  const [a, b] = [bookOf(on("a", items)).days["2027-03-05"], bookOf(on("b", items)).days["2027-03-05"]];
  assert.ok(a.open && b.open);
  assert.equal(a.theirs.text, SECRET);
  assert.equal(a.mine.text, b.theirs.text);
});
test("what's handed on leaves covered answers out, and only those", () => {
  const items = [...cards, answer("2027-03-05", SECRET, "b"), answer("2027-03-05", "mine", "a"), answer("2027-03-06", SECRET, "b"), answer("2027-03-07", "mine too", "a"), make("chat", { type: "text", text: "hi" }, "b")];
  const left = withoutCovered(on("a", items));
  assert.equal(left.length, items.length - 1);
  assert.ok(!left.some((item) => item.body.day === "2027-03-06"));
  assert.equal(withoutCovered(on("b", items)).length, items.length - 1);
});

test("the older answer's question is the day's on both phones, whatever was counted", () => {
  const items = [...cards, answer("2027-03-05", "one", "b", { question: "q-009" }, T + 50), answer("2027-03-05", "two", "a", { question: "q-010" }, T + 90)];
  for (const who of ["a", "b"]) assert.equal(bookOf(on(who, items)).days["2027-03-05"].question, "q-009");
  assert.equal(bookOf(on("a", items)).days["2027-03-05"].mine.asked, "q-010");
  assert.equal(bookOf(on("a", items)).days["2027-03-05"].theirs.asked, undefined);
  // One this phone doesn't know yet (their app is newer): what it counted itself.
  const newer = bookOf(on("a", [...cards, answer("2027-03-05", "one", "b", { question: "q-999" })]));
  assert.equal(dayOf(newer, "2027-03-05").question, keyFor("2027-03-05", newer.began));
});
test("two from one person for one day: the newest counts, the same on both phones", () => {
  const items = [...cards, answer("2027-03-05", "old", "a", { setAt: T + 1 }), answer("2027-03-05", "new", "a", { setAt: T + 9 }), answer("2027-03-05", "theirs", "b")];
  assert.equal(bookOf(on("a", items)).days["2027-03-05"].mine.text, "new");
  assert.equal(bookOf(on("b", [...items].reverse())).days["2027-03-05"].theirs.text, "new");
});
test("hearts: theirs on mine, mine on theirs", () => {
  const items = [...cards, answer("2027-03-05", "one", "b"), answer("2027-03-05", "two", "a")];
  items.push(make("reaction", { parent: items[2].id, reaction: "heart" }, "a"));
  const day = bookOf(on("a", items)).days["2027-03-05"];
  assert.deepEqual([day.mine.hearted, day.theirs.hearted], [false, true]);
  assert.deepEqual([bookOf(on("b", items)).days["2027-03-05"].mine.hearted], [true]);
});

test("what's sent is what the core takes", () => {
  const now = 1_800_000_000_500;
  assert.deepEqual(answerBody({ day: "2027-03-05", question: "q-012", text: "  hello  " }, now), { day: "2027-03-05", question: "q-012", text: "hello", setAt: 1_800_000_000 });
  assert.equal(Array.from(answerBody({ day: "2027-03-05", question: "q-012", text: "💜".repeat(700) }).text).length, ANSWER_MAX);
  for (const bad of [{ text: "   " }, { text: "x", day: "2027-3-5" }, { text: "x", question: "" }]) assert.equal(answerBody({ day: "2027-03-05", question: "q-012", ...bad }), null);
});

test("ahead, fresh, and the book", () => {
  const today = "2027-03-10";
  const now = Date.parse(`${today}T12:00:00Z`);
  const s = now / 1000;
  const both = (day, at) => [answer(day, "x", "a", {}, at), answer(day, "y", "b", {}, at + 1)];
  const items = [...cards, ...both("2027-03-09", s - 9_000), ...both("2027-03-02", s - 700_000), answer("2027-03-11", SECRET, "b"), answer("2027-03-06", "only me", "a"), ...both("2027-02-28", s - 900_000)];
  const book = bookOf(on("a", items));
  assert.equal(aheadOf(book, today), "2027-03-11");
  assert.equal(aheadOf(book, "2027-03-09"), null);
  assert.equal(freshOf(book, today, [], now), "2027-03-09");
  assert.equal(freshOf(book, today, ["2027-03-09"], now), null); // (the others opened more than a week ago)
  assert.deepEqual(monthsOf(book, today), ["2027-03", "2027-02"]);
  assert.deepEqual(pagesOf(book, "2027-03", today).map((it) => it.day), ["2027-03-09", "2027-03-06", "2027-03-02"]);
  assert.deepEqual(leftOf(book, "2027-03", today).map((it) => it.day), ["2027-03-08", "2027-03-07", "2027-03-05", "2027-03-04", "2027-03-03", "2027-03-01"]);
  assert.deepEqual(leftOf(bookOf(on("a", cards)), "2027-03", today), []);
  assert.deepEqual(monthsOf(null, today), ["2027-03"]);
});
