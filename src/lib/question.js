// One question a day, for both of them (round 7). Everything that has to be the same on both phones is worked out here, from
// the items both of them hold: which question a day has, and whether an answer may be read yet. No React, no core, no clock
// of its own. scripts/test-question.mjs.
//
//   day_answer  { day: "YYYY-MM-DD", question, text, setAt }   one per person and day, changed by its author until both are there
//
// The partner's answer is on this phone as soon as they wrote it. Until this person has answered that day too, not a word of
// it leaves this file: `bookOf` gives the screens only that there is one.
import { withoutCoveredAsks } from "./askItems.js";
import { BEFORE, ORDER, SINCE, SPARE } from "./questionOrder.js";
import { QUESTIONS } from "./questions.js";

export const DAY_ANSWER = "day_answer";
export const PROFILE = "profile";
export const REACTION = "reaction";
/** What the page reads for all this. */
export const QUESTION_KINDS = Object.freeze([DAY_ANSWER, PROFILE, REACTION]);
/** The core's own limit, in characters (items.rs DAY_ANSWER_MAX). */
export const ANSWER_MAX = 500;

// ---------- days ----------
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_SECONDS = 86_400;
/** A day as a number, one more each day; NaN when it's no real day. */
export const dayNumber = (day) => {
  const at = DAY.test(day ?? "") ? Date.parse(`${day}T00:00:00Z`) : NaN;
  // ("2027-02-31" would be the third of March.)
  return Number.isNaN(at) || new Date(at).toISOString().slice(0, 10) !== day ? NaN : at / (DAY_SECONDS * 1000);
};
export const dayAt = (number) => new Date(number * DAY_SECONDS * 1000).toISOString().slice(0, 10);
export const monthOf = (day) => day.slice(0, 7);

const open = (item, kind) => item?.kind === kind && item.state === "open" && item.body && typeof item.body === "object";
const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
/** Older first; of two from the same second, the smaller id. The same order on both phones. */
const older = (a, b) => num(a.createdAt) - num(b.createdAt) || (String(a.id) < String(b.id) ? -1 : 1);

// ---------- which question ----------
/**
 * The day their list begins, as a number, or null without a single card. Both phones hold both people's cards (`profile`
 * items); each is sent once, as they're paired or whenever somebody gives a name, and its time is sealed inside it by whoever
 * wrote it and stays when the card is changed. The older one is the beginning; one alone is enough, because a card that comes
 * later is younger and changes nothing. In world time, and a day early: so no phone anywhere on earth is ever before it, and
 * none sees the first question twice. (Most of them begin with the second one, then.)
 */
export function beganOf(items = []) {
  const cards = items.filter((item) => open(item, PROFILE) && num(item.createdAt)).sort(older);
  return cards.length ? Math.floor(cards[0].createdAt / DAY_SECONDS) - 1 : null;
}

/** A question's own key: its place in the list, which never changes. */
export const keyAt = (place) => `q-${String(place + 1).padStart(3, "0")}`;
const PLACE = /^q-(\d{3,4})$/;
/** Its words, or null when this phone's list is older than the other one's. */
export const questionWords = (key) => QUESTIONS[Number(PLACE.exec(key ?? "")?.[1] ?? 0) - 1] ?? null;
/** The places of `list` this couple wasn't asked before SINCE (until then the list simply went from its first one on). */
const left = (list, began) => {
  const had = Math.max(0, dayNumber(SINCE) - began);
  return had && had < BEFORE ? list.filter((place) => place >= had) : list;
};
/** The question for `day`; null before the beginning. After the last one it starts again. */
export function keyFor(day, began) {
  const n = began == null ? NaN : dayNumber(day) - began;
  if (!(n >= 0)) return null;
  const since = dayNumber(SINCE);
  if (dayNumber(day) < since) return keyAt(n % BEFORE);
  const order = left(ORDER, began);
  return keyAt(order[(dayNumber(day) - Math.max(since, began)) % order.length]);
}
/** "ask us another": the one other question a day has, the same on both phones, from the ones that never come by themselves. */
export function otherFor(day, began) {
  if (!keyFor(day, began)) return null;
  const spare = left(SPARE, began);
  return keyAt(spare[dayNumber(day) % spare.length]);
}

// ---------- answers ----------
/** What's sent, or null when there are no words. */
export function answerBody({ day, question, text }, now = Date.now()) {
  const words = Array.from(String(text ?? "").trim()).slice(0, ANSWER_MAX).join("").trim();
  if (!words || Number.isNaN(dayNumber(day)) || !PLACE.test(question ?? "")) return null;
  return { day, question, text: words, setAt: Math.floor(now / 1000) };
}

/** The one rule: the partner's words may be read once this person has answered the same day. */
export const mayRead = (mine, theirs) => Boolean(mine && theirs);

