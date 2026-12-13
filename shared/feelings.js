// The Us tab's feelings and social battery (us-profile v2, SPEC sections 3, 4 and 7): sixteen feelings
// in three groups, each with its own colour family (the --feel-<key>-* tokens in src/styles/palette.css),
// a drawn face and a slow symbol; and a battery of 8 cells, 9 levels. Both are today's only: they
// live in this person's own sealed `mood` item for the day (shared/checkin.js), so they clear at
// their local midnight like every check-in, and the server never sees either.
//
// The words of a feeling note (section 7) are built on the phone that receives it, from this table:
// `noteLine` for a feeling change, `batteryLine` for a battery-only change. A feeling that needs
// care offers one comfort signal, the same free heart signal as "send a <3" (shared/taps.js).

import { localDay } from "./time.js";
import { feelingByKey as olderByKey } from "./moods.js";
import { DEFAULT_TZ } from "./timeZone.js";

export const FEELING_GROUPS = Object.freeze(["bright", "neutral", "care"]);

export const US_FEELINGS = Object.freeze([
  { key: "happy", label: "happy", group: "bright" },
  { key: "loved", label: "loved", group: "bright" },
  { key: "excited", label: "excited", group: "bright" },
  { key: "silly", label: "silly", group: "bright" },
  { key: "cosy", label: "cosy", group: "bright" },
  { key: "peaceful", label: "peaceful", group: "bright" },
  { key: "sleepy", label: "sleepy", group: "neutral" },
  { key: "busy", label: "busy", group: "neutral" },
  { key: "meh", label: "meh", group: "neutral" },
  { key: "missing_you", label: "missing you", group: "care", comfort: "miss_too" },
  { key: "lonely", label: "lonely", group: "care", comfort: "miss" },
  { key: "sad", label: "sad", group: "care", comfort: "love" },
  { key: "stressed", label: "stressed", group: "care", comfort: "hug" },
  { key: "anxious", label: "anxious", group: "care", comfort: "thinking" },
  { key: "grumpy", label: "grumpy", group: "care", comfort: "kiss" },
  { key: "sick", label: "sick", group: "care", comfort: "hug" },
]);
export const usFeelingByKey = Object.freeze(Object.fromEntries(US_FEELINGS.map((feeling) => [feeling.key, feeling])));

/**
 * The check-in's older feelings (shared/moods.js) as the Us tab reads them, so a day set from the
 * corner still shows a face here. The rest of the old keys have the same name.
 */
export const OLD_FEELING = Object.freeze({ content: "peaceful", angry: "grumpy", overwhelmed: "stressed", playful: "silly" });
export const usFeeling = (key) => usFeelingByKey[OLD_FEELING[key] ?? key] ?? null;
/**
 * The key the app's colours take from a day's feeling (<html data-feeling>, daily-style.css): one of
 * the 16, so each tints from its own feel-X-glow (#289 B1); an older key takes its nearest one. Before,
 * the tint read the corner's 8 older feelings only, so 12 of the 16 (grumpy among them) tinted nothing.
 */
export const feelingTint = (key) => usFeeling(key)?.key ?? null;

const OLDER_KEY = Object.freeze(Object.fromEntries(Object.entries(OLD_FEELING).map(([older, now]) => [now, older])));
/**
 * The corner's older key for a day's feeling (one of shared/moods.js's 8), for what's still tagged
 * with them: jar notes and the play ribbon's lines. An older key stays itself; one of the 16 takes
 * the older key it replaced (grumpy is angry, stressed is overwhelmed…) or its own when the 8 have it
 * (sad, happy…); the rest (sleepy, sick…) have none, so nothing is filtered by them.
 */
export function olderFeeling(key) {
  if (key == null) return null;
  if (Object.hasOwn(olderByKey, key)) return key;
  const now = usFeeling(key)?.key;
  const older = OLDER_KEY[now] ?? now;
  return Object.hasOwn(olderByKey, older ?? "") ? older : null;
}

