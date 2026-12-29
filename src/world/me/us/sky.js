// The real sky over a place at a moment (round 2; round 4: every hour its own light): where the sun and the moon stand,
// when the sun rises and sets, the moon's true phase, the season, and the colours that go with them, each a little
// different in the morning and in the evening. Pure; no network, no map.
//
// The place is only as exact as light needs: a whole degree of latitude and longitude, from the core when
// both share their distance (`distance.sky`), else the city their time zone is named after.
const RAD = Math.PI / 180;
const DAY = 86_400_000;
const J1970 = 2440587.5;
const julian = (ms) => ms / DAY + J1970;
const fromJulian = (j) => (j - J1970) * DAY;
const sin = (d) => Math.sin(d * RAD);
const cos = (d) => Math.cos(d * RAD);

// zone: latitude longitude (the tz database's own cities, to a degree). A zone that isn't here takes the first
// one of its own part of the world with the same hours, so the order counts where hours are shared.
const ZONES = `America/New_York 41 -74|America/Chicago 42 -88|America/Denver 40 -105|America/Phoenix 33 -112|America/Los_Angeles 34 -118|America/Anchorage 61 -150|Pacific/Honolulu 21 -158|America/Detroit 42 -83|America/Indiana/Indianapolis 40 -86|America/Boise 44 -116
America/Toronto 44 -79|America/Vancouver 49 -123|America/Edmonton 54 -113|America/Winnipeg 50 -97|America/Halifax 45 -64|America/St_Johns 48 -53|America/Regina 50 -105|America/Mexico_City 19 -99|America/Monterrey 26 -100|America/Tijuana 33 -117|America/Cancun 21 -87|America/Guatemala 15 -91|America/Costa_Rica 10 -84|America/Panama 9 -80|America/Havana 23 -82|America/Jamaica 18 -77|America/Santo_Domingo 18 -70|America/Puerto_Rico 18 -66
America/Bogota 5 -74|America/Lima -12 -77|America/Caracas 10 -67|America/Guayaquil -2 -80|America/La_Paz -16 -68|America/Santiago -33 -71|America/Argentina/Buenos_Aires -35 -58|America/Montevideo -35 -56|America/Asuncion -25 -58|America/Sao_Paulo -24 -47|America/Bahia -13 -39|America/Fortaleza -4 -39|America/Manaus -3 -60
Europe/London 52 0|Europe/Dublin 53 -6|Europe/Lisbon 39 -9|Europe/Madrid 40 -4|Europe/Paris 49 2|Europe/Brussels 51 4|Europe/Amsterdam 52 5|Europe/Berlin 53 13|Europe/Zurich 47 9|Europe/Rome 42 12|Europe/Vienna 48 16|Europe/Prague 50 14|Europe/Warsaw 52 21|Europe/Budapest 48 19|Europe/Copenhagen 56 13|Europe/Oslo 60 11|Europe/Stockholm 59 18|Europe/Helsinki 60 25|Europe/Athens 38 24|Europe/Istanbul 41 29|Europe/Bucharest 44 26|Europe/Sofia 43 23|Europe/Belgrade 45 21|Europe/Kyiv 50 31|Europe/Kiev 50 31|Europe/Moscow 56 38|Atlantic/Reykjavik 64 -22
Africa/Casablanca 34 -8|Africa/Algiers 37 3|Africa/Tunis 37 10|Africa/Cairo 30 31|Africa/Lagos 6 3|Africa/Accra 6 0|Africa/Nairobi -1 37|Africa/Addis_Ababa 9 39|Africa/Johannesburg -26 28|Africa/Harare -18 31|Africa/Dakar 15 -17
Asia/Jerusalem 32 35|Asia/Beirut 34 36|Asia/Amman 32 36|Asia/Riyadh 25 47|Asia/Kuwait 29 48|Asia/Dubai 25 55|Asia/Qatar 25 52|Asia/Baghdad 33 44|Asia/Tehran 36 51|Asia/Karachi 25 67|Asia/Kabul 35 69|Asia/Tashkent 41 69|Asia/Almaty 43 77|Asia/Kolkata 23 88|Asia/Calcutta 23 88|Asia/Colombo 7 80|Asia/Kathmandu 28 85|Asia/Dhaka 24 90|Asia/Yangon 17 96|Asia/Bangkok 14 101|Asia/Ho_Chi_Minh 11 107|Asia/Jakarta -6 107|Asia/Kuala_Lumpur 3 102|Asia/Makassar -5 119|Asia/Manila 15 121|Asia/Hong_Kong 22 114|Asia/Shanghai 31 121|Asia/Taipei 25 122|Asia/Seoul 38 127|Asia/Tokyo 36 140|Asia/Vladivostok 43 132
Australia/Perth -32 116|Australia/Darwin -12 131|Australia/Adelaide -35 139|Australia/Brisbane -27 153|Australia/Sydney -34 151|Australia/Melbourne -38 145|Australia/Hobart -43 147|Pacific/Auckland -37 175|Pacific/Fiji -18 178|Pacific/Guam 13 145`;
const PLACES = new Map(ZONES.split(/[|\n]/).map((row) => row.trim().split(" ")).map(([zone, lat, lon]) => [zone, { lat: Number(lat), lon: Number(lon) }]));

