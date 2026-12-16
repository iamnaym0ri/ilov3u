// The pinboard is about the person in the frame (lists/72; refs v7 "about mochi"): a "reasons i love
// you" paper strip that shows one reason at a time (tap for the next), polaroids on a ruby pin, a
// butter note of their favourites, "amazing at" sticker badges (paper with a ruby heart, gold foil),
// a paper list of how to cheer them up, a quote card of things they say, and their little wishlist,
// where they add wishes of their own and their partner ticks them off. Each pin is a sealed item;
// the designer edits and removes their own, the person in the frame reacts.
import { useState } from "react";
import { mediaUrl } from "../../lib/media.js";
import { ABOUT_LABELS } from "../../../shared/shrine.js";
import { PinHead, Plus, Rotate, RubyHeart, Star, Tick } from "./art.jsx";

const possessive = (name) => `${name}’s`;

function Washi({ tone = "satin" }) {
  return <span className="shrine-washi" data-tone={tone} aria-hidden="true" />;
}

/** Where the editor's live board finds a pin (shrine v3), and whether it's still only an example. */
const spot = (pin) => ({ "data-pin": pin?.id, "data-ghost": pin?.ghost || undefined });

/** "reasons i love you": one at a time, "1 of 24", a tap for the next. `line`: the one being written (the editor). */
function Reasons({ pin, line = null }) {
  const [turn, setAt] = useState(0);
  const reasons = pin.items.length ? pin.items : pin.text ? [pin.text] : [];
  if (!reasons.length) return null;
  const at = Math.min(line ?? turn, reasons.length - 1);
  const next = () => setAt((i) => (i + 1) % reasons.length);
  return (
    <button type="button" className="shrine-pin shrine-pin--reasons" {...spot(pin)} onClick={next} aria-label={`reasons i love you, ${at + 1} of ${reasons.length}: ${reasons[at]}. Show the next`}>
      <Washi />
      <span className="shrine-pin__label">reasons i love you</span>
      <span key={line === null ? at : "written"} className="shrine-pin__reason">
        {reasons[at]}
      </span>
      {reasons.length > 1 && (
        <span className="shrine-pin__turn" aria-hidden="true">
          <Rotate /> {`${at + 1} of ${reasons.length}`}
        </span>
      )}
    </button>
  );
}

function Polaroid({ pin, name }) {
  const [failed, setFailed] = useState(false);
  const src = pin.photo ? mediaUrl(pin.photo, "thumb") : null;
  return (
    <figure className="shrine-pin shrine-pin--polaroid" {...spot(pin)} style={{ "--tilt": `${pin.tilt ?? 0}deg` }}>
      <PinHead className="shrine-pin__pinhead" />
      <span className="shrine-pin__photo">{src && !failed ? <img src={src} alt={pin.text || `${name}`} onError={() => setFailed(true)} /> : null}</span>
      {pin.text && <figcaption>{pin.text}</figcaption>}
    </figure>
  );
}

function Favourites({ pin, name }) {
  return (
    <section className="shrine-pin shrine-pin--favourites" {...spot(pin)} aria-label={`${possessive(name)} favourites`}>
      <Washi tone="gingham" />
      <h3>{possessive(name)} favourites</h3>
      <ul>
        {pin.items.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </section>
  );
}

/** The scalloped edge of a round sticker: a disc with 18 little bumps, and a stitched ring inside. */
const BUMPS = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * Math.PI * 2;
  return [50 + 42 * Math.cos(a), 50 + 42 * Math.sin(a)];
});
function Scallop() {
  return (
    <svg className="shrine-sticker__edge" viewBox="0 0 100 100" aria-hidden="true">
      <g className="shrine-sticker__rim">
        <circle cx="50" cy="50" r="43.5" />
        {BUMPS.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="8.5" />
        ))}
      </g>
      <g className="shrine-sticker__fill">
        <circle cx="50" cy="50" r="42" />
        {BUMPS.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="7" />
        ))}
      </g>
      <circle className="shrine-sticker__stitch" cx="50" cy="50" r="35" />
    </svg>
  );
}

/** A line fits a round sticker on two short lines at most; a longer one is a pill (refs v7). A long word is set a
    little smaller, so "pancakes" stays in one piece. */
export const stickerShape = (line) => {
  const text = String(line ?? "").trim();
  const longest = Math.max(0, ...text.split(/\s+/).map((word) => [...word].length));
  return [...text].length <= 18 && longest <= 9 ? "round" : "pill";
};

const stickerSize = (line) => {
  const longest = Math.max(0, ...String(line).split(/\s+/).map((word) => [...word].length));
  return longest > 7 ? { fontSize: longest > 8 ? 12 : 13.5, paddingInline: 10 } : {};
};

