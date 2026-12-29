// Mending a streak (round 7), the rules: what the core says is broken, how many free mends the two of them have left,
// and who mended last. A mend is a quiet item, `streak_fix` { days, paid?, setAt }, `days` exactly as the core named
// them; the core carries the streak over those days on both phones (stats.rs). Pure, so scripts/test-streak-mend.mjs reads it.
import { FREE_MENDS } from "../../../shared/limits.js";

export const FIX = "streak_fix";
const DAY = 86_400_000;
const isDay = (day) => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day);
const wholeDays = (days) => Array.isArray(days) && days.length >= 1 && days.length <= 3 && days.every(isDay);

/** `stats.streakBroken` as the app may use it, or null (whole, too long ago, or a core that doesn't know mending yet). */
export function brokenOf(stats) {
  const broken = stats?.streakBroken;
  if (!broken || !wholeDays(broken.days) || !Number.isFinite(broken.before) || broken.before < 1) return null;
  return { days: broken.days, before: Math.floor(broken.before), whole: Math.max(Math.floor(broken.before), Math.floor(broken.whole) || 0) };
}
/** Whether this phone's core knows mending at all: an older one is never asked for its items. */
export const knowsMending = (stats) => Boolean(stats) && "streakBroken" in stats;

/** Whether two mends are for the same break. Two phones in two time zones can name the same missed day a day apart. */
export const sameBreak = (a, b) => a.length === b.length && a.every((day, i) => Math.abs(Date.parse(day) - Date.parse(b[i])) <= DAY);

/**
 * The mends that count, oldest first, and `twice`: paid for while the other one was mending the very same break. When both
 * tap at the same moment, the later one doesn't count: one free mend is gone, not two.
 */
export function mendsOf(items = []) {
  const open = items.filter((item) => item?.kind === FIX && item.state === "open" && wholeDays(item.body?.days));
  open.sort((a, b) => (Number(a.body.setAt) || 0) - (Number(b.body.setAt) || 0) || String(a.id).localeCompare(String(b.id)));
  const counted = [];
  const twice = [];
  for (const item of open) (counted.some((one) => sameBreak(one.body.days, item.body.days)) ? twice : counted).push(item);
  return { counted, twice };
}

/** Free mends left for the two of them. One that was paid for and not needed isn't lost: it's one more. */
export function freeLeft(items) {
  const { counted, twice } = mendsOf(items);
  const paid = (item) => item.body.paid === true;
  return Math.max(0, FREE_MENDS + twice.filter(paid).length - counted.filter((item) => !paid(item)).length);
}

/** The mend for exactly this break, when there is one. */
export const mendFor = (items, days) => mendsOf(items).counted.find((item) => sameBreak(item.body.days, days)) ?? null;
/** The other one's newest mend of this past week, to say it once. */
export function theirMend(items, now = Date.now()) {
  const newest = mendsOf(items).counted.at(-1);
  return newest && !newest.mine && now - Number(newest.body.setAt) * 1000 < 7 * DAY ? newest : null;
}

export const mendBody = (days, { paid = false, now = Date.now() } = {}) => ({ days: [...days], ...(paid ? { paid: true } : {}), setAt: Math.floor(now / 1000) });

const MISSED = ["", "one was", "two were", "three were"];
export const MEND = Object.freeze({
  title: "our streak",
  missed: ({ before, days }) => `${before === 1 ? "day" : "days"}, and ${MISSED[days.length]} missed`, // under the big number
  broken: (it) => `${it.before} ${MEND.missed(it)}`,
  go: "mend it",
  pay: (price) => `mend it for ${price}`,
  left: (n) => `${n} free ${n === 1 ? "one" : "ones"} left for the two of you`,
  used: "your two free ones are used. any day you both say something starts a new streak.",
  paid: "your two free ones are used. one of you pays, once, and it’s mended for both.",
  whole: "days in a row",
  mine: "mended, for both of you",
  theirs: (name) => `${name || "your person"} mended our streak`,
  notes: {
    failed: "that didn’t go through. nothing is used up. try again?",
    offline: "no connection just now. try again in a moment.",
    pending: "sent to be approved. it’s mended by itself as soon as it is.",
    blocked: "purchases are turned off on this phone, in Screen Time.",
    late: "it’s paid. it’s mended by itself in a moment.",
    shut: "the store isn’t answering just now.",
  },
});
