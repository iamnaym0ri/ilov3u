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

/** A signal's picture: its emoji, or the red heart for "thinking of you". */
export function SignalGlyph({ tap, size = 22 }) {
  return tap.key === "thinking" ? <RedHeart size={size} className="signal-heart" /> : tap.emoji;
}
