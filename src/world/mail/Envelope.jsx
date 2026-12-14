import { useId, useLayoutEffect, useRef } from "react";
import { HEART } from "../../../shared/reactions.js";
import { phoneZone } from "../../../shared/timeZone.js";

// Hand-drawn envelopes for the notes & letters section. Sealed ones wait with a wax seal, opened ones
// show the letter peeking out (the reader's reaction sits on the corner like a sticker), and a letter that
// isn't ready yet wears a gold date seal.

// The paper materials of theme v5: cream stationery, a whitish pink for birthdays, a rosier one for
// open-when, and ruby wax with the <3 pressed in it. A dated letter waits under a gold seal.
const TONES = {
  blush: { paper: "#fbe6ee", light: "#fff4f8", line: "#e7b9c9", inner: "#f4d3df", wax: "#be2e4d", waxLight: "#e0607a", stamp: "#f5c2d4" },
  lilac: { paper: "#f9dde5", light: "#fdeff3", line: "#e3a9b9", inner: "#f0c6d1", wax: "#be2e4d", waxLight: "#e0607a", stamp: "#fcf2c6" },
  cream: { paper: "#fdf3e1", light: "#fffaf1", line: "#dcc3a2", inner: "#f1e0c6", wax: "#be2e4d", waxLight: "#e0607a", stamp: "#f5c2d4" },
  night: { paper: "#5a2a36", light: "#6d3644", line: "#a9677a", inner: "#411c26", wax: "#c99a4c", waxLight: "#f2d38f", stamp: "#7e475c" },
  locked: { paper: "#f8ede6", light: "#fdf8f4", line: "#dcc5b8", inner: "#eedccf", wax: "#c99a4c", waxLight: "#f2d38f", stamp: "#fcf2c6" },
};
const RUBY_INK = "#fffbf9";

/** A wavy wax-seal outline around (cx, cy). */
function sealPath(cx, cy, r, bumps = 14, wobble = 1.4) {
  const points = [];
  for (let i = 0; i <= 64; i += 1) {
    const a = (i / 64) * Math.PI * 2;
    const rr = r + wobble * Math.sin(a * bumps);
    points.push(`${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return `M${points.join("L")}Z`;
}
const SEAL = sealPath(100, 98, 16);

/** The stamp: a little perforated square in the corner, the <3 on it, slightly crooked. */
function Stamp({ tone }) {
  return (
    <g className="envelope-art__stamp" transform="translate(172 66) rotate(4)">
      <rect x="-13" y="-15" width="26" height="30" rx="1.5" fill="#fffdf9" stroke="#fffdf9" strokeWidth="4" strokeDasharray="0.01 3.4" strokeLinecap="round" />
      <rect x="-10" y="-12" width="20" height="24" rx="1" fill={tone.stamp} />
      <text y="3.8" textAnchor="middle" className="envelope-art__stamp-mark" fill={tone.wax}>{"<3"}</text>
    </g>
  );
}

export const toneFor = (letter) => {
  if (letter.author === "mascot") return "night";
  if (letter.locked) return "locked";
  if (letter.kind === "birthday") return "blush";
  if (letter.kind === "open_when") return "lilac";
  return "cream";
};

const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: phoneZone() });

export default function EnvelopeArt({ tone = "blush", open = false, locked = false, unlockAt = null, reaction = null, className = "" }) {
  const id = useId().replace(/:/g, "");
  const t = TONES[tone] ?? TONES.blush;
  const [month, day] = unlockAt ? short.formatToParts(new Date(unlockAt)).reduce((acc, part) => {
    if (part.type === "month") acc[0] = part.value.toUpperCase();
    if (part.type === "day") acc[1] = part.value;
    return acc;
  }, ["", ""]) : ["", ""];
  return (
    <svg className={`envelope-art ${className}`} viewBox="0 0 200 150" aria-hidden="true" data-open={open || undefined}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor={t.light} />
          <stop offset="1" stopColor={t.paper} />
        </linearGradient>
        <radialGradient id={`${id}-wax`} cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor={t.waxLight} />
          <stop offset="1" stopColor={t.wax} />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="146" rx="84" ry="4" fill="#8c2e48" opacity="0.1" />
      {open ? (
        <>
          {/* the back of the envelope, its flap folded up behind the letter */}
          <rect x="4" y="40" width="192" height="104" rx="9" fill={t.inner} />
          <path d="M6 41 L100 3 L194 41 Z" fill={t.light} stroke={t.line} strokeWidth="1.4" strokeLinejoin="round" />
          <g className="envelope-art__paper">
            <rect x="26" y="16" width="148" height="96" rx="3" fill="#fffaf1" stroke="#e9d6bc" strokeWidth="1" />
            <path d="M40 34h88M40 46h112M40 58h104M40 70h70" stroke="#ead2c0" strokeWidth="2.4" strokeLinecap="round" />
          </g>
          <path d="M4 44 L100 92 L196 44 V138 Q196 144 190 144 H10 Q4 144 4 138 Z" fill={`url(#${id}-body)`} stroke={t.line} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M6 142 L84 86 M194 142 L116 86" stroke={t.line} strokeWidth="1.2" opacity="0.7" />
        </>
      ) : (
        <>
          <rect x="4" y="40" width="192" height="104" rx="9" fill={`url(#${id}-body)`} stroke={t.line} strokeWidth="1.4" />
          <path d="M6 142 L86 92 M194 142 L114 92" stroke={t.line} strokeWidth="1.2" opacity="0.7" />
          <Stamp tone={t} />
          <path d="M5 44 Q5 40 10 40 H190 Q195 40 195 44 L106 99 Q100 103 94 99 Z" fill={t.light} stroke={t.line} strokeWidth="1.4" strokeLinejoin="round" />
          <g className="envelope-art__seal">
            <path d={SEAL} fill={`url(#${id}-wax)`} />
            <circle cx="100" cy="98" r="10.5" fill="none" stroke={t.waxLight} strokeWidth="1.2" opacity="0.7" />
            {locked ? (
              <>
                <text x="100" y="95.5" textAnchor="middle" className="envelope-art__month">{month}</text>
                <text x="100" y="106" textAnchor="middle" className="envelope-art__day">{day}</text>
              </>
            ) : tone === "night" ? (
              <text x="100" y="102.6" textAnchor="middle" className="envelope-art__mark" fill="#5a2a36">{"<3"}</text>
            ) : (
              <text x="100" y="102.6" textAnchor="middle" className="envelope-art__mark" fill={RUBY_INK}>{"<3"}</text>
            )}
          </g>
        </>
      )}
      {open && reaction && (
        <g className="envelope-art__reaction" transform="translate(168 120) rotate(8)">
          <circle r="17" fill="#fffdf9" stroke={t.line} strokeWidth="1.4" />
          {reaction === HEART ? (
            <path d="M0 8.5c-8-5.2-10.3-10.3-7.8-13.4 2-2.6 5.8-2.1 7.8 1 2-3.1 5.8-3.6 7.8-1 2.5 3.1.2 8.2-7.8 13.4Z" fill="#be2e4d" />
          ) : (
            <text y="6.5" textAnchor="middle" className="envelope-art__emoji">{reaction}</text>
          )}
        </g>
      )}
    </svg>
  );
}

