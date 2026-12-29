// The signals' pictures: one small thing on a soft tile in its own colour. Four are drawn (the heart, the red heart, the moon,
// the rice ball); a hug, a kiss and "miss you" are their emoji (the owner, 28 Dec). Round 5 gave the tiles a glint, and each
// picture a small life (signalArt.css): what it does when it comes ("come"), and now and then ("full"). Both begin and end in
// the picture drawn here. A signal the two of them made is their own emoji, moving as its sound does.
import { useId } from "react";
import { tapByKey } from "../../../shared/taps.js";
import "./signalArt.css";

export const SIGNAL_LOOK = {
  thinking: { word: "thinking", color: "#ff2d55", color2: "#b44cff" },
  // "I love you" a bright red, kiss a bright pink, miss you a warm pink with a dash
  // of orange, "eat something" lilac.
  love: { word: "love you", color: "#ff1f2e" },
  hug: { word: "hug", color: "#ff9a52" },
  kiss: { word: "kiss", color: "#ff2d9b" },
  miss: { word: "miss you", color: "#ff7385" },
  night: { word: "night", color: "#5d6bd8" },
  eat: { word: "eat", color: "#b48cf2" },
  // retired: only old signals in the chat still wear these
  morning: { word: "morning", color: "#f5b82e" },
  water: { word: "water", color: "#22bcd4" },
};

