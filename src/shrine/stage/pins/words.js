// What round 3's pins say: a letter's two halves, days from here to a date, a day in words. No DOM: the editor, the
// board and the tests read the same.

/** "you miss me: same moon, love." as `{ when, words }`. Only the first colon counts; one without is all "when". */
export function whenOf(line) {
  const text = String(line ?? "");
  const at = text.indexOf(":");
  const when = (at < 0 ? text : text.slice(0, at)).trim().replace(/^open when\s+/i, "").slice(0, WHEN_MAX);
  return { when, words: at < 0 ? "" : text.slice(at + 1).trim() };
}
export const WHEN_MAX = 48;
export const LETTER_MAX = 340; // (with what is outside: under the 400 a line may have, core notify.rs)
/** The two halves as one line, as it's kept (a colon in the first half would end it too early). */
export const whenLine = ({ when, words }) => {
  const [a, b] = [String(when ?? "").replace(/\s*:+\s*/g, " ").trim(), String(words ?? "").trim()];
  return a || b ? `${a || "any time"}: ${b}`.trim() : "";
};

/** Days from `today` to `date` (both YYYY-MM-DD): 3, 0 on the day, -2 two days after it. */
export const daysTo = (date, today) => Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000);

/** "14 february", with the year when it isn't this one. `short`: "14 feb". */
export function dayWords(date, { today = null, short = false } = {}) {
  const [y, m, d] = String(date).split("-").map(Number);
  const other = today !== null && Number(String(today).slice(0, 4)) !== y;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: short || other ? "short" : "long", ...(other ? { year: "numeric" } : {}), timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d))).toLowerCase().replace("sept", "sep");
}
/** "a sunday in february": what a day is called when nobody said what it's for. */
export const someDay = (date) => {
  const at = new Date(`${date}T12:00:00Z`);
  const say = (part) => new Intl.DateTimeFormat("en-GB", { ...part, timeZone: "UTC" }).format(at).toLowerCase();
  return `a ${say({ weekday: "long" })} in ${say({ month: "long" })}`;
};
/** The day of a moment (ms) on this phone. */
export const dayOf = (ms) => {
  const at = new Date(ms);
  return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`;
};