/** The 9 levels, 0 to 8 cells: the word under the photo, the picker's title and line, the band. */
export const BATTERY = Object.freeze([
  { level: 0, word: "0% · hiding", title: "0%", line: "do not perceive me", band: "low", say: "0% hiding" },
  { level: 1, word: "almost empty", title: "almost empty", line: "texts, not calls (－_－)", band: "low" },
  { level: 2, word: "running low", title: "running low (˘･_･˘)", line: "quiet cuddles only", band: "low" },
  { level: 3, word: "a little low", title: "a little low", line: "soft company only ・゜", band: "mid" },
  { level: 4, word: "half full", title: "half full", line: "hang out, no pressure", band: "mid" },
  { level: 5, word: "social", title: "social", line: "up for plans (˶ᵔ ᵕ ᵔ˶)", band: "mid" },
  { level: 6, word: "chatty ♡", title: "chatty ♡", line: "come say hi", band: "high" },
  { level: 7, word: "buzzing ✧", title: "buzzing ✧", line: "let's go do something", band: "high" },
  { level: 8, word: "fully charged ☆", title: "fully charged ☆", line: "talk my ear off", band: "high" },
]);
export const BATTERY_MAX = 8;
export const isBattery = (value) => Number.isInteger(value) && value >= 0 && value <= BATTERY_MAX;

/**
 * A day's battery in cells: the Us tab's own (null when it set none), else the corner's older 0-4
 * energy doubled, for a day set before the battery had 8 cells.
 */
export function batteryOf(mood) {
  if (!mood || typeof mood !== "object") return null;
  if (Object.hasOwn(mood, "battery")) return isBattery(mood.battery) ? mood.battery : null;
  return Number.isInteger(mood.energy) && mood.energy >= 0 && mood.energy <= 4 ? mood.energy * 2 : null;
}
/** The battery as the older 0-4 energy, written beside it for the widgets and older phones. */
export const energyOf = (battery) => Math.min(4, Math.round(battery / 2));

const SYMBOLS = /[♡☆✧☾・゜]|\([^()]*\)|\s+$/gu;
/** Words for VoiceOver: emoticons and symbols are visual only (SPEC section 8). */
export const plainWords = (text) => String(text ?? "").replace(SYMBOLS, "").replace(/\s{2,}/g, " ").replace(/\s+([.,])/g, "$1").trim();

/** "social battery 3 of 8, a little low" (VoiceOver). */
export function batterySays(level) {
  const row = BATTERY[level];
  if (!row) return "";
  return `social battery ${level} of ${BATTERY_MAX}, ${plainWords(row.say ?? row.word)}`;
}

// ---------- feeling notes (section 7), worded on the phone that receives them ----------

const LINES = {
  happy: ["{name} is super happy right now and talkative ✧", "{name} is happy today (˶ᵔ ᵕ ᵔ˶)", "{name} is happy, in a quiet way ♡"],
  loved: ["{name} is feeling so loved, and wants to talk ♡", "{name} is feeling loved ♡", "{name} is feeling loved and a little sleepy-soft ♡"],
  excited: ["{name} is excited and buzzing ☆ ask about it", "{name} is excited about something ☆", "{name} is excited, but running low ☆"],
  silly: ["{name} is in a silly mood. you have been warned ✧", "{name} is feeling a bit silly", "{name} is quietly silly today"],
  cosy: ["{name} is cosy and up for a chat ♡", "{name} is feeling cosy", "{name} is cosy and tucked in. quiet cuddles only"],
  peaceful: ["{name} is feeling peaceful and chatty", "{name} is feeling peaceful ・゜", "{name} is peaceful and resting"],
  sleepy: ["{name} is sleepy, but still up for a chat", "{name} is getting sleepy ☾", "{name} is very sleepy. zzz"],
  busy: ["{name} is busy, but happy to hear from you", "{name} is busy for a bit", "{name} is busy and running low. short texts only"],
  meh: ["{name} is feeling meh, but up for company", "{name} is feeling a bit meh", "{name} is feeling meh and laying low"],
  missing_you: ["{name} is missing you and wants to talk ♡", "{name} is missing you ♡", "{name} is missing you a lot today (｡•́︿•̀｡)"],
  lonely: ["{name} is feeling lonely and could use a chat", "{name} is feeling a little lonely", "{name} is feeling lonely and running low"],
  sad: ["{name} is feeling sad and wants to talk", "{name} is feeling a bit down", "{name} is feeling down. quiet cuddles only"],
  stressed: ["{name} is stressed and might want to vent", "{name} is a bit stressed", "{name} is stressed and running on empty"],
  anxious: ["{name} is feeling anxious and could use a distraction", "{name} is feeling a bit anxious", "{name} is anxious and needs some quiet"],
  grumpy: ["{name} is grumpy and ready to rant about it", "{name} is a little grumpy", "{name} is grumpy. approach with snacks"],
  sick: ["{name} is feeling sick, but up for company", "{name} is feeling under the weather", "{name} is sick and resting. go easy"],
};
const BAND_COLUMN = { high: 0, mid: 1, low: 2 };