/** Minutes a zone is ahead of UTC at `now`. */
function offsetOf(zone, now) {
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(now).map((p) => [p.type, Number(p.value)]));
    return Math.round((Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - now) / 60_000);
  } catch {
    return 0;
  }
}
/** The first listed zone of the same part of the world that keeps the same hours. */
const NEAR = new Map(); // worked out once per zone: it asks the clock of every zone in the list
function neighbour(zone, now) {
  if (!NEAR.has(zone)) NEAR.set(zone, nearest(zone, now));
  return NEAR.get(zone);
}
function nearest(zone, now) {
  const part = `${String(zone).split("/")[0]}/`;
  const hours = offsetOf(zone, now);
  for (const [other, place] of PLACES) if (part.length > 1 && other.startsWith(part) && offsetOf(other, now) === hours) return place;
  return null;
}
/** Where the light is worked out for: what the core gave, the zone's own city, a neighbour's, else the middle of the zone. */
export const placeOf = (zone, given = null, now = Date.now()) =>
  Number.isFinite(given?.lat) && Number.isFinite(given?.lon) ? given : (PLACES.get(zone) ?? neighbour(zone, now) ?? { lat: 38, lon: offsetOf(zone, now) / 4 });

const wrap = (angle) => (((angle + 180) % 360) + 360) % 360 - 180;
/**
 * The sun around `now` at a place: its height, today's rise and set (null where it doesn't, near the poles) and `turn`,
 * how far it is from its highest point (-180 midnight, 0 noon, 180 midnight again).
 */
export function sunAt(place, now) {
  const west = -place.lon / 360;
  const n = Math.round(julian(now) - 2451545 - 0.0009 - west);
  const star = n + 0.0009 + west;
  const M = 357.5291 + 0.98560028 * star;
  const around = M + 1.9148 * sin(M) + 0.02 * sin(2 * M) + 0.0003 * sin(3 * M) + 180 + 102.9372;
  const transit = 2451545 + star + 0.0053 * sin(M) - 0.0069 * sin(2 * around);
  const tilt = Math.asin(sin(around) * sin(23.4397)) / RAD;
  const part = (height) => (sin(height) - sin(place.lat) * sin(tilt)) / (cos(place.lat) * cos(tilt));
  const at = (height, side) => {
    const c = part(height);
    return Math.abs(c) > 1 ? null : fromJulian(transit + (side * Math.acos(c)) / RAD / 360);
  };
  const angle = (julian(now) - transit) * 360;
  const height = Math.asin(sin(place.lat) * sin(tilt) + cos(place.lat) * cos(tilt) * cos(angle)) / RAD;
  const turn = wrap(angle);
  return { height, turn, noon: 90 - Math.abs(place.lat - tilt), rising: turn < 0, rise: at(-0.833, -1), set: at(-0.833, 1), up: height > -0.833 };
}

