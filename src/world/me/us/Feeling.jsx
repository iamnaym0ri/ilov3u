import { useId, useLayoutEffect, useRef } from "react";
import { ART } from "./art.js";
import { Mood } from "./moods.jsx";
import { reducedMotion } from "../../mail/flight.js";
import { BATTERY, batterySays, plainWords, usFeelingByKey } from "../../../../shared/feelings.js";
import "./feeling.css";
import "./moods.css";

// A feeling as the Us tab draws it: its face with what belongs to it (moods.jsx, each with a small life of
// its own), and the today tag that pairs the feeling with the social battery. Colours are the feeling's
// own --feel-<key>-* tokens (palette.css); everything else is a theme token. The faces are hidden from
// VoiceOver: the tag's words say the same.

/** The feeling's colour family as the generic --f-* the drawings read. */
export function feelVars(key) {
  if (!usFeelingByKey[key]) return {};
  const t = (part) => `var(--feel-${key}${part})`;
  return { "--f-fill": t(""), "--f-ink": t("-ink"), "--f-ring": t("-ring"), "--f-face": t("-face"), "--f-line": t("-line"), "--f-glow": t("-glow") };
}

/** Inline SVG markup drawn from the mocks (art.js, static and ours), with its ids made unique. */
export function Drawing({ markup, viewBox, width, height, className = "", style }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg
      className={className}
      width={width}
      height={height}
      viewBox={viewBox}
      style={style}
      overflow="visible"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: markup.replaceAll("{id}", id) }}
    />
  );
}

/** The face alone, for small places (the jar's moods): it only stirs now and then. */
export function FeelingFace({ feeling, size = 36, life = "soft" }) {
  return <Mood feeling={feeling} size={size} life={life} bare />;
}

/** The face with everything round it; the box it takes in a line is the disc's own. */
export function FeelingMark({ feeling, size = 34, life = "full" }) {
  return (
    <span className="us-mark" style={{ "--mark": `${size}px` }}>
      <Mood feeling={feeling} size={size} life={life} sheets={life === "full"} />
    </span>
  );
}

/** A small battery of 8 cells in the current colour (the tag's ink, or text). */
export function MiniBattery({ level, width = 22, height = 11 }) {
  const cells = [];
  const inner = width - 3.6;
  const cell = (inner - 2.6 - 7 * 0.9) / 8;
  // (The last one that's lit glows now and then: a sheet of its own, so that the phone can do it by itself.)
  const edge = level > 0 && level <= 8 ? level - 1 : -1;
  const at = (i) => ({ x: 1.9 + i * (cell + 0.9), y: 1.9, width: cell, height: height - 3.8, rx: cell / 2 });
  for (let i = 0; i < 8; i += 1) if (i !== edge) cells.push(<rect {...at(i)} key={i} className={`us-mbat__cell${i < level ? " is-on" : ""}`} />);
  const sheet = { width, height, viewBox: `0 0 ${width} ${height}`, "aria-hidden": true, focusable: "false" };
  return (
    <span className="us-mbat" style={{ width, height }}>
      <svg {...sheet}>
        <rect x=".6" y=".6" width={inner} height={height - 1.2} rx="3.4" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <rect x={inner + 1.2} y={height * 0.29} width="1.8" height={height * 0.42} rx=".9" fill="currentColor" />
        {cells}
      </svg>
      {edge >= 0 && (
        <svg {...sheet} className="is-edge">
          <rect {...at(edge)} key="edge" className="us-mbat__cell is-on" />
        </svg>
      )}
    </span>
  );
}

/** "feeling cosy. social battery 3 of 8, a little low." */
export function todaySays({ feeling, battery }) {
  const parts = [];
  if (feeling && usFeelingByKey[feeling]) parts.push(`feeling ${usFeelingByKey[feeling].label}`);
  if (battery != null && BATTERY[battery]) parts.push(batterySays(battery));
  return parts.length ? `${parts.join(". ")}.` : "";
}

