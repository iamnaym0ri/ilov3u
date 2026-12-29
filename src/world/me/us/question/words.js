// Days and months in the daily question's own words.
import { dayNumber } from "../../../../lib/question.js";

const say = (day, options) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(Date.parse(`${day}T12:00:00Z`)).toLowerCase().replace(",", "");
/** "today", "yesterday", "tuesday 22 december" */
export function dayWords(day, today) {
  const ago = dayNumber(today) - dayNumber(day);
  return ago === 0 ? "today" : ago === 1 ? "yesterday" : say(day, { weekday: "long", day: "numeric", month: "long" });
}
/** Whose answers they are, on the card: "yesterday’s", "tuesday’s", "the 3 december" */
export function whoseDay(day, today) {
  const ago = dayNumber(today) - dayNumber(day);
  return ago === 1 ? "yesterday’s answers" : ago < 7 ? `${weekday(day)}’s answers` : `the answers from ${say(day, { day: "numeric", month: "long" })}`;
}
export const weekday = (day) => say(day, { weekday: "long" });
/** "december 2026"; `short`: "december" */
export const monthWords = (month, short = false) => say(`${month}-01`, short ? { month: "long" } : { month: "long", year: "numeric" });

const QUOTE = 140;
/** What stands in the chat's field when an answer is carried there: the answer, quoted, and a new line to go on from. */
export function carried(text) {
  const words = text.replace(/\s+/g, " ").trim();
  const some = Array.from(words);
  return `“${some.length > QUOTE ? some.slice(0, QUOTE).join("").replace(/\s+\S*$/, "") + "…" : words}”\n`;
}