/** The moon's age as a share of its month: 0 new, 0.5 full. */
export const moonPhase = (now) => ((((julian(now) - 2451550.1) / 29.530588853) % 1) + 1) % 1;
/** Where the moon really is: whether it's up, how high, and how far on its way from rising to setting (0 to 1). */
export function moonAt(place, now) {
  const d = julian(now) - 2451545;
  const anomaly = 134.963 + 13.064993 * d;
  const lon = 218.316 + 13.176396 * d + 6.289 * sin(anomaly);
  const lat = 5.128 * sin(93.272 + 13.22935 * d);
  const tilt = 23.4397;
  const right = Math.atan2(sin(lon) * cos(tilt) - Math.tan(lat * RAD) * sin(tilt), cos(lon)) / RAD;
  const dec = Math.asin(sin(lat) * cos(tilt) + cos(lat) * sin(tilt) * sin(lon)) / RAD;
  const turn = wrap(280.16 + 360.9856235 * d + place.lon - right);
  const height = Math.asin(sin(place.lat) * sin(dec) + cos(place.lat) * cos(dec) * cos(turn)) / RAD;
  const c = -Math.tan(place.lat * RAD) * Math.tan(dec * RAD);
  const half = Math.abs(c) >= 1 ? 180 : Math.acos(c) / RAD;
  return { up: height > 1, height, way: Math.min(1, Math.max(0, 0.5 + turn / (2 * half))) };
}
/** The lit part of a moon of radius `r`, as a path around 0 0 (from the north; turned over in the south). */
export function moonPath(phase, r) {
  const k = Math.cos(phase * 2 * Math.PI); // 1 new, -1 full
  const right = phase < 0.5;
  const side = right ? 1 : 0;
  const bulge = Math.abs(k) * r;
  return `M0 ${-r}A${r} ${r} 0 0 ${side} 0 ${r}A${bulge.toFixed(2)} ${r} 0 0 ${k > 0 === right ? 0 : 1} 0 ${-r}Z`;
}

/** "spring" | "summer" | "autumn" | "winter", by the month and the half of the world; the tropics stay summer. */
export function seasonOf(place, now) {
  if (Math.abs(place.lat) < 20) return "summer";
  const month = new Date(now).getUTCMonth() + (new Date(now).getUTCDate() >= 20 ? 1 : 0);
  const i = Math.floor(((month + 9) % 12) / 3); // 0 from late march
  return ["spring", "summer", "autumn", "winter"][(i + (place.lat < 0 ? 2 : 0)) % 4];
}
/**
 * What lies on the ground there: the season, except that a winter without snow is "bare". The weather knows (snow, or
 * freezing); without it, snow is for the north and the far south.
 */
export function groundOf(place, now, weather = null) {
  if (weather && (weather.sky === "snow" || weather.sky === "sleet")) return "winter";
  const season = seasonOf(place, now);
  if (season !== "winter") return season;
  return (weather ? weather.temp <= 1 : Math.abs(place.lat) >= 45) ? "winter" : "bare";
}

// ---------- colours ----------
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mixRgb = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = (c) => `rgb(${c.join(" ")})`;
const channels = (colour) => (colour.startsWith("#") ? rgb(colour) : colour.match(/[0-9]+/g).map(Number));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => ((t) => t * t * (3 - 2 * t))(clamp(v));

