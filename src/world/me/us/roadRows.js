// Every hill of the whole road, the newest first (round 6): the days worth stopping for (milestones.js) with their season, the
// feeling of that day and of its neighbours, and how tall each is; between them the hills of what they kept (round 13,
// roadKept.js). Pure: no React.
import { behindOf } from "./milestones.js";
import { moodOf } from "./occasions.js";
import { daysOf, halves, standsOf, tallKept } from "./roadKept.js";
import { standsOfWins } from "./wins.js";
import { groundOn } from "./roadLight.js";
import { besideOf, lowOf, sideOf, sizeOf, tallOf, WIDE } from "./roadWay.js";
import { seasonOf } from "./sky.js";

const WORDS = 22; // under a little flag stands what it's for
export const FIRST = 330; // how tall the picture of day one is

const lands = new Map(); // (what lies on the ground on a day, there: it's asked again with every row that comes)
const landOn = (place, date) => {
  const key = `${place.lat} ${place.lon} ${date}`;
  if (!lands.has(key)) lands.set(key, groundOn(place, Date.parse(`${date}T12:00:00Z`)));
  return lands.get(key);
};
/** What each row is called by, whatever comes between them. */
export const keyOf = (row) => row.name ?? (row.fold ? `fold${row.fold}` : String(row.id ?? row.day));

/**
 * `pictures`: every photo and film they kept, in the order of their days (roadKept.js piecesAlong); `sure`: while not all of them are
 * here, everything after this day is ("": they're all here); `sizes(row)`: how large its place is drawn ({ w, h }), or null;
 * `flags`: their little victories in the order of their days (wins.js): those between two places have a low hill of their own;
 * `as`: just these, in this order (for looking at them).
 */
export function rowsOf({ list, day, opened, place, pictures = [], sure = "", sizes = () => null, flags = [], as = null }) {
  let n = 0; // where each would be with everything unfolded: nothing changes sides as a stretch unfolds
  const long = day > 1100; // years of it: a sign for each year is enough
  const places = (as ?? behindOf(list, day, opened)).map((m) => {
    const nth = n;
    n += m.fold ? m.items.length : 1;
    return { ...m, nth, date: m.date ?? m.items[Math.floor(m.items.length / 2)].date, from: m.date ?? m.items[0].date, mood: moodOf(m), today: m.day === day };
  });
  // What they kept: on the day of a place it hangs there, all the rest on a hill of its own above the place it came after.
  const days = daysOf(pictures);
  let left = days.length;
  let wins = flags.length;
  const all = places.flatMap((row, i) => {
    const won = [];
    while (wins > 0 && (row.day === 1 || flags[wins - 1].on >= row.from)) won.unshift(flags[(wins -= 1)]);
    const newer = places[i - 1]?.from ?? dateOf(list, day);
    const poles = standsOfWins(won);
    const flagged = won.length ? [{ along: poles, halves: poles.length > 1 ? [[poles[0]], [poles[1]]] : [[], poles], won: true, name: `won${places[i - 1]?.day ?? places[i - 1]?.fold ?? ""}`, since: row.from, until: newer, date: won.at(-1).on, nth: row.nth + 4, mood: "kept" }] : [];
    return [...flagged, ...below(row, i)];
  });
  function below(row, i) {
    const mine = [];
    while (left > 0 && (row.day === 1 || days[left - 1].on >= row.from)) mine.unshift(days[(left -= 1)]);
    if (row.from <= sure) return [row];
    const own = !row.fold && row.day !== 1 && mine[0]?.on === row.from ? standsOf(mine.splice(0, 1)) : null;
    const until = places[i - 1]?.from ?? dateOf(list, day);
    const kept = own ? { ...row, kept: own } : row;
    if (!mine.length) return [kept];
    const stands = standsOf(mine);
    return [{ along: stands, halves: halves(stands), name: `kept${places[i - 1]?.day ?? places[i - 1]?.fold ?? ""}`, since: row.from, until, date: stands.at(-1).to, nth: row.nth + 7, mood: "kept" }, kept];
  }
  let was = null;
  const rows = all.map((m) => {
    const on = landOn(place, m.date);
    const name = seasonOf(place, Date.parse(`${m.date}T12:00:00Z`));
    // A winter keeps the year it began in, on both halves of the world's calendar.
    const year = Number(m.date.slice(0, 4)) - (name === (place.lat < 0 ? "summer" : "winter") && Number(m.date.slice(5, 7)) < 4 ? 1 : 0);
    const title = long ? m.date.slice(0, 4) : `${name} ${year}`;
    const newSeason = title !== was;
    was = title;
    const row = { ...m, on, season: on.season, sign: long ? on.season : name, title, newSeason };
    return { ...row, size: row.fold || row.along ? { w: 0, h: 0, foot: 0 } : sizeOf(row, sizes(row)) };
  });
  streams(rows);
  // (Under today and under a tunnel the road needs a little way first.)
  // … and where the board of a season stands on its foot, room for that.
  rows.forEach((row, i) => row.along && ([row.drop, row.board] = [i ? (rows[i - 1].fold ? 16 : 0) : 34, highSign(rows[i + 1], row)]));
  const tall = (row, above) => (row.along ? tallKept(row) + (row.won ? WORDS : 0) : tallOf(row) + (above?.fold && (row.nth - above.nth) % 2 === 0 ? 44 : 0));
  return rows.map((row, i) => ({ ...row, h: tall(row, rows[i - 1]) + (i || row.along ? 0 : 34), over: dressed(rows[i - 1]), around: [rows[i - 1]?.mood, rows[i + 1]?.mood].filter((mood) => mood && mood !== "kept") }));
}
/** Past a string of lights the road is already where the board of the season would be: it stands higher, on the hill of memories above. */
export const highSign = (row, above) => Boolean(row.newSeason && row.big && above?.along && row.day !== 1);
const dateOf = (list, day) => {
  const one = list.find((m) => m.day === 1) ?? list[0];
  return new Date(Date.parse(`${one.date}T12:00:00Z`) + (day - (one.day ?? 1)) * 86_400_000).toISOString().slice(0, 10);
};
/** The rows, where nothing changed the very ones of before (`had`): what's drawn already isn't drawn again. */
export function steady(rows, had) {
  const sign = (row) => `${keyOf(row)}|${[row.h, row.nth, row.label, row.date, row.title, row.newSeason, row.over, row.ford, row.brook, row.today, row.around, row.size.w, row.items?.length, row.since, row.until].join()}|${(row.along ?? row.kept ?? []).map((one) => `${(one.won ?? []).map((flag) => `${flag.cheer?.id}${flag.words}`).join()}${one.key}${one.to}${one.pieces.map((piece) => piece.key).join()}`).join()}`;
  const old = new Map((had ?? []).map((row) => [sign(row), row]));
  return rows.map((row) => {
    const same = old.get(sign(row));
    return same && same.of === row.of && same.with === row.with ? same : row;
  });
}
/**
 * Where a stream runs down between two hills and the road needs a bridge (round 8): counted from day one, so what is there
 * stays where it is as the road grows. The first one soon, then every third or fourth place; never where a string of lights
 * or the board of a new season stands. `ford`: at the top of this hill, `brook`: at the foot of that one.
 */
