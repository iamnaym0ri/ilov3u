// The couple's one pet, worked out from what both phones hold: which one it is, its name, how it is right now, and whether it has
// gone to look for them. Pure functions of the saved times and the clock, so both phones always see the same animal. No React,
// no core, no timer. scripts/test-pet.mjs.
//
//   pet       one item, never edited: { species, breed, name, collar, wear?, setAt }  (`wear`: petWear.js)
//   pet_care  one per person, edited only by them: { pet, fed, water, stroked, played, called?, calledFor?, left?, name?, collar?, bed?, heart?, setAt }
//
// All times are seconds. `left: { food, water }` is how many hours of hunger a meal left behind: a very hungry pet needs a few of
// them. `heart`: petHeart.js. `calledFor` is the leaving a call answers, so an old call never counts for a new one. Both may be missing (an older app).

import { clockText } from "../../shared/phoneUnits.js";
import { POINTS, heartAfter } from "./petHeart.js";
import { COLOURS, bedOf, isBed, oldKeyOf, wearOf, wearText } from "./petWear.js";

export const PET = "pet";
export const PET_CARE = "pet_care";
export const PET_KINDS = Object.freeze([PET, PET_CARE]);
export const NAME_MAX = 12;
export const HOUR = 3600;
export const DAY = 24 * HOUR;
/** Without any care from either of them for this long it goes to look for them. */
export const LEAVES_AFTER = 7 * DAY;
/** How hungry it comes home (hours). */
export const HOME_HUNGER = 40;

/** Every breed there may be, in the order they're offered. (Unknown ones, from a newer app, are shown as the first of their kind.) */
export const BREED_NAMES = Object.freeze({
  dog: { corgi: "corgi", shiba: "shiba", golden: "golden retriever", dachshund: "dachshund", poodle: "poodle", husky: "husky", frenchie: "french bulldog" },
  cat: { tabby: "ginger tabby", tuxedo: "tuxedo", siamese: "siamese", calico: "calico", longhair: "long-haired white", british: "british grey", black: "black cat" },
});
export const SPECIES = Object.freeze(["dog", "cat"]);
export const breedKey = (species, breed) => (BREED_NAMES[species]?.[breed] ? breed : Object.keys(BREED_NAMES[species] ?? BREED_NAMES.cat)[0]);

export { collarOf } from "./petWear.js";

// ---------- its name ----------
const parts = (text) => (typeof Intl !== "undefined" && Intl.Segmenter ? Array.from(new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text), (s) => s.segment) : Array.from(text));
/** A name as it's saved: one line, no control or direction signs, at most twelve letters as a person counts them (an emoji is one). */
export function cleanName(text) {
  const plain = String(text ?? "")
    .replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return parts(plain).slice(0, NAME_MAX).join("").trim();
}
export const nameLength = (text) => parts(String(text ?? "")).length;
/** What fits on the little tag: the whole name if it's short, else its beginning. */
export function tagText(name) {
  const all = parts(cleanName(name));
  return all.length <= 9 ? all.join("") : `${all.slice(0, 8).join("").trim()}…`;
}

const isWear = (text) => typeof text === "string" && Object.hasOwn(COLOURS, text.split(".")[0]);
/** What's worn, from what was saved: the whole of it, else what an older app knows; null when it's neither. */
const worn = (wear, key) => (isWear(wear) ? wearText(wearOf(wear)) : isWear(key) ? wearText(wearOf(key)) : null);
/** A collar as it's saved: the whole of it, and what an older app shows instead. */
export const collarBody = (text) => ({ key: oldKeyOf(text), wear: wearText(wearOf(text)) });

// ---------- which one ----------
const open = (item, kind) => item?.kind === kind && item.state === "open" && item.body && typeof item.body === "object";
const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
/** (Some places save milliseconds.) */
const secs = (v) => (num(v) > 1e11 ? num(v) / 1000 : num(v));

