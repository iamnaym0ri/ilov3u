// The memories along the whole road (round 13): every photo and film they kept stands beside it at its own day. Those of a
// day that is a place itself hang there (roadHill.jsx). All the others stand between the places on low hills of their own, one
// at most between two places: up to two days each by itself, more on a line from post to post, and where a gap has very many
// days, the ones next to each other share a stack. So the way grows with what they kept, but never without an end. Pure: no React.
import { atOf, picturesOf, sortOf } from "../../chat/memories/shelf.js";
import { dayKey } from "../../chat/when.js";
import { dateFormat } from "../../../../shared/dateFormat.js";
import { WIDE, pointsOf } from "./roadWay.js";

const DAY = 86_400_000;
const noon = (day) => Date.parse(`${day}T12:00:00Z`);
export const daysApart = (a, b) => Math.round((noon(b) - noon(a)) / DAY);

/**
 * Every photo and film they kept by itself, in the order it was sent: [{ key, memory, item, part, kind, on, mine }], `on`: its
 * day, `mine`: this person (`me`) sent it.
 */
export function piecesAlong(memories, me = null, dayOf = dayKey) {
  const all = [];
  for (const memory of memories) {
    const sort = sortOf(memory);
    if (sort !== "photo" && sort !== "video") continue;
    const at = String(atOf(memory));
    const on = dayOf(at);
    picturesOf(memory).forEach((item, nth) => {
      if (item.type === "gif" || item.type === "sticker") return;
      all.push({ key: `${memory.parent}:${item.part ?? 0}`, memory, item, part: memory.of ? item.part : null, kind: item.type === "video" ? "video" : "photo", on, at, nth, mine: memory.snapshot?.sender === me });
    });
  }
  return all.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.memory.parent < b.memory.parent ? -1 : a.memory.parent > b.memory.parent ? 1 : a.nth - b.nth));
}

/** A stand: what hangs together. `pieces` in the order they were sent; the first one is on top. */
const standOf = (days) => ({ key: days[0].on, from: days[0].on, to: days.at(-1).on, pieces: days.flatMap((day) => day.pieces) });
/** Its days as they came: [{ on, pieces }]. */
export function daysOf(pieces) {
  const days = [];
  for (const piece of pieces) {
    if (days.at(-1)?.on !== piece.on) days.push({ on: piece.on, pieces: [] });
    days.at(-1).pieces.push(piece);
  }
  return days;
}

export const MOST = 6; // so many stand between two places at most
/** `days` as at most `most` stands: those that lie closest together share one, so a holiday stays a holiday. */
export function standsOf(days, most = MOST) {
  const groups = days.map((day) => [day]);
  while (groups.length > most) {
    let [best, least] = [0, Infinity];
    for (let i = 0; i + 1 < groups.length; i += 1) {
      // (How long the two together would be, and how many: no stack swallows all the others.)
      const long = daysApart(groups[i][0].on, groups[i + 1].at(-1).on) + (groups[i].length + groups[i + 1].length) * 2;
      if (long < least) [best, least] = [i, long];
    }
    groups.splice(best, 2, [...groups[best], ...groups[best + 1]]);
  }
  return groups.map(standOf);
}

/** The lower (older) ones and the upper (newer) ones of a hill, at most three each, parted where the longest time lies. */
export function halves(stands) {
  if (stands.length < 2) return [[], stands];
  const n = stands.length;
  let [cut, most] = [1, -1];
  for (let i = Math.max(1, n - 3); i <= Math.min(3, n - 1); i += 1) {
    // (Of two that are as good, the more even one.)
    const gap = daysApart(stands[i - 1].to, stands[i].from) - Math.abs(n / 2 - i) * 0.01;
    if (gap > most) [cut, most] = [i, gap];
  }
  return [stands.slice(0, cut), stands.slice(cut)];
}

// How a hill of memories is laid out, in units of the road (roadWay.js).
const HIGH = 101; // so much of a stand is over its foot
const STEP = 30; // the lower one stands so much further down
const FOOT = 26;
const SLACK = 24; // … and this much is given out by the time between them
/** So much lower everything stands where the board of a season is in the way. */
const SIGN = 32;

/** … and it stands on the side the road doesn't come from. */
export const signRight = (above, up) => (Math.abs(above.x - WIDE / 2) > 12 ? above.x < WIDE / 2 : up !== "right");

