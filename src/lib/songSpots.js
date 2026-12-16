// What a song's preview sounds like, worked out on this phone (shrine v3): how loud it is from moment to
// moment, and up to three "good spots" to start from. Plain functions over an AudioBuffer (anything with
// `numberOfChannels`, `sampleRate`, `length`, `getChannelData`), so the tests can feed them numbers.
//
// What a "good spot" is, said plainly: a place where this preview changes or is at its fullest. Apple tells
// an app nothing about a song's chorus or about what people like to play, so nothing here says "popular".

/** Loudness values a second: fine enough for the bars and for the shrine's pulse. */
export const RATE = 20;

const toDb = (power) => 10 * Math.log10(power + 1e-7);
const mean = (list, from, to) => {
  const a = Math.max(0, Math.round(from));
  const b = Math.min(list.length, Math.round(to));
  if (b <= a) return 0;
  let sum = 0;
  for (let i = a; i < b; i += 1) sum += list[i];
  return sum / (b - a);
};

/**
 * The loudness table: `{ seconds, level, power, low }`, each list `RATE` values a second. `level` runs from 0
 * to 1 (1: as loud as this song gets, its rare peaks aside), `power` is the sound's plain strength and `low`
 * that of its bass, for finding the spots.
 */
export function loudnessOf(buffer) {
  const channels = Array.from({ length: Math.min(2, buffer.numberOfChannels) }, (_, i) => buffer.getChannelData(i));
  const step = Math.max(1, Math.floor(buffer.sampleRate / RATE));
  const count = Math.max(1, Math.floor(buffer.length / step));
  const power = new Float32Array(count);
  const low = new Float32Array(count);
  const keep = 1 - Math.exp((-2 * Math.PI * 160) / buffer.sampleRate); // a soft low-pass at 160 Hz: the bass
  const [left, right = left] = channels;
  let bass = 0;
  for (let i = 0; i < count; i += 1) {
    let all = 0;
    let deep = 0;
    for (let j = i * step, end = j + step; j < end; j += 1) {
      const v = (left[j] + right[j]) / 2;
      bass += keep * (v - bass);
      all += v * v;
      deep += bass * bass;
    }
    power[i] = all / step;
    low[i] = deep / step;
  }
  const sorted = Float32Array.from(power).sort();
  const top = Math.sqrt(sorted[Math.floor(count * 0.98)] || 1e-6);
  const level = power.map((p) => Math.min(1, Math.sqrt(p) / top));
  return { seconds: count / RATE, level, power, low };
}

/** `count` bar heights, 0 to 1, from the loudness table (the louder half stands out, the quiet stays visible). */
export function barsOf({ level }, count) {
  const per = level.length / count;
  return Array.from({ length: count }, (_, i) => {
    const from = Math.floor(i * per);
    let most = 0;
    for (let j = from; j < Math.max(from + 1, Math.floor((i + 1) * per)); j += 1) most = Math.max(most, level[j] ?? 0);
    return Math.max(0.09, Math.min(1, most ** 1.35));
  });
}

/** The loudness at `seconds`, between two values of the table. */
export function levelAt({ level }, seconds) {
  const at = Math.max(0, seconds * RATE);
  const i = Math.min(level.length - 1, Math.floor(at));
  const next = Math.min(level.length - 1, i + 1);
  return level[i] + (level[next] - level[i]) * (at - i);
}

const WORDS = { lifts: "where it lifts", again: "where it lifts again", beat: "where the beat comes in", fullest: "the fullest part" };

/**
 * Up to three spots, in the song's order: `{ key, label, at }`, `at` in whole seconds. A song that stays the
 * same all through has none, and the chooser then simply starts at the beginning.
 *   lifts    the biggest step up in loudness (the four seconds after it against the four before)
 *   again    the next biggest, at least four seconds away (often the same moment coming back)
 *   beat     the same for the bass alone: where the drums or the bass come in
 *   fullest  where the strongest six seconds begin
 */
export function goodSpots({ seconds, power, low }) {
  if (seconds < 12) return [];
  const step = (list, t) => toDb(mean(list, t * RATE, (t + 4) * RATE)) - toDb(mean(list, (t - 4) * RATE, t * RATE));
  /** The steps up of at least `least` dB, the biggest first, no two within four seconds. */
  const steps = (list, least, most) => {
    const all = [];
    for (let t = 2; t <= seconds - 4; t += 1 / RATE) all.push({ at: t, by: step(list, t) });
    const picked = [];
    for (const one of all.filter((x) => x.by >= least).sort((a, b) => b.by - a.by)) {
      if (picked.length === most) break;
      if (picked.every((x) => Math.abs(x.at - one.at) >= 4)) picked.push(one);
    }
    return picked;
  };
  const found = [];
  const add = (key, at) => {
    const place = Math.max(0, Math.floor(at - 0.35)); // just before it, so the change itself is heard
    if (found.length < 3 && found.every((spot) => Math.abs(spot.at - place) >= 3)) found.push({ key, at: place });
  };
  for (const lift of steps(power, 2.2, 2)) add("lifts", lift.at);
  // (A bass that was never there can jump a lot and still be a whisper: it has to count in the song.)
  const loudest = toDb(power.reduce((a, b) => Math.max(a, b), 0));
  const [beat] = steps(low, 5, 1);
  if (beat && toDb(mean(low, beat.at * RATE, (beat.at + 4) * RATE)) > loudest - 26) add("beat", beat.at);
  let full = { at: 0, db: -Infinity };
  for (let t = 0; t <= seconds - 6; t += 0.25) {
    const db = toDb(mean(power, t * RATE, (t + 6) * RATE));
    if (db > full.db + 0.05) full = { at: t, db };
  }
  if (full.db - toDb(mean(power, 0, power.length)) >= 0.8) add("fullest", full.at);
  const lifts = found.filter((spot) => spot.key === "lifts").sort((a, b) => a.at - b.at);
  if (lifts[1]) lifts[1].key = "again";
  return found.sort((a, b) => a.at - b.at).map(({ key, at }) => ({ key, label: WORDS[key], at }));
}

/** Where a fresh song starts: the first of its spots a part of `length` seconds fits after; else the beginning. */
export function bestStart(spots, { length = 15, seconds = 30 } = {}) {
  const last = Math.max(0, Math.floor(seconds) - length);
  if (!spots.length) return 0;
  const rank = { lifts: 0, again: 1, beat: 2, fullest: 3 };
  const fits = spots.filter((spot) => spot.at <= last).sort((a, b) => rank[a.key] - rank[b.key]);
  return fits[0]?.at ?? last;
}