/** The pet of these two: if both took one home at the same moment, the older one (then the smaller id) lives on both phones. */
export function thePet(items = []) {
  const all = items.filter((item) => open(item, PET) && BREED_NAMES[item.body.species]);
  all.sort((a, b) => num(a.createdAt) - num(b.createdAt) || (String(a.id) < String(b.id) ? -1 : 1));
  const item = all[0];
  if (!item) return null;
  const { species, breed, name, collar, wear, setAt } = item.body;
  return { id: item.id, species, breed: breedKey(species, breed), name: cleanName(name) || species, collar: worn(wear, collar) ?? wearText(), since: num(item.createdAt) || secs(setAt), mine: Boolean(item.mine) };
}

/** What each of them did for this pet: `{ mine, theirs }`, bodies with clean times. A phone can be wrong about the time: never later than now. */
export function caresOf(items = [], pet, now = Date.now()) {
  const at = now / 1000;
  const out = { mine: null, theirs: null };
  for (const item of items) {
    if (!open(item, PET_CARE) || !pet || (item.body.pet && item.body.pet !== pet.id)) continue;
    const b = item.body;
    const t = (v) => Math.min(secs(v), at);
    const care = {
      id: item.id, setAt: secs(b.setAt), fed: t(b.fed), water: t(b.water), stroked: t(b.stroked), played: t(b.played), called: t(b.called), calledFor: secs(b.calledFor),
      left: { food: num(b.left?.food), water: num(b.left?.water) },
      name: b.name && typeof b.name === "object" && cleanName(b.name.text) ? { text: cleanName(b.name.text), at: secs(b.name.at) } : null,
      collar: b.collar && worn(b.collar.wear, b.collar.key) ? { key: worn(b.collar.wear, b.collar.key), at: secs(b.collar.at) } : null,
      body: b,
    };
    const key = item.mine ? "mine" : "theirs";
    if (!out[key] || care.setAt > out[key].setAt) out[key] = care;
  }
  return out;
}

const both = (cares) => [cares?.mine, cares?.theirs].filter(Boolean);
/** The newest of a thing both can set (its name, its collar). */
const newest = (cares, key) => both(cares).map((c) => c[key]).filter(Boolean).sort((a, b) => b.at - a.at)[0] ?? null;
export const nameOf = (pet, cares) => newest(cares, "name")?.text ?? pet.name;
export const collarKeyOf = (pet, cares) => newest(cares, "collar")?.key ?? pet.collar;

// ---------- where it is ----------
/**
 * Is it here, or did it go looking for them? { gone, at: since when, heard: { mine, theirs }, home: when it last came home, or 0 }
 * It goes seven days after the last care by either; it's home again when both have called since. That moment is care, too.
 */
export function whereabouts(pet, cares, now = Date.now()) {
  const at = now / 1000;
  const list = both(cares);
  const answered = Math.max(0, ...list.map((c) => (c.called ? c.calledFor : 0)));
  const same = (c) => Boolean(c?.called && c.calledFor && Math.abs(c.calledFor - answered) < HOUR);
  const none = { mine: false, theirs: false };
  // Both answered the same leaving: that is when it came home, whatever was done since.
  let home = same(cares?.mine) && same(cares?.theirs) ? Math.max(cares.mine.called, cares.theirs.called) : 0;
  let last = Math.max(pet.since, home, ...list.flatMap((c) => [c.fed, c.water, c.stroked, c.played]));
  let left = last + LEAVES_AFTER;
  if (at < left) return { gone: false, at: 0, home, last, heard: none };
  // (One of them called it for a later leaving than this phone can work out: that one counts.)
  if (answered > left + HOUR) left = answered;
  const hears = (c) => Boolean(c && c.called >= left - 1 && (!c.calledFor || c.calledFor >= left - HOUR));
  const heard = { mine: hears(cares?.mine), theirs: hears(cares?.theirs) };
  if (!(heard.mine && heard.theirs)) return { gone: true, at: left, home, last, heard };
  last = home = Math.max(cares.mine.called, cares.theirs.called);
  const again = home + LEAVES_AFTER;
  return at < again ? { gone: false, at: 0, home, last, heard: none } : { gone: true, at: again, home, last, heard: none };
}

