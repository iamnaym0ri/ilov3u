// The daily check-in and each person's status (phase 5c, from server/lib/checkin.js and
// server/lib/personState.js): sealed items worked out on the phone, never plain rows.
//
//   mood    { day: "YYYY-MM-DD" (the author's own day), zone, mood (colour key), energy 0-4,
//             feeling?, note?, battery? 0-8 | null, setAt }   one per person per day (an edit
//             changes that day's). The Us tab (shared/feelings.js) writes its 16 feelings and the
//             8-cell battery here too, `todayBody`; energy then follows the battery.
//   status  { address?, identityCheckin?, sharing?, motion?, cornerSmall?, companion?, hints?,
//             setAt }                    one per person, edited forward (was person_state.prefs)
//
// How a person is right now is their newest check-in, kept until they change it (the source's
// rule). Forms of address only count once that person turned them on in their status (opt-in, off
// by default: the owner's call in 2c). Pure: scripts/test-checkin.mjs.
import { ADDRESS_OPTIONS, ENERGY_LABELS, ENERGY_LEVELS, FEELINGS, MOODS, feelingByKey, moodByKey } from "./moods.js";
import { COMPANION_IDS } from "./companions.js";
import { batteryOf, energyOf, isBattery, usFeeling, usFeelingByKey } from "./feelings.js";

export const MOOD = "mood";
export const STATUS = "status";
export const CHECKIN_KINDS = Object.freeze([MOOD, STATUS]);

export const SHARING_KEYS = ["address", "presentation", "feeling", "energy"];
export const SHARING_DEFAULTS = { address: false, presentation: false, feeling: false, energy: false };
// (`firsts`: "moving in" was finished or put away; `tour`: the little tour was seen: world/first. An older app keeps what it doesn't know.)
export const HINT_KEYS = ["install", "sharing", "widget", "notifications", "firsts", "tour"];
export const NOTE_MAX = 280;

// Settings wording for each shareable part of the check-in.
export const SHARING_LABELS = [
  { key: "address", label: "Forms of address", hint: "only if you’ve added them to your check-in" },
  { key: "presentation", label: "Today’s colour", hint: "the colour you picked for your corner" },
  { key: "feeling", label: "Your mood", hint: "happy, sad, playful… with its little emoji" },
  { key: "energy", label: "Your social battery", hint: "from “hibernating, do not poke” to full yap" },
];

export class CheckinError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
const IDENTITY_OFF = () => new CheckinError("identity_off", "Forms of address are off. Turn them on in your check-in settings first.");
export const identityOn = (status) => status?.identityCheckin === true;

export function checkinCopy(address) {
  const single = address?.alternate ? null : address?.primary?.subject;
  const possessive = single === "he" ? "his" : single === "she" ? "her" : "their";
  return {
    stamp: "✿ HELLO",
    ownWorld: `a world of ${possessive} own`,
    example: single === "he" ? "He belongs here, exactly as he is." : single === "she" ? "She belongs here, exactly as she is." : "They belong here, exactly as they are.",
  };
}

const setAtOf = (item) => Number(item?.body?.setAt) || Number(item?.createdAt) || 0;
const open = (item) => item && item.state === "open" && item.body && typeof item.body === "object";
const newest = (list) => list.reduce((best, item) => (!best || setAtOf(item) > setAtOf(best) || (setAtOf(item) === setAtOf(best) && (item.updatedAt ?? 0) > (best.updatedAt ?? 0)) ? item : best), null);

/** `whose` ("mine" | "theirs") newest check-in item, or null. */
export function latestMood(items = [], whose = "mine") {
  return newest(items.filter((item) => open(item) && item.kind === MOOD && Boolean(item.mine) === (whose === "mine")));
}

/** `whose` check-in item for `day` (their own day), to edit rather than pile up another. */
export function moodOfDay(items = [], day, whose = "mine") {
  return newest(items.filter((item) => open(item) && item.kind === MOOD && Boolean(item.mine) === (whose === "mine") && item.body.day === day));
}

/**
 * This person's own `mood` items that a newer one of the same day replaced (phase 5d; 5c
 * Unresolved 5): a Shortcut check-in (CheckInIntent.swift) can only send a new item, never edit
 * the day's one, so the app deletes these when it next reads the check-in. One per day stays.
 */
export function supersededMoods(items = []) {
  const byDay = new Map();
  for (const item of items) {
    if (!open(item) || item.kind !== MOOD || !item.mine || typeof item.body.day !== "string") continue;
    byDay.set(item.body.day, [...(byDay.get(item.body.day) ?? []), item]);
  }
  return [...byDay.values()].flatMap((list) => {
    const keep = newest(list);
    return list.filter((item) => item !== keep);
  });
}

/**
 * `remove(id)` at most once per id, however many reads overlap (a screen's poll can start a read
 * while the last one is still deleting): a second call for an id shares the first's promise. One that
 * failed may be tried again.
 */
