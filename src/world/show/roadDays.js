// The road to try (Road.jsx), worked out: which big days stand where on it, and which day it is anywhere between them. Pure.
import { milestones } from "../me/us/milestones.js";

export const SINCE = "2026-04-24";
/** The middle of the picture, where the two of them walk (half of places.jsx' VIEW). */
export const MIDDLE = 185;
/** The days that come up, and where by the road there's room for each (between the houses and trees of places.jsx). */
const AT = [[1, 223], [100, 985], [184, 1515], [366, 3300], [500, 4010], [1000, 4800]];
const ALL = milestones(SINCE, 1001);
export const STOPS = AT.map(([day, x]) => ({ ...ALL.reduce((best, one) => (Math.abs(one.day - day) < Math.abs(best.day - day) ? one : best)), x }));
export const SEASONS = ["spring", "summer", "autumn", "spring", "autumn", "winter"];
export const SHORT = ["day 1", "100", "½ year", "1 year", "500", "1,000"];
/** How far the road goes (`far`: what's at the picture's left edge). */
export const FIRST = STOPS[0].x - MIDDLE;
export const LAST = STOPS.at(-1).x - MIDDLE;

/** Which day it is so far along. */
export const dayAt = (far) => {
  const x = far + MIDDLE;
  const i = Math.max(0, Math.min(STOPS.length - 2, STOPS.findLastIndex((one) => x >= one.x)));
  const [a, b] = [STOPS[i], STOPS[i + 1]];
  return Math.round(Math.max(1, Math.min(b.day, a.day + (b.day - a.day) * ((x - a.x) / (b.x - a.x)))));
};
/** The big day nearest to where they are. */
export const nearest = (far) => STOPS.reduce((best, one, i) => (Math.abs(one.x - MIDDLE - far) < Math.abs(STOPS[best].x - MIDDLE - far) ? i : best), 0);