/** A filled heart (the "thinking of you" signal, and the composer's signal button): bright red with a hint of purple. */
export function RedHeart({ size = 22, className }) {
  // Its own gradient id: an SVG's gradient doesn't draw when the first one with that id is hidden.
  const id = `ilov3u-heart-${useId().replace(/[^\w-]/g, "")}`;
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0.15" y1="0.1" x2="0.95" y2="1">
          <stop offset="0" stopColor="#ff2d55" />
          <stop offset="0.62" stopColor="#ff2d55" />
          <stop offset="1" stopColor="#c43cf0" />
        </linearGradient>
      </defs>
      <path d="M12 20.6S3 14.9 3 8.9A4.6 4.6 0 0 1 12 7.3a4.6 4.6 0 0 1 9 1.6c0 6-9 11.7-9 11.7Z" fill={`url(#${id})`} />
      <path d="M7.4 7.6a2.4 2.4 0 0 0-2 2.1" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

const deeper = (color) => `color-mix(in srgb, ${color} 70%, #3b1530)`;
export const HEART = "M12 20.6S3 14.9 3 8.9A4.6 4.6 0 0 1 12 7.3a4.6 4.6 0 0 1 9 1.6c0 6-9 11.7-9 11.7Z";
const SHINE = { fill: "none", stroke: "#fff", strokeOpacity: 0.6, strokeWidth: 1.4, strokeLinecap: "round" };
/** Each a filled shape in its signal's colour, an outline a shade deeper, and a soft highlight. */
const DRAWN = {
  love: (c) => (
    <>
      <path d={HEART} fill={c} />
      <path d="M7.4 7.6a2.4 2.4 0 0 0-2 2.1" {...SHINE} />
    </>
  ),
  night: (c) => (
    <>
      <path d="M14.6 3.4A8.7 8.7 0 1 0 20.6 17a7.1 7.1 0 0 1-6-13.6Z" fill={c} />
      <path className="sigp__star" d="M18.6 4.2l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5Z" fill="#f5c95b" />
      <path d="M7.2 9.4a4.6 4.6 0 0 1 2.4-3" {...SHINE} />
    </>
  ),
  eat: (c) => (
    <>
      <path d="M12 3.8c1.2 0 2 .6 2.7 1.7l5.4 9.4c1.2 2.2.1 4.6-2.6 4.6H6.5c-2.7 0-3.8-2.4-2.6-4.6l5.4-9.4c.7-1.1 1.5-1.7 2.7-1.7Z" fill="#fffaf4" style={{ stroke: deeper(c) }} strokeWidth="1.5" />
      <rect x="8.6" y="13.4" width="6.8" height="6.1" rx="0.9" fill="#3f3a4d" />
      <circle cx="10.4" cy="10.6" r="0.9" fill={c} />
    </>
  ),
};
/** These are said with their emoji, the one their notification has too. */
const SAID = Object.fromEntries(["hug", "kiss", "miss"].map((key) => [key, tapByKey[key].emoji]));

/** Their own signals take after their sound: how the emoji moves, and its colour when they gave it none of its own. */
export const OWN_MOVES = Object.freeze({ thinking: "beat", morning: "hop", hug: "sway", kiss: "pop", miss: "sigh", night: "rock", water: "wave" });
const OWN_COLOURS = { thinking: "#ff5a6e", morning: "#f5b82e", hug: "#ff9a52", kiss: "#ff5cb0", miss: "#6ea0e6", night: "#8f7ff0", water: "#22bcd4" };

/** Whether it's one of the app's own seven (one they made isn't). */
export const isBuiltIn = (key) => key === "thinking" || Object.hasOwn(DRAWN, key) || Object.hasOwn(SAID, key);
/** The colour of a signal as shared/taps.js has it. */
export const colourOf = (tap) => SIGNAL_LOOK[tap.key]?.color ?? tap.colour ?? OWN_COLOURS[tap.sound] ?? OWN_COLOURS.thinking;

/** One of the seven, without its tile. */
export function SignalIcon({ signal, size = 22, className }) {
  if (signal === "thinking") return <RedHeart size={size} className={className ?? "signal-heart"} />;
  if (SAID[signal]) return <span className={className ? `signal-said ${className}` : "signal-said"} style={{ fontSize: Math.round(size * 0.92) }} aria-hidden="true">{SAID[signal]}</span>;
  const draw = DRAWN[signal];
  if (!draw) return null;
  const outline = signal === "love" ? deeper(SIGNAL_LOOK.love.color) : null;
  return (
    <svg className={className ?? "signal-icon"} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <g style={outline ? { stroke: outline } : undefined} strokeWidth={outline ? 1.1 : undefined} strokeLinejoin="round">
        {draw(SIGNAL_LOOK[signal].color)}
      </g>
    </svg>
  );
}
/** Any signal's picture, small and still, for a row that names it: or their own emoji (their words). */
export function SignalGlyph({ tap, size = 22 }) {
  if (isBuiltIn(tap.key)) return <SignalIcon signal={tap.key} size={size} />;
  return <span className="signal-glyph__own">{tap.emoji}</span>;
}

/**
 * One signal on its tile. `life`: "come" (it arrives, once), "wait" (just before that), "full" (its idle), "still".
 * `emoji`, `sound` and `colour`: one of their own. `i`: its place in a row, so the glint runs along it. Its place decides the size (--px).
 */
export function SignalPicture({ signal, emoji = "♡", sound = "thinking", colour = null, size, life = "full", i = 0, className = "" }) {
  const known = isBuiltIn(signal);
  const { color, color2 } = known ? SIGNAL_LOOK[signal] : { color: colour ?? OWN_COLOURS[sound] ?? OWN_COLOURS.thinking };
  return (
    <span className={className ? `sigp ${className}` : "sigp"} data-signal={known ? signal : "own"} data-move={known ? undefined : (OWN_MOVES[sound] ?? "beat")} data-life={life} style={{ "--sig": color, ...(color2 ? { "--sig-2": color2 } : {}), ...(size ? { "--px": `${size}px` } : {}), ...(i ? { "--step": i } : {}) }} aria-hidden="true">
      <span className="sigp__thing">{known && !SAID[signal] ? <SignalIcon signal={signal} size="100%" className="sigp__icon" /> : known ? SAID[signal] : emoji}</span>
    </span>
  );
}
/** The same for a signal as shared/taps.js has it: one of the seven, or one of their own (namedTap). */
export const pictureOf = (tap) => (isBuiltIn(tap.key) ? { signal: tap.key } : { signal: "own", emoji: tap.emoji, sound: tap.sound, colour: tap.colour });

/** A small one of it, for what flies. */
export function SignalBit({ signal, emoji = "♡", size = 14 }) {
  return <span className="sigp__bit" style={{ fontSize: size }}>{isBuiltIn(signal) ? <SignalIcon signal={signal} size={size} className="sigp__icon" /> : emoji}</span>;
}