// ---------- how it is ----------
/**
 * From how many hours without food (water: 0.9 of it) it looks like this. Tuned so that it never feels like a duty (round 8):
 * once a day, at any hour, and it stays well (from one evening to the morning after next it's only a little hungry); twice a
 * day, and it shines (`shines` below); a forgotten day shows, and one bowl makes up for it.
 */
export const BODY_STATES = Object.freeze([
  ["well", 0],
  ["peckish", 16],
  ["hungry", 40],
  ["weak", 80],
  ["curled", 130],
]);
const WATER = 0.9;
/** All of it no longer ago than this, and it shines: a bowl and a cuddle in the morning and in the evening, a game now and then. */
export const SHINES = Object.freeze({ food: 14, water: 14, company: 14, play: 36 });
const DEEPEST = 144;
/** After a meal it's full for this long: more food stays in the bowl. */
export const FULL_FOR = 5;
/** What a meal takes away: all of a small hunger; of a big one the larger part, so it climbs back in about three. */
export const afterMeal = (hours) => (hours < 48 ? 0 : Math.round(hours * 0.36 * 10) / 10);

/** Hours of hunger and thirst right now, company and play too. */
export function hoursOf(pet, cares, now = Date.now()) {
  const at = now / 1000;
  const where = whereabouts(pet, cares, now);
  const list = both(cares);
  const since = (key, rest = 0) => {
    let [time, from, done] = [pet.since, 0, false];
    if (where.home && where.home > time) [time, from] = [where.home, rest];
    for (const c of list) if (c[key] > time) [time, from, done] = [c[key], c.left?.[key === "fed" ? "food" : key] ?? 0, true];
    return { hours: Math.max(0, (at - time) / HOUR + from), at: time, done };
  };
  // (Hunger doesn't get deeper than curled up: three meals are always enough.)
  const upTo = (one, most) => ({ ...one, hours: Math.min(one.hours, most) });
  const [food, water] = [upTo(since("fed", HOME_HUNGER), DEEPEST), upTo(since("water", HOME_HUNGER * WATER), DEEPEST * WATER)];
  const [stroked, played] = [since("stroked"), since("played")];
  const company = stroked.at >= played.at ? stroked : played;
  return { food, water, company, play: played, where };
}

const stateAt = (hours) => BODY_STATES.findLast(([, from]) => hours >= from)[0];
/**
 * How it is: { gone, body, mood, needs, hours, … }. `body` is the worst of food and water; `mood`: "fine", "seeks" (it wants company),
 * "huddled", "hiding" or "bored". `shines`: it was cared for as well as can be. `sure: false` (not everything could be read): it never seems worse than curled up, and never gone.
 */
export function howIsIt(pet, cares, now = Date.now(), { sure = true } = {}) {
  const h = hoursOf(pet, cares, now);
  const worst = Math.max(h.food.hours, h.water.hours / WATER);
  const body = stateAt(worst);
  const alone = h.company.hours;
  const mood = alone >= 100 ? "hiding" : alone >= 56 ? "huddled" : alone >= 26 ? "seeks" : h.play.hours >= 60 ? "bored" : "fine";
  const at = now / 1000;
  const full = (one) => one.done && at - one.at < FULL_FOR * HOUR;
  return {
    gone: sure && h.where.gone,
    where: h.where,
    body,
    mood,
    shines: h.food.hours < SHINES.food && h.water.hours < SHINES.water && alone < SHINES.company && h.play.hours < SHINES.play,
    hours: { food: h.food.hours, water: h.water.hours, company: alone, play: h.play.hours },
    since: { food: h.food.at, water: h.water.at, company: h.company.at, play: h.play.at },
    full: { food: full(h.food), water: full(h.water) },
    needs: {
      food: need(h.food.hours, 80),
      water: need(h.water.hours, 80 * WATER),
      company: need(alone, 80),
      play: need(h.play.hours, 110),
    },
  };
}
/** How much is left of it, 1 to 0.06 (a bar is never quite empty). */
const need = (hours, empty) => Math.max(0.06, Math.round((1 - hours / empty) * 100) / 100);
/** How grey its coat is and how tired it moves, 0 to 1. */
export const TIRED = Object.freeze({ well: 0, peckish: 0.08, hungry: 0.3, weak: 0.48, curled: 0.6 });

