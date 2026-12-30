// Every hill of the whole road, the newest first (round 6): the days worth stopping for (milestones.js) with their season, the
// feeling of that day and of its neighbours, the photos kept around then, and how tall each is. Pure: no React.
import { behindOf } from "./milestones.js";
import { moodOf } from "./occasions.js";
import { groundOn } from "./roadLight.js";
import { besideOf, lowOf, sideOf, sizeOf, tallOf, WIDE } from "./roadWay.js";
import { seasonOf } from "./sky.js";

export const FIRST = 330; // how tall the picture of day one is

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
  streams(rows);
  return rows.map((row, i) => ({ ...row, h: tallOf(row) + (i ? 0 : 34) + (rows[i - 1]?.fold && (row.nth - rows[i - 1].nth) % 2 === 0 ? 44 : 0), over: dressed(rows[i - 1]), around: [rows[i - 1]?.mood, rows[i + 1]?.mood].filter(Boolean) }));
}
/**
 * Where a stream runs down between two hills and the road needs a bridge (round 8): counted from day one, so what is there
 * stays where it is as the road grows. The first one soon, then every third or fourth hill; never where a string of lights
 * or the board of a new season stands. `ford`: at the top of this hill, `brook`: at the foot of that one.
 */
function streams(rows) {
  let since = 2;
  for (let i = rows.length - 2; i > 0; i -= 1) {
    const [row, above] = [rows[i], rows[i - 1]];
    since += 1;
    if (row.fold || above.fold) since = Math.min(since, 1);
    else if (since > 2 && !row.newSeason && !dressed(row)) [row.ford, above.brook, since] = [true, true, 0];
  }
}
/** Whether something of that day stands at the foot of its hill. */
const dressed = (row) => Boolean(row && !row.fold && !["small", "plain", "victory"].includes(row.mood));
/** Where the road is on hill `i` (-1: today above them all; the last: day one), from one side to the other. */
export const sideIn = (rows, i) => (i < 0 || i >= rows.length - 1 ? WIDE / 2 : sideOf(rows[i]));
/**
 * That place as { x, h, low, high }. `high`: the road is beside a tall place well before it gets there, never behind it; so
 * much of it is straight as the bend from the place above leaves too little.
 */
export function spotIn(rows, i) {
  const [row, x] = [rows[i], sideIn(rows, i)];
  if (i < 0) return { x, h: 60, low: 38, high: 0 }; // (from today it goes straight down first)
  if (i === rows.length - 1) return { x, h: 156, low: 0, high: 0 };
  const room = ((i ? rows[i - 1].h : 60) + row.h) / 2 - (i ? lowOf(rows[i - 1]) : 38);
  const tall = row.size.h * 0.86 - 19 - row.size.foot;
  return { x, h: row.h, low: lowOf(row), high: row.fold ? 24 : Math.round(Math.min(room * 0.4, Math.max(0, (tall - room * 0.265) / 0.735))) };
}
export { besideOf };
