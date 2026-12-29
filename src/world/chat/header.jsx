// The chat's header (#270, the owner's final word on it). Left to right:
// 1. their round photo, 40 pt, from their profile (Us); a soft initial when there's none. A tap opens
//    Us. Round 4: it wears the ring they chose (me/us/rings/). On its corner, cut out of it, their presence as a small drawn mark (round 2): a green dot
//    (the app is open), an amber moon (it's in the background), a grey ring (closed); while they type
//    the dot stretches into a pill with three dots. No words: VoiceOver says them.
// 2. their display name (in their own lettering, round 4, unless this person chose a font for it here), with the streak right after it (a small flame and its number, gently
//    flickering; nothing at 0), in the middle of the header's height, level with the photo.
// 3. far right: the E2E tag (NOTIFICATIONS.md §3.1) and one icon button, chat design (the palette).
//    Memories moved to Us (round 2).
// A long name gives way with "…"; the photo, the streak and both buttons never move or shrink.
// It's the view only: ChatPage's ChatHeader brings the data (and HeaderLab draws it for the shots).
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { haptic } from "../../lib/native.js";
import NameTag from "../me/us/rings/NameTag.jsx";
import { DRAWN } from "../me/us/rings/list.js";
import { RingAround } from "../me/us/rings/Ring.jsx";
import { ChatIcon } from "./parts.jsx";
import { MEND } from "../streak/mends.js";
import { openMend } from "../streak/open.js";
import "../streak/streak.css";
import { closesTip, createStreakTip, tipShift } from "./streakTip.js";

const STATE_WORDS = { typing: "typing", active: "active", idle: "away for a moment", inactive: "not here right now" };
const stateOf = (state) => (STATE_WORDS[state] ? state : "inactive");

/** The first letter of a name, for the photo's stand-in ("y" for "your partner"; none for no name). */
export const initialOf = (name) => Array.from(String(name ?? "").trim())[0]?.toLocaleLowerCase() ?? "";

/** What the streak shows: nothing at 0 (or unknown), else the whole number of days. */
export const streakShown = (streak) => (Number.isFinite(streak) && streak >= 1 ? Math.floor(streak) : null);

/** What the room beside the name depends on: the number, or a broken flame that can stand alone. */
const flameWidth = (streak, broken) => streakShown(streak) ?? (broken ? 0 : null);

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

/**
 * The photo and the presence mark on its corner, two drawings of one size (44 x 44, the photo is the middle 40): the
 * photo is really cut out around the mark on any header, a wallpaper's too. The cut and the pill
 * share one width, so they stretch together as typing starts and ends. In a drawn ring the photo is as big as the
 * ring's opening, and the mark lies on top of the ring, on a piece of the header's own colour.
 */
