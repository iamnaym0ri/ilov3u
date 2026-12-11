// The little sound a message from the partner makes while the chat is open (phase 5b: each person
// picks their own, in their `look` item). Drawn with Web Audio from a few notes: no sound files, so
// nothing of anyone else's ships with the app. Quiet when the phone's reduced-motion or the "quiet"
// choice says so; never while the app is in the background (the notification has its own sound).
const NOTES = {
  default: [[660, 0, 0.09, "sine"], [880, 0.05, 0.1, "sine"]],
  chime: [[1046, 0, 0.32, "triangle"], [1318, 0.09, 0.36, "triangle"], [1568, 0.18, 0.42, "triangle"]],
  bubble: [[420, 0, 0.07, "sine", 900], [620, 0.08, 0.08, "sine", 1200]],
  kiss: [[1200, 0, 0.05, "square", 600], [1500, 0.08, 0.06, "sine"]],
  bell: [[1568, 0, 0.5, "sine"], [2093, 0, 0.35, "sine"]],
  none: [],
};

let context = null;

/** The notes a sound plays: [frequency, start (s), length (s), wave, glide-to?]. */
export const soundNotes = (key) => NOTES[key] ?? NOTES.default;

/** Plays `key` once (a no-op without Web Audio, in the background, or for "none"). */
export function playChatSound(key) {
  const notes = soundNotes(key);
  if (!notes.length || typeof window === "undefined" || document.visibilityState !== "visible") return false;
  const Audio = window.AudioContext ?? window.webkitAudioContext;
  if (!Audio) return false;
  try {
    context ??= new Audio();
    if (context.state === "suspended") context.resume().catch(() => {});
    const now = context.currentTime + 0.01;
    for (const [frequency, start, length, wave, glide] of notes) {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(frequency, now + start);
      if (glide) osc.frequency.exponentialRampToValueAtTime(glide, now + start + length);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.12, now + start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + length);
      osc.connect(gain).connect(context.destination);
      osc.start(now + start);
      osc.stop(now + start + length + 0.02);
    }
    return true;
  } catch {
    return false;
  }
}
