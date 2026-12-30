// The light and the colours of the whole road (round 6). Every season has a ground of its own by day and another by night,
// never the same colour under a grey veil: a summer night is deep green, an autumn night plum, snow at night shines blue. A
// special day lays its own feeling over its hill, and half of it over the hills next to it, so they melt into each other.
// Pure: no React.
import { between, gilded, groundOf, legible, moonlit, tone, under } from "./sky.js";

const DAY = 86_400_000;
const CHANGE = 26; // so many days before and after a new season the ground is some of both
const SNOW = 36; // on their road a winter is a white one from this far north (or south) on, whatever the weather is today
const groundThere = (place, moment) => {
  const season = groundOf(place, moment);
  return season === "bare" && Math.abs(place.lat) >= SNOW ? "winter" : season;
};
/** What lies on the ground at `moment`, there: { season, other, some }: `some` (0 to a half) of the season next to it. */
export function groundOn(place, moment) {
  const season = groundThere(place, moment);
  for (const way of [-1, 1]) {
    const other = groundThere(place, moment + way * CHANGE * DAY);
    if (other === season) continue;
    let [a, b] = [0, CHANGE]; // still this season; already the other
    while (b - a > 1) {
      const mid = (a + b) >> 1;
      if (groundThere(place, moment + way * mid * DAY) === season) a = mid;
      else b = mid;
    }
    return { season, other, some: 0.5 * (1 - a / CHANGE) };
  }
  return { season, other: season, some: 0 };
}

// Each: the lit edge of the hill, its middle, its foot; by day, in the low sun, at night.
const GROUND = {
  spring: [["#f1f8c4", "#d3e9a0", "#b4d987"], ["#ffe2b8", "#b9cd8e", "#93b487"], ["#8fc2a0", "#366a5f", "#2a5a59"]],
  summer: [["#c3e88f", "#86cb70", "#5fb267"], ["#fbdf94", "#74b276", "#4f936d"], ["#4a9f8e", "#124d5b", "#0f3b52"]],
  autumn: [["#ffe3a0", "#f6bd64", "#e59a4a"], ["#ffd093", "#e08f58", "#bd6a52"], ["#c9705a", "#642f45", "#4b2446"]],
  winter: [["#ffffff", "#eaf3fc", "#cadef2"], ["#ffe6e0", "#d0cdea", "#adb0da"], ["#cbd9fd", "#5267ab", "#40529a"]],
  bare: [["#f1f1d4", "#d3dab6", "#b3c09c"], ["#ffdccb", "#c0a9c6", "#9a87ab"], ["#8f9ac6", "#46507f", "#36406d"]],
};
// What a special day lays over that: its colours by day and at night, and how much of them.
const FEELING = {
  valentine: [["#fff0ee", "#ffcdd0", "#f6a4b0"], ["#f9a5bf", "#83305c", "#602653"], 0.84],
  sweetheart: [["#ffeee4", "#ffc6b0", "#f6a593"], ["#ff9f86", "#86354f", "#5d2850"], 0.92],
  birthday: [["#fffbe0", "#ffe793", "#fbcb73"], ["#ffc68f", "#633a77", "#482d6a"], 0.88],
  newyear: [["#ffffff", "#dbe5fb", "#b5c6ee"], ["#b4c6fa", "#25336f", "#191f55"], 0.76],
  halloween: [["#ffd894", "#f0a04a", "#d57738"], ["#f0934a", "#4d2465", "#371a52"], 0.86],
  christmas: [["#ffffff", "#dcefe3", "#b6d8c6"], ["#bfeeda", "#1c5650", "#154049"], 0.78],
  hundred: [["#fbf3ff", "#dfd0f7", "#c0acea"], ["#ffbe78", "#52346f", "#3b255f"], 0.9],
  half: [["#f6fbc2", "#c9ec8b", "#9ad678"], ["#a4e0a8", "#1d6153", "#17494f"], 0.55],
  thaw: [["#ffffff", "#d3f1e8", "#a9d9d0"], ["#a4d8e0", "#1f5a6d", "#1b4663"], 0.6], // (half a year in the snow)
  year: [["#fff5f2", "#ffd3da", "#f6b4c5"], ["#ffb3cf", "#6d316f", "#4f285f"], 0.9],
  own: [["#fff6d6", "#f8e6b2", "#ecce8e"], ["#c9b8a6", "#454a7c", "#343a66"], 0.34],
};
const NEIGHBOUR = 0.26; // so much of a special day's feeling lies on the hill next to it

