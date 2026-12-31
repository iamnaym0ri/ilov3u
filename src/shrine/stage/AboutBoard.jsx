// The pinboard is about the person in the frame (lists/72; refs v7 "about mochi"): a small stack of cards with
// the reasons i love you, one at a time (tap for the next), polaroids on a red pin, a butter note of their
// favourites, "amazing at" rosettes, a paper list of how to cheer them up, a speech bubble of things they say,
// tickets of our firsts, and their little wishlist, where they add wishes of their own and their partner ticks
// them off. Round 3's seven have files of their own in pins/: sealed envelopes, a tear-off calendar, a book of
// coupons, a map, a scratch card, a photo strip and a doodle. Each pin is a sealed item; the designer edits and
// removes their own, the person in the frame reacts. Two columns that end together, whatever is on them
// (pins/columns.js); each pin settles in the first time it's seen.
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { mediaUrl } from "../../lib/media.js";
import { ABOUT_LABELS } from "../../../shared/shrine.js";
import { PinHead, Plus, Rotate, RubyHeart, Star, Tick } from "./art.jsx";
import { play, still, turns } from "./items/motion.js";
import { showPencil } from "./Stage.jsx";
import { NARROW, kindOnBoard, useBoard } from "./pins/columns.js";
import { useStirring } from "./pins/stir.js";
import { Countdown } from "./pins/Countdown.jsx";
import { Coupons } from "./pins/Coupons.jsx";
import { Drawing } from "./pins/Drawing.jsx";
import { Envelopes } from "./pins/Envelopes.jsx";
import { Places } from "./pins/Places.jsx";
import { Scratch } from "./pins/Scratch.jsx";
import { Strip } from "./pins/Strip.jsx";
import { whenOf } from "./pins/words.js";
import { cheer, favourite, first, ladybird, polaroid, reason, rosette, says, ticked, wish as wished } from "./taps/board.js";
import "./pins.css";

const possessive = (name) => `${name}’s`;

function Washi({ tone = "lilac" }) {
  return <span className="shrine-washi" data-tone={tone} aria-hidden="true" />;
}

/** Where the editor's live board finds a pin (shrine v3), and whether it's still only an example. */
const spot = (pin) => ({ "data-pin": pin?.id, "data-ghost": pin?.ghost || undefined });

/**
 * "reasons i love you": one at a time, "1 of 24", a tap for the next. The card in front goes to the back of the
 * stack, the next one is already there. As high as its longest reason, so nothing below it ever moves.
 * `line`: the one being written (the editor).
 */
