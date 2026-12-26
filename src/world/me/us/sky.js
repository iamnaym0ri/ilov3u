// The real sky over a place at a moment (round 2): where the sun stands, when it rises and sets, the
// moon's true phase, the season, and the colours that go with them. Pure; no network, no map.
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

/** The sun around `now` at a place: its height and today's rise and set (null where it doesn't, near the poles). */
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
  return { height, noon: 90 - Math.abs(place.lat - tilt), rising: ((angle + 540) % 360) - 180 < 0, rise: at(-0.833, -1), set: at(-0.833, 1), up: height > -0.833 };
}

/** The moon's age as a share of its month: 0 new, 0.5 full. */
export const moonPhase = (now) => ((((julian(now) - 2451550.1) / 29.530588853) % 1) + 1) % 1;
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

// ---------- colours ----------
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mixRgb = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = (c) => `rgb(${c.join(" ")})`;
// The sun's height, the top of the sky, the middle, its foot.
const SKIES = [
  [-18, "#121a3c", "#1f2a5a", "#36407a"],
  [-12, "#18224c", "#2b3570", "#55508c"],
  [-6, "#293a78", "#575a98", "#b57f9b"],
  [-2, "#4a5f9f", "#a186ab", "#f2a07f"],
  [2, "#6f93c9", "#d9b0ae", "#fcc27e"],
  [8, "#86b8e2", "#c9dbdf", "#fde0ab"],
  [20, "#84c1ea", "#b9dcef", "#eef0dc"],
  [45, "#72b8ec", "#a5d6f2", "#dcf0f2"],
  [90, "#5fadea", "#97d0f3", "#d3edf5"],
];
const LAND = {
  spring: ["#b9d8a4", "#94c285", "#76ab70"],
  summer: ["#a5cf95", "#7cb678", "#5c9a66"],
  autumn: ["#ecc887", "#dba562", "#b87f47"],
  winter: ["#e6eef4", "#f5f9fb", "#d6e3ec"],
};
const NIGHT = "#161e44";
/** A drawn colour as it looks at that light (0 night, 1 day): the night takes some of it, never all. */
export function tone(hex, light, most = 0.5) {
  const k = Math.round((1 - light) * most * 100) / 100;
  return k <= 0 ? hex : css(mixRgb(rgb(hex), rgb(NIGHT), k));
}
/** The three grounds of a season at that light: far, middle, near. */
export const landAt = (season, light) => LAND[season].map((c, k) => css(mixRgb(mixRgb(rgb(NIGHT), rgb(c), (season === "winter" ? 0.36 : 0.26) - k * 0.03), rgb(c), light)));

/** Everything the drawing needs of one side: colours by the sun's height and the season. */
export function skyOf(place, now) {
  const sun = sunAt(place, now);
  const h = Math.max(-18, Math.min(89.9, sun.height));
  const i = SKIES.findIndex(([at]) => at > h);
  const [a, b] = [SKIES[i - 1], SKIES[i]];
  const t = (h - a[0]) / (b[0] - a[0]);
  const [top, middle, foot] = [1, 2, 3].map((k) => mixRgb(rgb(a[k]), rgb(b[k]), t));
  const light = Math.max(0, Math.min(1, (h + 10) / 18));
  const season = seasonOf(place, now);
  const bright = (top[0] * 299 + top[1] * 587 + top[2] * 114) / 1000;
  return { sun, season, light, top: css(top), middle: css(middle), foot: css(foot), ink: bright > 128 ? "dark" : "light", stars: Math.max(0, Math.min(1, (-h - 5) / 9)), south: place.lat < 0 };
}
/** Where the sun is on its way over a side (0 rising, 1 setting), and the moon on its. */
export function wayOf(sun, now) {
  if (!sun.rise || !sun.set) return 0.5;
  if (now >= sun.rise && now <= sun.set) return (now - sun.rise) / (sun.set - sun.rise);
  const [from, to] = now > sun.set ? [sun.set, sun.rise + DAY] : [sun.set - DAY, sun.rise];
  return Math.min(1, Math.max(0, (now - from) / (to - from)));
}