/**
 * The first opening of a sealed letter, in the middle of the screen: the envelope flies up from
 * where it was tapped, the seal pops, the flap folds back and the letter slides up out of it. Then
 * `onDone(rect)` hands over to the letter itself (it rises from `rect`, the paper's top, and
 * unfolds) while the envelope sinks away (`leaving`). A tap skips ahead. Transform and opacity
 * only; the caller skips it for Reduce Motion.
 */
export function EnvelopeOpening({ tone = "blush", origin = null, leaving = false, onDone }) {
  const id = useId().replace(/:/g, "");
  const t = TONES[tone] ?? TONES.blush;
  const box = useRef(null);
  const paper = useRef(null);
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    const rect = paper.current?.getBoundingClientRect();
    onDone?.(rect && rect.width ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height * 0.5 } : null);
  };
  useLayoutEffect(() => {
    const node = box.current;
    if (!node || !origin) return undefined;
    const rect = node.getBoundingClientRect();
    const dx = origin.left + origin.width / 2 - (rect.left + rect.width / 2);
    const dy = origin.top + origin.height / 2 - (rect.top + rect.height / 2);
    const scale = Math.max(0.2, Math.min(1, origin.width / rect.width));
    const flight = node.animate(
      [
        { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`, opacity: 0.6 },
        { transform: "translate3d(0, -12px, 0) scale(1.03)", opacity: 1, offset: 0.7 },
        { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
      ],
      { duration: 420, easing: "cubic-bezier(0.25, 0.75, 0.3, 1)", fill: "backwards" },
    );
    return () => flight.cancel();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div
      ref={box}
      className="envelope-opening"
      data-leaving={leaving || undefined}
      onAnimationEnd={(event) => event.animationName === "envelope-paper" && finish()}
      onClick={finish}
      role="img"
      aria-label="the envelope opens"
    >
      <svg className="envelope-opening__art" viewBox="0 -10 200 160" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0" stopColor={t.light} />
            <stop offset="1" stopColor={t.paper} />
          </linearGradient>
          <radialGradient id={`${id}-wax`} cx="0.38" cy="0.32" r="0.75">
            <stop offset="0" stopColor={t.waxLight} />
            <stop offset="1" stopColor={t.wax} />
          </radialGradient>
        </defs>
        <ellipse cx="100" cy="146" rx="84" ry="4" fill="#8c2e48" opacity="0.12" />
        <rect x="4" y="40" width="192" height="104" rx="9" fill={t.inner} />
        <path className="envelope-opening__flap-back" d="M6 41 L100 3 L194 41 Z" fill={t.light} stroke={t.line} strokeWidth="1.4" strokeLinejoin="round" />
        <g ref={paper} className="envelope-opening__paper">
          <rect x="26" y="48" width="148" height="92" rx="3" fill="#fffaf1" stroke="#e9d6bc" strokeWidth="1" />
          <path d="M40 66h88M40 78h112M40 90h104M40 102h70" stroke="#ead2c0" strokeWidth="2.4" strokeLinecap="round" />
        </g>
        <path d="M4 44 L100 92 L196 44 V138 Q196 144 190 144 H10 Q4 144 4 138 Z" fill={`url(#${id}-body)`} stroke={t.line} strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M6 142 L84 86 M194 142 L116 86" stroke={t.line} strokeWidth="1.2" opacity="0.7" />
        <path className="envelope-opening__flap" d="M5 44 Q5 40 10 40 H190 Q195 40 195 44 L106 99 Q100 103 94 99 Z" fill={t.light} stroke={t.line} strokeWidth="1.4" strokeLinejoin="round" />
        <g className="envelope-opening__seal">
          <path d={SEAL} fill={`url(#${id}-wax)`} />
          <circle cx="100" cy="98" r="10.5" fill="none" stroke={t.waxLight} strokeWidth="1.2" opacity="0.7" />
          <text x="100" y="102.6" textAnchor="middle" className="envelope-art__mark" fill={RUBY_INK}>{"<3"}</text>
        </g>
      </svg>
    </div>
  );
}
