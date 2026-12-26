// "leave something": a card that opens out of the button that was tapped, and goes back into it. Everything
// there is to leave, in small groups of three across; a soft shape goes from the one that was chosen to the next,
// and its name and one line about it stand below. From there it is taken in the hand: it leaves its place in the
// card and flies to the shelf, where its own place is chosen (items/Placing.jsx). Closes with a tap beside it, a
// swipe down, or the cross.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CANDLES, OFFERINGS } from "../../../shared/shrine.js";
import { PLUS_ON, shrineFree } from "../../../shared/limits.js";
import { haptic } from "../../lib/native.js";
import { PlusSparkle } from "./art.jsx";
import { Item } from "./items/gifts.jsx";
import { play, still } from "./items/motion.js";
import { season } from "./items/places.js";
import { reply, tell } from "./items/stories.js";
import { Paper } from "./items/ItemCard.jsx";
import { openNote } from "./notes/openNote.js";
import "./picker.css";

const IN_MS = 420;
const OUT_MS = 260;
const GO = "cubic-bezier(.22, 1, .36, 1)";
const MOVE = "cubic-bezier(.65, 0, .35, 1)";

/** The groups, in the order they're shown. A gift nobody sorted yet lands with the things to keep. */
const GROUPS = [
  ["light", ["cream", "lavender", "rose:candle", "lantern", "fireflies", "moon"]],
  ["company", ["cat", "birds", "bunny"]],
  ["cosy", ["tea", "mugs", "ramen", "cake", "mochi", "cherry"]],
  ["to keep", ["note", "ticket", "snapshot", "mixtape", "record", "book", "boat", "crane", "globe"]],
  ["found outside", ["flower", "rose", "tulips", "plant", "shell", "star"]],
  ["charms", ["heart", "key", "bow"]],
];
/** The name under it; the whole label is what VoiceOver says. */
const SHORT = { cream: "cream", lavender: "lavender", "rose:candle": "red", note: "a note", tea: "tea", cake: "cake", mochi: "mochi", bunny: "a bunny", fireflies: "fireflies", globe: "snow globe", crane: "a crane", star: "a star", heart: "a heart", moon: "a moon", cherry: "cherries", key: "a key", pumpkin: "a pumpkin", snowflake: "a snowflake", cat: "a cat", birds: "two birds", mugs: "two mugs", ramen: "ramen", mixtape: "a mixtape", record: "gramophone", snapshot: "a photo", ticket: "tickets", book: "a book", boat: "a boat", plant: "a plant", lantern: "a lantern" };
const LONG = { cream: "a cream candle", lavender: "a lavender candle", "rose:candle": "a red candle", mochi: "three little mochi", star: "a lucky star", cherry: "a pair of cherries", moon: "a sleeping moon", pumpkin: "a little pumpkin", shell: "a shell with a pearl", key: "a key and its lock", cat: "a sleeping cat" };
/** One line about each: what it is for, or what it does when nobody looks. */
const ABOUT = {
  cream: "burns for a whole day",
  lavender: "smells of summer. burns for a whole day",
  "rose:candle": "for a proper dinner. burns for a whole day",
  lantern: "so they find the way home",
  fireflies: "one lights up, the other answers",
  moon: "the same one, wherever you both are",
  cat: "tap it, and it opens one eye. then the other",
  birds: "they sit a little closer every day",
  bunny: "good at listening",
  tea: "still hot",
  mugs: "one is always half full of yours",
  ramen: "with the good bits saved",
  cake: "the bigger piece",
  mochi: "one of them is watching",
  cherry: "never one without the other",
  note: "a few words, folded inside",
  ticket: "two seats, side by side",
  snapshot: "the sun goes down in it, every evening",
  mixtape: "both sides are for them",
  record: "plays only when it feels like it",
  book: "with your page marked",
  boat: "it knows the way",
  crane: "one wish, folded",
  globe: "somebody is home, the light is on",
  flower: "picked on the way",
  rose: "the classic",
  tulips: "one of them is a little shy",
  plant: "it has a new leaf",
  shell: "listen",
  star: "found it on the pavement",
  heart: "it beats, a little",
  key: "it only opens one",
  bow: "tied twice, so it holds",
  snowflake: "only while it’s winter",
  pumpkin: "only while it’s autumn",
};