/** How tall it is. */
export const tallKept = (row) => (row.drop ?? 0) + HIGH + (row.halves[0].length ? STEP : 0) + FOOT + SLACK + (row.newSeason ? SIGN : 0) + (row.brook ? 58 : 0) + (row.board ? 20 : 0);

/**
 * Where they stand: [{ stands, x, y, w, side }], the upper ones first: `x` the middle, `y` the foot, `w` how wide. `since`, `until`: the
 * days of the places below and above: whoever is nearer to one of them in time stands nearer to it. `before`, `after`: the road
 * above and below (roadRows.js spotIn).
 */
export function layKept(row, x, before, after) {
  const [older, newer] = row.halves;
  const all = Math.max(1, daysApart(row.since, row.until));
  const part = (a, b) => Math.min(1, Math.max(0, daysApart(a, b) / all));
  const mid = (stands) => (stands.length ? [stands[0].from, stands.at(-1).to] : null);
  const [low, up] = [mid(older), mid(newer)];
  const over = part(up[1], row.until);
  const between = low ? Math.min(1 - over, part(low[1], up[0])) : 0; // (one from before day one counts from there)
  const base = (row.drop ?? 0) + HIGH + (row.newSeason ? SIGN : 0);
  const yUp = base + SLACK * over;
  const yLow = yUp + STEP + SLACK * between;
  const road = pointsOf(x, row.h, 0, before, after, 9, -14);
  /** The free ground on both sides of the road, as high as a stand is: [left's right end, right's left end]. */
  const free = (y) => {
    const near = road.filter(([, py]) => py > y - HIGH + 14 && py < y + 6).map(([px]) => px);
    return near.length ? [Math.min(...near) - 21, Math.max(...near) + 21] : [x - 21, x + 21];
  };
  const [left, right] = free(yUp);
  // (Whoever has more of them has the wider side.)
  const upRight = WIDE - right >= left === newer.length >= older.length;
  const place = (stands, y, onRight) => {
    const [l, rr] = free(y);
    const [from, to] = onRight ? [rr, WIDE - 7] : [7, l];
    const w = Math.min(wideOf(stands.length), to - from);
    // (Beside the road, not at the edge of the page: a third of what's free is left towards the road.)
    const spare = Math.max(0, to - from - w);
    const at = onRight ? from + spare * 0.36 + w / 2 : to - spare * 0.36 - w / 2;
    return { stands, x: at, y, w, side: onRight ? "right" : "left" };
  };
  return [place(newer, yUp, upRight), ...(low ? [place(older, yLow, !upRight)] : [])];
}
/** How wide one is, and a line with two or three. */
export const wideOf = (n) => (n > 1 ? 24 + n * 47 : 78);

const words = (day, options) => dateFormat("en-GB", { ...options, timeZone: "UTC" }).format(noon(day)).toLowerCase().replace("sept", "sep");
/** What's written under a picture: "12 nov", "3–9 nov", "oct – dec". */
export function whenWords({ from, to }) {
  if (from === to) return words(from, { day: "numeric", month: "short" });
  if (from.slice(0, 7) === to.slice(0, 7)) return `${Number(from.slice(8))}–${words(to, { day: "numeric", month: "short" })}`;
  return `${words(from, { month: "short" })} – ${words(to, { month: "short" })}`;
}
/** The same to be said aloud: "3 photos and a video you kept, from 12 november 2026". */
export function standWords({ from, to, pieces }) {
  const long = (day) => words(day, { day: "numeric", month: "long", year: "numeric" });
  const films = pieces.filter((piece) => piece.kind === "video").length;
  const some = (n, one, many) => (n ? [n === 1 ? `a ${one}` : `${n} ${many}`] : []);
  return `${[...some(pieces.length - films, "photo", "photos"), ...some(films, "video", "videos")].join(" and ")} you kept, from ${long(from)}${from === to ? "" : ` to ${long(to)}`}`;
}
/** "0:09", "12:04". */
export const clockWords = (seconds) => (Number(seconds) > 0 ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}` : "");

/**
 * Which one is up in the viewer, out of the ones it asked the places of in one go (`asked`): the one on its own, or the one
 * asked for more than once. The phone's own viewer also asks for its neighbours; those alone change nothing (`was` stays).
 */
export function upNow(asked, was) {
  const times = new Map();
  for (const one of asked) times.set(one, (times.get(one) ?? 0) + 1);
  if (times.size === 1) return asked[0];
  const most = Math.max(...times.values());
  return most > 1 ? [...times].find(([, n]) => n === most)[0] : was;
}