export function onceEach(remove) {
  const pending = new Map();
  return (id) => {
    if (!pending.has(id)) {
      pending.set(
        id,
        Promise.resolve()
          .then(() => remove(id))
          .catch((error) => {
            pending.delete(id);
            throw error;
          }),
      );
    }
    return pending.get(id);
  };
}

/**
 * Deletes the superseded moods (`supersededMoods`) with `remove(id)` (the core's delete, which
 * takes them from the partner's phone too) and returns `items` without the ones that went. A
 * delete that fails stays for the next read; the day's newest is what shows either way.
 */
export async function tidyMoods(items = [], remove) {
  const deleted = new Set();
  for (const item of supersededMoods(items)) {
    try {
      await remove(item.id);
      deleted.add(item.id);
    } catch {
      // Tried again next time.
    }
  }
  return deleted.size ? items.filter((item) => !deleted.has(item.id)) : items;
}

/** `whose` newest status item, or null. */
export function latestStatus(items = [], whose = "mine") {
  return newest(items.filter((item) => open(item) && item.kind === STATUS && Boolean(item.mine) === (whose === "mine")));
}

/**
 * How the app sees this person right now (the source's GET /me/mood answer, worded on the phone):
 * the newest check-in stays until they change it. `day` is the reader's own day.
 */
export function describeCheckin(day, { mood = null, status = null } = {}) {
  const identity = identityOn(status);
  const address = status?.address ?? {};
  const choices = MOODS.map((m) => ({
    key: m.key,
    label: m.label,
    hint: m.hint,
    face: m.face,
    address: identity ? (ADDRESS_OPTIONS[address[m.key]] ?? m.address) : null,
  }));
  const choice = choices.find((m) => m.key === mood?.mood);
  const feeling = FEELINGS.find((item) => item.key === mood?.feeling) ?? null;
  const energy = Number.isInteger(mood?.energy) && mood.energy >= 0 && mood.energy <= 4 ? mood.energy : 2;
  const current = choice
    ? {
        ...choice,
        energy,
        feeling,
        // The Us tab's reading of the same day: one of its 16 feelings and the 8-cell battery.
        usFeeling: usFeeling(mood.feeling)?.key ?? null,
        battery: batteryOf(mood),
        note: typeof mood.note === "string" && mood.note ? mood.note : null,
        setAt: mood.setAt ? new Date(mood.setAt * 1000).toISOString() : null,
        setDay: mood.day ?? null,
        zone: mood.zone ?? null,
      }
    : null;
  return {
    day,
    current,
    choices,
    feelings: FEELINGS,
    energyLevels: ENERGY_LEVELS,
    energyLabels: ENERGY_LABELS,
    identity,
    addressOptions: identity ? Object.keys(ADDRESS_OPTIONS) : [],
    copy: current ? checkinCopy(current.address) : null,
    labels: {
      title: "How are you today?",
      hint: "Your colour, your mood, your energy.",
      presentation: "Today’s colour",
      ...(identity ? { address: "Forms of address", addressHint: "Optional, and only if you like. Remembered for each colour." } : {}),
      identity: "Add forms of address to your check-in",
      identityHint: "Off unless you turn it on. Your partner sees them only on your check-in.",
      kept: "stays just like this until you change it ♡",
    },
  };
}

/** `whose` check-in as the app shows it, from the space's `mood` and `status` items. */
export function checkinFrom(items, day, whose = "mine") {
  return {
    ...describeCheckin(day, { mood: latestMood(items, whose)?.body ?? null, status: latestStatus(items, whose)?.body ?? null }),
    readOnly: whose !== "mine",
  };
}

/**
 * The bodies a check-in saves: the day's `mood` item, and a `status` change when a form of address
 * was picked for that colour. Throws CheckinError when address is picked with identity off.
 */
export function checkinBodies(choice, { day, zone, now = Date.now(), status = null, previous = null } = {}) {
  const { mood, energy = 2, address, feeling, note } = choice ?? {};
  if (!Object.hasOwn(moodByKey, mood ?? "") || !Number.isInteger(energy) || energy < 0 || energy > 4) throw new CheckinError("bad_choice", "Choose one of today’s options and try again.");
  if (feeling != null && !Object.hasOwn(feelingByKey, feeling)) throw new CheckinError("bad_choice", "Choose one of today’s options and try again.");
  if (address !== undefined && !Object.hasOwn(ADDRESS_OPTIONS, address)) throw new CheckinError("bad_choice", "Pick one of the options on the list.");
  if (address !== undefined && !identityOn(status)) throw IDENTITY_OFF();
  const setAt = Math.floor(now / 1000);
  const text = typeof note === "string" ? note.trim().slice(0, NOTE_MAX) : undefined;
  const keptNote = text === undefined ? previous?.note : text || undefined;
  const moodBody = {
    day,
    zone: zone || "UTC",
    mood,
    energy,
    // An older screen sends no feeling: the day's one stays.
    feeling: feeling === undefined ? (previous?.feeling ?? null) : feeling,
    ...(keptNote ? { note: keptNote } : {}),
    // The Us tab's battery stays while the corner's energy agrees with it.
    ...(previous && Object.hasOwn(previous, "battery") && previous.energy === energy ? { battery: previous.battery } : {}),
    setAt,
  };
  const statusBody = address !== undefined ? { ...(status ?? {}), address: { ...(status?.address ?? {}), [mood]: address }, setAt } : null;
  return { mood: moodBody, status: statusBody };
}

