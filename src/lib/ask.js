// The question game (round 14): everything that has to be the same on both phones is worked out here, from the items both of them hold:
// in which order a set comes, what is next, what may be read. No React, no core, no clock of its own. scripts/test-ask.mjs.
//
// It reads fast after years of it: `createBook` keeps what it knows and looks only at the items that are new or changed.
import { SETS } from "./asks/index.js";
import { PICTURES, VOTES, answers, isAsk, isBell, placeOf, putAway, setOf, takesOf } from "./askItems.js";

export * from "./askItems.js";
export { SETS };
export const SET_KEYS = Object.freeze(Object.keys(SETS));

const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
/** Older first; of two from the same second, the smaller id. The same on both phones. */
const older = (a, b) => num(a.createdAt) - num(b.createdAt) || (String(a.id) < String(b.id) ? -1 : 1);

// ---------- the questions ----------
/** A question's key: its set and its place there, for good. */
export const keyAt = (set, place) => `${set}-${String(place + 1).padStart(4, "0")}`;
const known = new Map();
/** ["which sofa?", "012.07 a green sofa", …]: each picture's name, and what it shows in a few words (read out, and there while it isn't). */
const pictured = (key, set, [words, ...four]) => ({ key, set, words, pictures: Object.freeze(four.map((one) => one.slice(0, 6))), labels: Object.freeze(four.map((one) => one.slice(7))) });
/** `{ key, set, words }`, `{ key, set, a, b }` where there are two sides, or `{ key, set, words, pictures, labels }` (four names, picturePack.js, and what each shows); null when this phone's library is older than the other one's. */
export function questionOf(key) {
  if (known.has(key)) return known.get(key);
  const set = setOf(key);
  const words = (Object.hasOwn(SETS, set ?? "") ? SETS[set].words : [])[placeOf(key) - 1];
  if (!words) return null;
  const question = Object.freeze(set === PICTURES ? pictured(key, set, words) : Array.isArray(words) ? { key, set, a: words[0], b: words[1] } : { key, set, words });
  known.set(key, question);
  return question;
}
/** Whether a set is answered with a tap. */
export const isVote = (set) => Object.hasOwn(VOTES, set);