function Reasons({ pin, line = null }) {
  const [turn, setTurn] = useState(0);
  const card = useRef(null);
  const reasons = pin.items.length ? pin.items : pin.text ? [pin.text] : [];
  if (!reasons.length) return null;
  const at = Math.min(line ?? turn, reasons.length - 1);
  const next = () => {
    haptic("light");
    const go = () => setTurn((i) => (i + 1) % reasons.length);
    if (reasons.length < 2) return void (play(card.current, turns([0, -1.2, 0.9, 0]), { duration: 520 }), reason(card.current));
    if (still() || !card.current?.animate) return go();
    play(card.current, [{ transform: "none", opacity: 1 }, { transform: "translate(-34px, -6px) rotate(-5deg)", opacity: 0 }], { duration: 190, easing: "cubic-bezier(.5, 0, .75, 0)", fill: "forwards" }).then(() => {
      go();
      requestAnimationFrame(() => play(card.current, [{ transform: "translateY(7px) scale(.975)", opacity: 0.4 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.22, 1, .36, 1)" }));
      reason(card.current);
    });
  };
  return (
    <button type="button" className="shrine-pin shrine-pin--reasons" {...spot(pin)} data-many={reasons.length > 1 || undefined} onClick={next} aria-label={`reasons i love you, ${at + 1} of ${reasons.length}: ${reasons[at]}. Show the next`}>
      <span ref={card} className="shrine-pin__sheet">
        <span className="shrine-pin__title">
          <RubyHeart className="shrine-pin__bullet" />
          reasons i love you
        </span>
        <span className="shrine-pin__reasons">
          {reasons.map((reason, i) => (
            <span key={i} className="shrine-pin__reason" data-shown={i === at || undefined}>
              {reason}
            </span>
          ))}
        </span>
        {reasons.length > 1 && (
          <span className="shrine-pin__turn" aria-hidden="true">
            {`${at + 1} of ${reasons.length}`}
            <Rotate />
          </span>
        )}
      </span>
    </button>
  );
}

/** Always one column wide and its photo a square, whatever stands beside it (round 3: pins/columns.js). */
function Polaroid({ pin, name }) {
  const [failed, setFailed] = useState(false);
  const hung = useRef(null);
  const src = pin.photo ? mediaUrl(pin.photo, "thumb") : null;
  return (
    <figure ref={hung} className="shrine-pin shrine-pin--polaroid" {...spot(pin)} data-lively="hang" style={{ "--tilt": `${Math.max(-1.7, Math.min(1.7, pin.tilt || -1.4))}deg` }} onClick={() => polaroid(hung.current)}>
      <PinHead className="shrine-pin__pinhead" />
      <span className="shrine-pin__photo">{src && !failed ? <img src={src} alt={pin.text || `${name}`} onError={() => setFailed(true)} draggable={false} /> : null}</span>
      {pin.text && <figcaption>{pin.text}</figcaption>}
    </figure>
  );
}

/** "flower: tulips" as a small word and its answer; a line without a colon stays a line. */
export const factOf = (line) => {
  const [, what, answer] = /^\s*([^:]{1,24}):\s*(.+)$/.exec(line) ?? [];
  return answer ? { what: what.trim(), answer } : { what: null, answer: line };
};
function Favourites({ pin, name }) {
  const last = useRef(-1);
  // The line that was pressed gets underlined; pressed beside them, the next one.
  const press = (event) => {
    const lines = [...event.currentTarget.querySelectorAll("li")];
    const at = event.target.closest("li");
    last.current = at ? lines.indexOf(at) : (last.current + 1) % lines.length;
    favourite(event.currentTarget, lines[last.current]);
  };
  return (
    <section onClick={press} className="shrine-pin shrine-pin--favourites" {...spot(pin)} aria-label={`${possessive(name)} favourites`}>
      <Washi tone="dusk" />
      <h3>{possessive(name)} favourites</h3>
      <ul>
        {pin.items.map((line, i) => {
          const { what, answer } = factOf(line);
          return (
            <li key={i}>
              {what && <small>{what}</small>}
              <span>{answer}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------- amazing at ----------

const BUMPS = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2;
  return [50 + 38 * Math.cos(a), 46 + 38 * Math.sin(a)];
});
const INKS = ["gold", "dusk", "blush", "lilac", "mint"];
/** A rosette: two ribbon ends, a scalloped edge, a paper middle with a thin ring. */
function Rosette({ k }) {
  return (
    <svg className="shrine-sticker__edge" viewBox="0 0 100 104" aria-hidden="true">
      <g fill={`var(--i-${k}-3)`} stroke={`var(--i-${k}-4)`} strokeWidth="1.8" strokeLinejoin="round">
        <path d="M34 74L24 101L35.4 96.6L42.6 103L50 80Z" />
        <path d="M66 74L76 101L64.6 96.6L57.4 103L50 80Z" />
      </g>
      <g fill={`var(--i-${k}-4)`}>
        {BUMPS.map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r="9.4" />
        ))}
      </g>
      <g fill={`var(--i-${k}-2)`}>
        {BUMPS.map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r="7.6" />
        ))}
        <circle cx="50" cy="46" r="40" />
      </g>
      <circle cx="50" cy="46" r="34.6" fill="var(--i-paper-2)" stroke={`var(--i-${k}-4)`} strokeWidth="1.6" />
    </svg>
  );
}

/** A line fits a round sticker on two short lines at most; a longer one is a pill (refs v7). */
export const stickerShape = (line) => {
  const text = String(line ?? "").trim();
  const longest = Math.max(0, ...text.split(/\s+/).map((word) => [...word].length));
  return [...text].length <= 20 && longest <= 11 ? "round" : "pill";
};

let ruler = null;
let face = null;
const fits = new Map(); // line → how it stands, once the hand is there
/**
 * How a line stands in a rosette: `{ size, rows }`, the biggest size (17 px at most) at which every word stays
 * whole and it takes two rows at most. (Two rows reach nearer the round edge, so they have a little less room.)
 */
export function stickerFit(line) {
  const known = fits.get(line);
  if (known) return known;
  const fit = fitting(line);
  if (globalThis.document?.fonts?.status === "loaded") fits.set(line, fit);
  return fit;
}
function fitting(line) {
  const words = String(line ?? "").trim().split(/\s+/);
  ruler ??= globalThis.document?.createElement?.("canvas")?.getContext?.("2d") ?? null;
  face ||= globalThis.getComputedStyle?.(document.documentElement).getPropertyValue("--font-hand") || null;
  if (ruler) ruler.font = `700 100px ${face ?? "sans-serif"}`;
  const wide = (text) => (ruler ? ruler.measureText(text).width / 100 : [...text].length * 0.56);
  for (let size = 17; size > 10; size -= 0.5) {
    if (wide(words.join(" ")) * size <= 56) return { size, rows: 1 };
    let rows = 1;
    let row = "";
    for (const word of words) {
      const next = row ? `${row} ${word}` : word;
      if (wide(next) * size <= 50) row = next;
      else [rows, row] = [rows + 1, word];
    }
    if (rows === 2 && words.every((word) => wide(word) * size <= 50)) return { size, rows };
  }
  return { size: 10.5, rows: 2 };
}

/** "amazing at": rosettes, each in its own ink, with a heart or a star. Tapped, one spins and is crowned. */
function Amazing({ pin }) {
  // measured again once the hand has arrived
  const [, ready] = useState(false);
  useEffect(() => void globalThis.document?.fonts?.ready.then(() => ready(true)), []);
  // rosettes first, then what is too long for one
  const lines = [...pin.items].sort((a, b) => stickerShape(b).localeCompare(stickerShape(a)));
  return (
    <section className="shrine-pin shrine-pin--amazing" {...spot(pin)} aria-label="amazing at">
      <h3>amazing at</h3>
      <ul>
        {lines.map((line, i) => {
          const shape = stickerShape(line);
          const fit = shape === "round" ? stickerFit(line) : null;
          return (
            <li key={i} className="shrine-sticker" data-shape={shape} data-lively="wave" onClick={(event) => rosette(event.currentTarget, INKS[i % INKS.length])} style={{ "--tilt": `${i % 2 ? 4 : -4}deg`, ...(fit ? { fontSize: fit.size } : {}) }}>
              {shape === "round" && <Rosette k={INKS[i % INKS.length]} />}
              {fit?.rows !== 2 && (i % 2 ? <RubyHeart className="shrine-sticker__mark" /> : <Star className="shrine-sticker__mark" />)}
              <span className="shrine-sticker__text">{line}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Says({ pin, name }) {
  const lines = pin.items.length ? pin.items : pin.text ? [pin.text] : [];
  return (
    <section onClick={(event) => says(event.currentTarget)} className="shrine-pin shrine-pin--says" {...spot(pin)} aria-label={`things ${name} says`}>
      <h3>{`things ${name} says`}</h3>
      {lines.map((line, i) => (
        <blockquote key={i}>{line}</blockquote>
      ))}
      <svg className="shrine-pin__tail" viewBox="0 0 26 16" aria-hidden="true" focusable="false">
        <path d="M2 0C4 7 3 11 1.4 14.6C9 13.4 16 8.6 20 0" />
      </svg>
    </section>
  );
}

/**
 * One row of a paper list: its box (the ✓ sits inside it once ticked) and its words, the same on
 * both phones; only the designer can tick. One rule under each row follows the words at any size.
 */
function Row({ text, done, onTick, label, wish }) {
  const box = useRef(null);
  const inner = (
    <>
      <span ref={box} className="shrine-pin__box" aria-hidden="true">
        <Tick />
      </span>
      <span className="shrine-pin__text">
        {text}
        <i className="shrine-pin__strike" aria-hidden="true" />
      </span>
    </>
  );
  return onTick ? (
    <button
      type="button"
      onClick={() => {
        haptic("light");
        play(box.current, [{ transform: "none" }, { transform: "scale(.84)", offset: 0.25 }, { transform: "scale(1.14)", offset: 0.6 }, { transform: "none" }], { duration: 380 });
        if (!done) ticked(box.current, wish);
        onTick();
      }}
      aria-pressed={Boolean(done)}
      aria-label={label}
    >
      {inner}
    </button>
  ) : (
    // (seq 327, point 4): on one's own shrine a wish is read, not changed: VoiceOver says the wish and whether
    // it's ticked as one line, and offers nothing to do (no checkbox, so no "double-tap to toggle").
    // role="text" is WebKit's: it reads its words as one element.
    <span role="text" aria-label={`${label ?? text}, ${done ? "ticked" : "not ticked yet"}`}>
      {inner}
    </span>
  );
}

/** A paper list: the cheer-up list or the wishlist (with the person's own wishes under it). */
function PaperList({ pin, name, title, tape = "lilac", wishes = [], designer, own, actions }) {
  const [wish, setWish] = useState(null);
  const done = new Set(pin?.done ?? []);
  const none = !(pin?.items ?? []).length && !wishes.length;
  const cheers = pin?.about === "cheer";
  const press = (event) => {
    if (event.target.closest("button, input, form")) return;
    if (cheers) cheer(event.currentTarget);
    else if (!none) wished(event.currentTarget, event.target.closest("li"));
  };
  return (
    <section onClick={press} className="shrine-pin shrine-pin--list" {...spot(pin)} aria-label={title}>
      <Washi tone={tape} />
      <h3>{title}</h3>
      {none && own && <p className="shrine-pin__hint">small things you’d love, for them to find</p>}
      {!none && (
        <ol>
          {(pin?.items ?? []).map((line, i) => (
            <li key={i} data-done={done.has(i) || undefined}>
              <Row wish={!cheers} text={line} done={done.has(i)} onTick={designer ? () => actions.tickLine(pin.id, i, !done.has(i)) : null} />
            </li>
          ))}
          {wishes.map((w) => (
            <li key={w.id} className="shrine-pin__wish" data-done={w.ticked || undefined}>
              <Row wish text={w.text} done={w.ticked} onTick={designer ? () => actions.tickWish(w.id, !w.ticked) : null} label={designer ? `${name}’s wish: ${w.text}. ${w.ticked ? "Untick" : "Tick it off"}` : null} />
            </li>
          ))}
        </ol>
      )}
      {own &&
        (wish === null ? (
          <button type="button" className="shrine-pin__add-wish" onClick={() => setWish("")}>
            <Plus /> add a wish
          </button>
        ) : (
          <form
            className="shrine-pin__wish-form"
            onSubmit={async (event) => {
              event.preventDefault();
              await actions.addWish(wish);
              setWish(null);
            }}
          >
            <input value={wish} maxLength={140} onChange={(event) => setWish(event.target.value)} aria-label="Your wish" autoFocus />
            <button type="submit" className="shrine-pin__add-wish">
              add
            </button>
          </form>
        ))}
    </section>
  );
}

/** "our firsts" (request 445 B1, the eighth pin): little ticket stubs, one per first; a tap brings the conductor. */
function Firsts({ pin }) {
  const firsts = pin.items.length ? pin.items : pin.text ? [pin.text] : [];
  if (!firsts.length) return null;
  return (
    <section className="shrine-pin shrine-pin--firsts" {...spot(pin)} aria-label="our firsts">
      <h3>our firsts</h3>
      <ul>
        {firsts.map((line, i) => (
          <li key={i}>
            <button type="button" className="shrine-ticket" onClick={(event) => first(event.currentTarget)}>
              <span className="shrine-ticket__no" aria-hidden="true">{`no. ${i + 1}`}</span>
              <span className="shrine-ticket__text">{line}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** An older generic pin (5b): a plain paper note, so nothing pinned before goes missing. */
function OldNote({ pin }) {
  if (!pin.text) return null;
  return (
    <section onClick={(event) => ladybird(event.currentTarget)} className="shrine-pin shrine-pin--note" {...spot(pin)}>
      <p>{pin.text}</p>
    </section>
  );
}

/** New ones that have dropped onto the board already: moved to the other column, they only glide. */
const landed = new Set();
/**
 * One pin, by what it's about. Just placed (still this phone's own copy, request 445 A5; in the editor, one that is
 * being made), it drops onto the board with a little bounce (request 445 B1). The slot around it is no box of its own
 * (`display: contents`): it only hands down how much blank paper it gets at its foot (pins/columns.js).
 */
function Pin({ more = 0, ...props }) {
  const { id } = props.pin;
  const [fresh] = useState(() => typeof id === "string" && /^(local|new)-/.test(id) && !landed.has(id));
  useEffect(() => void landed.add(id), [id]);
  return (
    <div className={fresh ? "shrine-slot shrine-pin-new" : "shrine-slot"} style={more ? { "--more": `${more}px` } : undefined}>
      <PinBody {...props} />
    </div>
  );
}

function PinBody({ pin, name, designer, own, wishes, actions, focus, editing, front }) {
  if (pin.type === "photo") return <Polaroid pin={pin} name={name} />;
  const at = spot(pin);
  switch (pin.about) {
    case "reasons":
      return <Reasons pin={pin} line={focus?.id === pin.id ? focus.line : null} />;
    case "favourites":
      return <Favourites pin={pin} name={name} />;
    case "amazing":
      return <Amazing pin={pin} />;
    case "says":
      return <Says pin={pin} name={name} />;
    case "cheer":
      return <PaperList pin={pin} name={name} title={`how to cheer ${name} up`} tape="red" designer={designer} actions={actions} />;
    case "firsts":
      return <Firsts pin={pin} />;
    case "wishlist":
      return <PaperList pin={pin} name={name} title={own ? "my little wishlist" : `${possessive(name)} little wishlist`} wishes={wishes} designer={designer} own={own} actions={actions} />;
    case "openwhen":
      return pin.items.length ? <Envelopes pin={pin} own={own} spot={at} /> : null;
    case "countdown":
      return pin.date || pin.ghost ? <Countdown pin={pin} spot={at} editing={editing} front={front} /> : null;
    case "coupons":
      return pin.items.length ? <Coupons pin={pin} own={own} actions={actions} spot={at} /> : null;
    case "places":
      return pin.items.length ? <Places pin={pin} spot={at} /> : null;
    case "scratch":
      return pin.items.length ? <Scratch key={pin.items[0]} pin={pin} own={own} spot={at} /> : null;
    case "strip":
      return pin.photos?.length || pin.ghost ? <Strip pin={pin} name={name} spot={at} /> : null;
    case "drawing":
      return pin.ink?.length ? <Drawing pin={pin} name={name} own={own} spot={at} editing={editing} front={front} /> : null;
    default:
      return <OldNote pin={pin} />;
  }
}

/** The order on the board: the reasons across the top, then the rest as they were pinned. */
export function boardOrder(pins) {
  const reasons = pins.filter((p) => p.about === "reasons");
  return { strip: reasons, rest: pins.filter((p) => p.about !== "reasons") };
}

/** Whether there is anything to see of it. (One that says nothing, or that this phone doesn't know, takes no place.) */
const shows = (pin) => {
  if (pin.ghost || pin.type === "photo") return true;
  if (pin.about === "countdown") return Boolean(pin.date);
  if (pin.about === "strip") return Boolean(pin.photos?.length);
  if (pin.about === "drawing") return Boolean(pin.ink?.length);
  if (["openwhen", "coupons", "places", "scratch"].includes(pin.about)) return pin.items.length > 0;
  return Boolean(pin.about) || Boolean(pin.text);
};

/** About how tall a pin is in its column, in px (rows of 17 to 24 letters): until it's drawn and can be measured. */
function tallness(pin) {
  const rows = (lines, letters, row) => lines.reduce((sum, line) => sum + Math.max(1, Math.ceil([...String(line)].length / letters)) * row, 0);
  if (pin.type === "photo") return 190 + (pin.text ? 30 : 0);
  switch (pin.about) {
    case "favourites":
      return 62 + rows(pin.items, 19, 28);
    case "amazing":
      return 42 + Math.ceil(pin.items.filter((l) => stickerShape(l) === "round").length / 2) * 100 + pin.items.filter((l) => stickerShape(l) === "pill").length * 48;
    case "says":
      return 66 + rows(pin.items, 18, 26);
    case "cheer":
    case "wishlist":
      return 60 + rows(pin.items, 17, 40) + rows((pin.wishes ?? []).map((w) => w.text), 17, 40) + (pin.adds ? 48 : 0) + (pin.adds && !pin.items.length && !(pin.wishes ?? []).length ? 48 : 0);
    case "firsts":
      return 56 + rows(pin.items, 13, 50);
    case "openwhen":
      return 30 + rows(pin.items.map((line) => whenOf(line).when), 18, 24) + pin.items.length * 56;
    case "countdown":
      return 206;
    case "coupons":
      return 64 + pin.items.length * 54;
    case "places":
      return 60 + pin.items.length * 62;
    case "scratch":
      return 206;
    case "strip":
      return 24 + (pin.photos?.length || 3) * 134 + (pin.items.length ? 28 : 0);
    case "drawing":
      return 186;
    default:
      return 32 + rows([pin.text], 20, 24);
  }
}

/** Pins this phone has seen since the app opened: they never settle in twice. */
const seen = new Set();
/** What isn't in sight yet waits a little lower, and settles as it comes in, neighbours one after the other. */
function useSettling(root, key, on) {
  useLayoutEffect(() => {
    const board = root.current;
    if (!board || !on || still() || typeof IntersectionObserver === "undefined") return undefined;
    const waiting = [...board.querySelectorAll(".shrine-pin")].filter((node) => {
      const id = node.dataset.pin ?? "list";
      if (seen.has(`${board.dataset.of} ${id}`)) return false;
      if (node.getBoundingClientRect().top < window.innerHeight) return void seen.add(`${board.dataset.of} ${id}`);
      return true;
    });
    waiting.forEach((node) => node.setAttribute("data-wait", ""));
    let last = 0;
    const watcher = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          watcher.unobserve(target);
          seen.add(`${board.dataset.of} ${target.dataset.pin ?? "list"}`);
          const now = performance.now();
          last = Math.max(now, last + 55);
          setTimeout(() => target.removeAttribute("data-wait"), last - now);
        }
      },
      { rootMargin: "0px 0px 5% 0px" },
    );
    waiting.forEach((node) => watcher.observe(node));
    return () => {
      watcher.disconnect();
      waiting.forEach((node) => node.removeAttribute("data-wait"));
    };
  }, [root, key, on]);
}

/**
 * The board. `front`: this shrine is the one in front. The editor's live board only: `editing`, and `focus`,
 * the pin being changed there (`{ id, line }`), and `onLaid`, told when the cards stand somewhere else.
 */
export const AboutBoard = memo(function AboutBoard({ pins, wishes, name, designer, own, actions, onAdd, editing = false, focus = null, front = true, onLaid = null }) {
  const root = useRef(null);
  const grid = useRef(null);
  const { strip, rest } = useMemo(() => boardOrder(pins.filter(shows)), [pins]);
  // The person's own wishes need a list to sit on: theirs makes one when the designer hasn't.
  const wishOnly = !pins.some((p) => p.about === "wishlist") && (wishes.length > 0 || own);
  const cards = useMemo(
    () => [...rest.map((pin) => (pin.about === "wishlist" ? { ...pin, wishes, adds: own } : pin)), ...(wishOnly ? [{ id: "list", about: "wishlist", items: [], wishes, adds: own, bare: true }] : [])],
    [rest, wishes, own, wishOnly],
  );
  const { sides, tail, fill } = useBoard(grid, cards, tallness, front, onLaid);
  const laid = [strip, ...sides, [tail]].map((list) => list.map((card) => card?.id).join(" ")).join("|");
  useSettling(root, laid, front && !editing);
  useStirring(root, front && !editing, laid);
  const byId = new Map(rest.map((pin) => [pin.id, pin]));
  const draw = useCallback(
    (card, more = 0) =>
      card.bare ? (
        <div key="list" className="shrine-slot" style={more ? { "--more": `${more}px` } : undefined}>
          <PaperList pin={null} name={name} title={own ? "my little wishlist" : `${possessive(name)} little wishlist`} wishes={wishes} designer={designer} own={own} actions={actions} />
        </div>
      ) : (
        <Pin key={card.id} more={more} pin={byId.get(card.id)} name={name} designer={designer} own={own} wishes={wishes} actions={actions} editing={editing} front={front} />
      ),
    [pins, wishes, name, designer, own, actions, editing, front], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // One card alone: paper takes the width it's given, everything else stays one column wide, in the middle.
  const alone = cards.length === 1 ? (NARROW.has(kindOnBoard(cards[0])) ? "narrow" : "wide") : undefined;
  return (
    <section ref={root} className="shrine-board" id={front && !editing ? "shrine-board" : undefined} data-of={own ? "mine" : "theirs"} aria-label={`about ${name}`}>
      <header className="shrine-board__head">
        <h2>{`about ${name}`}</h2>
        {designer && onAdd && (
          <button type="button" className="shrine-board__add" onClick={onAdd} aria-label={`Pin something about ${name}`}>
            <Plus />
          </button>
        )}
      </header>
      {pins.length === 0 && !wishOnly ? (
        designer ? (
          <Empty name={name} editing={editing} />
        ) : (
          <p className="shrine-board__none">nothing pinned yet</p>
        )
      ) : (
        <>
          {strip.map((pin) => (
            <Pin key={pin.id} pin={pin} name={name} designer={designer} own={own} wishes={wishes} actions={actions} focus={focus} />
          ))}
          <div ref={grid} className="shrine-board__grid" data-alone={alone}>
            {sides.map((list, i) => list.length > 0 && (
              <div key={i} className="shrine-board__side" style={{ gap: fill[i].gap, ...(fill[i].lead ? { paddingTop: fill[i].lead } : {}) }}>
                {list.map((card) => draw(card, fill[i].more[card.id]))}
              </div>
            ))}
            {tail && (
              <div key="tail" className="shrine-board__side shrine-board__tail">
                {draw(tail)}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
});

/** Nothing pinned yet: three cards that could be there, laid out as they would be; a tap shows the pencil. */
function Empty({ name, editing }) {
  return (
    <button type="button" className="shrine-board__empty" onClick={editing ? undefined : showPencil}>
      <span className="shrine-board__ghosts" aria-hidden="true">
        <i>
          <RubyHeart />
        </i>
        <i>
          <Star />
        </i>
        <i>
          <Tick />
        </i>
      </span>
      <strong>{`reasons you love ${name}, what they’re amazing at, their little wishes`}</strong>
      {!editing && <small>the pencil, top left, pins them here</small>}
    </button>
  );
}

export { ABOUT_LABELS };