/** "amazing at": round scalloped stickers, paper with a ruby heart and gold foil with a star. */
function Amazing({ pin }) {
  return (
    <section className="shrine-pin shrine-pin--amazing" {...spot(pin)} aria-label="amazing at">
      <span className="shrine-pin__label">amazing at</span>
      <ul>
        {pin.items.map((line, i) => {
          const foil = i % 2 === 1;
          const shape = stickerShape(line);
          return (
            <li key={i} className="shrine-sticker" data-foil={foil || undefined} data-shape={shape} style={{ "--tilt": `${i % 2 ? 7 : -6}deg`, ...(shape === "round" ? stickerSize(line) : {}) }}>
              {shape === "round" && <Scallop />}
              {foil ? <Star className="shrine-sticker__mark" /> : <RubyHeart className="shrine-sticker__mark" />}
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
      <span className="shrine-pin__label">{`things ${name} says`}</span>
      {lines.map((line, i) => (
        <blockquote key={i}>{line}</blockquote>
      ))}
    </section>
  );
}

/**
 * One row of a paper list: its box (the ✓ sits inside it once ticked) and its words, the same on
 * both phones; only the designer can tick. One rule under each row follows the words at any size.
 */
function Row({ text, done, onTick, label }) {
  const inner = (
    <>
      <span className="shrine-pin__box" aria-hidden="true">
        {done && <Tick />}
      </span>
      <span className="shrine-pin__text">{text}</span>
    </>
  );
  return onTick ? (
    <button type="button" onClick={onTick} aria-pressed={Boolean(done)} aria-label={label}>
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
function PaperList({ pin, name, title, wishes = [], designer, own, actions }) {
  const [wish, setWish] = useState(null);
  const done = new Set(pin?.done ?? []);
  return (
    <section className="shrine-pin shrine-pin--list" {...spot(pin)} aria-label={title}>
      <Washi />
      <h3>{title}</h3>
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
            <button type="submit" className="shrine-pill">
              add
            </button>
          </form>
        ))}
    </section>
  );
}

/** "our firsts" (request 445 B1, the eighth pin): little ticket stubs, one per first; a tap flips one over. */
function Firsts({ pin }) {
  const [open, setOpen] = useState(null);
  const firsts = pin.items.length ? pin.items : pin.text ? [pin.text] : [];
  if (!firsts.length) return null;
  return (
    <section className="shrine-pin shrine-pin--firsts" {...spot(pin)} aria-label="our firsts">
      <Washi tone="gold" />
      <span className="shrine-pin__label">our firsts</span>
      <ul>
        {firsts.map((line, i) => (
          <li key={i}>
            <button type="button" className="shrine-ticket" data-open={open === i || undefined} onClick={() => setOpen(open === i ? null : i)} style={{ "--tilt": `${i % 2 ? 1.5 : -1.5}deg` }}>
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
      return <PaperList pin={pin} name={name} title={`how to cheer ${name} up`} designer={designer} actions={actions} />;
    case "firsts":
      return <Firsts pin={pin} />;
    case "wishlist":
      return <PaperList pin={pin} name={name} title={`${possessive(name)} little wishlist`} wishes={wishes} designer={designer} own={own} actions={actions} />;
    default:
      return <OldNote pin={pin} />;
  }
}

/** The order on the board: the reasons strip across the top, then two columns as they were pinned. */
export function boardOrder(pins) {
  const reasons = pins.filter((p) => p.about === "reasons");
  return { strip: reasons, rest: pins.filter((p) => p.about !== "reasons") };
}

/** The editor's live board only: `editing`, and `focus`, the pin being changed there (`{ id, line }`). */
export function AboutBoard({ pins, wishes, name, designer, own, actions, onAdd, editing = false, focus = null }) {
  const { strip, rest } = boardOrder(pins);
  const hasWishlist = pins.some((p) => p.about === "wishlist");
  // The person's own wishes need a list to sit on: theirs makes one when the designer hasn't.
  const wishOnly = !hasWishlist && (wishes.length > 0 || own);
  const count = pins.filter((pin) => !pin.ghost).length;
  return (
    <section className="shrine-board" id="shrine-board" aria-labelledby="shrine-board-title">
      <header className="shrine-board__head">
        <h2 id="shrine-board-title">{`about ${name}`}</h2>
        {count > 0 && <span className="shrine-board__count">{count === 1 ? "1 pin" : `${count} pins`}</span>}
        {designer && onAdd && (
          <button type="button" className="shrine-board__add" onClick={onAdd} aria-label={`Pin something about ${name}`}>
            <Plus />
          </button>
        )}
      </header>
      {pins.length === 0 && !wishOnly ? (
        designer ? (
          <p className="shrine-board__empty">{`reasons you love ${name}, their favourites, their wishes${editing ? "" : ": the pencil, top left, pins them here"}`}</p>
        ) : (
          <p className="shrine-board__empty">nothing pinned yet</p>
        )
      ) : (
        <>
          {strip.map((pin) => (
            <Pin key={pin.id} pin={pin} name={name} designer={designer} own={own} wishes={wishes} actions={actions} focus={focus} />
          ))}
          <div className="shrine-board__grid">
            {rest.map((pin) => (
              <Pin key={pin.id} pin={pin} name={name} designer={designer} own={own} wishes={wishes} actions={actions} />
            ))}
            {wishOnly && <PaperList pin={null} name={name} title={own ? "my little wishlist" : `${possessive(name)} little wishlist`} wishes={wishes} designer={designer} own={own} actions={actions} />}
          </div>
        </>
      )}
    </section>
  );
}

export { ABOUT_LABELS };
