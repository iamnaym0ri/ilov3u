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
// The page's audio session is "ambient" where WebKit offers it (navigator.audioSession): it follows
// the silent switch and never stops what else is playing; and the loop doesn't start at all while
// something else plays (MusicPlugin otherAudio). The mute is remembered on this phone.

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
export const CLIP_LENGTHS = Object.freeze([15, 30, 45, 60]);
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

let context = null;
/** The one audio context (made on first use; "ambient" so the silent switch is honoured). */
export function audioContext() {
  if (context) return context;
  const Kind = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Kind) return null;
  try {
    if (globalThis.navigator?.audioSession) globalThis.navigator.audioSession.type = "ambient";
  } catch {
    // Older WebKit: the app's own session (it follows the silent switch too).
  }
  context = new Kind();
  return context;
}

const decoded = new Map();
/** A song's preview, fetched and decoded once (an AudioBuffer). */
export function loadPreview(url) {
  if (!url) return Promise.reject(new Error("no preview"));
  if (!decoded.has(url)) {
    const ctx = audioContext();
    const job = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`preview ${response.status}`);
        return response.arrayBuffer();
      })
      .then((bytes) => new Promise((resolve, reject) => ctx.decodeAudioData(bytes, resolve, reject)));
    job.catch(() => decoded.delete(url));
    decoded.set(url, job);
  }
  return decoded.get(url);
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
 * Returns { stop() } (a soft fade out, then silence). `loop: false` plays the part once (the editor's
 * "hear it").
 */
export function playPart(buffer, { start = 0, length = 15, loop = true, volume = 0.9, onEnd, onLoop } = {}) {
  const ctx = audioContext();
  if (!ctx || !buffer) return { stop() {} };
  ctx.resume?.().catch?.(() => {});
  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  gain.connect(ctx.destination);
  const from = Math.max(0, Math.min(start, buffer.duration - 1));
  const span = Math.max(1, Math.min(length, buffer.duration - from));
  const fade = Math.min(FADE, span / 4);
  let source = null;
  let timer = 0;
  let stopped = false;
  const once = () => {
    if (stopped) return;
    const at = ctx.currentTime + 0.02;
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    gain.gain.cancelScheduledValues(at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + fade);
    gain.gain.setValueAtTime(volume, at + span - fade);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + span);
    source.start(at, from, span);
    onLoop?.({ start: from, length: span });
    timer = setTimeout(() => (loop ? once() : (stopped = true, onEnd?.())), span * 1000 + 40);
  };
  once();
  return {
    stop() {
      if (stopped) return;
      stopped = true;
      clearTimeout(timer);
      const at = ctx.currentTime;
      gain.gain.cancelScheduledValues(at);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);
      const last = source;
      setTimeout(() => {
        try {
          last?.stop();
        } catch {
          // Already ended.
        }
        gain.disconnect();
      }, 400);
    },
  };
}
