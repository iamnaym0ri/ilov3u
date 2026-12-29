// The shrine's song (request 445 B1): its chosen part, on a loop, faded in and out, when the shrine opens.
//
// What really plays, said plainly:
// - Apple Music songs: the 30-second preview Apple gives every app, fetched and decoded here (Apple's
//   preview files allow it), so the clip chooser draws the real waveform, the loop is exact, and the
//   fades are real (a gain node). Everyone hears this, subscriber or not.
// - A subscriber who picks a part past the preview: that part plays from the whole song through
//   MusicKit (lib/music.js playFull with a start), without fades (MusicKit has no volume of its own).
// - Spotify and YouTube: nothing plays inside the app; the card keeps "listen", which opens their app.
//
// The page's audio session (navigator.audioSession, where WebKit offers it) is "ambient" for a song that
// starts by itself: it follows the silent switch and never stops what else is playing, and it doesn't
// start at all while something else plays (MusicPlugin otherAudio). A tap on play makes it "playback"
// (request 522): heard with the switch on silent too, until a pause or the shrine closes. The mute is remembered on this phone.
//
// shrine v3: `readSong` gives the chooser a preview with its loudness and good spots (lib/songSpots.js), and
// `songLevel` says how loud the song is right now, so the shrine can move with it. Both are worked out once
// a song, in memory only: nothing of a song is kept on the phone's disk.
import { RATE, goodSpots, levelAt, loudnessOf } from "./songSpots.js";

/** `false`: a song is only played, never measured. Even bars, no good spots, and `songLevel` can't say. */
export const MEASURES_SOUND = true;

const MUTE_KEY = "ilov3u:shrine-muted";
const listeners = new Set();
const storage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

/** The person's choice on this phone: the shrine's song muted (it stays so until they unmute). */
export const isMuted = () => storage()?.getItem(MUTE_KEY) === "1";
export function setMuted(on) {
  try {
    if (on) storage()?.setItem(MUTE_KEY, "1");
    else storage()?.removeItem(MUTE_KEY);
  } catch {
    // Refused: this run only.
  }
  listeners.forEach((listener) => listener(Boolean(on)));
}
export function onMuted(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The lengths a clip can have; past the preview's 30 s only the whole song (a subscriber) can play. */
export const CLIP_LENGTHS = Object.freeze([5, 10, 15, 20, 30, 45, 60]);
export const PREVIEW_SECONDS = 30;
const FADE = 0.9;

/** A clip as it's kept on the song item: whole seconds, inside what can play. */
export function cleanClip(clip, { duration = PREVIEW_SECONDS } = {}) {
  if (!clip || typeof clip !== "object") return null;
  const length = CLIP_LENGTHS.includes(Number(clip.length)) ? Number(clip.length) : 15;
  const most = Math.max(0, Math.floor(duration) - length);
  const start = Math.min(most, Math.max(0, Math.round(Number(clip.start) || 0)));
  const whole = clip.whole === true;
  return { start, length: Math.min(length, Math.max(1, Math.floor(duration))), ...(whole ? { whole: true } : {}) };
}

const aloud = new Set();
let listening = 0; // microphones open now
let sounded = false; // something of ours has asked for the sound
function sayType() {
  try {
    const session = globalThis.navigator?.audioSession;
    const type = listening ? "play-and-record" : aloud.size ? "playback" : sounded ? "ambient" : "auto";
    if (session && session.type !== type) session.type = type;
  } catch {
    // Older WebKit: the app's own session, which follows the silent switch.
  }
}
/** `who` was asked to play by a tap (`on`), or no longer is: aloud while anyone is, else as the silent switch says. */
export function playAloud(who, on) {
  if (on) aloud.add(who);
  else aloud.delete(who);
  sounded = true;
  sayType();
}

/**
 * The microphone, for as long as somebody records. WebKit refuses it (InvalidStateError) while the page's session is one that
 * only plays, and since the shrine has sounded once ours always is: so it's one that records first, and what it was again
 * when `release()` is called. Rejects as getUserMedia does ("NotAllowedError": the iPhone said no).
 */
export async function openMicrophone(ask = () => globalThis.navigator.mediaDevices.getUserMedia({ audio: true })) {
  let held = true;
  listening += 1;
  sayType();
  const release = () => {
    if (!held) return;
    held = false;
    listening -= 1;
    sayType();
  };
  try {
    await restSound();
    let stream;
    try {
      stream = await ask();
    } catch (error) {
      if (error?.name === "NotAllowedError") throw error;
      // The phone was still handing the sound over (a song, a call that just ended): once more in a moment.
      await new Promise((done) => setTimeout(done, 350));
      sayType();
      stream = await ask();
    }
    return {
      stream,
      release: () => {
        stream.getTracks().forEach((track) => track.stop());
        release();
      },
    };
  } catch (error) {
    release();
    throw error;
  }
}

let context = null;
/** The one audio context (made on first use). */
export function audioContext() {
  if (context) return context;
  const Kind = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Kind) return null;
  playAloud(null, false);
  context = new Kind();
  // iOS also says "interrupted" here (a call, Siri): not running, whatever the word.
  const mine = context;
  mine.onstatechange = () => mine === context && stateListeners.forEach((listener) => listener(mine.state === "running"));
  return context;
}