const BATTERY_LINES = [
  "{name}'s battery is at 0%. do not perceive",
  "{name}'s battery is almost empty. texts, not calls (－_－)",
  "{name}'s battery is running low. quiet cuddles only (˘･_･˘)",
  "{name}'s battery is a little low. soft company only ・゜",
  "{name}'s battery is half full. hang out, no pressure",
  "{name} is feeling social and up for plans (˶ᵔ ᵕ ᵔ˶)",
  "{name} is feeling chatty. come say hi ♡",
  "{name} is buzzing. let's go do something ✧",
  "{name} is fully charged. talk {their} ear off ☆",
];

const fill = (line, name, their = "their") => line.replaceAll("{name}", name).replaceAll("{their}", their);

/** A feeling change's line, for the sender's battery band (mid when no battery is set). */
export function noteLine(feeling, battery, name) {
  const lines = LINES[usFeeling(feeling)?.key];
  if (!lines) return null;
  const band = isBattery(battery) ? BATTERY[battery].band : "mid";
  return fill(lines[BAND_COLUMN[band]], name);
}

/** A battery-only change's line. `their` follows the sender's form of address when known ("talk her ear off"). */
export function batteryLine(battery, name, { their = "their" } = {}) {
  return isBattery(battery) ? fill(BATTERY_LINES[battery], name, their) : null;
}

/** The body of a communication notification: the line without its leading "{name} is " or "{name}'s ". */
export function noteBody(line, name) {
  if (!line) return line;
  for (const lead of [`${name} is `, `${name}'s `]) if (line.startsWith(lead)) return line.slice(lead.length);
  return line;
}

// ---------- the comfort signal ----------

/**
 * Each comfort: the signal it stands for (shared/taps.js), the button, and what arrives on the other
 * phone. Whichever it is, it's sent as the free "thinking of you" heart carrying its key, `{ signal:
 * "thinking", comfort }` (the SPEC section 7: free and unlimited, like "send a <3"); the receiving phone
 * words it from `arrives` (core notify.rs).
 */
export const COMFORT = Object.freeze({
  miss_too: { signal: "miss", button: "send miss you too", arrives: "{name} misses you too ♡" },
  miss: { signal: "miss", button: "send miss you", arrives: "{name} misses you ♡" },
  love: { signal: "love", button: "send i love you", arrives: "{name} says i love you ♡" },
  hug: { signal: "hug", button: "send a hug", arrives: "{name} sent you a hug (っ˘ω˘)っ" },
  thinking: { signal: "thinking", button: "thinking of you", arrives: "{name} is thinking of you ♡" },
  kiss: { signal: "kiss", button: "send a kiss", arrives: "{name} sent you a kiss ♡" },
});
/** A feeling's comfort (`{ key, signal, button, arrives }`), or null for the bright and neutral ones. */
export const comfortFor = (feeling) => {
  const key = usFeeling(feeling)?.comfort;
  return key && COMFORT[key] ? { key, ...COMFORT[key] } : null;
};
/** The signal a comfort is sent as: the free heart with the comfort's key, or the plain "send a <3". */
export const comfortSignal = (comfort) => ({ signal: "thinking", ...(comfort?.key ? { comfort: comfort.key } : {}) });

/**
 * The feeling notes' words as one table, for the core, which words a `feeling_note` item and a
 * comfort signal in the notification extension (scripts/feeling-words-rs.mjs writes
 * core/crates/ilov3u-core/src/feelings.rs from it; scripts/test-feeling-notes.mjs fails on drift).
 */
export function feelingWordsTable() {
  return {
    feelings: US_FEELINGS.map(({ key, comfort }) => ({ key, comfort: comfort ?? null, lines: LINES[key] })),
    battery: BATTERY.map(({ level, band }) => ({ level, band, line: BATTERY_LINES[level] })),
    comfort: Object.entries(COMFORT).map(([key, value]) => ({ key, button: value.button, arrives: value.arrives })),
  };
}

/**
 * Today's feeling and battery from a check-in's `current` (shared/checkin.js `describeCheckin`), or
 * nothing once its author's own day is over: at their local midnight it clears, and yesterday's is
 * never shown (SPEC section 3, "stale").
 */
export function todayOf(current, now = new Date()) {
  const none = { feeling: null, battery: null, setAt: null };
  if (!current?.setDay) return none;
  if (current.setDay !== localDay(now, current.zone || DEFAULT_TZ)) return none;
  return { feeling: current.usFeeling ?? null, battery: isBattery(current.battery) ? current.battery : null, setAt: current.setAt ?? null };
}