// ---------- caring ----------
/**
 * What this phone saves after `did` ("fed", "water", "stroked", "played", "called", "name", "collar", "bed"): the whole new body, or null
 * when there's nothing worth saving (strokes at most once in five minutes, a full pet leaves its bowl).
 */
export function careBody(pet, cares, did, now = Date.now(), value) {
  const at = Math.floor(now / 1000);
  const mine = cares?.mine;
  const before = mine?.body ?? {};
  const how = howIsIt(pet, cares, now);
  const body = { ...before, pet: pet.id, fed: mine?.fed || 0, water: mine?.water || 0, stroked: mine?.stroked || 0, played: mine?.played || 0, setAt: at };
  const left = { food: mine?.left.food ?? 0, water: mine?.left.water ?? 0 };
  if (POINTS[did]) body.heart = heartAfter(mine, did, at);
  if (did === "called") {
    if (!how.gone || how.where.heard.mine) return null;
    return { ...body, called: at, calledFor: Math.floor(how.where.at) };
  }
  if (did === "name") {
    const text = cleanName(value);
    return text && text !== nameOf(pet, cares) ? { ...body, name: { text, at } } : null;
  }
  if (did === "bed") return isBed(value) && value !== bedOf(cares) ? { ...body, bed: { key: value, at } } : null;
  if (did === "collar") return isWear(value) && wearText(wearOf(value)) !== collarKeyOf(pet, cares) ? { ...body, collar: { ...collarBody(value), at } } : null;
  if (how.gone) return null;
  if (did === "fed" || did === "water") {
    const key = did === "fed" ? "food" : "water";
    if (how.full[key]) return null;
    left[key] = key === "food" ? afterMeal(how.hours.food) : Math.round(afterMeal(how.hours.water / WATER) * WATER * 10) / 10;
    body[did] = at;
    return { ...body, ...(left.food || left.water ? { left } : { left: undefined }) };
  }
  const last = Math.max(0, ...both(cares).map((c) => c[did]));
  if (at - last < 300) return null;
  return { ...body, [did]: at };
}

/** Who did what last: { did, mine, at }, or null. */
export function lastCare(cares) {
  let best = null;
  for (const [who, c] of [["mine", cares?.mine], ["theirs", cares?.theirs]]) {
    if (!c) continue;
    for (const did of ["fed", "water", "stroked", "played"]) if (c[did] && (!best || c[did] > best.at)) best = { did, mine: who === "mine", at: c[did] };
  }
  return best;
}

