import { TypingIndicator as Classic } from "../parts.jsx";
import "./typing.css";
import "./ornaments.css";

const CLASSIC = new Set(["hearts", "dots", "pencil"]);

/** A bunny hopping on the spot. */
function Bunny() {
  return (
    <svg className="typing__bunny" width="34" height="30" viewBox="0 0 34 30" aria-hidden="true">
      <ellipse className="shadow" cx="17" cy="28" rx="8" ry="1.6" fill="currentColor" opacity="0.18" />
      <g className="body">
        <ellipse cx="12.5" cy="7" rx="2.6" ry="6.5" fill="#fff" stroke="currentColor" strokeWidth="1.3" transform="rotate(-12 12.5 7)" />
        <ellipse cx="20.5" cy="7" rx="2.6" ry="6.5" fill="#fff" stroke="currentColor" strokeWidth="1.3" transform="rotate(12 20.5 7)" />
        <ellipse cx="12.5" cy="7.5" rx="1" ry="4" fill="#ffc2d9" transform="rotate(-12 12.5 7.5)" />
        <ellipse cx="20.5" cy="7.5" rx="1" ry="4" fill="#ffc2d9" transform="rotate(12 20.5 7.5)" />
        <ellipse cx="16.5" cy="19" rx="9" ry="7.5" fill="#fff" stroke="currentColor" strokeWidth="1.3" />
        <circle cx="13.5" cy="18" r="1.1" fill="currentColor" />
        <circle cx="19.5" cy="18" r="1.1" fill="currentColor" />
        <path d="M15.6 20.6q.9.9 1.8 0" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
        <circle cx="11.5" cy="20.5" r="1.3" fill="#ffc2d9" />
        <circle cx="21.5" cy="20.5" r="1.3" fill="#ffc2d9" />
      </g>
    </svg>
  );
}

/** Little paw prints, one after another, as if a kitten were walking across. */
function Paws() {
  const paw = (x, y, r) => (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <ellipse cx="0" cy="2.2" rx="3" ry="2.5" />
      <circle cx="-3" cy="-1.6" r="1.2" />
      <circle cx="-1" cy="-3.2" r="1.2" />
      <circle cx="1.3" cy="-3.2" r="1.2" />
      <circle cx="3.2" cy="-1.5" r="1.2" />
    </g>
  );
  return (
    <svg className="typing__paws" width="54" height="24" viewBox="0 0 54 24" fill="currentColor" aria-hidden="true">
      <g className="p1">{paw(8, 15, -14)}</g>
      <g className="p2">{paw(21, 9, 10)}</g>
      <g className="p3">{paw(34, 15, -14)}</g>
      <g className="p4">{paw(47, 9, 10)}</g>
    </svg>
  );
}

/** Music notes floating up, as if they were humming (drawn: ornaments.css). */
function Notes() {
  return (
    <span className="typing__notes" aria-hidden="true">
      <i className="orn" style={{ "--orn": "var(--orn-note)" }} />
      <i className="orn" style={{ "--orn": "var(--orn-note-pair)" }} />
      <i className="orn" style={{ "--orn": "var(--orn-note)" }} />
    </span>
  );
}

/** Three stars twinkling in turn (drawn: ornaments.css). */
function Stars() {
  return (
    <span className="typing__stars" aria-hidden="true">
      <i className="orn" style={{ "--orn": "var(--orn-sparkle)" }} />
      <i className="orn" style={{ "--orn": "var(--orn-sparkle-line)" }} />
      <i className="orn" style={{ "--orn": "var(--orn-sparkle)" }} />
    </span>
  );
}

