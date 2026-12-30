// What this phone says by itself (round 8): today's question at an hour of one's own, and one quiet word about the pet in the
// evening. At most one of each a day, and they stop by themselves when nobody comes. Planned on the phone and kept there
// (AppTools.petReminders, PetReminders.swift): our server neither sends them nor hears of them. Pure; scripts/test-reminders.mjs.
import { remindersFor } from "./pet.js";
import { dayAt, dayNumber, dayOf, questionWords } from "./question.js";

// ---------- what this person chose (reminders.js keeps it) ----------
export const QUESTION_HOURS = Object.freeze([9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]);
export const REMINDER_DEFAULTS = Object.freeze({ pet: true, question: true, questionAt: 10 });

/** What was kept, with what it doesn't say filled in. */
export function cleanReminders(kept) {
  return Object.freeze({
    pet: kept?.pet !== false,
    question: kept?.question !== false,
    questionAt: QUESTION_HOURS.includes(kept?.questionAt) ? kept.questionAt : REMINDER_DEFAULTS.questionAt,
  });
}

// ---------- the plan ----------
/** The question is said on this many days in a row without a visit, then no more. */
export const QUESTION_DAYS = 3;
export const QUESTION_PATH = "/world/me?question=1";

/** `day` ("2027-01-05") at `hour` by this phone's clock, in seconds. */
const at = (day, hour) => {
  const [y, m, d] = day.split("-").map(Number);
  return Math.floor(new Date(y, m - 1, d, hour).getTime() / 1000);
};

/** `other`: the day whose other question this person asked for (dayQuestion.js). */
export function questionReminders(book, today, { hour = 10, locked = false, name = "", other = null, now = Date.now() } = {}) {
  if (!book || book.began == null) return [];
  const out = [];
  for (let n = 0; n <= QUESTION_DAYS && out.length < QUESTION_DAYS; n++) {
    const day = dayAt(dayNumber(today) + n);
    const it = dayOf(book, day, other === day);
    const when = at(day, hour);
    if (!it || it.mine || when <= now / 1000 + 60) continue;
    const words = questionWords(it.question);
    if (!words) continue;
    out.push({ at: when, title: "today’s question", body: locked ? "one for the two of you ♡" : it.theirs && name ? `${name} has answered. ${words}` : words, path: QUESTION_PATH });
  }
  return out;
}

/** Everything together, the earliest first. `prefs`: lib/reminders.js. The pet keeps an hour away from the question. */
export function planOf({ pet, cares, book, today, prefs, locked = false, name = "", other = null, now = Date.now() }) {
  const hour = prefs.question && prefs.questionAt >= 17 && prefs.questionAt <= 19 ? (prefs.questionAt === 17 ? 19 : 17) : undefined;
  return [
    ...(prefs.question ? questionReminders(book, today, { hour: prefs.questionAt, locked, name, other, now }) : []),
    ...(prefs.pet && pet ? remindersFor(pet, cares, now, { hour, locked }) : []),
  ].sort((a, b) => a.at - b.at);
}
