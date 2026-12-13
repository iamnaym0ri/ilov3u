// The chat's header (#270, the owner's final word on it). Left to right:
// 1. their round photo, 40 pt, from their profile (Us); a soft initial when there's none. A tap opens Us.
// 2. their display name, with the streak right after it (a small flame and its number, gently
//    flickering; nothing at 0). Under the name, small: their presence, in the source app's words
//    ("typing…", "active", "sleep", "inactive"), and the E2E tag (NOTIFICATIONS.md §3.1).
// 3. far right, two icon buttons of one size and style: chat design (the palette), then memories
//    (the bookmark). 44 pt targets, no text pill.
// A long name gives way with "…"; the photo, the streak and both buttons never move or shrink.
// It's the view only: ChatPage's ChatHeader brings the data (and HeaderLab draws it for the shots).
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { haptic } from "../../lib/native.js";
import { ChatIcon } from "./parts.jsx";
import { closesTip, createStreakTip, tipShift } from "./streakTip.js";

const STATE_WORDS = { typing: "typing…", active: "active", sleep: "sleep", inactive: "inactive" };

/** The first letter of a name, for the photo's stand-in ("y" for "your partner"; none for no name). */
export const initialOf = (name) => Array.from(String(name ?? "").trim())[0]?.toLocaleLowerCase() ?? "";

/** What the streak shows: nothing at 0 (or unknown), else the whole number of days. */
export const streakShown = (streak) => (Number.isFinite(streak) && streak >= 1 ? Math.floor(streak) : null);

/** The streak's words for VoiceOver. */
export const streakLabel = (days) => `${days} ${days === 1 ? "day" : "days"} in a row`;

/**
 * A long name cut to fit `room` (in px) with "…" right at its end (#281 A10): the browser's own
 * ellipsis leaves up to a glyph's width blank before the flame. `measure(text)` gives a width.
 */
export function fitName(name, room, measure) {
  const text = String(name ?? "");
  if (!text || !(room > 0) || measure(text) <= room) return text;
  const chars = Array.from(text);
  let lo = 0;
  let hi = chars.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(`${chars.slice(0, mid).join("").trimEnd()}…`) <= room) lo = mid;
    else hi = mid - 1;
  }
  return `${chars.slice(0, lo).join("").trimEnd()}…`;
}

/**
 * The name as it fits on its line beside the streak; the full name until then. It's measured in the
 * page's own layout: a hidden copy of the name in the same row (`probe`), so its font, letter spacing
 * and any zoom are the name's own (a canvas measured the cursive before it loaded, and in other units
 * under zoom).
 */
function useFittedName(name, line, box, probe, streak) {
  const [shown, setShown] = useState(name);
  useLayoutEffect(() => {
    const row = line.current;
    const el = box.current;
    const copy = probe.current;
    if (!row || !el || !copy || typeof document === "undefined") return undefined;
    const fit = () => {
      const gap = Number.parseFloat(getComputedStyle(row).columnGap) || 0;
      // Whatever else is in the row's flow (the streak), with its gap; the probe and the VoiceOver copy are out of it.
      // Every width as drawn (getBoundingClientRect): a zoomed name (a larger text size) and its row
      // then agree on units.
      const width = (node) => node.getBoundingClientRect().width;
      const others = [...row.children]
        .filter((child) => child !== el && getComputedStyle(child).position !== "absolute")
        .reduce((sum, child) => sum + width(child) + gap, 0);
      const measure = (text) => {
        copy.textContent = text;
        return width(copy);
      };
      // One px of slack: layout widths round.
      setShown(fitName(name, width(row) - others - 1, measure));
      copy.textContent = "";
    };
    fit();
    const watch = typeof ResizeObserver === "function" ? new ResizeObserver(fit) : null;
    watch?.observe(row);
    // The name's cursive is a web font: measure again once it's in, and whenever a font finishes loading.
    const fonts = document.fonts;
    let live = true;
    const again = () => live && fit();
    const style = getComputedStyle(el);
    fonts?.load?.(`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`, name).then(again, () => {});
    fonts?.ready?.then(again, () => {});
    fonts?.addEventListener?.("loadingdone", again);
    return () => {
      live = false;
      watch?.disconnect();
      fonts?.removeEventListener?.("loadingdone", again);
    };
  }, [name, line, box, probe, streak]);
  // Once drawn: a cut that still overflows its own box (a zoomed name reports its boxes in its own
  // units, so the estimate can run long) loses one more letter until it fits.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || el.scrollWidth <= el.clientWidth + 0.5) return;
    const chars = Array.from(shown.endsWith("…") ? shown.slice(0, -1) : shown);
    if (chars.length > 1) setShown(`${chars.slice(0, -1).join("").trimEnd()}…`);
  }, [shown, box]);
  return shown;
}

