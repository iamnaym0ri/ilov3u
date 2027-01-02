// The question game's screens (round 14), what can be said without a screen: the verdict on a turned card, the summing-up, the words of
// a question in one line, and that every deck has its name, its way of answering and its colours. world/play/ask/{sets,sum}.js
import assert from "node:assert/strict";
import { test } from "node:test";
import { SETS } from "../src/lib/asks/index.js";
import { ALL_KEYS, DECKS, HOW, SET_KEYS, TONES, asked, sizeOf, toned } from "../src/world/play/ask/sets.js";
import { knewWords, sumUp, sumWords, verdict } from "../src/world/play/ask/sum.js";

const vote = (mine, theirs, more = {}) => ({ key: "ml-1", set: "ml", question: { set: "ml", words: "sing in the shower" }, mine: { who: mine }, theirs: theirs && { who: theirs }, open: Boolean(theirs), same: theirs ? mine === theirs : null, gone: null, ...more });
const half = (mine, theirs, more = {}) => ({ key: "tt-1", set: "tt", question: { set: "tt", a: "tea", b: "coffee" }, mine: { pick: mine }, theirs: theirs && { pick: theirs }, open: Boolean(theirs), same: theirs ? mine === theirs : null, gone: null, ...more });
const words = (mine, theirs, more = {}) => ({ key: "dp-1", set: "dp", question: { set: "dp", words: "what helps?" }, mine: mine && { text: mine }, theirs: theirs && { text: theirs }, open: Boolean(mine && theirs), same: null, gone: null, ...more });

test("every deck of the library has a name, a way to answer and its tones, and nothing else is a deck", () => {
  // (The deck with pictures is there as soon as the library has it.)
  assert.deepEqual(ALL_KEYS.filter((set) => set !== "pc" || SETS.pc).sort(), Object.keys(SETS).sort());
  assert.deepEqual(ALL_KEYS.filter((set) => set !== "pc"), [...SET_KEYS]);
  for (const set of [...ALL_KEYS, "mix", "day"]) {
    assert.ok(DECKS[set].name, set);
    assert.ok(Object.values(toned(set)).every((colour) => /^#[0-9a-f]{6}$/.test(colour)), set);
  }
  for (const set of SET_KEYS) assert.equal(HOW[set], Array.isArray(SETS[set].words[0]) ? "half" : set === "ml" ? "who" : "words", set);
  assert.deepEqual([HOW.day, HOW.pc], ["words", "see"]);
});

test("words in a deck's colour can be read on the card (4.5 to 1)", () => {
  const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  for (const [set, tone] of Object.entries(TONES)) for (const paper of ["#fffaf1", "#efe3d3"]) assert.ok((light(paper) + 0.05) / (light(tone.ink) + 0.05) >= 4.5, `${set} on ${paper}`);
});

test("a question in one line", () => {
  assert.equal(asked(vote("me").question), "who’s most likely to sing in the shower?");
  assert.equal(asked(half("a").question), "tea or coffee?");
  assert.equal(asked({ set: "wr", a: "fly", b: "swim" }), "would you rather fly, or swim?");
  assert.equal(asked({ set: "day", words: "how was it?" }), "how was it?");
  assert.equal(asked(null), "");
  assert.deepEqual([10, 30, 60, 90].map(sizeOf), ["xl", "l", "m", "s"]);
});

test("the verdict says who meant whom", () => {
  assert.equal(verdict(vote("me", "me"), "sam"), "you both said you");
  assert.equal(verdict(vote("them", "them"), "sam"), "you both said sam");
  assert.equal(verdict(vote("me", "them"), "sam"), "you each said yourself");
  assert.equal(verdict(vote("them", "me"), "sam"), "you each said the other one");
  assert.equal(verdict(half("a", "a"), "sam"), "the same one");
  assert.equal(verdict(half("a", "b"), "sam"), "one of each");
  assert.equal(verdict(words("x", "y"), "sam"), "");
});

test("the summing-up counts only cards where one can mean the same", () => {
  const sum = sumUp([vote("me", "me"), half("a", "b"), words("x", "y"), vote("me", null), words(null, null), half("a", null, { gone: "skip" })]);
  assert.deepEqual(sum.marks, ["same", "split", "both", "waits", "left", "skip"]);
  assert.deepEqual([sum.same, sum.of, sum.open, sum.waits, sum.left, sum.skipped], [1, 2, 3, 1, 1, 1]);
  assert.equal(sum.split.key, "tt-1");
  assert.match(sumWords(sum, "sam").title, /1 of 2/);
  assert.match(sumWords(sum, "sam").line, /waits for sam/);
});

test("no sitting ends without a word, and nobody is told off", () => {
  assert.equal(sumWords(sumUp([words(null, null)]), "sam").title, "nothing answered this time");
  assert.equal(sumWords(sumUp([vote("me", null), vote("them", null)]), "sam").title, "2 cards answered");
  assert.equal(sumWords(sumUp([words("x", "y")]), "sam").title, "you both answered one");
  assert.equal(sumWords(sumUp([words(null, null, { gone: "said" })]), "sam").title, "one talked about");
  assert.equal(sumWords(sumUp([vote("me", "me"), half("a", "a")]), "sam").title, "the same one, all 2 times");
  assert.equal(sumWords(sumUp([vote("me", "them"), half("a", "b")]), "sam").title, "not one the same");
  assert.equal(sumWords(sumUp([vote("me", "them")]), "sam").title, "one of each");
  assert.equal(sumWords(sumUp([vote("me", "them"), words("x", "y"), words("x", "y")]), "sam").title, "you both answered 3");
  for (const cards of [[], [vote("me", "them")], [words("x", null)]]) assert.ok(!/only|should|failed|wrong/.test(Object.values(sumWords(sumUp(cards), "sam")).join(" ")));
});

test("a picture card says who knew whom, and the sitting counts it", () => {
  const card = (a, b, c, d) => ({ key: `pc-${a}${b}${c}${d}`, set: "pc", open: true, gone: null, mine: { takes: a, guess: b, text: "" }, theirs: { takes: c, guess: d, text: "" }, same: a === c });
  const says = [[1, 2, 2, 1], [1, 2, 2, 3], [1, 3, 2, 1], [1, 2, 1, 3], [1, 3, 2, 4]].map((one) => knewWords(card(...one), "mochi"));
  assert.deepEqual(says, ["you know each other", "you knew mochi", "mochi knew you", "the same one, and no idea", "full of surprises"]);
  const sum = sumUp([card(1, 2, 2, 1), card(1, 3, 2, 1), card(4, 4, 4, 1)]);
  assert.deepEqual([sum.seen, sum.knew, sum.same, sum.of], [3, 2, 1, 3]);
  assert.match(sumWords(sum, "mochi").line, /2 of 3 times/);
});