const answers = (items) => items.filter((item) => open(item, DAY_ANSWER) && typeof item.body.text === "string" && item.body.text.trim() && !Number.isNaN(dayNumber(item.body.day)));
/** Both people's answers by day, the items themselves. Two from one person (from two of their phones): the newest counts. */
function byDay(items) {
  const days = new Map();
  for (const item of answers(items)) {
    const day = days.get(item.body.day) ?? {};
    const side = item.mine ? "mine" : "theirs";
    const had = day[side];
    if (!had || num(item.body.setAt) > num(had.body.setAt) || (num(item.body.setAt) === num(had.body.setAt) && older(had, item) < 0)) day[side] = item;
    days.set(item.body.day, day);
  }
  return days;
}

/**
 * What the screens get: `{ began, days }`, each day `{ day, question, open, mine, theirs }`. `mine` is
 * `{ id, text, at, hearted }`; `theirs` the same once the day is open, and before that only `{ covered: true }`.
 * An open one also has `parent`, the older of the two answers, which it's kept in our memories under (keepQuestion.js), and both `ids`.
 * `question` is the key of the older answer, so both phones show the same one from the first answer on, whatever they
 * counted. An answer that was given to another question says so (`asked`).
 */
export function bookOf(items = []) {
  const hearts = { true: new Set(), false: new Set() };
  for (const item of items) if (open(item, REACTION) && item.body.reaction && item.body.parent) hearts[Boolean(item.mine)].add(item.body.parent);
  const days = {};
  for (const [day, { mine, theirs }] of byDay(items)) {
    const first = [mine, theirs].filter((item) => item && questionWords(item.body.question)).sort(older)[0];
    const question = first?.body.question ?? null;
    const said = (item, by) => ({ id: item.id, text: item.body.text, at: num(item.body.setAt), hearted: hearts[by].has(item.id), ...(item.body.question !== question ? { asked: item.body.question } : {}) });
    const reads = mayRead(mine, theirs);
    days[day] = { day, question, open: reads, mine: mine ? said(mine, false) : null, theirs: !theirs ? null : reads ? said(theirs, true) : { covered: true }, ...(reads ? { parent: [mine, theirs].sort(older)[0].id, ids: [mine.id, theirs.id] } : {}) };
  }
  return { began: beganOf(items), days };
}

/** `items` without the partner's answers that are still covered, here and in the question game (askItems.js): for everything that hands items on (the zip of "your data"). */
export function withoutCovered(items = []) {
  const days = byDay(items);
  return withoutCoveredAsks(items).filter((item) => item?.kind !== DAY_ANSWER || item.mine || mayRead(days.get(item.body?.day)?.mine, item));
}

// ---------- what the card and the book say ----------
const EMPTY = Object.freeze({ open: false, mine: null, theirs: null });
/**
 * A day as it stands: its question (as counted, until somebody answered) and both answers; null while it isn't certain.
 * `other`: this person asked for the day's other question. It counts as long as nobody has answered; whoever answers first
 * has chosen for both. `free`: it can still be asked for (or put back).
 */
export function dayOf(book, day, other = false) {
  const had = book?.days[day];
  const free = !had?.mine && !had?.theirs;
  const question = had?.question ?? (other && free ? otherFor(day, book?.began) : keyFor(day, book?.began));
  return question ? { ...EMPTY, ...had, day, question, free } : null;
}
/** Tomorrow, when it has begun where the partner is and they've answered it there; else null. */
export function aheadOf(book, today) {
  const next = dayAt(dayNumber(today) + 1);
  return book?.days[next]?.theirs ? next : null;
}
const FRESH = 7 * DAY_SECONDS;
/** The day before today that opened last, in the past week, and wasn't looked at on this phone (`seen`: the ones that were); or null. */
export function freshOf(book, today, seen = [], now = Date.now()) {
  const when = (day) => Math.max(book.days[day].mine.at, book.days[day].theirs.at);
  return Object.keys(book?.days ?? {}).filter((day) => day < today && book.days[day].open && !seen.includes(day) && when(day) > now / 1000 - FRESH).sort((x, y) => when(x) - when(y)).at(-1) ?? null;
}

/** The months there's something in, the newest first; today's always. */
export const monthsOf = (book, today) => [...new Set([monthOf(today), ...Object.keys(book?.days ?? {}).filter((day) => day <= today && dayOf(book, day)).map(monthOf)])].sort().reverse();
/** A month's days with an answer, the newest first. */
export const pagesOf = (book, month, today) => Object.keys(book?.days ?? {}).filter((day) => monthOf(day) === month && day <= today).sort().reverse().map((day) => dayOf(book, day)).filter(Boolean);
/** The month's days nobody answered, since the first one that somebody did (yesterday's the last): they can be, any time. */
export function leftOf(book, month, today) {
  const first = Object.keys(book?.days ?? {}).sort()[0];
  const last = dayNumber(today) - 1;
  if (!first) return [];
  const out = [];
  for (let n = Math.max(dayNumber(first), dayNumber(`${month}-01`)); n <= last && monthOf(dayAt(n)) === month; n++) if (!book.days[dayAt(n)] && keyFor(dayAt(n), book.began)) out.push(dayOf(book, dayAt(n)));
  return out.reverse();
}