// The sun's height, the top of the sky, the middle, its foot. The morning is rose and clear, the evening gold and violet;
// and the night isn't one colour either: warm after the evening, deepest at midnight, blue before the morning.
const MIDNIGHT = ["#070c24", "#0e1535", "#19234e"];
const HIGH = [91, "#3b9be5", "#7cc4f2", "#c4e8f6"];
const MORNING = [
  [-18, "#0d1c46", "#182e63", "#2c4f86"],
  [-12, "#17224e", "#2f3973", "#5d5b98"],
  [-8, "#26386f", "#5a60a0", "#b986a9"],
  [-5, "#3b5793", "#9088ba", "#ee9da2"],
  [-2, "#5f86bf", "#ccabc4", "#ffb993"],
  [1, "#7bacdd", "#f0c9c4", "#ffd79a"],
  [5, "#81bdea", "#e2dfdb", "#ffeebf"],
  [11, "#7ac4ef", "#c6e7f0", "#fbf5d3"],
  [22, "#6cc0f2", "#b4e4f7", "#e6f7f0"],
  [48, "#57b4f0", "#a0dbf7", "#d8f4f3"],
  HIGH,
];
const EVENING = [
  [-18, "#161545", "#271f60", "#47376f"],
  [-12, "#162049", "#2a306b", "#584a8c"],
  [-8, "#212c63", "#4f4387", "#a55a91"],
  [-5, "#334081", "#8c5798", "#e96b7c"],
  [-2, "#4a5b9f", "#cc7390", "#ff7c5d"],
  [1, "#6280be", "#ef9984", "#ff8f55"],
  [5, "#6e9fd4", "#f4c698", "#ffb861"],
  [11, "#6cade1", "#dadccb", "#ffdf95"],
  [22, "#64ade4", "#b8d6e2", "#f8e8c0"],
  [48, "#4ca3e6", "#a2d0ea", "#e9edd6"],
  HIGH,
];
const colours = (table, h) => {
  const i = table.findIndex(([at]) => at > h);
  const [a, b] = [table[i - 1], table[i]];
  const t = (h - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((k) => mixRgb(rgb(a[k]), rgb(b[k]), t));
};
/** How much of the evening there is in the light: none in the morning, all of it after noon, half of it at midnight. */
const eveningOf = (turn) => {
  const s = turn / 180;
  if (Math.abs(s) > 0.88) return s > 0 ? 1 - smooth((s - 0.88) / 0.24) : smooth((-0.88 - s) / 0.24);
  return smooth((s + 0.13) / 0.26);
};

const LAND = {
  spring: ["#b9d8a4", "#94c285", "#76ab70"],
  summer: ["#a5cf95", "#7cb678", "#5c9a66"],
  autumn: ["#ecc887", "#dba562", "#b87f47"],
  winter: ["#e6eef4", "#f5f9fb", "#d6e3ec"],
  bare: ["#cfcfa9", "#b4ba88", "#969f6d"],
};
const NIGHT = "#161e44";
/** A drawn colour as it looks at that light (0 night, 1 day): the night takes some of it, never all. */
export function tone(hex, light, most = 0.5) {
  const k = Math.round((1 - light) * most * 100) / 100;
  return k <= 0 ? hex : css(mixRgb(rgb(hex), rgb(NIGHT), k));
}
/** The three grounds of a season at that light: far, middle, near. */
export const landAt = (season, light) => LAND[season].map((c, k) => css(mixRgb(mixRgb(rgb(NIGHT), rgb(c), (season === "winter" ? 0.38 : 0.31) - k * 0.02), rgb(c), light)));
/** A colour with some of the hour in it: `cast`: [hex, how much]. */
export const under = (colour, cast) => (cast?.[1] ? css(mixRgb(channels(colour), rgb(cast[0]), cast[1])) : colour);

/** The ink that reads better on a colour. */
export const inkOn = (colour) => ((c) => ((c + 0.05) / 0.056 > 1.03 / (c + 0.05) ? "#2d0e1b" : "#fffaf6"))(bright(channels(colour)));
/** Two css colours, `t` of the way from the first to the second. */
export const between = (a, b, t) => css(mixRgb(channels(a), channels(b), t));

/** How much cloud each kind of weather brings (0 to 1): how grey the sky is, and how many of the stars are hidden. */
export const COVER = Object.freeze({ clear: 0, partly: 0.25, cloud: 0.8, fog: 0.75, drizzle: 0.8, rain: 0.9, storm: 1, snow: 0.8, sleet: 0.9 });
const luma = ([r, g, b]) => (r * 299 + g * 587 + b * 114) / 1000;
/** The same light behind cloud: softer and greyer, never darker than the hour is by itself. */
const grey = (c, cover) => {
  const l = luma(c) * 0.97;
  return mixRgb(c, [l * 0.94, l, Math.min(255, l * 1.08 + 6)], cover * (l > 60 ? 0.72 : 0.42));
};
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
/** What the hour lays over the land: rose at dawn, gold before sunset, blue after it, each going over into the next. */
function castOf(h, evening, cover) {
  const near = (at, wide) => Math.max(0, 1 - Math.abs(h - at) / wide);
  const parts = [["#f39aa0", near(0, 7) * 0.2 * (1 - evening)], ["#ff8a45", near(3, 9) * 0.27 * evening], ["#4b4aa0", near(-7, 5) * 0.2]];
  const all = parts.reduce((sum, [, much]) => sum + much, 0);
  if (all < 0.005) return ["#4b4aa0", 0];
  const mixed = [0, 1, 2].map((k) => parts.reduce((sum, [c, much]) => sum + rgb(c)[k] * much, 0) / all);
  return [hex(mixed), Math.round(Math.max(...parts.map(([, much]) => much)) * (1 - cover * 0.6) * 50) / 50];
}
const bright = (c) => c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);

/** The light at a place, as numbers: the three colours of its sky before any cloud, how much day there is, and the hour in it. */
function lightAt(place, now) {
  const sun = sunAt(place, now);
  const h = clamp(sun.height, -18, 90);
  const evening = eveningOf(sun.turn);
  const [m, e] = [colours(MORNING, h), colours(EVENING, h)];
  const deep = smooth((-sun.height - 18) / 34);
  return { sun, h, evening, light: clamp((h + 10) / 18), rows: m.map((c, k) => mixRgb(mixRgb(c, e[k], evening), rgb(MIDNIGHT[k]), deep)) };
}
/**
 * Everything the drawing needs of one side: colours by the sun's height, the time of day and the clouds, and the season.
 * `weather`: { sky, temp } or null.
 */