// ---------- awake or asleep (request 519) ----------
// A context that runs counts as sound to the phone even when nothing plays in it, so it sleeps whenever no
// part of ours sounds: then "is something else playing?" is never answered with ourselves.
const stateListeners = new Set();
const parts = new Set();
/** `listener(running)`: the phone gave the sound or took it. */
export function onSoundState(listener) {
  stateListeners.add(listener);
  return () => stateListeners.delete(listener);
}
const soon = (promise, ms) => Promise.race([Promise.resolve(promise).catch(() => {}), new Promise((done) => setTimeout(done, ms))]);
/** Asks for the sound now (inside a tap, when there is one). */
export function wakeSound() {
  audioContext()?.resume?.().catch?.(() => {});
}
/** Asks for it and says whether we have it. iOS may never answer `resume`, so it isn't waited for. */
export async function soundRuns() {
  const ctx = audioContext();
  if (!ctx) return false;
  if (ctx.state !== "running") await soon(ctx.resume?.(), 800);
  return ctx.state === "running";
}
/** A context that doesn't come back after an interruption: another one in its place. */
export async function renewSound() {
  const old = context;
  context = null;
  old?.close?.().catch?.(() => {});
  return soundRuns();
}
/** Asleep, unless a part of ours sounds (the editor's too). */
export async function restSound() {
  if (context?.state === "running" && !parts.size) await soon(context.suspend?.(), 400);
}

// A decoded preview is about 10 MB, so only the last few stay (someone listening down a long list would
// fill an older iPhone's memory); their loudness tables are tiny and all stay while the app runs.
const DECODED_KEPT = 3;
const decoded = new Map();
/** A song's preview, fetched and decoded once (an AudioBuffer). */
export function loadPreview(url) {
  if (!url) return Promise.reject(new Error("no preview"));
  let job = decoded.get(url);
  if (job) decoded.delete(url); // put back at the end: the one used last goes last
  else {
    const ctx = audioContext();
    if (!ctx) return Promise.reject(new Error("no sound here"));
    job = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`preview ${response.status}`);
        return response.arrayBuffer();
      })
      .then((bytes) => new Promise((resolve, reject) => ctx.decodeAudioData(bytes, resolve, reject)));
    job.catch(() => decoded.delete(url));
  }
  decoded.set(url, job);
  for (const old of [...decoded.keys()].slice(0, -DECODED_KEPT)) decoded.delete(old);
  return job;
}

const tables = new WeakMap(); // by buffer: what's playing looks here
const songs = new Map(); // by address: { seconds, table, spots }
const tableOf = (buffer) => {
  if (!tables.has(buffer)) tables.set(buffer, loudnessOf(buffer));
  return tables.get(buffer);
};
/** What's known of a song's preview already, or null: `{ seconds, table, spots }`. */
export const knownSong = (url) => songs.get(url) ?? null;
/** A preview ready to play and to draw: `{ buffer, seconds, table, spots }`. */
export async function readSong(url) {
  const buffer = await loadPreview(url);
  if (!songs.has(url)) {
    const table = MEASURES_SOUND ? tableOf(buffer) : { level: new Float32Array(Math.ceil(buffer.duration * RATE)).fill(0.45) };
    songs.set(url, { seconds: buffer.duration, table, spots: MEASURES_SOUND ? goodSpots(table) : [] });
  }
  return { buffer, ...songs.get(url) };
}