/** A cup of bubble tea with its pearls bobbing. */
function Boba() {
  return (
    <svg className="typing__boba" width="30" height="32" viewBox="0 0 30 32" aria-hidden="true">
      <path d="M17 1.5 15.5 11" stroke="#ff8fb8" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6 9h18l-2.4 19.5a2.5 2.5 0 0 1-2.5 2.2h-8.2a2.5 2.5 0 0 1-2.5-2.2Z" fill="#f6e7d6" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M5 9h20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M7.4 15.5h15.2" stroke="currentColor" strokeWidth="0.8" opacity="0.35" />
      <circle className="b1" cx="11" cy="26" r="1.9" fill="#4b3326" />
      <circle className="b2" cx="15" cy="27" r="1.9" fill="#4b3326" />
      <circle className="b3" cx="19" cy="26" r="1.9" fill="#4b3326" />
    </svg>
  );
}

/** A ball of yarn rolling on the spot, its loose thread trailing behind (lists/68, handmade). */
function Yarn() {
  return (
    <svg className="typing__yarn" width="44" height="28" viewBox="0 0 44 28" aria-hidden="true">
      <path className="thread" d="M2 25c6 0 8-3 13-3s7 3 12 3" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <g className="ball">
        <circle cx="33" cy="15" r="9.5" fill="#f8c6d4" stroke="currentColor" strokeWidth="1.3" />
        <path d="M25 11c5 1 11 6 13 12M27 7c5 2 10 8 11 14M24.5 16c4 0 9 3 11 7.5M30 6c4 3 7 8 8 12" fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" opacity="0.55" />
      </g>
    </svg>
  );
}

/** A little letter with a heart seal, its flap lifting as if a note were going in. */
function Envelope() {
  return (
    <svg className="typing__envelope" width="34" height="28" viewBox="0 0 34 28" aria-hidden="true">
      <g className="letter">
        <rect x="4" y="8" width="26" height="17" rx="2.5" fill="#fffaf3" stroke="currentColor" strokeWidth="1.3" />
        <path d="M4.6 24.2 14 16.5M29.4 24.2 20 16.5" stroke="currentColor" strokeWidth="1" opacity="0.5" strokeLinecap="round" />
        <path className="flap" d="M4.5 9 17 18.5 29.5 9" fill="#f6e7d6" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M17 15.6c-1.5-1.5-3.6-.4-2.8 1.3.5 1 2.8 2.6 2.8 2.6s2.3-1.6 2.8-2.6c.8-1.7-1.3-2.8-2.8-1.3Z" fill="#e0667f" />
      </g>
    </svg>
  );
}

/** A needle running a line of stitches, one after another. */
function Stitch() {
  return (
    <svg className="typing__stitch" width="52" height="22" viewBox="0 0 52 22" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path className="s1" d="M3 14h6" />
        <path className="s2" d="M13 14h6" />
        <path className="s3" d="M23 14h6" />
      </g>
      <g className="needle">
        <path d="M33 16 47 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <ellipse cx="45.6" cy="6.1" rx="1.6" ry="0.7" fill="#fffaf3" stroke="currentColor" strokeWidth="0.8" transform="rotate(-38 45.6 6.1)" />
        <path d="M45 6.6c-3 4-8 8-14 7.4" fill="none" stroke="#e0667f" strokeWidth="1" strokeLinecap="round" />
      </g>
    </svg>
  );
}

const DRAWN = { bunny: Bunny, paws: Paws, notes: Notes, stars: Stars, boba: Boba, yarn: Yarn, envelope: Envelope, stitch: Stitch };

/**
 * "…is typing": the style the person typing chose (theirs to pick, the other one sees it).
 * The first four are the chat's originals; the rest are drawn here.
 */
export function TypingIndicator({ style = "hearts", name }) {
  if (CLASSIC.has(style) || !DRAWN[style]) return <Classic style={CLASSIC.has(style) ? style : "hearts"} name={name} />;
  const Drawn = DRAWN[style];
  return (
    <div className="typing" data-style={style} role="status" aria-label={`${name} is typing`}>
      <Drawn />
      <span className="typing__label">{name} is typing…</span>
    </div>
  );
}