// Two colours mixed as light is mixed turn grey half way (green and rose, green and plum). These two go around the wheel
// from one to the other instead, and stay as strong as they were: the shorter way by day, at night never by way of yellow,
// which is olive in the dark, but of blue.
const partsOf = (c) => (c[0] === "#" ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c.match(/[\d.]+/g).slice(0, 3).map(Number));
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
function wheel(colour) {
  const [R, G, B] = partsOf(colour).map((v) => lin(v / 255));
  const [l, m, s] = [0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B, 0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B, 0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B].map(Math.cbrt);
  const [a, b] = [1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(a, b), Math.atan2(b, a)];
}
function unlab(L, a, b) {
  const [l, m, s] = [L + 0.3963377774 * a + 0.2158037573 * b, L - 0.1055613458 * a - 0.0638541728 * b, L - 0.0894841775 * a - 1.291485548 * b].map((v) => v ** 3);
  return `#${[4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => Math.round(Math.min(1, Math.max(0, gam(Math.max(0, v)))) * 255).toString(16).padStart(2, "0")).join("")}`;
}
const YELLOW = 1.75;
const past = (h) => (h - YELLOW + 4 * Math.PI) % (2 * Math.PI);
function around(a, b, t, night = false) {
  const [x, y] = [wheel(a), wheel(b)];
  let turn = y[2] - x[2];
  if (night) turn = past(y[2]) - past(x[2]);
  else if (turn > Math.PI) turn -= 2 * Math.PI;
  else if (turn < -Math.PI) turn += 2 * Math.PI;
  const [L, C] = [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t];
  const H = x[2] + (turn * t * y[1]) / (t * y[1] + (1 - t) * x[1] || 1); // (the stronger of the two pulls harder)
  // (Snow and cream have hardly any colour of their own: they're simply mixed.)
  const own = Math.min(1, Math.max(0, (Math.min(x[1], y[1]) - 0.03) / 0.04));
  const plain = (f) => (1 - t) * x[1] * f(x[2]) + t * y[1] * f(y[2]);
  const at = (f) => own * C * f(H) + (1 - own) * plain(f);
  return unlab(L, at(Math.cos), at(Math.sin));
}
const melted = (a, b, t, night) => a.map((c, i) => around(c, b[i], t, night));
const LOW = 0.56; // the light of a low sun (sky.js: 0 night, 1 day)
/** Three colours in the light of now, from two or three times of the day. */
function inLight(times, light) {
  const [day, low, night] = times.length === 3 ? times : [times[0], times[1].map((c, i) => around(c, times[0][i], 0.55)), times[1]];
  if (light >= 1) return day;
  return light > LOW ? melted(low, day, (light - LOW) / (1 - LOW)) : melted(night, low, light / LOW);
}
/**
 * The three colours of one place's ground in the light of now: { crest, body, foot }. `on`: groundOn(); `mood`, and `around`:
 * the moods of the places above and below. One can always write on `body`.
 */
export function landOf({ on, mood, around: sides = [], nth = 0 }, light, over = null) {
  let c = inLight(GROUND[on.season], light);
  if (on.some > 0.02) c = melted(c, inLight(GROUND[on.other], light), on.some, light < 0.25);
  for (const near of sides) if (FEELING[near] && near !== mood) c = melted(c, inLight(FEELING[near].slice(0, 2), light), FEELING[near][2] * NEIGHBOUR, light < 0.25);
  const own = FEELING[mood === "half" && on.season === "winter" ? "thaw" : mood];
  if (own) c = melted(c, inLight(own.slice(0, 2), light), own[2], light < 0.25);
  if (over) c = c.map((one) => gilded(one, [over[0], over[1] * 0.5]));
  // (Every second hill a breath lighter, so two of the same day are still two.)
  const body = legible(nth % 2 ? between(c[1], c[0], 0.12) : c[1]);
  return { crest: c[0], body, foot: legible(c[2]) };
}

