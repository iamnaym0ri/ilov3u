// The pinboard is about the person in the frame (lists/72; refs v7 "about mochi"): a small stack of cards with
// the reasons i love you, one at a time (tap for the next), polaroids on a red pin, a butter note of their
// favourites, "amazing at" rosettes, a paper list of how to cheer them up, a speech bubble of things they say,
// tickets of our firsts, and their little wishlist, where they add wishes of their own and their partner ticks
// them off. Each pin is a sealed item; the designer edits and removes their own, the person in the frame
// reacts. Two columns that end together, whatever is on them; each pin settles in the first time it's seen.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { mediaUrl } from "../../lib/media.js";
import { ABOUT_LABELS } from "../../../shared/shrine.js";
import { PinHead, Plus, Rotate, RubyHeart, Star, Tick } from "./art.jsx";
import { play, still, turns } from "./items/motion.js";
import { showPencil } from "./Stage.jsx";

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
    if (reasons.length < 2) return void play(card.current, turns([0, -1.2, 0.9, 0]), { duration: 520 });
    if (still() || !card.current?.animate) return go();
    play(card.current, [{ transform: "none", opacity: 1 }, { transform: "translate(-34px, -6px) rotate(-5deg)", opacity: 0 }], { duration: 190, easing: "cubic-bezier(.5, 0, .75, 0)", fill: "forwards" }).then(() => {
      go();
      requestAnimationFrame(() => play(card.current, [{ transform: "translateY(7px) scale(.975)", opacity: 0.4 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.22, 1, .36, 1)" }));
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

function Polaroid({ pin, name }) {
  const [failed, setFailed] = useState(false);
  const hung = useRef(null);
  const src = pin.photo ? mediaUrl(pin.photo, "thumb") : null;
  return (
    <figure ref={hung} className="shrine-pin shrine-pin--polaroid" {...spot(pin)} data-lively="hang" style={{ "--tilt": `${pin.tilt || -1.4}deg` }} onClick={() => play(hung.current, turns([0, 3.4, -2.6, 1.6, -0.7, 0]), { duration: 1300 })}>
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
  return (
    <section className="shrine-pin shrine-pin--favourites" {...spot(pin)} aria-label={`${possessive(name)} favourites`}>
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
/**
 * How a line stands in a rosette: `{ size, rows }`, the biggest size (17 px at most) at which every word stays
 * whole and it takes two rows at most. (Two rows reach nearer the round edge, so they have a little less room.)
 */
export function stickerFit(line) {
  const words = String(line ?? "").trim().split(/\s+/);
  ruler ??= globalThis.document?.createElement?.("canvas")?.getContext?.("2d") ?? null;
  const face = globalThis.getComputedStyle?.(document.documentElement).getPropertyValue("--font-hand") || "sans-serif";
  if (ruler) ruler.font = `700 100px ${face}`;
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

/** "amazing at": rosettes, each in its own ink, with a heart or a star. Tapped, one turns once and settles. */
function Amazing({ pin }) {
  // measured again once the hand has arrived
  const [, ready] = useState(false);
  useEffect(() => void globalThis.document?.fonts?.ready.then(() => ready(true)), []);
  // rosettes first, then what is too long for one
  const lines = [...pin.items].sort((a, b) => stickerShape(b).localeCompare(stickerShape(a)));
  const wave = (event) => {
    haptic("light");
    play(event.currentTarget, turns([0, -13, 10, -6, 3, 0], ""), { duration: 900 });
  };
  return (
    <section className="shrine-pin shrine-pin--amazing" {...spot(pin)} aria-label="amazing at">
      <h3>amazing at</h3>
      <ul>
        {lines.map((line, i) => {
          const shape = stickerShape(line);
          const fit = shape === "round" ? stickerFit(line) : null;
          return (
            <li key={i} className="shrine-sticker" data-shape={shape} data-lively="wave" onClick={wave} style={{ "--tilt": `${i % 2 ? 4 : -4}deg`, ...(fit ? { fontSize: fit.size } : {}) }}>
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
    <section className="shrine-pin shrine-pin--says" {...spot(pin)} aria-label={`things ${name} says`}>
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
function Row({ text, done, onTick, label }) {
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
  return (
    <section className="shrine-pin shrine-pin--list" {...spot(pin)} aria-label={title}>
      <Washi tone={tape} />
      <h3>{title}</h3>
      {none && own && <p className="shrine-pin__hint">small things you’d love, for them to find</p>}
      {!none && (
        <ol>
          {(pin?.items ?? []).map((line, i) => (
            <li key={i} data-done={done.has(i) || undefined}>
              <Row text={line} done={done.has(i)} onTick={designer ? () => actions.tickLine(pin.id, i, !done.has(i)) : null} />
            </li>
          ))}
          {wishes.map((w) => (
            <li key={w.id} className="shrine-pin__wish" data-done={w.ticked || undefined}>
              <Row text={w.text} done={w.ticked} onTick={designer ? () => actions.tickWish(w.id, !w.ticked) : null} label={designer ? `${name}’s wish: ${w.text}. ${w.ticked ? "Untick" : "Tick it off"}` : null} />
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

/** "our firsts" (request 445 B1, the eighth pin): little ticket stubs, one per first; a tap makes one flutter. */
function Firsts({ pin }) {
  const firsts = pin.items.length ? pin.items : pin.text ? [pin.text] : [];
  if (!firsts.length) return null;
  return (
    <section className="shrine-pin shrine-pin--firsts" {...spot(pin)} aria-label="our firsts">
      <h3>our firsts</h3>
      <ul>
        {firsts.map((line, i) => (
          <li key={i}>
            <button type="button" className="shrine-ticket" onClick={(event) => (haptic("light"), play(event.currentTarget, turns([0, -3, 2.4, -1.4, 0]), { duration: 700 }))}>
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
    <section className="shrine-pin shrine-pin--note" {...spot(pin)}>
      <p>{pin.text}</p>
    </section>
  );
}

/**
 * One pin, by what it's about. Just placed (still this phone's own copy, request 445 A5), it settles
 * onto the board with a little bounce (request 445 B1); `display: contents` keeps the board's layout.
 */
function Pin(props) {
  const fresh = typeof props.pin.id === "string" && props.pin.id.startsWith("local-");
  return fresh ? (
    <div className="shrine-pin-new" style={{ display: "contents" }}>
      <PinBody {...props} />
    </div>
  ) : (
    <PinBody {...props} />
  );
}

function PinBody({ pin, name, designer, own, wishes, actions, focus }) {
  if (pin.type === "photo") return <Polaroid pin={pin} name={name} />;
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
    default:
      return <OldNote pin={pin} />;
  }
}

/** The order on the board: the reasons across the top, then the rest as they were pinned. */
export function boardOrder(pins) {
  const reasons = pins.filter((p) => p.about === "reasons");
  return { strip: reasons, rest: pins.filter((p) => p.about !== "reasons") };
}

/** About how tall a pin is in its column, in px (rows of 17 to 24 letters): only to share them out. */
function tallness(pin) {
  const rows = (lines, letters, row) => lines.reduce((sum, line) => sum + Math.max(1, Math.ceil([...String(line)].length / letters)) * row, 0);
  if (pin.type === "photo") return 200 + (pin.text ? 26 : 0);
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
    default:
      return 32 + rows([pin.text], 20, 24);
  }
}
/**
 * Two columns that end together: of all ways to share the pins out, the one with the least difference, the
 * first pin always on the left and each column in the order they were pinned. The same pins always fall the
 * same way. More than twelve: each goes to the shorter one.
 */
export function columnsOf(pins) {
  const tall = pins.map((pin) => tallness(pin) + 16);
  if (pins.length < 2) return [pins, []];
  if (pins.length > 12) {
    const sums = [0, 0];
    const sides = [[], []];
    pins.forEach((pin, i) => {
      const side = sums[0] <= sums[1] ? 0 : 1;
      sides[side].push(pin);
      sums[side] += tall[i];
    });
    return sides;
  }
  const all = tall.reduce((a, b) => a + b, 0);
  let best = null;
  for (let mask = 0; mask < 1 << (pins.length - 1); mask += 1) {
    // (bit i: pin i + 1 stands on the right)
    let right = 0;
    let swaps = 0;
    for (let i = 1; i < pins.length; i += 1) {
      const on = (mask >> (i - 1)) & 1;
      if (on) right += tall[i];
      if (on === (i % 2)) swaps += 1;
    }
    const off = Math.abs(all - 2 * right) - swaps * 3;
    if (!best || off < best.off) best = { off, mask };
  }
  return [pins.filter((_, i) => i === 0 || !((best.mask >> (i - 1)) & 1)), pins.filter((_, i) => i > 0 && (best.mask >> (i - 1)) & 1)];
}

/** Pins this phone has seen since the app opened: they never settle in twice. */
const seen = new Set();
/** What isn't in sight yet waits a little lower, and settles as it comes in, neighbours one after the other. */
function useSettling(root, pins, on) {
  const key = pins.map((pin) => pin.id).join(" ");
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

/** At rest the board is quiet, not dead: now and then one thing on it stirs (a polaroid on its pin, a rosette). */
function useStirring(root, on) {
  useEffect(() => {
    if (!on || !root.current || typeof IntersectionObserver === "undefined") return undefined;
    const near = new Set();
    const watcher = new IntersectionObserver((entries) => entries.forEach((e) => (e.isIntersecting ? near.add(e.target) : near.delete(e.target))));
    root.current.querySelectorAll("[data-lively]").forEach((node) => watcher.observe(node));
    let timer = 0;
    const next = () => {
      const all = [...near];
      if (all.length && !still() && document.visibilityState !== "hidden") {
        const node = all[Math.floor(Math.random() * all.length)];
        if (node.dataset.lively === "hang") play(node, turns([0, 1.5, -1.1, 0.6, 0]), { duration: 2600 });
        else play(node, turns([0, -4, 3, -1.6, 0]), { duration: 1500 });
      }
      timer = setTimeout(next, 5200 + Math.random() * 4200);
    };
    timer = setTimeout(next, 2600);
    return () => {
      clearTimeout(timer);
      watcher.disconnect();
    };
  }, [root, on]);
}

/**
 * The board. `front`: this shrine is the one in front. The editor's live board only: `editing`, and `focus`,
 * the pin being changed there (`{ id, line }`).
 */
export function AboutBoard({ pins, wishes, name, designer, own, actions, onAdd, editing = false, focus = null, front = true }) {
  const root = useRef(null);
  const { strip, rest } = boardOrder(pins);
  // The person's own wishes need a list to sit on: theirs makes one when the designer hasn't.
  const wishOnly = !pins.some((p) => p.about === "wishlist") && (wishes.length > 0 || own);
  const cards = [...rest.map((pin) => (pin.about === "wishlist" ? { ...pin, wishes, adds: own } : pin)), ...(wishOnly ? [{ id: "list", about: "wishlist", items: [], wishes, adds: own, bare: true }] : [])];
  const columns = columnsOf(cards);
  useSettling(root, pins, front && !editing);
  useStirring(root, front && !editing);
  const byId = new Map(rest.map((pin) => [pin.id, pin]));
  const draw = useCallback(
    (card) =>
      card.bare ? (
        <PaperList key="list" pin={null} name={name} title={own ? "my little wishlist" : `${possessive(name)} little wishlist`} wishes={wishes} designer={designer} own={own} actions={actions} />
      ) : (
        <Pin key={card.id} pin={byId.get(card.id)} name={name} designer={designer} own={own} wishes={wishes} actions={actions} />
      ),
    [pins, wishes, name, designer, own, actions], // eslint-disable-line react-hooks/exhaustive-deps
  );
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
          <div className="shrine-board__grid" data-one={cards.length === 1 || undefined}>
            {columns.map((list, i) => list.length > 0 && <div key={i} data-photo={list.some((pin) => pin.type === "photo") || undefined}>{list.map(draw)}</div>)}
          </div>
        </>
      )}
    </section>
  );
}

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
