import { useId } from "react";

// The quick signals' looks: each one's own colour and short word, the red heart, and the
// glyph a signal shows in the composer's row and in the chat.

// Each signal's own feeling: a colour, a short word under its button, and its own little motion
// (Chat.css, .signal-tile[data-signal]).
// "miss you" is a bright warm red (was blue), and "thinking of you" a bright red
// with a hint of purple: the only one drawn as a (subtle) gradient, `color` into `color2`.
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

// The built-in signals drawn in the app's line set (#281 A4: no emoji as icons, and none of the
// Simulator's empty boxes): each a filled shape in its signal's colour with an outline a shade
// deeper and the red heart's soft highlight. A signal someone named and gave an emoji of their own
// keeps it: that's their words, not an icon.
const deeper = (color) => `color-mix(in srgb, ${color} 70%, #3b1530)`;
const HEART = "M12 20.6S3 14.9 3 8.9A4.6 4.6 0 0 1 12 7.3a4.6 4.6 0 0 1 9 1.6c0 6-9 11.7-9 11.7Z";
const SHINE = { fill: "none", stroke: "#fff", strokeOpacity: 0.6, strokeWidth: 1.4, strokeLinecap: "round" };
const DRAWN = {
  love: (c) => (
    <>
      <path d={HEART} fill={c} />
      <path d="M7.4 7.6a2.4 2.4 0 0 0-2 2.1" {...SHINE} />
    </>
  ),
  hug: (c) => (
    <>
      <path d="M12 14.6s-4-2.5-4-5.1a2.1 2.1 0 0 1 4-.9 2.1 2.1 0 0 1 4 .9c0 2.6-4 5.1-4 5.1Z" fill={c} />
      <path d="M3.6 12.4c.2 4.2 3.9 7.4 8.4 7.4s8.2-3.2 8.4-7.4M3.6 12.4c-.4-1.7.5-2.9 1.9-2.7M20.4 12.4c.4-1.7-.5-2.9-1.9-2.7" fill="none" style={{ stroke: deeper(c) }} strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  kiss: (c) => (
    <>
      <path d="M2.8 12.3c2.3-3.6 4.5-5.2 6.4-5.2 1.2 0 2 .7 2.8 1.7.8-1 1.6-1.7 2.8-1.7 1.9 0 4.1 1.6 6.4 5.2-2.7 3.5-5.8 5.4-9.2 5.4s-6.5-1.9-9.2-5.4Z" fill={c} />
      <path d="M3.6 12.3c2.8 1 5.6 1.4 8.4 1.4s5.6-.4 8.4-1.4" fill="none" style={{ stroke: deeper(c) }} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M6.6 10.2c.7-.8 1.4-1.2 2-1.3" {...SHINE} />
    </>
  ),
  miss: (c) => (
    <>
      <path d="M13 19.4s-7.6-4.8-7.6-9.9a3.9 3.9 0 0 1 7.6-1.4 3.9 3.9 0 0 1 7.6 1.4c0 5.1-7.6 9.9-7.6 9.9Z" fill={c} />
      <path d="M9 7.9a2 2 0 0 0-1.7 1.8" {...SHINE} />
      <path d="M5.6 17.2c0 1.1-.8 1.9-1.7 1.9s-1.7-.8-1.7-1.9c0-1 1.7-3 1.7-3s1.7 2 1.7 3Z" fill="#9fcbf2" style={{ stroke: "#5b8fc4" }} strokeWidth="0.9" />
    </>
  ),
  night: (c) => (
    <>
      <path d="M14.6 3.4A8.7 8.7 0 1 0 20.6 17a7.1 7.1 0 0 1-6-13.6Z" fill={c} />
      <path d="M18.6 4.2l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5Z" fill="#f5c95b" />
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
  morning: (c) => (
    <>
      <circle cx="12" cy="12" r="4.4" fill={c} />
      <path d="M12 2.8v2.2M12 19v2.2M2.8 12h2.2M19 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6" fill="none" style={{ stroke: deeper(c) }} strokeWidth="1.7" strokeLinecap="round" />
    </>
  ),
  water: (c) => (
    <>
      <path d="M12 3.3s6.2 6.8 6.2 11.1a6.2 6.2 0 0 1-12.4 0C5.8 10.1 12 3.3 12 3.3Z" fill={c} />
      <path d="M9 14.2a3.2 3.2 0 0 0 1.8 3.1" {...SHINE} />
    </>
  ),
};

/** Whether a signal has a drawn picture (every built-in one does; a named one with its own emoji doesn't). */
export const isDrawnSignal = (key) => key === "thinking" || Object.hasOwn(DRAWN, key);

/** A built-in signal's drawn picture, in its own colour. */
export function SignalIcon({ signal, size = 22, className }) {
  if (signal === "thinking") return <RedHeart size={size} className={className ?? "signal-heart"} />;
  const draw = DRAWN[signal];
  if (!draw) return null;
  const outline = signal === "eat" || signal === "morning" || signal === "hug" || signal === "night" ? null : deeper(SIGNAL_LOOK[signal].color);
  return (
    <svg className={className ?? "signal-icon"} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <g style={outline ? { stroke: outline } : undefined} strokeWidth={outline ? 1.1 : undefined} strokeLinejoin="round">
        {draw(SIGNAL_LOOK[signal].color)}
      </g>
    </svg>
  );
}

/** A signal's picture: drawn for every built-in signal; a named signal's own emoji (their words) otherwise. */
export function SignalGlyph({ tap, size = 22 }) {
  if (isDrawnSignal(tap.key)) return <SignalIcon signal={tap.key} size={size} />;
  return <span className="signal-glyph__own">{tap.emoji}</span>;
}
