import { useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { WaxMark } from "../stationery.jsx";
import "./scenes.css";

// "write something for {name} <3": the three things to write, each a small scene. They tell their little story one
// after the other with long rests between (scenes.css has one clock of 21 seconds for all three): a pencil doodles a
// heart, an envelope lifts its flap and somebody looks out, a paper hops into the jar. Each answers a touch.

const HEART = "M0 8.4C-7.6 3.4-9.6-1.4-7.7-4.6-5.7-7.7-1.6-6.9 0-3.7 1.6-6.9 5.7-7.7 7.7-4.6 9.6-1.4 7.6 3.4 0 8.4Z";
const line = (stroke, strokeWidth = 1.8) => ({ fill: "none", stroke, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round" });

/** A sticky note, and a pencil that draws half a heart down, half a heart up, and blushes it in. */
function NoteScene() {
  return (
    <svg className="wscene wscene--note" viewBox="0 0 104 84" aria-hidden="true" focusable="false">
      <g transform="rotate(-4 50 44)">
        <path d="M22 10H78a5 5 0 0 1 5 5V60L69 76H22a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5Z" transform="translate(0 2.6)" fill="var(--ws-line)" opacity=".34" />
        <path d="M22 10H78a5 5 0 0 1 5 5V60L69 76H22a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5Z" fill="var(--ws-butter)" />
        <clipPath id="wscene-page">
          <path d="M22 10H78a5 5 0 0 1 5 5V60L69 76H22a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5Z" />
        </clipPath>
        <g clipPath="url(#wscene-page)">
          <path className="wscene__blush" d={HEART} transform="translate(49 42) scale(2.15)" fill="var(--ws-heart)" />
          {/* Each half of the line is there from the start, under a slip of the paper's own colour that moves off it. */}
          <clipPath id="wscene-left">
            <path d="M20 18H49V66H20Z" />
          </clipPath>
          <clipPath id="wscene-right">
            <path d="M49 18H80V66H49Z" />
          </clipPath>
          <g className="wscene__drawn">
          <g clipPath="url(#wscene-left)">
            <path d={HEART} transform="translate(49 42) scale(2.15)" {...line("var(--ws-red)", 1.5)} />
            <rect className="wscene__cover wscene__cover--left" x="20" y="18" width="29" height="48" fill="var(--ws-butter)" />
          </g>
          <g clipPath="url(#wscene-right)">
            <path d={HEART} transform="translate(49 42) scale(2.15)" {...line("var(--ws-red)", 1.5)} />
            <rect className="wscene__cover wscene__cover--right" x="49" y="18" width="31" height="48" fill="var(--ws-butter)" />
          </g>
          </g>
        </g>
        <path d="M22 10H78a5 5 0 0 1 5 5V60L69 76H22a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5Z" {...line("var(--ws-line)")} />
        <path d="M83 60H74a5 5 0 0 0-5 5V76Z" fill="var(--ws-butter2)" stroke="var(--ws-line)" strokeWidth="1.8" strokeLinejoin="round" />
        {/* its tip stands at 0,0 */}
        <g className="wscene__pencil">
          <g className="wscene__scribble">
            <path d="M0 0 2.2-8.6 7.4-3.6Z" fill="#ffe6c4" stroke="var(--ws-dark)" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M0 0 .9-3.2 2.7-1.4Z" fill="var(--ws-dark)" />
            <path d="M2.2-8.6 22-30.5 28-24.7 7.4-3.6Z" fill="#ffc24a" stroke="var(--ws-dark)" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M5.2-5.7 25.3-27.3" stroke="#fff0c4" strokeWidth="1.7" />
            <path d="M22-30.5 24.8-33.6a3.8 3.8 0 0 1 5.3-.2l.6.6a3.8 3.8 0 0 1 .1 5.3L28-24.7Z" fill="#ef5b74" stroke="var(--ws-dark)" strokeWidth="1.6" strokeLinejoin="round" />
          </g>
        </g>
      </g>
    </svg>
  );
}

/** An envelope whose flap goes up; the letter in it looks out, left, right, and goes back to bed. */
function LetterScene() {
  const pocket = "M13 38C13 34 15 33 18 35L48 57C51 59 54 59 57 57L86 35C89 33 91 34 91 38V72a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5Z";
  const flap = "M17 31H87C92 31 93 34 90 37L57 60C54 62 50 62 47 60L14 37C11 34 12 31 17 31Z";
  return (
    <svg className="wscene wscene--letter" viewBox="0 0 104 84" aria-hidden="true" focusable="false">
      <path d="M18 31H86a5 5 0 0 1 5 5V72a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5V36a5 5 0 0 1 5-5Z" transform="translate(0 2.6)" fill="var(--ws-blue)" opacity=".34" />
      <path d="M18 31H86a5 5 0 0 1 5 5V72a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5V36a5 5 0 0 1 5-5Z" fill="var(--ws-lining)" stroke="var(--ws-blue)" strokeWidth="1.8" />
      <g className="wscene__flap-in">
        <path d={flap} transform="translate(0 62) scale(1 -1)" fill="var(--ws-lining)" stroke="var(--ws-blue)" strokeWidth="1.8" strokeLinejoin="round" />
      </g>
      <g className="wscene__letter">
        <path d="M25 37a4 4 0 0 1 4-4H75a4 4 0 0 1 4 4V74H25Z" fill="var(--ws-paper)" stroke="var(--ws-blue)" strokeWidth="1.8" />
        <g className="wscene__look">
          <circle cx="45.5" cy="43.5" r="2.2" fill="var(--ws-dark)" />
          <circle cx="58.5" cy="43.5" r="2.2" fill="var(--ws-dark)" />
          <path d="M49.5 46q2.5 2.5 5 0" {...line("var(--ws-dark)", 1.6)} />
          <path d="M39.5 47.5h3M61.5 47.5h3" stroke="#ff9aa6" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      </g>
      <path d={pocket} fill="var(--ws-paper)" />
      <clipPath id="wscene-pocket">
        <path d={pocket} />
      </clipPath>
      <g clipPath="url(#wscene-pocket)">
        <path d={Array.from({ length: 8 }, (_, i) => `M${12 + i * 12} 78l3.6-6h5l-3.6 6Z`).join("")} fill="#dd5165" />
        <path d={Array.from({ length: 8 }, (_, i) => `M${18 + i * 12} 78l3.6-6h5l-3.6 6Z`).join("")} fill="#5b7fc4" />
      </g>
      <path d="M15 75 45 56M89 75 60 56" {...line("var(--ws-blue)", 1.2)} opacity=".5" />
      <path d={pocket} {...line("var(--ws-blue)")} />
      <g className="wscene__flap-out">
        <path className="wscene__flutter" d={flap} fill="var(--ws-paper2)" stroke="var(--ws-blue)" strokeWidth="1.8" strokeLinejoin="round" />
      </g>
      <g className="wscene__seal">
        <g transform="translate(52 58) scale(.52)">
          <WaxMark seal="heart" />
        </g>
      </g>
    </svg>
  );
}

/** The jar with its lid, and a paper that takes heart, hops and is in. */
function JarScene() {
  const glass = "M44 34C44 38 38 39 38 46V70a9 9 0 0 0 9 9H77a9 9 0 0 0 9-9V46C86 39 80 38 80 34Z";
  return (
    <svg className="wscene wscene--jar" viewBox="0 0 104 84" aria-hidden="true" focusable="false">
      <ellipse cx="62" cy="80" rx="25" ry="2.6" fill="var(--jar-shadow)" />
      <ellipse className="wscene__hop-shadow" cx="18" cy="79.5" rx="10" ry="2" fill="var(--jar-shadow)" />
      <g className="wscene__jar">
        <path d={glass} fill="var(--jar-glass)" />
        <path d="M38 65V70a9 9 0 0 0 9 9H77a9 9 0 0 0 9-9V65a9 8 0 0 1-9 9H47a9 8 0 0 1-9-9Z" fill="var(--jar-thick)" />
        <g strokeWidth="1.3" strokeLinejoin="round">
          <path d="M45 64h15v10H45Z" transform="rotate(-9 52 69)" fill="#fbe9a4" stroke="#cda44b" />
          <path d="M63 65h16v10H63Z" transform="rotate(7 71 70)" fill="#f9cfd1" stroke="#d18089" />
          <path d="M64 65.5 71 71 79 65.5" transform="rotate(7 71 70)" fill="none" stroke="#d18089" />
        </g>
      </g>
      <g className="wscene__hop">
        <g className="wscene__hop-turn">
          <path d="M9 63h19v14H9Z" fill="#ffffff" stroke="#a9b6c9" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9.5 63.5 18.5 71l9-7.5" fill="none" stroke="#a9b6c9" strokeWidth="1.3" strokeLinejoin="round" />
          <path d={HEART} transform="translate(18.5 71.5) scale(.36)" fill="var(--mat-ruby)" />
          <path d="M14 74.5v.1M23 74.5v.1" stroke="var(--ws-dark)" strokeWidth="1.9" strokeLinecap="round" />
        </g>
      </g>
      <g className="wscene__jar">
        {/* the front of the glass, over what falls in */}
        <path d="M38 46V70a9 9 0 0 0 9 9H77a9 9 0 0 0 9-9V46" fill="none" stroke="var(--jar-line)" strokeWidth="1.8" />
        <path d="M44 34C44 38 38 39 38 46M80 34C80 38 86 39 86 46" fill="none" stroke="var(--jar-line)" strokeWidth="1.8" />
        <path d="M43 46v14" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="var(--jar-light)" />
        <path d="M42 33.5a2 2 0 0 1 2-2H80a2 2 0 0 1 0 4H44a2 2 0 0 1-2-2Z" fill="var(--jar-glass)" stroke="var(--jar-line)" strokeWidth="1.5" />
      </g>
      <g className="wscene__lid">
        <g className="wscene__pop">
        <path d="M62 17C56 13 55 9.5 56.5 7.3 58 5.2 61 5.8 62 8 63 5.8 66 5.2 67.5 7.3 69 9.5 68 13 62 17Z" fill="var(--mat-ruby)" stroke="var(--mat-ruby-line)" strokeWidth="1.3" />
        <path d="M43 29C42.5 21 50 16.5 62 16.5S81.5 21 81 29Z" fill="var(--lid)" stroke="var(--lid-line)" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M54 24.5q1.8 1.5 3.6 0M66.4 24.5q1.8 1.5 3.6 0M60.6 25.6q1.4 1.3 2.8 0" {...line("var(--lid-ink)", 1.5)} />
        <path d="M40 30a2.5 2.5 0 0 1 2.5-2.5h39A2.5 2.5 0 0 1 84 30v1.5q-3.67 4.6-7.33 0-3.67 4.6-7.33 0-3.67 4.6-7.33 0-3.67 4.6-7.33 0-3.67 4.6-7.33 0-3.67 4.6-7.33 0Z" fill="var(--rim)" stroke="var(--lid-line)" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
}

const CHOICES = [
  { kind: "note", words: "a note", under: "quick & silly", says: "send a note", Art: NoteScene },
  { kind: "letter", words: "a letter", under: "sealed with wax", says: "write a letter", Art: LetterScene },
  { kind: "jar", words: "their jar", under: "for a grey day", says: "fill your partner’s jar", Art: JarScene },
];

export default function WriteScenes({ name, onWrite }) {
  const [touched, setTouched] = useState(null);
  const timer = useRef(0);
  const touch = (kind) => {
    clearTimeout(timer.current);
    setTouched(kind);
    timer.current = setTimeout(() => setTouched(null), 900);
  };
  return (
    <section className="mail-write" aria-labelledby="mail-write-title" data-soft="write" data-motion-region="">
      <h2 className="mail-title mail-write__title" id="mail-write-title">
        write something for {name} <LogoHeart />
      </h2>
      <div className="mail-write__three">
        {CHOICES.map(({ kind, words, under, says, Art }) => (
          <button
            key={kind}
            type="button"
            className="mail-write__one"
            data-kind={kind}
            data-touched={touched === kind || undefined}
            aria-label={says}
            onPointerDown={() => touch(kind)}
            onClick={() => {
              haptic("light");
              onWrite({ kind });
            }}
          >
            <span className="mail-write__art">
              <Art />
            </span>
            <span className="mail-write__words">{words}</span>
            <span className="mail-write__under">{under}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
/** Our <3, in its two colours, as the last word of the line. */
const LogoHeart = () => (
  <span className="mail-write__heart" aria-label="<3">
    <span>&lt;</span>
    <span>3</span>
  </span>
);