const plusMark = (key, candle) => PLUS_ON && !shrineFree(candle ? "candle" : "offering", candle ?? key);
const candleOf = (key) => (key === "rose:candle" ? "rose" : CANDLES.some((c) => c.key === key) && key !== "rose" ? key : null);
const labelOf = (key) => LONG[key] ?? OFFERINGS.find((o) => o.key === key)?.label ?? key;

/** What's there to choose from today: `[[title, keys], ...]`, and the season's own. */
function groups() {
  const now = season();
  const here = (key) => candleOf(key) || OFFERINGS.some((o) => o.key === key && (!o.season || o.season === now));
  const sorted = new Set(GROUPS.flatMap(([, keys]) => keys));
  const late = OFFERINGS.filter((o) => !sorted.has(o.key) && !o.season).map((o) => o.key);
  return { list: GROUPS.map(([title, keys]) => [title, [...keys.filter(here), ...(title === "to keep" ? late : [])]]), own: OFFERINGS.find((o) => o.season && o.season === now)?.key ?? null, now };
}

function Cell({ id, chosen, gone, onChoose }) {
  const candle = candleOf(id);
  const plus = plusMark(id, candle);
  return (
    <button type="button" className="leave-cell" data-id={id} data-gone={gone || undefined} aria-pressed={chosen} aria-label={`${labelOf(id)}${plus ? ", with plus" : ""}`} onClick={(event) => onChoose(id, event.currentTarget)}>
      <span className="leave-cell__art">
        <Item candle={candle ?? undefined} gift={candle ? undefined : id} lit={Boolean(candle)} />
      </span>
      <span className="leave-cell__name">{SHORT[id] ?? labelOf(id)}</span>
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
      if (event.touches.length !== 1 || event.target.closest("textarea, input, .leave__chips")) return;
      const inList = list.current?.contains(event.target);
      d = { y: event.touches[0].clientY, t: event.timeStamp, on: !inList, dy: 0, v: 0, last: event.touches[0].clientY };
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
      d.dy = y > d.y ? y - d.y : (y - d.y) * 0.2;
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
 * `name`: whose shrine it goes to. `from`: the button it opens out of (its box on the screen, or a function
 * that says where it is now). `onChoose({ kind: "candle" | "gift", candle?, gift?, text?, from })`: it's taken in
 * the hand (`from`: where it is on the screen). `onClose()`: the card is gone.
 */
export function GiftPicker({ name, from, onChoose, onClose }) {
  const root = useRef(null);
  const card = useRef(null);
  const plate = useRef(null);
  const inside = useRef(null);
  const list = useRef(null);
  const chips = useRef(null);
  const mark = useRef(null);
  const opener = useRef(null);
  const gone = useRef(false);
  const [today] = useState(groups);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState(null);
  const [taken, setTaken] = useState(null);
  const [section, setSection] = useState(0);
  const titles = today.list.map(([title]) => title);

  /** The button's box as a transform of the card's own background. */
  const asButton = useCallback(() => {
    const box = typeof from === "function" ? from() : from;
    const here = card.current.getBoundingClientRect();
    if (!box?.width) return "translate(0, 24px) scale(.94)";
    return `translate(${box.left - here.left}px, ${box.top - here.top}px) scale(${box.width / here.width}, ${box.height / here.height})`;
  }, [from]);

  const leaveWith = useCallback(
    (then) => {
      if (gone.current) return;
      gone.current = true;
      setOpen(false);
      if (still() || !plate.current?.animate) return void setTimeout(then, still() ? 120 : OUT_MS);
      inside.current.animate([{ opacity: getComputedStyle(inside.current).opacity }, { opacity: 0 }], { duration: 110, easing: "ease-in", fill: "forwards" });
      plate.current.getAnimations().forEach((run) => run.commitStyles?.() ?? run.cancel());
      const run = plate.current.animate([{ transform: getComputedStyle(plate.current).transform, opacity: 1 }, { opacity: 1, offset: 0.72 }, { transform: asButton(), opacity: 0 }], { duration: OUT_MS, easing: MOVE, fill: "forwards" });
      run.finished.then(then, then);
    },
    [asButton],
  );
  const close = useCallback(() => leaveWith(onClose), [leaveWith, onClose]);
  useSwipeDown(card, list, close);

  useLayoutEffect(() => {
    opener.current = document.activeElement;
    setOpen(true);
    if (!still() && plate.current.animate) {
      plate.current.animate([{ transform: asButton(), opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: "none", opacity: 1 }], { duration: IN_MS, easing: GO });
      // (what's on it waits until the card is under all of it)
      inside.current.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: 150, easing: GO, fill: "backwards" });
      card.current.querySelectorAll(".leave-cell__art").forEach((node, i) => i < 9 && node.animate([{ transform: "translateY(18px) scale(.9)" }, { transform: "none" }], { duration: 440, delay: 150 + (i % 3) * 32 + Math.floor(i / 3) * 40, easing: "cubic-bezier(.34, 1.45, .64, 1)", fill: "backwards" }));
    }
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
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Alive, quietly: now and then one of the things in sight does what it does.
  useEffect(() => {
    if (!open) return undefined;
    let timer = 0;
    const next = () => {
      const box = list.current?.getBoundingClientRect();
      const near = box ? [...list.current.querySelectorAll(".leave-cell__art")].filter((node) => { const b = node.getBoundingClientRect(); return b.top > box.top - 10 && b.bottom < box.bottom + 10; }) : [];
      if (near.length) tell(near[Math.floor(Math.random() * near.length)]);
      timer = setTimeout(next, 1800 + Math.random() * 1600);
    };
    timer = setTimeout(next, 1100);
    return () => clearTimeout(timer);
  }, [open]);

  // Which group is in sight; its name in the row above is marked.
  const heads = () => [...list.current.querySelectorAll("section[data-group]")];
  const scrolled = () => {
    const box = list.current;
    root.current.toggleAttribute("data-scrolled", box.scrollTop > 4);
    const end = box.scrollTop + box.clientHeight > box.scrollHeight - 8;
    const all = heads();
    const at = end ? all.length - 1 : Math.max(0, all.findLastIndex((node) => node.offsetTop - box.scrollTop < box.clientHeight * 0.34));
    if (at !== section) setSection(at);
  };
  useLayoutEffect(() => {
    const chip = chips.current?.children[section + 1];
    const thumb = chips.current?.firstElementChild;
    if (!chip || !thumb) return;
    thumb.style.transform = `translate3d(${chip.offsetLeft}px, 0, 0) scaleX(${chip.offsetWidth / 100})`;
    chips.current.scrollTo({ left: chip.offsetLeft - (chips.current.clientWidth - chip.offsetWidth) / 2, behavior: still() ? "auto" : "smooth" });
  }, [section]);
  const jump = (i) => {
    haptic("selection");
    const node = heads()[i];
    list.current.scrollTo({ top: i ? node.offsetTop - 4 : 0, behavior: still() ? "auto" : "smooth" });
  };

  const choose = (id, cell) => {
    haptic("selection");
    reply(cell);
    const art = cell.querySelector(".leave-cell__art");
    play(art, [{ transform: "none" }, { transform: "scale(1.06, .92)", offset: 0.2 }, { transform: "translateY(-5px) scale(.98, 1.04)", offset: 0.52 }, { transform: "none" }], { duration: 420 });
    if (id === chosen) return;
    // the soft shape goes over to it
    const shape = mark.current;
    const first = !chosen;
    shape.style.width = `${cell.offsetWidth}px`;
    shape.style.height = `${cell.offsetHeight}px`;
    const box = list.current.getBoundingClientRect();
    const at = cell.getBoundingClientRect();
    if (first) shape.style.transition = "none";
    shape.style.transform = `translate3d(${at.left - box.left}px, ${at.top - box.top + list.current.scrollTop}px, 0)`;
    if (first) {
      shape.getBoundingClientRect();
      shape.style.transition = "";
      shape.firstElementChild.animate?.([{ opacity: 0, transform: "scale(.8)" }, { opacity: 1, transform: "none" }], { duration: still() ? 1 : 260, easing: "cubic-bezier(.34, 1.45, .64, 1)" });
    }
    setChosen(id);
    // it stays in sight above what now stands below it
    requestAnimationFrame(() => {
      const low = at.bottom - (box.bottom - 132);
      if (low > 0) list.current?.scrollBy({ top: low, behavior: still() ? "auto" : "smooth" });
    });
  };
  const artOf = (id) => list.current.querySelector(`[data-id="${id}"] .leave-cell__art`);
  /** `words`: a note goes with it, and it is taken from where it was written (`air`), not from the card. */
  const take = (words = "", air = null) => {
    if (!chosen || gone.current) return;
    const candle = candleOf(chosen);
    const box = air ?? artOf(chosen).getBoundingClientRect();
    // it leaves the card at once and flies; the card goes back into its button behind it
    setTaken(chosen);
    onChoose({ kind: candle ? "candle" : "gift", candle: candle ?? undefined, gift: candle ? undefined : chosen, ...(words ? { text: words } : {}), from: { left: box.left, top: box.top, width: box.width } });
    leaveWith(onClose);
  };

  /** A few words with it: it comes up out of its place, they're written on the paper under it, and it goes on from there. */
  const withNote = () => {
    if (!chosen || gone.current) return;
    const candle = candleOf(chosen);
    openNote({
      node: artOf(chosen),
      art: (note) => <Item candle={candle ?? undefined} gift={candle ? undefined : chosen} lit={Boolean(candle)} note={note} />,
      title: `${labelOf(chosen)}, for ${name}`,
      write: { now: true, placeholder: chosen === "note" ? "a few words, folded inside" : "why this one?", left: `leave:${chosen}`, hand: take },
    });
  };

  const keys = (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      return close();
    }
    if (event.key !== "Tab") return undefined;
    const all = [...card.current.querySelectorAll("button:not([disabled]), textarea")].filter((node) => node.offsetParent && !node.closest("[inert]"));
    const edge = event.shiftKey ? all[0] : all.at(-1);
    if (document.activeElement === edge || document.activeElement === card.current) {
      event.preventDefault();
      (event.shiftKey ? all.at(-1) : all[0])?.focus();
    }
    return undefined;
  };
  // The words stay while the foot goes away under them.
  const shown = useRef(null);
  if (chosen) shown.current = chosen;

  return createPortal(
    <div ref={root} className="leave" data-open={open || undefined} data-chosen={chosen ? true : undefined}>
      <div className="leave__scrim" onClick={close} aria-hidden="true" />
      <div ref={card} className="leave__card" role="dialog" aria-modal="true" aria-label={`Leave something for ${name}`} tabIndex={-1} onKeyDown={keys}>
        <i ref={plate} className="leave__plate" aria-hidden="true" />
        <div ref={inside} className="leave__inside">
          <div className="leave__top">
            <i className="leave__grab" aria-hidden="true" />
            <h2>{`something for ${name}`}</h2>
            <button type="button" className="leave__close" onClick={close} aria-label="Close">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M7 7L17 17M17 7L7 17" />
              </svg>
            </button>
          </div>
          <div ref={chips} className="leave__chips" role="group" aria-label="Groups">
            <i className="leave__thumb" aria-hidden="true" />
            {titles.map((title, i) => (
              <button key={title} type="button" onClick={() => jump(i)} data-here={i === section || undefined}>
                {title}
              </button>
            ))}
          </div>
          <div ref={list} className="leave__list" onScroll={scrolled}>
            <span ref={mark} className="leave__mark" aria-hidden="true">
              <i />
            </span>
            {today.list.map(([title, ids], i) => (
              <section key={title} data-group={title} aria-label={title}>
                <h3>{title}</h3>
                <div className="leave__row">
                  {ids.map((id) => (
                    <Cell key={id} id={id} chosen={id === chosen} gone={id === taken} onChoose={choose} />
                  ))}
                </div>
                {i === 0 && today.own && (
                  <div className="leave__season">
                    <Cell id={today.own} chosen={today.own === chosen} gone={today.own === taken} onChoose={choose} />
                    <p>{`just for ${today.now}`}</p>
                  </div>
                )}
              </section>
            ))}
          </div>
          <form
            className="leave__foot"
            inert={chosen ? undefined : true}
            onSubmit={(event) => {
              event.preventDefault();
              take();
            }}
          >
            <div className="leave__what" aria-live="polite">
              <strong key={shown.current}>{shown.current && labelOf(shown.current)}</strong>
              <small>{shown.current && ABOUT[shown.current]}</small>
            </div>
            <button type="button" className="ledge-pill leave__note" onClick={withNote}>
              <Paper />
              {shown.current === "note" ? "write in it" : "add a note"}
            </button>
            <button type="submit" className="ledge-pill ledge-pill--first leave__take">
              choose a place
            </button>
          </form>
        </div>
      </div>
    </div>,
    document.body,
  );
}
