import { memo } from "react";
import { HEART } from "../../../shared/reactions.js";
import { phoneZone } from "../../../shared/timeZone.js";
import { HALVES } from "./envelopes/play.js";
import { PaperPrint, TopicMark, WaxMark, handOf, stockOf, useArtId } from "./stationery.jsx";
import "./envelopes/envelopes.css";
import { StuckMarks, knownSticker } from "./stickers/Sticker.jsx";
import { pairOf, writerOf } from "./people.js";

// What belongs to the two of them on an envelope: "for you" in the writer's hand, a stamp with the writer's face, the first of
// the stickers they used, an open-when letter's tag, the reader's reaction. The envelopes themselves are one for each paper since
// round 12 (envelopes/, shown by envelopes/Parts.jsx). Here is still the one a dated letter waits in: wrapped in kraft and string
// under a gold seal with its day, the same for every paper, so nothing is given away (its writer sees it in that, tied up the same
// way). All in a 200 x 150 box, whichever way it lies, so a grid of them lines up.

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
/** An opened letter stands in its envelope this wide, its top edge at this height (both in the envelope's own units). */
export const WIDE = 160;
export const PEEK = -28;

const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: phoneZone() });
/** "JAN", "5" for the gold seal. */
export const sealDate = (instant) => {
  if (!instant) return null;
  const parts = Object.fromEntries(short.formatToParts(new Date(instant)).map((part) => [part.type, part.value]));
  return [String(parts.month ?? "").slice(0, 3).toUpperCase(), parts.day ?? ""];
};

/**
 * What an envelope needs to know of its letter, as plain values. `people` (people.js): whose face is on the stamp, and
 * both first letters.
 */
export function lookOf(letter, signature = "", people = null) {
  const topic = letter.kind === "open_when" && !letter.locked ? (letter.whenKey ?? "any") : letter.kind === "birthday" && !letter.locked ? "birthday" : null;
  const writer = people ? writerOf(letter, people) : null;
  // (Held for its day, a letter from the partner hasn't said yet what it looks like.)
  const hidden = letter.locked && letter.body == null;
  return {
    kind: "letter",
    stock: stockOf(letter),
    seal: letter.seal ?? "heart",
    initial: String(letter.signature ?? signature ?? "").trim().slice(0, 1).toLowerCase(),
    topic,
    date: letter.locked ? sealDate(letter.unlockAt) : null,
    pair: people ? pairOf(letter, people).join("|") : null,
    font: hidden ? "hand" : (letter.font ?? "hand"),
    stickers: !hidden && letter.stickers?.length ? letter.stickers : null,
    stamp: writer ? (letter.from === "me" ? "me" : "partner") : null,
    face: writer?.picture ?? null,
    faceInitial: writer?.initial ?? "",
  };
}

/** The same for a little note. */
export const lookOfNote = (note, people) => {
  const writer = writerOf(note, people);
  return { kind: "note", font: note.font, stickers: note.stickers?.length ? note.stickers : null, stamp: note.from === "me" ? "me" : "partner", face: writer?.picture ?? null, faceInitial: writer?.initial ?? "" };
};

const edge = { stroke: "var(--pl)", strokeWidth: 2, strokeLinejoin: "round" };