function Face({ name, picture, onOpen }) {
  return (
    <button type="button" className="chat__face" onClick={onOpen} aria-label={`${name}: open us`}>
      {picture ? <img src={picture} alt="" draggable="false" /> : <span className="chat__initial" aria-hidden="true">{initialOf(name)}</span>}
    </button>
  );
}

/** A flame in the theme's line style: an outer flame and a small inner one, with a warm fill. */
function Flame() {
  return (
    <svg className="chat__flame" viewBox="0 0 16 18" aria-hidden="true">
      <path className="chat__flame-outer" d="M8 1.2c.4 2.3 1.9 3.6 3.2 5 1.3 1.5 2.3 3 2.3 5.1A5.5 5.5 0 0 1 8 16.8a5.5 5.5 0 0 1-5.5-5.5c0-1.9.9-3.3 2-4.3.3 1.2 1 2 1.9 2.4C6 7 6.3 3.8 8 1.2Z" />
      <path className="chat__flame-inner" d="M8.2 9.4c.9 1 1.9 1.8 1.9 3.3A2.1 2.1 0 0 1 8 14.8a2.1 2.1 0 0 1-2.1-2.1c0-1 .5-1.7 1.2-2.2.1.5.4.8.8 1 .1-.8.1-1.4.3-2.1Z" />
    </svg>
  );
}

/**
 * The bubble's state while it's shown (#277): its life (createStreakTip), and the page events that
 * close it (closesTip). `initial` lets the header lab draw it open for the shots.
 */
function useStreakTip(initial) {
  const [state, setState] = useState(initial ? "open" : "closed");
  const tip = useRef(null);
  const wrap = useRef(null);
  if (!tip.current) tip.current = createStreakTip({ onChange: setState });
  useEffect(() => () => tip.current.destroy(), []);
  useEffect(() => {
    if (state !== "open" || initial) return undefined;
    const onEvent = (event) => {
      const why = closesTip(event, wrap.current);
      if (why) tip.current.dismiss(why);
    };
    const kinds = ["pointerdown", "scroll", "focusin"];
    kinds.forEach((kind) => document.addEventListener(kind, onEvent, true));
    return () => kinds.forEach((kind) => document.removeEventListener(kind, onEvent, true));
  }, [state, initial]);
  const tap = () => {
    if (tip.current.tap() === "opened") haptic("light");
  };
  return { state, tap, wrap };
}

/** The bubble under the flame: "128 days in a row", slid back inside the screen if it would leave it. */
function StreakTip({ days, leaving }) {
  const box = useRef(null);
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    node.style.setProperty("--tip-shift", "0px");
    const next = tipShift(node.getBoundingClientRect(), document.documentElement.clientWidth);
    node.style.removeProperty("--tip-shift");
    setShift(next);
  }, [days]);
  return (
    <span ref={box} className={`chat__streak-tip${leaving ? " is-leaving" : ""}`} style={shift ? { "--tip-shift": `${shift}px` } : undefined}>
      {streakLabel(days)}
    </span>
  );
}