/**
 * The day's `mood` body from the Us tab: `feeling` (one of its 16, or null to clear) and `battery`
 * (0-8, or null for none), each left as it was when not given. The colour, the note and a form of
 * address stay; energy follows the battery for the widgets and older phones.
 */
export function todayBody(choice, { day, zone, now = Date.now(), previous = null } = {}) {
  const { feeling, battery } = choice ?? {};
  if (!choice || (feeling === undefined && battery === undefined)) throw new CheckinError("bad_choice", "Choose one of today’s options and try again.");
  if (feeling != null && !Object.hasOwn(usFeelingByKey, feeling)) throw new CheckinError("bad_choice", "Choose one of today’s options and try again.");
  if (battery != null && !isBattery(battery)) throw new CheckinError("bad_choice", "Choose one of today’s options and try again.");
  const was = previous && previous.day === day ? previous : null;
  const cells = battery === undefined ? (was ? batteryOf(was) : null) : battery;
  const mood = Object.hasOwn(moodByKey, was?.mood ?? "") ? was.mood : MOODS[0].key;
  return {
    day,
    zone: zone || "UTC",
    mood,
    energy: cells == null ? (Number.isInteger(was?.energy) ? was.energy : 2) : energyOf(cells),
    feeling: feeling === undefined ? (was?.feeling ?? null) : feeling,
    ...(was?.note ? { note: was.note } : {}),
    battery: cells,
    setAt: Math.floor(now / 1000),
  };
}

/** Forms of address for one colour (Settings), as a status change. */
export function addressBody(status, mood, label, { now = Date.now() } = {}) {
  if (!Object.hasOwn(moodByKey, mood) || !Object.hasOwn(ADDRESS_OPTIONS, label)) throw new CheckinError("bad_choice", "Pick one of the options on the list.");
  if (!identityOn(status)) throw IDENTITY_OFF();
  return { ...(status ?? {}), address: { ...(status?.address ?? {}), [mood]: label }, setAt: Math.floor(now / 1000) };
}

/** What the public profile may show (energy follows the rest until set on its own). */
function resolveSharing(sharing) {
  const resolved = { ...SHARING_DEFAULTS, ...sharing };
  if (sharing && !Object.hasOwn(sharing, "energy")) resolved.energy = SHARING_KEYS.some((key) => key !== "energy" && resolved[key]);
  return resolved;
}

/** Preferences as the interface uses them, with defaults filled in (the old GET /me/prefs). */
export function resolvePrefs(status = {}) {
  const prefs = status ?? {};
  return {
    motion: prefs.motion ?? null,
    cornerSmall: prefs.cornerSmall ?? false,
    identityCheckin: prefs.identityCheckin === true,
    companion: prefs.companion === "none" || COMPANION_IDS.includes(prefs.companion) ? prefs.companion : "_placeholder",
    sharing: resolveSharing(prefs.sharing),
    sharingChosen: Boolean(prefs.sharing),
    hints: prefs.hints ?? {},
    // The receiver's switch (the Us v2 SPEC section 7, "feeling notes from {name}"): on unless set off.
    // The partner's phone reads it from this status before it sends a note.
    feelingNotes: prefs.feelingNotes !== false,
    sharingLabels: SHARING_LABELS,
    readOnly: false,
  };
}

const PATCH_KEYS = new Set(["motion", "cornerSmall", "identityCheckin", "companion", "sharing", "hints", "feelingNotes"]);

/** A status body with a settings patch applied (the old PATCH /me/prefs), or a CheckinError. */
export function patchStatus(status, patch, { now = Date.now() } = {}) {
  const current = status ?? {};
  for (const [key, value] of Object.entries(patch ?? {})) {
    const ok =
      PATCH_KEYS.has(key) &&
      (key === "motion" ? ["lively", "quiet"].includes(value)
        : key === "companion" ? value === "none" || COMPANION_IDS.includes(value)
        : key === "sharing" ? value && typeof value === "object" && Object.entries(value).every(([k, v]) => SHARING_KEYS.includes(k) && typeof v === "boolean")
        : key === "hints" ? value && typeof value === "object" && Object.entries(value).every(([k, v]) => HINT_KEYS.includes(k) && typeof v === "boolean")
        : typeof value === "boolean");
    if (!ok) throw new CheckinError("bad_prefs", "That setting couldn’t be saved.");
  }
  const { sharing, hints, ...rest } = patch ?? {};
  return {
    ...current,
    ...rest,
    ...(sharing ? { sharing: { ...current.sharing, ...sharing } } : {}),
    ...(hints ? { hints: { ...current.hints, ...hints } } : {}),
    setAt: Math.floor(now / 1000),
  };
}