/** Everything on the road is drawn with these: like `pens` (road.jsx), with the moon for a night light. */
function roadPens(light, cast = "") {
  const [hue, much] = cast.split(" ");
  const over = Number(much) ? [hue, Number(much)] : null;
  const kept = new Map();
  const t = (hex) => kept.get(hex) ?? (kept.set(hex, gilded(moonlit(hex, light), over)), kept.get(hex));
  const ink = between("#1c1138", "#46152a", light);
  const pen = (strokeWidth) => ({ stroke: ink, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round" });
  // (`foot`: the ground is seen from above here, so what stands on it has its shade there.)
  return { t, ink, over, light, foot: true, lit: 1 - light, lamp: light < 0.6, on: () => light < 0.6, line: pen(1.6), thin: pen(1.2) };
}

// The road itself and its edge, by day and by night: sand, trodden leaves, snow.
const ROAD = {
  spring: [["#fbeccd", "#d9c08c"], ["#a99bb8", "#4e5078"]],
  summer: [["#fae5bf", "#cfae74"], ["#a097b6", "#354269"]],
  autumn: [["#fdebcb", "#c98f55"], ["#b697ae", "#50294c"]],
  winter: [["#ffffff", "#a8c5e4"], ["#c3cff8", "#6d82cc"]],
  bare: [["#f6ead0", "#c2aa80"], ["#a59bbb", "#4d4a78"]],
};
/** { road, edge } of a season in the light of now. */
function roadTones(season, light, over = null) {
  const [road, edge] = inLight(ROAD[season], light).map((c) => (over ? gilded(c, over) : c));
  return { road, edge };
}
/**
 * Their two lines (round 8): one red, one white; where they've met they're one, and pink. Each with its rim, and how much
 * they shine by themselves in the dark.
 */
const LINES = {
  day: { red: "#e02f4e", redRim: "#8f1c36", white: "#ffffff", whiteRim: "#c78a9d", pink: "#ff86ab", pinkRim: "#c2436f", glow: 0 },
  night: { red: "#ff5f78", redRim: "#8d2047", white: "#ffffff", whiteRim: "#8f7bb8", pink: "#ff9fbf", pinkRim: "#a34676", glow: 0.26 },
};

/** Everything the drawing of the road needs of the light of now, made anew only when it's another light. `ground`: today's season. */
export function lookOn(light, cast = "", ground = "summer") {
  const p = roadPens(light, cast);
  const [lands, tones] = [new WeakMap(), new Map()];
  const night = light < 0.4;
  return {
    id: `r${Math.round(light * 12)}${cast.replace(/\W/g, "")}${ground.slice(0, 2)}`,
    p,
    light,
    night,
    lines: LINES[light > 0.4 ? "day" : "night"],
    // (The road they walk on today, as places.jsx draws it: the road down to day one leaves it.)
    walk: ((c) => ({ road: c(ground === "winter" ? "#f4f8fc" : "#f2dcb8"), edge: c(ground === "winter" ? "#cfdeea" : "#dcbd8f") }))((c) => under(tone(c, light), p.over)),
    shade: between("#0b0830", "#46152a", light),
    cloud: night ? "#c9cdee" : light < 0.8 ? "#fff1ee" : "#ffffff",
    cloudShade: night ? "#a9aedb" : light < 0.8 ? "#f3d3d4" : "#dcebf6",
    land: (row) => lands.get(row) ?? (lands.set(row, landOf(row, light, p.over)), lands.get(row)),
    tones: (season) => tones.get(season) ?? (tones.set(season, roadTones(season, light, p.over)), tones.get(season)),
  };
}
