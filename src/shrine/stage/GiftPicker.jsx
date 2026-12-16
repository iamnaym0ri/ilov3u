// "leave something": a card in the middle of the shrine, which stays where it is behind it, softly
// dimmed. Everything there is to leave, large and alive, in quiet groups, each row on its own little
// shelf. Choosing one shows it big; from there it goes into the hand, and its place is chosen on the
// shrine itself (items/Placing.jsx). Closes with a tap beside it, a swipe down, or the cross.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CANDLES, OFFERINGS } from "../../../shared/shrine.js";
import { PLUS_ON, shrineFree } from "../../../shared/limits.js";
import { haptic } from "../../lib/native.js";
import { PlusSparkle } from "./art.jsx";
import { Item, offsetOf } from "./items/gifts.jsx";
import { still } from "./items/motion.js";
import { season } from "./items/places.js";

const OUT_MS = 220;
const NOTE_MAX = 140;

/** The groups, in the order they're shown; a gift nobody sorted yet lands with the little things. */
const GROUPS = [
  ["flowers", ["flower", "rose", "tulips"]],
  ["little things", ["note", "tea", "cake", "mochi", "bunny", "fireflies", "globe", "crane", "shell"]],
  ["charms", ["star", "heart", "moon", "cherry", "key", "bow", "snowflake", "pumpkin"]],
];
/** Short names for the shelf; the whole label is what VoiceOver and the big one say. */
const SHORT = { note: "a note", tea: "a cup of tea", cake: "a piece of cake", mochi: "mochi", bunny: "a bunny", fireflies: "fireflies", globe: "a snow globe", crane: "a crane", star: "a star", heart: "a heart", moon: "a moon", cherry: "cherries", key: "a key", pumpkin: "a pumpkin" };
const LONG = { mochi: "a plate of mochi", star: "a lucky star", cherry: "a pair of cherries", moon: "a sleeping moon", pumpkin: "a little pumpkin", shell: "a shell with a pearl", note: "a folded note" };

/** What the big one whispers under its name: the loving detail, in words. */
const ABOUT = {
  cream: "burns for a whole day",
  lavender: "smells of summer evenings. burns for a whole day",
  rose: "smells of roses. burns for a whole day",
};

function groups() {
  const now = season();
  const all = OFFERINGS.filter((o) => !o.season || o.season === now);
  const sorted = new Set(GROUPS.flatMap(([, keys]) => keys));
  return GROUPS.map(([title, keys]) => [title, [...keys, ...(title === "little things" ? all.filter((o) => !sorted.has(o.key)).map((o) => o.key) : [])].map((key) => all.find((o) => o.key === key)).filter(Boolean)]);
}

const plusMark = (what, key) => PLUS_ON && !shrineFree(what, key);

function Cell({ label, short, plus, onClick, children }) {
  return (
    <button type="button" className="leave-cell" onClick={onClick} aria-label={`${label}${plus ? ", with plus" : ""}`}>
      <span className="leave-cell__art">{children}</span>
      <span className="leave-cell__name">{short ?? label}</span>
      {plus && <PlusSparkle className="shrine-plus" />}
    </button>
  );
}

/** Closes with a swipe down: from the top of the card always, from the list once it's at its top. */
function useSwipeDown(card, list, onClose) {
  useEffect(() => {
    const node = card.current;
    if (!node) return undefined;
    let d = null;
    const start = (event) => {
      if (event.touches.length !== 1 || event.target.closest("textarea, input")) return;
      const inList = list.current?.contains(event.target);
      d = { y: event.touches[0].clientY, t: event.timeStamp, on: !inList, inList, dy: 0, v: 0, last: event.touches[0].clientY };
    };
    const move = (event) => {
      if (!d) return;
      const y = event.touches[0].clientY;
      if (!d.on) {
        if (y - d.y < 0 || list.current.scrollTop > 0) return void (d = null);
        if (y - d.y < 7) return;
        d.on = true;
        d.y = y;
      }
      if (event.cancelable) event.preventDefault();
      d.v = (y - d.last) / Math.max(1, event.timeStamp - d.t);
      d.last = y;
      d.t = event.timeStamp;
      d.dy = Math.max(-10, y - d.y);
      node.style.transition = "none";
      node.style.transform = `translate3d(0, ${d.dy}px, 0)`;
    };
    const end = () => {
      if (!d) return;
      const { dy, v } = d;
      d = null;
      node.style.transition = "";
      if (dy > 110 || (v > 0.5 && dy > 24)) return onClose();
      node.style.transform = "";
    };
    node.addEventListener("touchstart", start, { passive: true });
    node.addEventListener("touchmove", move, { passive: false });
    node.addEventListener("touchend", end);
    node.addEventListener("touchcancel", end);
    return () => {
      node.removeEventListener("touchstart", start);
      node.removeEventListener("touchmove", move);
      node.removeEventListener("touchend", end);
      node.removeEventListener("touchcancel", end);
    };
  }, [card, list, onClose]);
}