/** The envelope's back, seen inside once the flap is up. */
export const Back = () => (
  <>
    <path d={BODY} transform="translate(0 2.6)" fill="var(--pl)" opacity=".45" />
    <path d={BODY} fill="var(--pi)" {...edge} />
  </>
);
/** The flap from outside, closed, with whom it's for in the writer's hand. */
export const FlapOut = ({ stock, font = "hand" }) => (
  <>
    <path d={flapOf(stock)} fill="var(--p2)" {...edge} />
    <text className="mail-hand nv-for" data-font={font} style={{ "--hand": handOf(font) }} x="100" y="60" textAnchor="middle">
      for you
    </text>
  </>
);
/** Where the wax sits; the gold one with a day on it is a little bigger. */
export const sealAt = (date) => (date ? "translate(100 94) scale(1.18)" : "translate(100 97) scale(.98)");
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
export function Tag({ topic, seal = [100, 97] }) {
  return (
    <g className="env__tag" transform={seal[0] === 100 && seal[1] === 97 ? undefined : `translate(${seal[0] - 100} ${seal[1] - 97})`}>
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

// ---------- round 3: the stamp, and what's stuck on it ----------

/** A stamp's edge, 27 by 32, bitten all the way round. */
const STAMP_EDGE = (() => {
  const side = (n, dx, dy) => Array.from({ length: n }, () => `l${dx} ${dy}a1.1 1.1 0 0 0 ${dx ? Math.sign(dx) * 2.2 : 0} ${dy ? Math.sign(dy) * 2.2 : 0}l${dx} ${dy}`).join("");
  return `M-13.3-15.75${side(7, 0.8, 0)}${side(8, 0, 0.87)}${side(7, -0.8, 0)}${side(8, 0, -0.87)}Z`;
})();
/** The writer's own stamp: their picture, or their letter. */
function FaceStamp({ stamp, face, initial, id, at = [31, 117] }) {
  return (
    <g className="env__stamp" transform={`translate(${at[0]} ${at[1]}) rotate(-5)`}>
      <path d={STAMP_EDGE} transform="translate(.7 1.2)" fill="#4a2a1c" opacity=".16" />
      <path d={STAMP_EDGE} fill="#fffaf0" stroke="#cdb391" strokeWidth=".6" />
      <clipPath id={`${id}-face`}>
        <rect x="-10.3" y="-12.8" width="20.6" height="25.6" rx="1.2" />
      </clipPath>
      <g clipPath={`url(#${id}-face)`}>
        <rect x="-10.3" y="-12.8" width="20.6" height="25.6" fill={stamp === "me" ? "var(--stamp-me)" : "var(--stamp-them)"} />
        {face ? (
          <image href={face} x="-13" y="-13" width="26" height="26" preserveAspectRatio="xMidYMid slice" />
        ) : (
          <text y="5" textAnchor="middle" className="env__initial">{initial || "♡"}</text>
        )}
      </g>
    </g>
  );
}
/** Where the writer's first stickers go on the outside of the envelope, clear of the seal, the stamp and the tag: x, y, size, turn. */
const SPOTS = [[163, 116, 40, 9], [66, 129, 26, -10], [134, 132, 25, 6]];
const TAGGED = [[66, 128, 27, -8], [124, 132, 23, 8]];
function Outside({ stickers, spots = SPOTS, id }) {
  const known = stickers.filter((s) => knownSticker(s.key));
  return spots.slice(0, known.length).map(([x, y, size = 26, turn = 7], i) => (
    <StuckMarks key={i} stickers={[{ key: known[i].key, x: x / 200, y: y / 200, size: size / 200, turn }]} width={200} id={`${id}-o${i}`} />
  ));
}
/**
 * What belongs to the two of them on one part of a letter's envelope (envelopes/): `what` of "you" (whom it's for), "stamp",
 * "stickers" and "reaction" lies there. `env.spots` says where on it; else it's where it always was. A note's envelope is as it's drawn.
 */
export function Marks({ env, look, id, what, outside = false, reaction = null }) {
  if (look?.kind !== "letter") return null;
  const spots = env.spots ?? {};
  const [x, y, widest = 100] = spots.you ?? [100, 60];
  return (
    <>
      {what.includes("you") && (
        <text className="mail-hand nv-for" data-font={look.font} style={{ "--hand": handOf(look.font), fill: spots.ink }} transform={`translate(${x} ${y}) scale(${Math.min(1, widest / 62).toFixed(3)})`} textAnchor="middle">
          for you
        </text>
      )}
      {what.includes("stamp") && look.stamp && <FaceStamp stamp={look.stamp} face={look.face} initial={look.faceInitial} id={id} at={spots.stamp} />}
      {what.includes("stickers") && outside && look.stickers && <Outside stickers={look.stickers} spots={look.topic ? (spots.tagged ?? TAGGED) : spots.stickers} id={id} />}
      {what.includes("reaction") && reaction && <Sticker reaction={reaction} at={spots.reaction} />}
    </>
  );
}
/** One half of the wax, once it's broken (any other name: all of it); `children`: the whole seal, round 0,0. */
export const WaxHalf = ({ half, id, children }) => !HALVES[half] ? children : (
  <>
    <clipPath id={id}>
      <polygon points={HALVES[half]} />
    </clipPath>
    <g clipPath={`url(#${id})`}>{children}</g>
  </>
);

const Sticker = ({ reaction, at = [163, 117] }) => (
  <g className="env__reaction" transform={`translate(${at[0]} ${at[1]}) rotate(8)`}>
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
 * A letter that waits for its day (every other one: envelopes/Parts.jsx). `look` is lookOf(letter): plain values, so the same
 * letter never draws again. `idle` (only while it's held up, never in the list) lets the tag sway and the wax catch the light
 * now and then.
 */
function EnvelopeArt({ stock = "cream", seal = "heart", initial = "", font = "hand", topic = null, date = null, pair = null, stickers = null, stamp = null, face = null, faceInitial = "", idle = false, className = "" }) {
  const id = useArtId();
  const both = pair?.split("|") ?? null;
  return (
    <svg className={`envelope-art stationery ${className}`.trim()} data-paper={stock} data-idle={idle || undefined} viewBox={BOX} aria-hidden="true" focusable="false">
      <path d={BODY} transform="translate(0 2.6)" fill="var(--pl)" opacity=".45" />
      <Pocket stock={stock} id={id} closed />
      <FlapOut stock={stock} font={font} />
      {date && <String_ />}
      {stamp && <FaceStamp stamp={stamp} face={face} initial={faceInitial} id={id} />}
      {stickers && <Outside stickers={stickers} spots={topic ? TAGGED : SPOTS} id={id} />}
      {topic && <Tag topic={topic} />}
      <g className="env__seal" transform={sealAt(date)}>
        <WaxMark seal={seal} initial={initial} pair={both} date={date} />
      </g>
    </svg>
  );
}
export default memo(EnvelopeArt);