// ---------- the order ----------
/** What both phones shuffle with: the two people, whoever asks. */
export const seedOf = (me, partner) => (me && partner ? [String(me), String(partner)].sort().join("~") : null);
/** Numbers from 0 to 1 that only depend on `words` (FNV-1a, then mulberry32). */
function dice(words) {
  let h = 2_166_136_261;
  for (const c of words) h = Math.imul(h ^ c.codePointAt(0), 16_777_619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
function shuffled(list, throwDice) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(throwDice() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
/** So many picture cards share a pack of pictures (24 in each, shared/picturePack.js). */
export const IN_PACK = 6;
/** A set's editions, each in this couple's order: [[key, …], …]. Every edition is shuffled by itself, so a new one only ever adds to the end. */
function partsOf(set, seed, sets) {
  let from = 0;
  return sets[set].editions.map((size, n) => {
    const keys = Array.from({ length: size }, (_, i) => keyAt(set, from + i));
    from += size;
    const roll = dice(`${seed}|${set}|${n}`);
    if (set !== PICTURES) return shuffled(keys, roll);
    // (Cards whose pictures lie in one pack come one after the other: the phone fetches a pack for six cards, not one for each.)
    const packs = Array.from({ length: Math.ceil(size / IN_PACK) }, (_, i) => keys.slice(i * IN_PACK, (i + 1) * IN_PACK));
    return shuffled(packs, roll).flatMap((pack) => shuffled(pack, roll));
  });
}
// Ten cards of a mix: taps and words by turns, twice from each set that's only a tap, once from each with words.
const MIX = ["tap", "word", "tap", "tap", "word", "tap", "word", "tap", "tap", "word"];
// Where there are picture cards (they came later, in an edition of their own), two of the ten are one.
const MIX_SEEN = ["tap", "word", "see", "tap", "word", "tap", "word", "see", "tap", "word"];
/**
 * The mix's own order. It takes each set from its end, so somebody who plays one set by itself (from its beginning) doesn't use up the
 * mix's share of it. Nothing deep or tender opens a round.
 */
function mixOf(seed, sets) {
  const taps = Object.keys(sets).filter(isVote), wordy = Object.keys(sets).filter((set) => !isVote(set) && set !== PICTURES);
  const editions = Math.max(...Object.values(sets).map((set) => set.editions.length));
  const parts = Object.fromEntries(Object.keys(sets).map((set) => [set, partsOf(set, seed, sets)]));
  const out = [];
  for (let n = 0; n < editions; n += 1) {
    const heap = Object.fromEntries(Object.keys(sets).map((set) => [set, [...(parts[set][n] ?? [])]]));
    const roll = dice(`${seed}|mix|${n}`);
    while (Object.values(heap).some((keys) => keys.length)) {
      const words = shuffled(wordy, roll);
      const light = words.findIndex((set) => set !== "dp" && set !== "cl");
      if (light > 0) [words[0], words[light]] = [words[light], words[0]];
      const turn = { tap: [...shuffled(taps, roll), ...shuffled(taps, roll)], word: words, see: [PICTURES, PICTURES] };
      for (const kind of heap[PICTURES]?.length ? MIX_SEEN : MIX) {
        const key = heap[turn[kind].shift()]?.pop();
        if (key) out.push(key);
      }
    }
  }
  return out;
}
const orders = new Map();
/** Every question of `set` ("mix": of all of them) in this couple's order. */
export function orderOf(set, seed, sets = SETS) {
  if (sets !== SETS) return set === "mix" ? mixOf(seed, sets) : partsOf(set, seed, sets).flat();
  const name = `${set}|${seed}`;
  if (!orders.has(name)) orders.set(name, Object.freeze(set === "mix" ? mixOf(seed, sets) : partsOf(set, seed, sets).flat()));
  return orders.get(name);
}

// ---------- what both of them said ----------
const COVERED = Object.freeze({ covered: true });
/** Two items of one person for one question (from two of their phones, or sent twice): the newest counts, the same one on both phones. */
const newest = (items) => items.reduce((best, item) => (!best || num(item.body.setAt) > num(best.body.setAt) || (num(item.body.setAt) === num(best.body.setAt) && older(best, item) < 0) ? item : best), null);

/**
 * One question as the screens get it:
 * `{ key, set, question, mine, theirs, open, gone, goneBy, waits, same, at, came, late, parent, ids }`
 * - `mine`: null or `{ id, pick, text, at, who }`; `theirs`: null, `{ covered: true }`, or the same once it's open. `who`: "me" or "them",
 *   the one a vote in `ml` means, seen from this phone.
 * - `open`: both have answered. `gone`: "skip" or "said", by `goneBy` ("me", "them"): it's over for both, and no answer shows any more.
 * - `waits`: "me" (the partner has answered, this person hasn't), "them", or null.
 * - `same`: both voted alike; null without a vote or while it isn't open.
 * - On a picture card each answer has `takes` and `guess` (1 to 4), and an open card `knew: { me, them }`: whether this person, and the
 *   partner, guessed right. `same`: both took the same one.
 * - `at`: when the later of the two answers was given; `came`: when theirs came into being; both in seconds. `late`: theirs came after mine.
 * - `parent`: the older of the two answers, what a memory of it is kept under; `ids`: both.
 */
function cardOf(key, mineAll, theirsAll, pending) {
  const held = newest(mineAll), theirs = newest(theirsAll);
  const mine = pending ? { id: held?.id ?? null, body: pending, createdAt: held?.createdAt ?? pending.setAt, place: held?.place ?? Infinity } : held;
  const set = setOf(key);
  const gone = putAway(mine?.body) ?? putAway(theirs?.body);
  const both = Boolean(mine && theirs && !gone);
  const said = ({ id, body }, own) => ({ id, pick: body.pick ?? null, text: set === PICTURES ? "" : body.text?.trim() ?? "", at: num(body.setAt), ...(set === "ml" ? { who: (body.pick === "i") === own ? "me" : "them" } : set === PICTURES ? takesOf(body.text?.trim()) : {}) });
  const card = {
    key,
    set,
    question: questionOf(key),
    mine: mine && !putAway(mine.body) ? said(mine, true) : null,
    theirs: !theirs || putAway(theirs.body) ? null : both ? said(theirs, false) : COVERED,
    open: both,
    gone,
    goneBy: !gone ? null : putAway(mine?.body) ? "me" : "them",
    waits: gone || both ? null : mine ? "them" : "me",
    same: null,
    at: Math.max(num(mine?.body.setAt), num(theirs?.body.setAt)),
    came: num(theirs?.createdAt),
    late: both && (theirs.place ?? 0) > (mine.place ?? 0),
    parent: both && mine.id ? [mine, theirs].sort(older)[0].id : null,
    ids: both ? [mine.id, theirs.id].filter(Boolean) : [],
  };
  if (both && isVote(set)) card.same = set === "ml" ? card.mine.who === card.theirs.who : card.mine.pick === card.theirs.pick;
  if (both && set === PICTURES) {
    card.same = card.mine.takes === card.theirs.takes;
    card.knew = { me: card.mine.guess === card.theirs.takes, them: card.theirs.guess === card.mine.takes };
  }
  return card;
}
const wordsOf = ({ question: _question, ...card }) => JSON.stringify(card); // eslint-disable-line no-unused-vars

/** How long after a bell the partner isn't told again, unless they've answered meanwhile. */
export const BELL_REST = 30 * 60;

/**
 * Everything they've answered, kept up to date. `take(items)`: all `ask` items as the core has them (only what's new or changed is
 * looked at). `pend(question, body)`: an answer on its way, shown at once; `drop(question, body)`: it couldn't be. Each gives the book as
 * the screens may see it: `{ cards: Map(key → card), last }`, the same object for as long as nothing changed; a covered answer stays in here.
 */
export function createBook() {
  const seen = new Map(); // id → item
  const entries = new Map(); // key → { mine: [item], theirs: [item] }
  const pending = new Map(); // key → body
  let told = 0; // when this person's last bell rang
  let theirLast = 0; // when the partner last did anything here
  let book = Object.freeze({ cards: new Map(), last: 0 });

  const put = (item, dirty) => {
    if (isBell(item) && item.mine) told = Math.max(told, num(item.createdAt));
    if (!isAsk(item)) return;
    const key = item.body.question;
    if (!entries.has(key)) entries.set(key, { mine: [], theirs: [] });
    entries.get(key)[item.mine ? "mine" : "theirs"].push(item);
    dirty.add(key);
  };
  const out = (item, dirty) => {
    const entry = entries.get(item.body?.question);
    if (!entry) return;
    for (const side of ["mine", "theirs"]) entry[side] = entry[side].filter((one) => one.id !== item.id);
    dirty.add(item.body.question);
  };
  function show(dirty) {
    let cards = null;
    for (const key of dirty) {
      const entry = entries.get(key) ?? { mine: [], theirs: [] };
      const stored = newest(entry.mine);
      // What was on its way is here.
      const way = pending.get(key);
      if (way && stored && num(stored.body.setAt) >= way.setAt && stored.body.pick === way.pick && stored.body.text === way.text) pending.delete(key);
      const had = book.cards.get(key);
      const none = !entry.mine.length && !entry.theirs.length && !pending.has(key);
      if (none) {
        entries.delete(key);
        if (had) (cards ??= new Map(book.cards)).delete(key);
        continue;
      }
      const card = Object.freeze(cardOf(key, entry.mine, entry.theirs, pending.get(key)));
      if (!had || wordsOf(had) !== wordsOf(card)) (cards ??= new Map(book.cards)).set(key, card);
    }
    if (cards) book = Object.freeze({ cards, last: theirLast });
    return book;
  }

  function take(items) {
    const dirty = new Set();
    for (const item of items) {
      const had = seen.get(item.id);
      if (had === item) continue;
      if (had) out(had, dirty);
      seen.set(item.id, item);
      put(item, dirty);
      if (!item.mine) theirLast = Math.max(theirLast, num(item.createdAt), num(item.updatedAt));
    }
    if (seen.size > items.length) {
      const here = new Set(items.map((item) => item.id));
      for (const [id, item] of seen) if (!here.has(id)) (seen.delete(id), out(item, dirty));
      told = [...seen.values()].reduce((at, item) => (isBell(item) && item.mine ? Math.max(at, num(item.createdAt)) : at), 0);
      if (!seen.size) theirLast = 0;
    }
    return show(dirty);
  }

  return {
    take,
    now: () => book,
    pend: (key, body) => (pending.set(key, body), show(new Set([key]))),
    drop: (key, body) => (pending.get(key) === body && pending.delete(key), show(new Set([key]))),
    /** Nothing is on its way any more (they signed out). */
    forget() {
      const keys = new Set(pending.keys());
      pending.clear();
      take([]);
      return show(keys);
    },
    /** This person's item for a question, as stored: { id, body } or null; and whether both answers are stored: nothing changes then. */
    own: (key) => newest(entries.get(key)?.mine ?? []),
    isOpen: (key) => {
      const entry = entries.get(key);
      const both = [newest(entry?.mine ?? []), newest(entry?.theirs ?? [])];
      return both.every((item) => item && !putAway(item.body));
    },
    /**
     * What the partner should be told after a sitting, `{ n, open }` or null: how many answers they haven't been told of. `open`: some of
     * them answered theirs, so there's something to read. One bell is enough for half an hour, until they've been here.
     */
    bell(now = Date.now()) {
      let waiting = 0, opened = 0;
      for (const { mine, theirs } of entries.values()) {
        const [a, b] = [newest(mine), newest(theirs)];
        if (!a || putAway(a.body) || num(a.createdAt) <= told || putAway(b?.body)) continue;
        if (!b) waiting += 1;
        else if (num(a.place) > num(b.place)) opened += 1;
      }
      const rests = told && Math.floor(now / 1000) - told < BELL_REST && theirLast <= told;
      return waiting + opened && !rests ? { n: waiting + opened, open: opened > 0 } : null;
    },
  };
}

/** The book of a list of items, once (the tests, and whatever reads it a single time). */
export const bookOf = (items = []) => createBook().take(items);

// ---------- counting ----------
const counted = new WeakMap();
const byAge = (a, b) => a.came - b.came || (a.key < b.key ? -1 : 1);
const byNews = (a, b) => b.at - a.at || (a.key < b.key ? -1 : 1);
/**
 * All of it in numbers: `{ sets: { ml: { all, left, both, waiting, theirTurn, votes, same, me, them }, … }, waiting, theirTurn, both, beyond }`.
 * `left`: what this person can still answer. `same` of `votes`: how often both voted alike; `me`, `them`: how often both meant this person,
 * or the partner. `knew`: how often this person guessed the partner's picture, `known`: the other way round. `beyond`: theirs that this phone's library doesn't have yet. Worked out once for a book.
 */
export function countsOf(book) {
  if (counted.has(book)) return counted.get(book).counts;
  const sets = Object.fromEntries(SET_KEYS.map((set) => [set, { all: SETS[set].words.length, left: SETS[set].words.length, both: 0, waiting: 0, theirTurn: 0, votes: 0, same: 0, me: 0, them: 0, knew: 0, known: 0 }]));
  const counts = { sets, waiting: 0, theirTurn: 0, both: 0, beyond: 0 };
  const waiting = [], opened = [];
  for (const card of book.cards.values()) {
    if (!card.question) {
      if (card.waits === "me") counts.beyond += 1;
      continue;
    }
    const set = sets[card.set];
    if (card.waits === "me") {
      set.waiting += 1;
      counts.waiting += 1;
      waiting.push(card);
      continue;
    }
    set.left -= 1;
    if (card.waits === "them") {
      set.theirTurn += 1;
      counts.theirTurn += 1;
    } else if (card.open) {
      set.both += 1;
      counts.both += 1;
      opened.push(card);
      if (card.same !== null) set.votes += 1;
      if (card.same) {
        set.same += 1;
        if (card.set === "ml") set[card.mine.who] += 1;
      }
      if (card.knew?.me) set.knew += 1;
      if (card.knew?.them) set.known += 1;
    }
  }
  counted.set(book, { counts, waiting, opened, sorted: false });
  return counts;
}
function listsOf(book) {
  countsOf(book);
  const lists = counted.get(book);
  if (!lists.sorted) {
    lists.waiting.sort(byAge);
    lists.opened.sort(byNews);
    lists.sorted = true;
  }
  return lists;
}
const inSet = (set) => (card) => set === "mix" || set === "all" || card.set === set;
/** What waits for this person, the oldest first. */
export const waitingOf = (book, set = "all") => listsOf(book).waiting.filter(inSet(set));
/** What both have answered, the newest first. */
export const openedOf = (book, set = "all") => listsOf(book).opened.filter(inSet(set));
/** The same in pages: `{ cards, left }` after `pages` of them. */
export function askedOf(book, set = "all", { pages = 1, size = 30 } = {}) {
  const all = openedOf(book, set);
  return { cards: all.slice(0, pages * size), left: Math.max(0, all.length - pages * size) };
}

// ---------- what comes next ----------
/**
 * The next `count` questions of `set` ("mix": of all), without those in `not`: first what the partner has answered and this person
 * hasn't, then the first in the couple's order that nobody has touched. `aloud`: only those nobody has touched, because what was already written
 * should be read. "waiting": only what waits.
 */
export function comingOf(book, set, { seed, count = 1, not = new Set(), aloud = false }) {
  const out = aloud ? [] : waitingOf(book, set === "waiting" ? "all" : set).filter((card) => !not.has(card.key)).slice(0, count).map((card) => card.key);
  if (set === "waiting" || !seed) return out;
  for (const key of orderOf(set, seed)) {
    if (out.length >= count) break;
    if (!book.cards.has(key) && !not.has(key)) out.push(key);
  }
  return out;
}

// ---------- a sitting ----------
// `{ set, aloud, seed, keys, at, want }`: the cards laid out, and which one is on top. Up to the one on top nothing ever moves. A skipped card
// stays where it lay, and one more comes at the end for it; one further on that the partner put away meanwhile leaves, and another comes for it.
// Out loud, one further on that the partner has answered meanwhile leaves too: what's written should be read, and it waits in the pile.
// What this person did themselves always stays, also behind a card they went back to.

export function sit(book, { set, size = 10, aloud = false, seed, keys = null }) {
  const laid = keys ?? comingOf(book, set, { seed, count: size, aloud });
  return { set, aloud, seed, keys: laid, at: 0, want: laid.length };
}
/** The sitting after something changed; the same object when nothing did for it. */
export function settle(sitting, book) {
  const { set, aloud, seed, keys, at, want } = sitting;
  const gone = (key) => book.cards.get(key)?.gone ?? null;
  const leaves = (card) => card?.goneBy === "them" || (aloud && card?.waits === "me");
  const stays = keys.filter((key, i) => i <= at || !leaves(book.cards.get(key)));
  const count = want - stays.filter((key) => !(gone(key) === "skip" && book.cards.get(key).goneBy === "me")).length;
  const more = count > 0 && set !== "news" ? comingOf(book, set, { seed, aloud, count, not: new Set(keys) }) : [];
  return stays.length === keys.length && !more.length ? sitting : { ...sitting, keys: [...stays, ...more] };
}
const blanks = new Map();
/** A card nobody has touched yet; the same object every time. */
export function blankOf(key) {
  if (!blanks.has(key)) blanks.set(key, Object.freeze({ key, set: setOf(key), question: questionOf(key), mine: null, theirs: null, open: false, gone: null, goneBy: null, waits: null, same: null, at: 0, came: 0, late: false, parent: null, ids: [] }));
  return blanks.get(key);
}

// ---------- what was seen turned over on this phone ----------
// `{ since, keys }`: everything up to `since` (seconds), and these besides.
const SEEN_MOST = 400;
/** What opened after this person had answered, and hasn't been looked at here; the newest first. */
export const newsOf = (book, seen) => (seen ? openedOf(book).filter((card) => card.late && card.at > seen.since && !seen.keys.includes(card.key)) : []);
/** `seen` with these looked at too. */
export function seeing(book, seen, keys) {
  const now = { since: seen?.since ?? 0, keys: [...new Set([...(seen?.keys ?? []), ...keys])] };
  if (!newsOf(book, now).length) return { since: Math.max(now.since, openedOf(book)[0]?.at ?? 0), keys: [] };
  if (now.keys.length <= SEEN_MOST) return now;
  const old = now.keys.slice(0, -SEEN_MOST / 2);
  return { since: Math.max(now.since, ...old.map((key) => book.cards.get(key)?.at ?? 0)), keys: now.keys.slice(-SEEN_MOST / 2) };
}