// ---------- how loud it is now ----------
let sounding = null; // the part playing: { buffer, from, span, at, fade }
let whole = false; // MusicKit plays the whole song: it sounds, but no app may read it
let smooth = { value: 0, at: 0 };
/** lib/music.js says when a whole song starts and stops. */
export const noteWhole = (on) => (whole = Boolean(on));
/**
 * How loud the shrine's song is right now, 0 to 1, smoothed (quick to rise, slow to fall). 0: nothing sounds.
 * null: a whole song plays through Apple Music, which can't be read. Cheap enough for every frame.
 */
export function songLevel() {
  if (whole || (!MEASURES_SOUND && sounding)) return null;
  const now = globalThis.performance?.now?.() ?? Date.now();
  let target = 0;
  if (sounding && context?.state === "running") {
    const { buffer, from, span, at, fade } = sounding;
    const into = context.currentTime - at;
    if (into >= 0 && into <= span) target = levelAt(tableOf(buffer), from + into) * Math.min(1, into / fade, (span - into) / fade);
  }
  const passed = Math.min(400, now - smooth.at);
  const pull = 1 - Math.exp(-passed / (target > smooth.value ? 70 : 260));
  smooth = { value: smooth.value + (target - smooth.value) * pull, at: now };
  return smooth.value < 0.004 ? 0 : smooth.value;
}

/** The waveform: `bars` heights from 0 to 1 (the loudest moment in each slice, softened). */
export function peaksOf(buffer, bars = 90) {
  const data = buffer.getChannelData(0);
  const step = Math.max(1, Math.floor(data.length / bars));
  const peaks = [];
  let top = 0;
  for (let i = 0; i < bars; i += 1) {
    let peak = 0;
    for (let j = i * step, end = Math.min(data.length, (i + 1) * step); j < end; j += 16) peak = Math.max(peak, Math.abs(data[j]));
    peaks.push(peak);
    top = Math.max(top, peak);
  }
  return peaks.map((p) => (top ? Math.max(0.06, Math.sqrt(p / top)) : 0.06));
}

/**
 * Plays `buffer` from `start` for `length` seconds, over and over: each time it fades in and out.
 * Returns { stop(), duck(on) }: a soft fade out, then silence; and quieter while a finger moves the part.
 * `loop: false` plays the part once. `fade`: the first fade in, in seconds (the chooser starts at once; the
 * rounds after it fade as on the shrine).
 */
export function playPart(buffer, { start = 0, length = 15, loop = true, volume = 0.9, fade: first, onEnd, onLoop } = {}) {
  const ctx = audioContext();
  if (!ctx || !buffer) return { stop() {}, duck() {} };
  ctx.resume?.().catch?.(() => {});
  const gain = ctx.createGain();
  const soft = ctx.createGain();
  gain.gain.value = 0.0001;
  gain.connect(soft);
  soft.connect(ctx.destination);
  const from = Math.max(0, Math.min(start, buffer.duration - 1));
  const span = Math.max(1, Math.min(length, buffer.duration - from));
  const usual = Math.min(FADE, span / 4);
  let source = null;
  let timer = 0;
  let stopped = false;
  let round = 0;
  let mine = null;
  const part = {};
  parts.add(part);
  const ended = () => {
    parts.delete(part);
    restSound();
  };
  const once = () => {
    if (stopped) return;
    const at = ctx.currentTime + 0.02;
    const fade = round++ === 0 ? Math.min(first ?? usual, usual) : usual;
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    gain.gain.cancelScheduledValues(at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + fade);
    gain.gain.setValueAtTime(volume, at + span - usual);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + span);
    source.start(at, from, span);
    mine = sounding = { buffer, from, span, at, fade: usual };
    onLoop?.({ start: from, length: span });
    timer = setTimeout(() => (loop ? once() : (stopped = true, quiet(), ended(), onEnd?.())), span * 1000 + 40);
  };
  const quiet = () => {
    if (sounding === mine) sounding = null;
  };
  once();
  return {
    duck(on) {
      soft.gain.setTargetAtTime(on ? 0.3 : 1, ctx.currentTime, 0.08);
    },
    stop(over = 0.35) {
      if (stopped) return;
      stopped = true;
      quiet();
      clearTimeout(timer);
      const at = ctx.currentTime;
      gain.gain.cancelScheduledValues(at);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + over);
      const last = source;
      setTimeout(() => {
        try {
          last?.stop();
        } catch {
          // Already ended.
        }
        gain.disconnect();
        soft.disconnect();
        ended();
      }, over * 1000 + 50);
    },
  };
}
