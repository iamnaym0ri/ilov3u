// The little victories along the road (round 15): what was reached (milestones.js victories) and on which day, as small flags and
// lanterns between the places. Pure: no React, no core. scripts/test-wins.mjs.
import { halves } from "./roadKept.js";

/** What they're counted from, besides the totals the core keeps. */
export const WIN_KINDS = Object.freeze(["letter", "note", "day_answer", "ask", "pet"]);
export const nameOf = (key, level) => `${key}.${level}`;
/** "signals.2" → ["signals", 2] */
export const partsOf = (name) => [String(name).split(".")[0], Number(String(name).split(".")[1]) || 0];

const open = (item) => item.state === "open" && item.body && typeof item.body === "object";
const ms = (seconds) => Number(seconds) * 1000;
/** An answer in the question game: no bell, and no question put aside. */
const said = (body) => Boolean(body.question) && !["skip", "said"].includes(body.pick) && Boolean(body.pick || body.text);

/** The times (ms) at which both had answered the same one, in order. Only that there is an answer is looked at, never what it says. */
function bothTimes(items, keyOf, timeOf) {
  const first = new Map();
  for (const item of items) {
    const key = keyOf(item);
    const had = first.get(key) ?? {};
    const side = item.mine ? "mine" : "theirs";
    const at = timeOf(item);
    if (!had[side] || at < had[side]) had[side] = at;
    first.set(key, had);
  }
  return [...first.values()].filter((one) => one.mine && one.theirs).map((one) => Math.max(one.mine, one.theirs)).sort((a, b) => a - b);
}

/**
 * `items`: those of WIN_KINDS; `dayOf(ms)`: the day that was. `{ counts, times }`: `counts` for milestones.js victories, `times`: for some
 * of them when each happened (the tenth letter is the tenth of them), so its flag stands on the right day on both phones.
 */
export function winFacts(items, { now = Date.now(), dayOf }) {
  const of = (kind) => items.filter((item) => item.kind === kind && open(item));
  const sent = (kind) => of(kind).map((item) => Math.max(ms(item.createdAt), ms(item.visibleAt ?? 0))).filter((at) => at <= now).sort((a, b) => a - b);
  const times = {
    letters: sent("letter"),
    notes: sent("note"),
    answers: bothTimes(of("day_answer").filter((item) => item.body.day && item.body.text), (item) => item.body.day, (item) => Date.parse(`${item.body.day}T12:00:00`) || 0),
    questions: bothTimes(of("ask").filter((item) => said(item.body)), (item) => item.body.question, (item) => ms(item.body.setAt ?? item.createdAt)),
  };
  const came = of("pet").map((item) => ms(item.body.setAt ?? item.createdAt));
  const began = came.length ? Math.min(...came) : null;
  const days = began ? Math.round((Date.parse(`${dayOf(now)}T12:00:00Z`) - Date.parse(`${dayOf(began)}T12:00:00Z`)) / 86_400_000) : 0;
  return { counts: { letters: times.letters.length, notes: times.notes.length, answers: times.answers.length, questions: times.questions.length, pet: days }, times: { ...times, pet: began } };
}

/** The day `name` ("letters.2") was won, as far as the items say; null when they don't. */
export function dayWon(win, level, times, dayOf) {
  const step = win.steps[level - 1];
  const when = times?.[win.key];
  if (!when || !step) return null;
  const at = win.key === "pet" ? when + step * 86_400_000 : when[step - 1];
  return at ? dayOf(at) : null;
}

/**
 * Every victory whose day is known: [{ name, key, icon, level, words, n, on, cheer }], in the order of their days. `days`: what this phone
 * saw happen ({ name: day }); `cheers`: those one of them sent to be celebrated ([{ id, won, date, mine, title }]).
 */
export function flagsOf(wins, { times = null, days = {}, cheers = [], dayOf } = {}) {
  const sent = new Map();
  for (const one of cheers) if (one.won && !(sent.get(one.won)?.at <= one.at)) sent.set(one.won, one);
  const made = (win, level) => {
    const name = nameOf(win.key, level);
    const cheer = sent.get(name) ?? null;
    return { name, key: win.key, icon: win.icon, level, n: win.steps[level - 1], words: win.won[level - 1] ?? cheer?.title ?? "", on: dayWon(win, level, times, dayOf) ?? days[name] ?? cheer?.date ?? null, cheer };
  };
  return wins
    .flatMap((win) => win.steps.map((_, i) => i + 1).filter((level) => level <= win.level || sent.has(nameOf(win.key, level))).map((level) => made(win, level)))
    .filter((flag) => flag.on && flag.words)
    .sort((a, b) => (a.on < b.on ? -1 : a.on > b.on ? 1 : a.n - b.n));
}

/** Those of one stretch of the road as its stands: one, or two where there are more (the lower one is the older), parted where the longest time lies. */
export function standsOfWins(flags) {
  const stand = (some) => ({ key: `won ${some.map((one) => one.name).join()}`, from: some[0].on, to: some.at(-1).on, pieces: [], won: some });
  if (flags.length < 2) return flags.map((one) => stand([one]));
  const [older, newer] = halves(flags.map((one) => ({ from: one.on, to: one.on, one })).slice(-6));
  const rest = flags.slice(0, -6);
  return [stand([...rest, ...older.map((s) => s.one)]), stand(newer.map((s) => s.one))];
}

// ---------- what's new ----------
/**
 * What was won since `told` ({ key: level }): the highest of each, [name]. Null (this phone has never listened): nothing is, and neither
 * is anything of a key it never had a number for (the games: known once the us page was open).
 */
export const freshWins = (wins, told) => (told ? wins.filter((win) => win.level > (told[win.key] ?? Infinity)).map((win) => nameOf(win.key, win.level)) : []);
export const levelsOf = (wins, unknown = []) => Object.fromEntries(wins.filter((win) => !unknown.includes(win.key)).map((win) => [win.key, win.level]));

const WHILE = 14 * 86_400; // s: after so long it's simply there
/** The ones the other one sent that weren't told here yet ([id] in `heard`). */
export const freshCheers = (cheers, heard, now = Date.now()) => cheers.filter((one) => one.won && one.mine === false && !heard.includes(one.id) && now / 1000 - one.at < WHILE);

/** The charm each hangs on where a phone doesn't know flags. */
const CHARMS = { talk: "plane", letter: "book", note: "boat", hug: "heart", play: "star", flame: "lantern", answer: "sprout", cards: "record", paw: "paw" };
/** What's sent when one of them wants to celebrate it with the other: a day by the road that says what it is (lib/milestones.js). */
export const cheerOf = (flag, today) => ({ title: flag.words, date: flag.on ?? today, charm: CHARMS[flag.icon] ?? "star", won: flag.name });