// ---------- words ----------
const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
/** "at 8:10", "yesterday", "on tuesday", in the phone's own time. */
export function whenWords(at, now = Date.now()) {
  const [then, today] = [new Date(at * 1000), new Date(now)];
  const days = Math.round((startOfDay(today) - startOfDay(then)) / 86_400_000);
  if (days <= 0) return `at ${clockText(then)}`;
  if (days === 1) return "yesterday";
  if (days < 7) return `on ${then.toLocaleDateString("en", { weekday: "long" }).toLowerCase()}`;
  return `on ${then.toLocaleDateString("en", { day: "numeric", month: "long" }).toLowerCase()}`;
}
/** "since this morning", "since yesterday", "since tuesday". */
export function sinceWords(at, now = Date.now()) {
  const [then, today] = [new Date(at * 1000), new Date(now)];
  const days = Math.round((startOfDay(today) - startOfDay(then)) / 86_400_000);
  const hour = then.getHours();
  if (days <= 0) return hour < 5 ? "since last night" : hour < 12 ? "since this morning" : hour < 18 ? "since this afternoon" : "since this evening";
  if (days === 1) return hour >= 18 ? "since last night" : "since yesterday";
  return days < 7 ? `since ${then.toLocaleDateString("en", { weekday: "long" }).toLowerCase()}` : "for a while";
}
/** What each need is called right now. Facts, never blame. */
export function needWords(how) {
  const h = how.hours;
  const pick = (v, some) => some.findLast(([from]) => v >= from)[1];
  return {
    food: pick(h.food, [[0, "just ate"], [4, "well fed"], [16, "a little hungry"], [40, "hungry"], [80, "very hungry"]]),
    water: pick(h.water, [[0, "just drank"], [3, "not thirsty"], [16 * WATER, "a little thirsty"], [40 * WATER, "thirsty"], [80 * WATER, "very thirsty"]]),
    company: pick(h.company, [[0, "just cuddled"], [2, "feels loved"], [26, "would love a cuddle"], [56, "misses you both"], [100, "misses you both a lot"]]),
    play: pick(h.play, [[0, "just played"], [6, "happy"], [24, "ready to play"], [60, "a bit bored"]]),
  };
}
/** One line for its card and for VoiceOver. */
export function stateWords(how, now = Date.now()) {
  const from = (hours, border) => now / 1000 - (hours - border) * HOUR;
  const thirst = how.hours.water / WATER > how.hours.food;
  const [hours, word] = thirst ? [how.hours.water / WATER, "thirsty"] : [how.hours.food, "hungry"];
  if (how.body === "curled") return "curled up tight, saving its strength";
  if (how.body === "weak") return `very ${word}, and resting`;
  if (how.body === "hungry") return `${word} ${sinceWords(from(hours, 40), now)}`;
  if (how.mood === "hiding") return "hiding in its bed";
  if (how.mood === "huddled") return "a little lonely";
  if (how.body === "peckish") return `a little ${word}`;
  if (how.mood === "seeks") return "would love some company";
  if (how.mood === "bored") return "a bit bored";
  return how.shines ? "shining with happiness" : "happy";
}

/** Days it has lived with them: the day it came is the first. */
export const daysWith = (pet, now = Date.now()) => Math.max(1, Math.round((startOfDay(new Date(now)) - startOfDay(new Date(pet.since * 1000))) / 86_400_000) + 1);

// ---------- reminders ----------
/** The next evening at half past six (or at `hour`), from `at` on. */
export function eveningFrom(at, hour = 18.5) {
  const d = new Date(at * 1000);
  const evening = new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(hour), Math.round((hour % 1) * 60));
  if (evening < d) evening.setDate(evening.getDate() + 1);
  return Math.floor(evening.getTime() / 1000);
}
/**
 * What this phone would say about it by itself, planned anew after every change: one quiet word in the evening, and only once
 * nobody has filled its bowl for most of a day; again the evening after, on the fourth and on the sixth day. Whoever cares
 * for it once a day in the morning, or twice a day, never gets one. The other phone may know better by then (it was just
 * fed there), so nothing here says it hasn't eaten.
 */
export function remindersFor(pet, cares, now = Date.now(), { hour, locked = false } = {}) {
  const how = howIsIt(pet, cares, now);
  if (how.gone) return [];
  const name = locked ? "your pet" : nameOf(pet, cares);
  const bowl = Math.min(how.since.food, how.since.water);
  const last = how.where.last;
  const first = eveningFrom(Math.max(bowl + 20 * HOUR, now / 1000), hour);
  const later = (days, not) => Math.max(eveningFrom(last + days * DAY, hour), eveningFrom(not + HOUR, hour));
  const second = eveningFrom(first + HOUR, hour), third = later(3.2, second), fourth = later(5.2, third);
  return [
    [first, `has ${name} had supper yet? a bowl and a cuddle take a minute`],
    [second, `${name} would love to see one of you this evening`],
    [third, `${name} is resting a lot. a meal and a cuddle would do wonders`],
    [fourth, `${name} is curled up in the basket, hoping for a visit`],
  ]
    .filter(([at]) => at > now / 1000 + 60 && at < last + LEAVES_AFTER)
    .map(([at, body]) => ({ at, title: locked ? "ilov3u" : name, body }));
}