export function skyOf(place, now, weather = null) {
  const { sun, h, evening, light, rows } = lightAt(place, now);
  const cover = COVER[weather?.sky] ?? 0;
  const [top, middle, foot] = rows.map((c) => grey(c, cover));
  const season = seasonOf(place, now);
  // Where the words stand: a little under the top. The ink that reads better on it.
  const behind = bright(mixRgb(top, middle, 0.3));
  return {
    sun, season, light, cover, evening, height: h, top: css(top), middle: css(middle), foot: css(foot), cast: castOf(h, evening, cover),
    ink: (behind + 0.05) / 0.056 > 1.03 / (behind + 0.05) ? "dark" : "light",
    stars: clamp((-h - 4) / 9), south: place.lat < 0,
  };
}

// ---------- one picture of two skies (round 5) ----------

const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const softer = (v) => ((t) => t * t * t * (t * (t * 6 - 15) + 10))(clamp(v));
/** Row `y` (0 the top, 1 where the land begins) of three colours, without a corner where they meet. */
export function rowOf([top, middle, foot], y) {
  const at = 0.605;
  const low = y < at;
  const [a, b, wide, t] = low ? [top, middle, at, y / at] : [middle, foot, 1 - at, (y - at) / (1 - at)];
  const c = a.map((v, k) => {
    const through = foot[k] - top[k];
    const [m, n] = low ? [(b[k] - v) / at, through] : [through, (b[k] - v) / (1 - at)];
    const [t2, t3] = [t * t, t * t * t];
    return clamp((2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * m * wide + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * n * wide, 0, 255);
  });
  // Between a blue and an orange there would be a grey: a real evening goes over rose.
  const lost = (strong(a) * (1 - t) + strong(b) * t - strong(c)) / 255;
  return lost > 0.03 ? mixRgb(c, ROSE, Math.min(0.34, (lost - 0.03) * 1.5) * clamp((luma(c) - 40) / 80) * clamp((strong(foot) - 70) / 60)) : c;
}
const strong = (c) => Math.max(...c) - Math.min(...c);
const ROSE = [244, 142, 178];
const INKS = { dark: bright([45, 14, 27]), light: bright([255, 250, 246]) };
const against = (c, ink) => ((a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05))(bright(c), INKS[ink]);
/** The words' ink on a sky, and how much deeper (or lighter) the sky is right behind them, so they always read. */
function wordsOn(...skies) {
  const behind = skies.flatMap((rows) => [0.06, 0.18, 0.34].map((y) => rowOf(rows, y)));
  const least = (ink, k) => Math.min(...behind.map((c) => against(veiled(c, ink, k), ink)));
  const ink = least("light", 0) * 1.5 >= least("dark", 0) ? "light" : "dark";
  let k = 0;
  while (k < 0.6 && least(ink, k) < 5) k += 0.02;
  return { ink, k };
}
/** The sky's own colour, deeper or lighter. */
export const veiled = (c, ink, k) => (k ? mixRgb(c, ink === "light" ? c.map((v, i) => v * [0.34, 0.36, 0.5][i]) : c.map((v) => 255 - (255 - v) * 0.3), k) : c);

/**
 * The skies of two places as one, from the first at the left edge to the second at the right: what lies between them is
 * the sky of the places between them on the Earth, so between a day and a night there's a real dusk (or dawn). The colours
 * change evenly from column to column, so there's no edge to see. `covers`: how cloudy it is over each.
 * Gives `n` columns: { x: 0 to 1, w: how much of the second it is, rows, light, cast, h }, and each side's ink.
 */
export function skiesAcross([a, b], now, covers = [0, 0], n = 25) {
  const apart = wrap(b.lon - a.lon);
  const alike = Math.abs(apart) < 0.6 && Math.abs(a.lat - b.lat) < 0.6;
  const STEPS = alike ? 1 : 120;
  const way = Array.from({ length: STEPS + 1 }, (_, i) => lightAt({ lat: a.lat + ((b.lat - a.lat) * i) / STEPS, lon: a.lon + (apart * i) / STEPS }, now));
  // How far each is from the first in colour.
  const gone = [0];
  for (let i = 1; i <= STEPS; i += 1) gone.push(gone[i - 1] + 0.02 + way[i].rows.reduce((sum, c, k) => sum + far(c, way[i - 1].rows[k]), 0));
  // A whole day (or the middle of a night) between two dusks would stand there as a bright (or black) post: it's only hinted at.
  const [first, last] = [way[0], way[STEPS]];
  const heights = way.map((one) => one.h);
  const over = Math.max(Math.max(...heights) - Math.max(first.h, last.h), Math.min(first.h, last.h) - Math.min(...heights));
  const hint = clamp(over / 15) * 0.68;
  const columns = Array.from({ length: n }, (_, i) => {
    const x = i / (n - 1);
    const w = softer((x - 0.17) / 0.66);
    const want = w * gone[STEPS];
    let j = 1;
    while (j < STEPS && gone[j] < want) j += 1;
    const t = clamp((want - gone[j - 1]) / (gone[j] - gone[j - 1]));
    const [p, q] = [way[j - 1], way[j]];
    const mix = (key) => (p[key] + (q[key] - p[key]) * t) * (1 - hint) + (first[key] + (last[key] - first[key]) * w) * hint;
    const cover = covers[0] + (covers[1] - covers[0]) * w;
    const h = mix("h");
    return { x, w, h, light: mix("light"), cover, rows: p.rows.map((c, k) => grey(mixRgb(mixRgb(c, q.rows[k], t), mixRgb(first.rows[k], last.rows[k], w), hint), cover)), cast: castOf(h, mix("evening"), cover) };
  });
  // (From the edge to where the longest line ends.)
  const words = [[0, 0.36], [1, 0.64]].map((ends) => wordsOn(...ends.map((x) => columnAt({ columns }, x).rows)));
  return { columns, words, alike: alike && covers[0] === covers[1] };
}
/** The column at `x` (0 to 1) of skiesAcross. */
export function columnAt({ columns }, x) {
  const at = clamp(x) * (columns.length - 1);
  const [i, t] = [Math.floor(at), at % 1];
  const [p, q] = [columns[i], columns[Math.min(i + 1, columns.length - 1)]];
  if (!t) return p;
  const mix = (key) => p[key] + (q[key] - p[key]) * t;
  return { x, w: mix("w"), h: mix("h"), light: mix("light"), cover: mix("cover"), rows: p.rows.map((c, k) => mixRgb(c, q.rows[k], t)), cast: (t < 0.5 ? p : q).cast };
}
export const cssOf = css;
/** Where the sun is on its way over a side (0 rising, 1 setting), and the night on its. */
export function wayOf(sun, now) {
  if (!sun.rise || !sun.set) return clamp(0.5 + sun.turn / 360);
  if (now >= sun.rise && now <= sun.set) return (now - sun.rise) / (sun.set - sun.rise);
  const [from, to] = now > sun.set ? [sun.set, sun.rise + DAY] : [sun.set - DAY, sun.rise];
  return clamp((now - from) / (to - from));
}

// ---------- the whole road (round 6) ----------

/** A colour one can write on: as it is, or a little deeper (or lighter) until the ink that suits it reads well. */
export function legible(colour, least = 4.7) {
  let c = channels(colour);
  for (let i = 0; i < 14; i += 1) {
    if (Math.max(against(c, "dark"), against(c, "light")) >= least) break;
    c = mixRgb(c, against(c, "dark") > against(c, "light") ? [255, 255, 255] : [16, 12, 48], 0.07);
  }
  return css(c);
}
/** A drawn colour in the light of the moon: each keeps its own hue, only deeper and bluer. (`tone` lays one grey-blue over all.) */
export function moonlit(hex, light) {
  const c = rgb(hex);
  if (light >= 1) return hex;
  return css(mixRgb(c.map((v, i) => v * MOON[i] + LIFT[i]), c, light));
}
/**
 * A colour in the low light of dawn, of the golden hour, of dusk: `cast` as above, but it shines through the colour and
 * doesn't lie over it like dust, so green grass turns golden and never khaki.
 */
export function gilded(colour, cast) {
  if (!cast?.[1]) return colour;
  const light = rgb(cast[0]);
  const l = luma(light);
  return css(channels(colour).map((v, i) => Math.round(Math.min(255, v * (1 + (light[i] / l - 1) * cast[1] * 1.15)))));
}
const MOON = [0.65, 0.61, 0.75];
const LIFT = [6, 4, 20];