/**
 * The flame and its number, right after the name; nothing at 0. A tap shows the bubble (#277): a
 * light haptic, the flame flickers once, and the bubble floats over the messages, so nothing moves.
 * VoiceOver reads the button as "128 days in a row"; while the bubble shows it's plain text after
 * the button (not a live region, so nothing is announced twice), which the flow's test reads too.
 */
export function Streak({ streak, tipOpen = false }) {
  const days = streakShown(streak);
  const { state, tap, wrap } = useStreakTip(tipOpen);
  if (days === null) return null;
  return (
    <span ref={wrap} className={`chat__streak-wrap${state === "open" ? " is-open" : ""}`}>
      <button type="button" className="chat__streak" aria-label={streakLabel(days)} onClick={tap}>
        <Flame />
        <b aria-hidden="true">{days}</b>
      </button>
      {state !== "closed" && <StreakTip days={days} leaving={state === "leaving"} />}
    </span>
  );
}

/** The lock and "E2E": a button that opens the sheet saying who can read this chat. */
function E2ETag({ onOpen }) {
  const hint = useId();
  return (
    <button type="button" className="chat__e2e" onClick={onOpen} aria-label="end-to-end encrypted" aria-describedby={hint}>
      <svg viewBox="0 0 12 12" aria-hidden="true">
        <rect x="2.2" y="5.2" width="7.6" height="5.6" rx="1.6" />
        <path d="M4 5.2V4a2 2 0 0 1 4 0v1.2" />
      </svg>
      <span aria-hidden="true">E2E</span>
      <span id={hint} hidden>
        shows who can read this chat
      </span>
    </button>
  );
}

function Presence({ state }) {
  return (
    <span className="chat__status" data-state={state} role="status">
      {state === "sleep" ? (
        <svg className="chat__moon" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M8.6 1.2a5 5 0 1 0 2.2 7.9A4.2 4.2 0 0 1 8.6 1.2Z" />
        </svg>
      ) : (
        <i className="chat__dot" aria-hidden="true" />
      )}
      <span className="chat__state">{STATE_WORDS[state] ?? STATE_WORDS.inactive}</span>
    </span>
  );
}

/** Their name, cut to fit with "…" just before the flame (VoiceOver reads it whole), then the streak. */
function NameLine({ name, streak, streakTipOpen }) {
  const line = useRef(null);
  const box = useRef(null);
  const probe = useRef(null);
  const shown = useFittedName(name, line, box, probe, streakShown(streak));
  const cut = shown !== name;
  return (
    <h1 ref={line} className="chat__line">
      <span ref={box} className="chat__name" aria-hidden={cut || undefined}>
        {shown}
      </span>
      <span ref={probe} className="chat__name chat__name-probe" aria-hidden="true" />
      {cut && <span className="sr-only">{name}</span>}
      <Streak streak={streak} tipOpen={streakTipOpen} />
    </h1>
  );
}

export function ChatHeaderView({ name, picture = null, streak = 0, state = "inactive", app = true, onOpenUs, onOpenDesign, onOpenE2E, memoriesTo = "/world/memories", streakTipOpen = false }) {
  return (
    <header className="chat__head">
      {!app && (
        <Link className="chat__icon-button chat__back" to="/world#letters-hub" aria-label="Back to letters & notes">
          <ChatIcon name="back" />
        </Link>
      )}
      <Face name={name} picture={picture} onOpen={onOpenUs} />
      <div className="chat__who">
        <NameLine name={name} streak={streak} streakTipOpen={streakTipOpen} />
        <div className="chat__sub">
          <Presence state={state} />
          <E2ETag onOpen={onOpenE2E} />
        </div>
      </div>
      <div className="chat__actions">
        <button type="button" className="chat__icon-button" aria-label="chat design" onClick={onOpenDesign}>
          <ChatIcon name="palette" />
        </button>
        <Link className="chat__icon-button" to={memoriesTo} aria-label="memories">
          <ChatIcon name="memories" />
        </Link>
      </div>
    </header>
  );
}