function Face({ name, picture, ring, state, onOpen }) {
  const id = useId();
  const now = stateOf(state);
  const worn = DRAWN.has(ring);
  const photo = (
    <svg className="chat__photo" viewBox="0 0 44 44" aria-hidden="true">
      <defs>
        <clipPath id={`${id}r`}>
          <circle cx="22" cy="22" r="20" />
        </clipPath>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width="52" height="44">
          <rect width="52" height="44" fill="#fff" />
          <rect className="chat__cut" y="27.5" height="17" rx="8.5" fill="#000" />
        </mask>
      </defs>
      <g mask={worn ? undefined : `url(#${id}m)`} transform={worn ? "translate(22 22) scale(.92) translate(-22 -22)" : undefined}>
        {picture ? (
          <image href={picture} x="2" y="2" width="40" height="40" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}r)`} />
        ) : (
          <>
            <circle className="chat__initial-back" cx="22" cy="22" r="20" />
            <text className="chat__initial" x="22" y="31" textAnchor="middle">
              {initialOf(name)}
            </text>
          </>
        )}
        <circle className="chat__photo-edge" cx="22" cy="22" r="19.75" />
      </g>
    </svg>
  );
  return (
    <button type="button" className="chat__face" data-state={now} data-worn={worn || undefined} onClick={onOpen} aria-label={`${name}: open us`}>
      {worn ? (
        <RingAround ring={ring} size={40}>
          {photo}
        </RingAround>
      ) : (
        photo
      )}
      <svg className="chat__photo chat__mark" viewBox="0 0 44 44" aria-hidden="true">
        {worn && <rect className="chat__cut chat__cut--back" y="27.5" height="17" rx="8.5" />}
        <rect className="chat__pill" y="30" height="12" rx="6" />
        <g className="chat__pill-dots">
          <circle cx="29.5" cy="36" r="1.7" />
          <circle cx="35" cy="36" r="1.7" />
          <circle cx="40.5" cy="36" r="1.7" />
        </g>
        <path className="chat__moon" d="M36.6 30.2a6 6 0 1 0 5.1 7.6 4.9 4.9 0 0 1-5.1-7.6Z" />
        <circle className="chat__ring" cx="36" cy="36" r="4.4" />
      </svg>
      <span className="sr-only" role="status">
        {STATE_WORDS[now]}
      </span>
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

/** The same flame when the streak broke: a small ember and its smoke. */
function SmokyFlame() {
  return (
    <svg className="chat__flame pl-smoky" viewBox="0 0 16 18" aria-hidden="true">
      <path className="pl-smoke" d="M7.600 7.400c-1.400-1.200 1.300-2.200.1-3.700s1-2 .1-3.300" />
      <path className="pl-ember" d="M8 7.800c.3 1.900 3.700 3 3.700 5.700A3.700 3.700 0 0 1 8 17.200a3.700 3.700 0 0 1-3.700-3.700c0-1.300.6-2.200 1.300-2.900.2.8.6 1.300 1.200 1.500C6.700 10.600 7 9.100 8 7.800Z" />
      <path className="pl-ember--in" d="M8.100 12.700c.5.700 1.300 1.200 1.300 2.200a1.400 1.400 0 0 1-2.800 0c0-.9 1-1.200 1.500-2.200Z" />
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
export function Streak({ streak, broken = null, dot = false, tipOpen = false }) {
  const days = streakShown(streak);
  const { state, tap, wrap } = useStreakTip(tipOpen);
  // Broken lately (round 7): small and smoky, and a tap opens the mending instead of the bubble.
  if (broken) {
    return (
      <span className="chat__streak-wrap">
        <button type="button" className="chat__streak" aria-label={MEND.broken(broken)} aria-haspopup="dialog" onClick={() => (haptic("light"), openMend(broken))}>
          <SmokyFlame />
          {days !== null && <b aria-hidden="true">{days}</b>}
          {dot && <i className="pl-dot pl-dot--chat" aria-hidden="true" />}
        </button>
      </span>
    );
  }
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

/** Their name in their own lettering: as wide as the row has room for beside the flame, a long one a little smaller. */
function OwnName({ name, look, streak, broken, dot, streakTipOpen }) {
  const line = useRef(null);
  const [room, setRoom] = useState(0);
  const shown = flameWidth(streak, broken);
  useLayoutEffect(() => {
    const row = line.current;
    if (!row) return undefined;
    const measure = () => {
      const flame = row.querySelector(".chat__streak-wrap");
      setRoom(Math.max(40, Math.floor(row.clientWidth - (flame ? flame.offsetWidth + (Number.parseFloat(getComputedStyle(row).columnGap) || 0) : 0) - 2)));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(measure);
    watch.observe(row);
    return () => watch.disconnect();
  }, [shown]);
  return (
    <h1 ref={line} className="chat__line">
      <span className="chat__name--own">{room > 0 && <NameTag name={name} look={look} size={29} width={room} quiet />}</span>
      <Streak streak={streak} broken={broken} dot={dot} tipOpen={streakTipOpen} />
    </h1>
  );
}

/** Their name, cut to fit with "…" just before the flame (VoiceOver reads it whole), then the streak. */
function NameLine({ name, streak, broken, dot, streakTipOpen }) {
  const line = useRef(null);
  const box = useRef(null);
  const probe = useRef(null);
  const shown = useFittedName(name, line, box, probe, flameWidth(streak, broken));
  const cut = shown !== name;
  return (
    <h1 ref={line} className="chat__line">
      <span ref={box} className="chat__name" aria-hidden={cut || undefined}>
        {shown}
      </span>
      <span ref={probe} className="chat__name chat__name-probe" aria-hidden="true" />
      {cut && <span className="sr-only">{name}</span>}
      <Streak streak={streak} broken={broken} dot={dot} tipOpen={streakTipOpen} />
    </h1>
  );
}

/** `ring` and `nameLook`: what they wear and how they write their name (their card). */
export function ChatHeaderView({ name, picture = null, ring = null, nameLook = null, streak = 0, broken = null, dot = false, state = "inactive", app = true, onOpenUs, onOpenDesign, onOpenE2E, streakTipOpen = false }) {
  return (
    <header className="chat__head">
      {!app && (
        <Link className="chat__icon-button chat__back" to="/world#letters-hub" aria-label="Back to letters & notes">
          <ChatIcon name="back" />
        </Link>
      )}
      <Face name={name} picture={picture} ring={ring} state={state} onOpen={onOpenUs} />
      <div className="chat__who">
        {nameLook?.font ? <OwnName name={name} look={nameLook} streak={streak} broken={broken} dot={dot} streakTipOpen={streakTipOpen} /> : <NameLine name={name} streak={streak} broken={broken} dot={dot} streakTipOpen={streakTipOpen} />}
      </div>
      <div className="chat__actions">
        <E2ETag onOpen={onOpenE2E} />
        <button type="button" className="chat__icon-button" aria-label="chat design" onClick={onOpenDesign}>
          <ChatIcon name="palette" />
        </button>
      </div>
    </header>
  );
}