/**
 * The today tag (R4): the feeling's face radiating, the feeling, then the mini battery and its word.
 * `size` "m" sits under a photo, "l" on the partner sheet. With a battery but no feeling it's a
 * neutral tag; with neither, `invite` draws "how are you?" (your side) and `waiting` a tag of the same size that
 * says nothing came yet (theirs), so the two halves always stand level.
 */
export function TodayTag({ feeling, battery, size = "m", invite = false, waiting = false, still = false, wide = false }) {
  // A new feeling hops in where the last one was; the same one, or a page shown again, just stands there.
  const face = useRef(null);
  const was = useRef(feeling);
  useLayoutEffect(() => {
    if (was.current === feeling) return;
    was.current = feeling;
    if (!reducedMotion())
      face.current?.animate(
        [{ transform: "scale(0.5) rotate(-18deg)", opacity: 0 }, { transform: "scale(1.16) rotate(6deg)", opacity: 1, offset: 0.55 }, { transform: "none", opacity: 1 }],
        { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
  }, [feeling]);
  const row = battery != null ? BATTERY[battery] : null;
  const known = feeling && usFeelingByKey[feeling];
  if (!known && !row) {
    if (waiting)
      return (
        <span className="us-tag us-tag--waiting" data-size={size}>
          <svg className="us-tag__dozing" width="34" height="34" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true" focusable="false">
            <circle cx="18" cy="18" r="15" strokeWidth="1.5" strokeDasharray="3 4.4" opacity=".7" />
            <path d="M10.6 17.4q2.2 2 4.4 0M21 17.4q2.2 2 4.4 0M15.8 23.4h4.4" />
          </svg>
          <span className="us-tag__words">
            <b>not yet today</b>
            <span>it shows here</span>
          </span>
        </span>
      );
    if (!invite) return null;
    return (
      <span className="us-tag us-tag--invite" data-size={size}>
        <span className="us-tag__plus" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M12 6v12M6 12h12" />
          </svg>
        </span>
        <span className="us-tag__words">
          <b>how are you?</b>
          <span>set today’s feeling</span>
        </span>
      </span>
    );
  }
  const large = size === "l";
  const word = row ? (large ? `${row.word} · ${row.line}` : row.word) : null;
  return (
    <span className={`us-tag${known ? "" : " us-tag--plain"}${still ? " is-still" : ""}`} data-size={size} data-feeling={known ? feeling : undefined} style={known ? feelVars(feeling) : undefined}>
      {known && (
        <span ref={face} className="us-tag__face" aria-hidden="true">
          <FeelingMark feeling={feeling} size={large ? 42 : 32} />
        </span>
      )}
      <span className="us-tag__words">
        {known && <b>{large ? `feeling ${usFeelingByKey[feeling].label}` : usFeelingByKey[feeling].label}</b>}
        {row && (
          <span className={`us-tag__battery${wide ? " is-wide" : ""}`}>
            <MiniBattery level={battery} width={large ? 26 : 22} height={large ? 13 : 11} />
            <span>{word}</span>
          </span>
        )}
      </span>
    </span>
  );
}

export const tagWords = (today) => plainWords(todaySays(today));

/** The page's objects, drawn (the heart, the plane, the flame, the jar, the envelope, the controller, the flower). */
const OBJECTS = {
  heart: { viewBox: "3 5.5 42 37.5", width: 31, height: 27.7, className: "us-obj us-obj--heart" },
  plane: { viewBox: "0 0 40 24", width: 36, height: 21.6, className: "us-obj us-obj--plane" },
  flame: { viewBox: "0 0 24 24", width: 22, height: 22, className: "us-obj us-obj--flame" },
  jar: { viewBox: "0 0 48 48", width: 26, height: 26, className: "us-obj us-obj--jar" },
  envelope: { viewBox: "0 0 48 48", width: 26, height: 26, className: "us-obj us-obj--envelope" },
  controller: { viewBox: "0 0 24 24", width: 23, height: 23, className: "us-obj us-obj--controller" },
  flower: { viewBox: "0 0 48 48", width: 46, height: 46, className: "us-obj us-obj--flower" },
};

export function UsObject({ name }) {
  const o = OBJECTS[name];
  return <Drawing markup={ART[name]} viewBox={o.viewBox} width={o.width} height={o.height} className={o.className} />;
}