function streams(rows) {
  let since = 2;
  for (let i = rows.length - 2; i > 0; i -= 1) {
    const [row, above] = [rows[i], rows[i - 1]];
    if (row.along) continue;
    since += 1;
    if (row.fold || above.fold) since = Math.min(since, 1);
    else if (since > 2 && !row.newSeason && !dressed(row)) [row.ford, above.brook, since] = [true, true, 0];
  }
}
/** Whether something of that day stands at the foot of its hill. */
const dressed = (row) => Boolean(row && !row.fold && !row.along && !["small", "plain", "victory"].includes(row.mood));
/** Where the road is on hill `i` (-1: today above them all; the last: day one), from one side to the other. */
export const sideIn = (rows, i) => (i < 0 || i >= rows.length - 1 ? WIDE / 2 : rows[i].along ? WIDE / 2 + (rows[i].nth % 2 ? 9 : -9) : sideOf(rows[i]));
/**
 * That place as { x, h, low, high }. `high`: the road is beside a tall place well before it gets there, never behind it; so
 * much of it is straight as the bend from the place above leaves too little.
 */
export function spotIn(rows, i) {
  const [row, x] = [rows[i], sideIn(rows, i)];
  if (i < 0) return { x, h: 60, low: 38, high: 0 }; // (from today it goes straight down first)
  if (i === rows.length - 1) return { x, h: 156, low: 0, high: 0 };
  if (row.along) return { x, h: row.h, low: 0, high: 0 };
  const room = ((i ? rows[i - 1].h : 60) + row.h) / 2 - (i ? lowOf(rows[i - 1]) : 38);
  const tall = row.size.h * 0.86 - 19 - row.size.foot;
  return { x, h: row.h, low: lowOf(row), high: row.fold ? 24 : Math.round(Math.min(room * 0.4, Math.max(0, (tall - room * 0.265) / 0.735))) };
}
export { besideOf };
