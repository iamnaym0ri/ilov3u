// Every hill of the whole road, the newest first (round 6): the days worth stopping for (milestones.js) with their season, the
// feeling of that day and of its neighbours, the photos kept around then, and how tall each is. Pure: no React.
import { behindOf } from "./milestones.js";
import { moodOf } from "./occasions.js";
import { groundOn } from "./roadLight.js";
import { besideOf, lowOf, sideOf, sizeOf, tallOf, WIDE } from "./roadWay.js";
import { seasonOf } from "./sky.js";

export const FIRST = 224; // how tall the picture of day one is

/**
 * `pictures`: [{ memory, on: "YYYY-MM-DD" }]; `sizes(row)`: how large its place is drawn
 * ({ w, h }), or null; `as`: just these, in this order (for looking at them). */
export function rowsOf({ list, day, opened, place, pictures = [], sizes = () => null, as = null }) {
  let until = "9999";
  let was = null;
  let n = 0; // where each would be with everything unfolded: nothing changes sides as a stretch unfolds
  const long = day > 1100; // years of it: a sign for each year is enough
  const rows = (as ?? behindOf(list, day, opened)).map((m) => {
    const date = m.date ?? m.items[Math.floor(m.items.length / 2)].date;
    const from = m.date ?? m.items[0].date;
    const at = Date.parse(`${date}T12:00:00Z`);
    const on = groundOn(place, at);
    // The pictures they kept from here up to the place above it.
    const kept = m.day === 1 ? [] : pictures.filter((one) => one.on >= from && one.on < until);
    until = from;
    const name = seasonOf(place, at);
    // A winter keeps the year it began in, on both halves of the world's calendar.
    const year = Number(date.slice(0, 4)) - (name === (place.lat < 0 ? "summer" : "winter") && Number(date.slice(5, 7)) < 4 ? 1 : 0);
    const title = long ? date.slice(0, 4) : `${name} ${year}`;
    const newSeason = title !== was;
    was = title;
    const nth = n;
    n += m.fold ? m.items.length : 1;
    const row = { ...m, nth, on, season: on.season, sign: long ? on.season : name, title, newSeason, kept, mood: moodOf(m), today: m.day === day };
    return { ...row, size: row.fold ? { w: 0, h: 0, foot: 0 } : sizeOf(row, sizes(row)) };
  });
  return rows.map((row, i) => ({ ...row, h: tallOf(row), over: dressed(rows[i - 1]), around: [rows[i - 1]?.mood, rows[i + 1]?.mood].filter(Boolean) }));
}
/** Whether something of that day stands at the foot of its hill. */
const dressed = (row) => Boolean(row && !row.fold && !["small", "plain", "victory"].includes(row.mood));
/** Where the road is on hill `i` (-1: today above them all; the last: day one), from one side to the other. */
export const sideIn = (rows, i) => (i < 0 || i >= rows.length - 1 ? WIDE / 2 : sideOf(rows[i]));
/** That place as { x, h, low }. */
export const spotIn = (rows, i) => ({ x: sideIn(rows, i), h: i < 0 ? 60 : i === rows.length - 1 ? 156 : rows[i].h, low: lowOf(rows[i]) });
export { besideOf };