/**
 * `name`: whose shrine it goes to. `onChoose({ kind: "candle" | "gift", candle?, gift?, text?, from })`:
 * it's taken in the hand (`from`: where the big one is on the screen). `onClose()`: nothing was chosen.
 */
export function GiftPicker({ name, onChoose, onClose }) {
  const root = useRef(null);
  const card = useRef(null);
  const list = useRef(null);
  const big = useRef(null);
  const opener = useRef(null);
  const gone = useRef(false);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState(null);
  const [text, setText] = useState("");

  const leaveWith = useCallback((then) => {
    if (gone.current) return;
    gone.current = true;
    setOpen(false);
    setTimeout(then, still() ? 0 : OUT_MS);
  }, []);
  const close = useCallback(() => leaveWith(onClose), [leaveWith, onClose]);
  useSwipeDown(card, list, close);

  useLayoutEffect(() => {
    opener.current = document.activeElement;
    // a frame in its first position, then it comes: the browser can't join the two
    card.current?.getBoundingClientRect();
    setOpen(true);
    card.current?.focus({ preventScroll: true });
    const html = document.documentElement;
    html.classList.add("leave-open");
    // above the keyboard, in Safari too (the app's own web view resizes by itself)
    const vv = window.visualViewport;
    const fit = () => {
      root.current?.style.setProperty("--leave-top", `${Math.round(vv.offsetTop)}px`);
      root.current?.style.setProperty("--leave-height", `${Math.round(vv.height)}px`);
    };
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);
    return () => {
      html.classList.remove("leave-open");
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
      opener.current?.focus?.({ preventScroll: true });
    };
  }, []);

  // only the groups in sight move
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const watcher = new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.toggleAttribute("data-still", !entry.isIntersecting)), { root: list.current });
    list.current.querySelectorAll("section").forEach((section) => watcher.observe(section));
    return () => watcher.disconnect();
  }, []);

  const keys = (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      return chosen ? setChosen(null) : close();
    }
    if (event.key !== "Tab") return undefined;
    const all = [...card.current.querySelectorAll("button:not([disabled]), textarea")].filter((node) => node.offsetParent);
    const edge = event.shiftKey ? all[0] : all.at(-1);
    if (document.activeElement === edge || document.activeElement === card.current) {
      event.preventDefault();
      (event.shiftKey ? all.at(-1) : all[0])?.focus();
    }
    return undefined;
  };
  const choose = (next) => (event) => {
    haptic("selection");
    const from = event.currentTarget.querySelector(".leave-cell__art")?.getBoundingClientRect();
    setText("");
    setChosen({ ...next, from });
  };
  // the big one grows out of the small one that was tapped
  useLayoutEffect(() => {
    const node = big.current;
    if (!chosen) return;
    card.current?.focus({ preventScroll: true });
    if (!node || still() || typeof node.animate !== "function") return;
    const to = node.getBoundingClientRect();
    const { from } = chosen;
    if (from) node.animate([{ transform: `translate(${from.left + from.width / 2 - (to.left + to.width / 2)}px, ${from.bottom - to.bottom}px) scale(${(from.height * 0.94) / to.height})` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.22, 1, .3, 1)" });
  }, [chosen]);
  const take = () => {
    const box = big.current.getBoundingClientRect();
    const held = { kind: chosen.candle ? "candle" : "gift", candle: chosen.candle, gift: chosen.gift, ...(chosen.gift === "note" ? { text: text.trim() } : {}), from: { left: box.left, top: box.top, width: box.width } };
    gone.current = true;
    setOpen(false);
    // it leaves the card at once and flies: the card fades behind it
    onChoose(held);
    setTimeout(onClose, still() ? 0 : OUT_MS);
  };
  const label = chosen && (chosen.candle ? { cream: "a cream candle", lavender: "a lavender candle", rose: "a rose candle" }[chosen.candle] : LONG[chosen.gift] ?? OFFERINGS.find((o) => o.key === chosen.gift)?.label);

  return createPortal(
    <div ref={root} className="leave" data-open={open || undefined} data-chosen={chosen ? true : undefined}>
      <div className="leave__scrim" onClick={close} aria-hidden="true" />
      <div ref={card} className="leave__card" role="dialog" aria-modal="true" aria-label={`Leave something for ${name}`} tabIndex={-1} onKeyDown={keys}>
        <div className="leave__top">
          <i className="leave__grab" aria-hidden="true" />
          {chosen && (
            <button type="button" className="leave__back" onClick={() => setChosen(null)} aria-label="Back to everything">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M14.6 6L8.6 12L14.6 18" />
              </svg>
            </button>
          )}
          <h2>{chosen ? "" : `something for ${name}`}</h2>
          <button type="button" className="leave__close" onClick={close} aria-label="Close">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M7 7L17 17M17 7L7 17" />
            </svg>
          </button>
        </div>
        <div ref={list} className="leave__list" onScroll={(event) => root.current.toggleAttribute("data-scrolled", event.currentTarget.scrollTop > 4)} inert={chosen ? true : undefined}>
          <section aria-label="candles">
            <h3>candles</h3>
            <div className="leave__row">
              {CANDLES.map((c) => (
                <Cell key={c.key} label={c.key === "cream" ? "a cream candle" : `a ${c.key} candle`} short={c.key} plus={plusMark("candle", c.key)} onClick={choose({ candle: c.key })}>
                  <i className="leave-cell__glow" />
                  <Item candle={c.key} lit offset={offsetOf(c.key)} />
                </Cell>
              ))}
            </div>
          </section>
          {groups().map(([title, gifts]) => (
            <section key={title} aria-label={title}>
              <h3>{title}</h3>
              <div className="leave__row">
                {gifts.map((o) => (
                  <Cell key={o.key} label={LONG[o.key] ?? o.label} short={SHORT[o.key] ?? o.label} plus={plusMark("offering", o.key)} onClick={choose({ gift: o.key })}>
                    <Item gift={o.key} offset={offsetOf(o.key)} />
                  </Cell>
                ))}
              </div>
            </section>
          ))}
        </div>
        {chosen && (
          <form
            className="leave__big"
            data-note={chosen.gift === "note" || undefined}
            onSubmit={(event) => {
              event.preventDefault();
              take();
            }}
          >
            <div className="leave__show">
              <i className="leave__light" aria-hidden="true" data-candle={chosen.candle ? true : undefined} />
              <i className="leave__stand" aria-hidden="true" />
              <span ref={big} className="leave__art">
                <Item candle={chosen.candle} gift={chosen.gift} lit={Boolean(chosen.candle)} />
              </span>
            </div>
            <p className="leave__name">{label}</p>
            {chosen.candle && <p className="leave__about">{ABOUT[chosen.candle]}</p>}
            {chosen.gift === "note" && (
              <label className="leave__words">
                <span>a few words, folded inside</span>
                <textarea value={text} rows={2} maxLength={NOTE_MAX} onChange={(event) => setText(event.target.value.replace(/\n/g, " "))} placeholder="write something small" />
              </label>
            )}
            <button type="submit" className="ledge-pill ledge-pill--first leave__take">
              {chosen.candle ? `light this for ${name}` : `leave this for ${name}`}
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
