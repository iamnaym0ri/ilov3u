// The threads are strings: each one rings when it's tied, a long one lower than a short one, and a finished
// board is played once from end to end. A plucked string made on the spot (Karplus and Strong's way: a
// burst of noise that goes round and round and softens), no recordings.
import { soundOn } from "../../_solo/sound.js";
import { audio } from "../../_solo/feel.js";

// One pentatonic scale from the C below the middle one, so whatever is tied next fits.
const NOTES = [130.81, 146.83, 164.81, 196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880];
const RATE = 44100;
const strings = new Map();

function string(ctx, hertz) {
  if (strings.has(hertz)) return strings.get(hertz);
  const round = Math.round(RATE / hertz - 0.5), length = Math.round(RATE * 1.5);
  const buffer = ctx.createBuffer(1, length, RATE);
  const out = buffer.getChannelData(0);
  let seed = 7;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  // A soft fingertip: the noise is rounded off before it goes round.
  let soft = 0;
  for (let i = 0; i < round; i++) out[i] = soft = soft * 0.8 + noise() * 0.46;
  // Even it out: no lean to one side, and every string plucked as hard as the next.
  let mean = 0, most = 0;
  for (let i = 0; i < round; i++) mean += out[i] / round;
  for (let i = 0; i < round; i++) most = Math.max(most, Math.abs((out[i] -= mean)));
  for (let i = 0; i < round; i++) out[i] *= 0.85 / most;
  const keep = hertz > 400 ? 0.992 : 0.996;
  for (let i = round; i < length; i++) out[i] = keep * 0.5 * (out[i - round] + out[i - round + (i > round ? -1 : 0)]);
  const fade = Math.round(RATE * 0.3);
  for (let i = 0; i < fade; i++) out[length - 1 - i] *= i / fade;
  strings.set(hertz, buffer);
  return buffer;
}

/** Plucks a string. `note`: a place on the scale; `later`: seconds from now. */
export function pluck(note, { volume = 0.22, later = 0 } = {}) {
  if (!soundOn()) return;
  const ctx = audio();
  if (!ctx) return;
  try {
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = string(ctx, NOTES[Math.max(0, Math.min(NOTES.length - 1, Math.round(note)))]);
    gain.gain.value = volume;
    source.connect(gain).connect(ctx.destination);
    source.start(ctx.currentTime + 0.005 + later);
  } catch {
    // A sound is a nicety; it never stops a move.
  }
}

/** An iPhone lets sound start only from a finger that lifts: every lift asks once more. */
export const wakeStrings = () => void (soundOn() && audio());

/** Which string a thread of so many pins is. */
export const noteFor = (pins) => 13 - Math.min(11, Math.round((pins - 3) * 0.75));
