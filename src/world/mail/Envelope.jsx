import { memo } from "react";
import { HEART } from "../../../shared/reactions.js";
import { phoneZone } from "../../../shared/timeZone.js";
import { PaperPrint, TopicMark, WaxMark, stockOf, useArtId } from "./stationery.jsx";

// The envelopes of notes & letters, drawn flat from a few parts that the opening (LetterScene.jsx) moves
// one by one: back and lining, the flap's two sides, the pocket, the seal. Sealed: closed under its writer's own
// wax. Opened: the flap up and the letter peeking out, the reader's reaction stuck on the pocket. An
// open-when letter wears a tag saying what it's for; a dated one is wrapped in kraft and string under a
// gold seal with its day. All in a 200 x 150 box, whichever way it lies, so a grid of them lines up.

export const BOX = "0 0 200 150";
const BODY = "M14 32H186a8 8 0 0 1 8 8V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V40a8 8 0 0 1 8-8Z";
const POCKET = "M6 43C6 37 9 36 13 39L90 95C96 100 104 100 110 95L187 39C191 36 194 37 194 43V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z";
const FLAP = "M13 32H187C194 32 195 37 190 41L110 99C104 104 96 104 90 99L10 41C5 37 6 32 13 32Z";
/** The flap torn by hand (the deckled paper). */
const TORN = (() => {
  const side = (x0, y0, x1, y1, n) =>
    Array.from({ length: n }, (_, i) => {
      const t = (i + 1) / n;
      const off = Math.sin(i * 2.4) * 1.2 + Math.sin(i * 5.1) * 0.8;
      return `${(x0 + (x1 - x0) * t + off * 0.6).toFixed(1)} ${(y0 + (y1 - y0) * t + off).toFixed(1)}`;
    }).join("L");
  return `M13 32H187C194 32 195 36 192 39L${side(192, 39, 104, 101, 17)}L${side(96, 101, 8, 39, 17)}C5 36 6 32 13 32Z`;
})();
const flapOf = (stock) => (stock === "deckle" ? TORN : FLAP);
/** How far the open flap leans back when the envelope lies in the list. */
export const LEAN = 0.42;

const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: phoneZone() });
/** "JAN", "5" for the gold seal. */
export const sealDate = (instant) => {
  if (!instant) return null;
  const parts = Object.fromEntries(short.formatToParts(new Date(instant)).map((part) => [part.type, part.value]));
  return [String(parts.month ?? "").slice(0, 3).toUpperCase(), parts.day ?? ""];
};

/** What an envelope needs to know of its letter. */
export function lookOf(letter, signature = "") {
  const topic = letter.kind === "open_when" && !letter.locked ? (letter.whenKey ?? "any") : letter.kind === "birthday" && !letter.locked ? "birthday" : null;
  return { stock: stockOf(letter), seal: letter.author === "mascot" ? "gold" : (letter.seal ?? "heart"), initial: String(letter.signature ?? signature ?? "").trim().slice(0, 1).toLowerCase(), topic, date: letter.locked ? sealDate(letter.unlockAt) : null };
}

const edge = { stroke: "var(--pl)", strokeWidth: 2, strokeLinejoin: "round" };

/** The envelope's back, seen inside once the flap is up. */
export const Back = () => (
  <>
    <path d={BODY} transform="translate(0 2.6)" fill="var(--pl)" opacity=".45" />
    <path d={BODY} fill="var(--pi)" {...edge} />
  </>
);
/** The flap from outside, closed. */
export const FlapOut = ({ stock }) => <path d={flapOf(stock)} fill="var(--p2)" {...edge} />;
/** The flap's lining, standing open: hinged on the same edge. */
export const FlapIn = ({ stock }) => (
  <g transform="translate(0 64) scale(1 -1)">
    <path d={flapOf(stock)} fill="var(--pi)" {...edge} />
    <path d="M26 39 98 91a4 4 0 0 0 4 0L174 39" fill="none" stroke="var(--p2)" strokeWidth="1.6" strokeLinecap="round" opacity=".55" />
  </g>
);
/** The pocket in front of the letter, with the paper's own print. */
export function Pocket({ stock, id, closed = false }) {
  const d = closed ? BODY : POCKET;
  return (
    <>
      <clipPath id={`${id}-pocket`}>
        <path d={d} />
      </clipPath>
      <path d={d} fill="var(--p)" />
      <g clipPath={`url(#${id}-pocket)`}>
        <g transform="translate(6 32)">
          <PaperPrint paper={stock} w={188} h={114} id={id} />
        </g>
      </g>
      <path d="M10 143 86 89M190 143 114 89" fill="none" stroke="var(--pl)" strokeWidth="1.5" strokeLinecap="round" opacity=".55" />
      <path d={d} fill="none" {...edge} />
    </>
  );
}

