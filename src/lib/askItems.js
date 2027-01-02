// What the question game saves (round 14), and the rules about it that don't need the questions themselves, so the start of the app
// doesn't load the whole library for them. Pure. The rest: ask.js. scripts/test-ask.mjs.
//
//   ask  { question: "ml-0012", pick?: "i" | "you" | "a" | "b" | "skip" | "said", text?, setAt }   one per person and question, changed by
//                                                                                                 its author until both are in
//   ask  { question: "pc-0012", text: "24", setAt }   a picture card: which of the four they'd take, and which one they think the other takes
//   ask  { tell: { n: 1..50, open }, setAt }   a bell: the only one that asks for a notification; it says how many, never what
//
// The partner's answer is on this phone as soon as they gave it. Until this person has answered too, nothing hands it on.

export const ASK = "ask";
/** The core's own limits (items.rs ASK_TEXT_MAX, ASK_TELL_MAX). */
export const TEXT_MAX = 500;
export const TELL_MAX = 50;

/** How a set is answered: a vote for one of the two, one of two sides, or words. */
export const VOTES = Object.freeze({ ml: ["i", "you"], tt: ["a", "b"], wr: ["a", "b"] });
/** A picture card: mine, and my guess, as two digits in the words (so the core of build 35 already takes it). */
export const PICTURES = "pc";
const TAKES = /^[1-4][1-4]$/;
export const takesOf = (text) => (TAKES.test(text ?? "") ? { takes: Number(text[0]), guess: Number(text[1]) } : null);
const KEY = /^([a-z]{2})-(\d{4})$/;
/** The set of a question's key, or null. */
export const setOf = (key) => KEY.exec(key ?? "")?.[1] ?? null;
export const placeOf = (key) => Number(KEY.exec(key ?? "")?.[2] ?? 0);

const open = (item) => item?.kind === ASK && item.state === "open" && item.body && typeof item.body === "object";
const wordsIn = (body) => (typeof body.text === "string" ? body.text.trim() : "");
/** "skip" (not this one) or "said" (talked about it out loud): the question is gone for both. */
export const putAway = (body) => (body?.pick === "skip" || body?.pick === "said" ? body.pick : null);
/** A real answer to its question: a vote where there's voting, else words. */
export const answers = (body) => {
  const set = setOf(body?.question), votes = VOTES[set];
  if (set === PICTURES) return Boolean(!putAway(body) && takesOf(wordsIn(body)));
  return votes ? votes.includes(body.pick) : Boolean(setOf(body?.question) && !putAway(body) && wordsIn(body));
};
/** An item that says something about a question. */
export const isAsk = (item) => Boolean(open(item) && (putAway(item.body) ? setOf(item.body.question) : answers(item.body)));
/** A bell. */
export const isBell = (item) => Boolean(open(item) && !item.body.question && item.body.tell);

const cut = (text, most) => Array.from(String(text ?? "").trim()).slice(0, most).join("").trim();
/** What's sent for a question, or null when it says nothing. */
export function askBody({ question, pick = null, text = "" }, now = Date.now()) {
  const words = cut(text, TEXT_MAX);
  const body = { question, ...(pick ? { pick } : {}), ...(words && !putAway({ pick }) ? { text: words } : {}), setAt: Math.floor(now / 1000) };
  return setOf(question) && (putAway(body) || answers(body)) ? body : null;
}
export const bellBody = ({ n, open: both }, now = Date.now()) => ({ tell: { n: Math.min(TELL_MAX, Math.max(1, n)), open: Boolean(both) }, setAt: Math.floor(now / 1000) });

/** `items` without the partner's answers that are still covered here: for everything that hands items on (the zip of "your data"). */
export function withoutCoveredAsks(items = []) {
  const mine = new Set(items.filter((item) => item?.mine && isAsk(item) && !putAway(item.body)).map((item) => item.body.question));
  return items.filter((item) => item?.kind !== ASK || item.mine || (isAsk(item) && !putAway(item.body) && mine.has(item.body.question)));
}

/**
 * Whether the partner said something in the game that this person may not have seen, from the newest `most` items only (askTurn.js: then the
 * whole game is read, and knows). `marks`: what was seen here ({ since, keys, looked }), or null on a phone that never had the game open.
 */
export function mayBeNew(last, marks, most) {
  if (!marks && last.length >= most) return true;
  const mine = new Map(last.filter((item) => item.mine && isAsk(item)).map((item) => [item.body.question, item.place ?? 0]));
  return last.some((item) => {
    if (item.mine || !isAsk(item) || putAway(item.body)) return false;
    const { question, setAt } = item.body;
    if (mine.has(question) && mine.get(question) > (item.place ?? 0)) return false; // (answered after theirs: they saw it open themselves)
    const waits = !mine.has(question) && item.createdAt > (marks?.looked ?? 0);
    return waits || Boolean(marks && Math.max(setAt, item.createdAt) > marks.since && !marks.keys.includes(question));
  });
}