/** The tag of an open-when letter (or a birthday one), hung from the seal by its string. */
export function Tag({ topic }) {
  return (
    <g className="env__tag">
      <path d="M113 104C128 100 141 98 151 101" fill="none" stroke="var(--tag-line)" strokeWidth="1.6" strokeLinecap="round" />
      <g className="env__tag-swing">
        <g transform="translate(151 101) rotate(8)">
          <path d="M-8-3 0-8 8-3Q15 0 15 7V33a5 5 0 0 1-5 5H-10a5 5 0 0 1-5-5V7Q-15 0-8-3Z" fill="var(--tag-paper)" stroke="var(--tag-line)" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cy="1" r="2.4" fill="var(--p)" stroke="var(--tag-line)" strokeWidth="1.4" />
          <g transform="translate(0 20.5)">
            {topic === "birthday" ? (
              <g fill="none" stroke="var(--tag-ink)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M-8 8V1.5a2 2 0 0 1 2-2H6a2 2 0 0 1 2 2V8Z" fill="var(--tag-rose)" />
                <path d="M-8 3.5q2.7 2 5.3 0t5.3 0T8 3.5M0-.5V-5M0-8.8q2 2 0 3.8-2-1.8 0-3.8Z" fill="none" />
              </g>
            ) : (
              <TopicMark topic={topic} scale={0.98} />
            )}
          </g>
        </g>
      </g>
    </g>
  );
}

/** The string around a letter that waits for its day. */
const String_ = () => (
  <g className="env__string" fill="none" stroke="var(--pb)" strokeWidth="2.2" strokeLinecap="round">
    <path d="M6 94C40 97 66 96 100 94 134 96 160 97 194 94" />
    <path d="M100 32C98 56 99 74 100 94 101 114 99 130 100 146" />
  </g>
);

/** The letter's top, as it shows above the pocket. */
export const Peek = ({ stock }) => (
  <g className="env__peek">
    <path d="M30 12a4 4 0 0 1 4-4H166a4 4 0 0 1 4 4V110H30Z" fill="var(--p2)" stroke="var(--pl)" strokeWidth="1.8" strokeLinejoin="round" />
    <path d={`M${stock === "lined" ? 48 : 44} 25H104M44 39H156M44 53H138M44 67H120`} stroke="var(--pm)" strokeWidth="3" strokeLinecap="round" opacity=".3" />
  </g>
);

const Sticker = ({ reaction }) => (
  <g className="env__reaction" transform="translate(163 117) rotate(8)">
    <circle r="16" fill="var(--surface)" stroke="var(--pl)" strokeWidth="1.6" />
    {reaction === HEART ? (
      <path d="M0 8.5c-8-5.2-10.3-10.3-7.8-13.4 2-2.6 5.8-2.1 7.8 1 2-3.1 5.8-3.6 7.8-1 2.5 3.1.2 8.2-7.8 13.4Z" fill="var(--mat-ruby)" />
    ) : (
      <text y="6.5" textAnchor="middle" className="env__emoji">
        {reaction}
      </text>
    )}
  </g>
);

/**
 * One envelope lying in the section. `look` is lookOf(letter): plain values, so the same letter never
 * draws again. `idle` lets the tag sway and the wax catch the light now and then.
 */
function EnvelopeArt({ stock = "cream", seal = "heart", initial = "", topic = null, date = null, open = false, reaction = null, idle = false, className = "" }) {
  const id = useArtId();
  return (
    <svg className={`envelope-art stationery ${className}`.trim()} data-paper={stock} data-open={open || undefined} data-idle={idle || undefined} viewBox={BOX} aria-hidden="true" focusable="false">
      {open ? (
        <>
          <g transform={`translate(0 32) scale(1 ${LEAN}) translate(0 -32)`}>
            <FlapIn stock={stock} />
          </g>
          <Back />
          <Peek stock={stock} />
          <Pocket stock={stock} id={id} />
          {reaction && <Sticker reaction={reaction} />}
        </>
      ) : (
        <>
          <path d={BODY} transform="translate(0 2.6)" fill="var(--pl)" opacity=".45" />
          <Pocket stock={stock} id={id} closed />
          <FlapOut stock={stock} />
          {date && <String_ />}
          {topic && <Tag topic={topic} />}
          <g className="env__seal" transform={date ? "translate(100 94) scale(1.18)" : "translate(100 97) scale(.98)"}>
            <WaxMark seal={seal} initial={initial} date={date} />
          </g>
        </>
      )}
    </svg>
  );
}
export default memo(EnvelopeArt);
