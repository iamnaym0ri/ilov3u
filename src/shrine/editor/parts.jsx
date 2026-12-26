// The small pieces every tool of the shrine's editor is made of (shrine v3, round 2): the icons, how high the
// keyboard comes, the tick that puts it away, a few choices side by side with a mark that travels between them.
// (The long strips of choices are in Picker.jsx.)
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { pageSlides } from "../../lib/keyboardSlide.js";
import { still, useTravel } from "../../shared/edit/motion.js";

export { still };
/** The tools' glide (shared/edit/motion.js useGlide), for a tool that wants to measure right after it changed. */
export const GlideContext = createContext(null);
export const useToolGlide = () => useContext(GlideContext);

// ---------- icons (drawn here, one line weight) ----------
const ICONS = {
  photo: <><rect x="4.2" y="5" width="15.6" height="14" rx="3.2" /><circle cx="9" cy="10" r="1.6" /><path d="m5 16.6 4-3.6 3 2.6 3.2-3.4 4 4" /></>,
  name: <path d="M5 17.5C8 16.4 10.4 10 9.9 6.9 9.6 5 7.6 5.8 8 8.6c.5 3.6 2.2 8.6 4.1 8.6 1.6 0 1.5-4.2 3-4.2 1.2 0 .6 3 1.9 3 .9 0 1.5-.7 2-1.6M4.6 20h14.8" />,
  caption: <path d="M5 6.5h14v9.2h-7.4L8 19v-3.3H5zM8.4 9.8h7.2M8.4 12.6h4.6" />,
  pins: <><path d="M12 14.6V20" /><path d="M8.7 4.5h6.6l-.8 5 2.5 2.6v1.6H7v-1.6l2.5-2.6z" /></>,
  song: <><path d="M9.4 17.2V6.6l9-1.8v10.4" /><circle cx="7.2" cy="17.2" r="2.2" /><circle cx="16.2" cy="15.2" r="2.2" /></>,
  backdrop: <><path d="M4.5 18.8V5.2h15v13.6z" /><path d="M4.5 15c2.5-3.4 5-3.4 7.5 0s5 3.4 7.5 0" /><circle cx="15.5" cy="8.8" r="1.5" /></>,
  tick: <path d="m6 12.5 4.2 4L18.2 8" />,
  plus: <path d="M12 6v12M6 12h12" />,
  cross: <path d="m7.5 7.5 9 9m0-9-9 9" />,
  back: <path d="M14.5 6 8.5 12l6 6" />,
  next: <path d="m9.5 6 6 6-6 6" />,
  day: <><rect x="4.6" y="5.6" width="14.8" height="13.6" rx="3" /><path d="M4.6 10h14.8M8.6 3.8v3.4M15.4 3.8v3.4" /><path className="is-full" d="M12 16.8c-1.7-1.2-2.4-2-2.4-3a1.2 1.2 0 0 1 2.4-.4 1.2 1.2 0 0 1 2.4.4c0 1-.7 1.8-2.4 3Z" /></>,
  sheet: <><path d="M6.4 4.8h7.4l3.8 3.8v10.6H6.4z" /><path d="M13.6 5v3.8h3.8" /></>,
  look: <><circle cx="10.8" cy="10.8" r="5.6" /><path d="m15 15 4.2 4.2" /></>,
  play: <path className="is-full" d="M9 6.6v10.8l8.4-5.4Z" />,
  pause: <path d="M9.2 7.2v9.6M14.8 7.2v9.6" />,
  undo: <path d="M8.6 6 5 9.6l3.6 3.6M5.4 9.6h8.2a4.4 4.4 0 0 1 0 8.8h-3" />,
  redo: <path d="M15.4 6 19 9.6l-3.6 3.6M18.6 9.6h-8.2a4.4 4.4 0 0 0 0 8.8h3" />,
  grid: <><rect x="5" y="5" width="6" height="6" rx="1.8" /><rect x="13" y="5" width="6" height="6" rx="1.8" /><rect x="5" y="13" width="6" height="6" rx="1.8" /><rect x="13" y="13" width="6" height="6" rx="1.8" /></>,
  less: <path d="M5.5 9.2 12 15.4l6.5-6.2" />,
  clip: <path d="M4 12h1.6M8 8.4v7.2M12 5.6v12.8M16 8.4v7.2M18.4 12H20" />,
  heart: <path className="is-full" d="M12 18.8C7 15.2 4.8 12.6 4.8 9.8a3.6 3.6 0 0 1 7.2-1 3.6 3.6 0 0 1 7.2 1c0 2.8-2.2 5.4-7.2 9Z" />,
};
export function Icon({ name }) {
  return (
    <svg className="studio-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {ICONS[name]}
    </svg>
  );
}

// ---------- the keyboard ----------
const FIELD = "textarea, input:not([type=file], [type=range], [type=checkbox], [type=radio])";
export const typingNow = () => Boolean(document.activeElement?.matches?.(FIELD));
/** Puts the keyboard away; says whether it was there. */
export function doneTyping() {
  if (!typingNow()) return false;
  document.activeElement.blur();
  return true;
}

const GAP = 12; // between what's typed in and the keyboard
/**
 * `{ up, lift }`: whether the keyboard is there, and how far the tools stand up for it, so that the field being
 * typed in is right above it (in an app that slides its page: lib/keyboardSlide.js; an older one squeezes the
 * page itself, and the tools with it). `tools`: the panel, `place`: anything that moves the field in it.
 */
export function useKeyboard(tools, place) {
  const [state, setState] = useState({ up: false, lift: 0 });
  const read = useRef(null); // (always the latest, for listeners that live as long as the editor)
  read.current = () => {
    const up = document.body.classList.contains("keyboard-open");
    const tall = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--kb")) || 0;
    const field = document.activeElement;
    const panel = tools.current;
    let lift = 0;
    if (up && tall && pageSlides() && panel && field?.matches?.(FIELD) && panel.contains(field)) {
      const row = field.closest("[data-typed]") ?? field;
      // From the bottom of the screen to the bottom of the field, as they lie (no motion counts).
      let y = 0;
      for (let at = row; at && at !== panel; at = at.offsetParent) y += at.offsetTop;
      const scroller = field.closest("[data-scrolls]");
      const under = panel.offsetHeight - y - row.offsetHeight + (scroller?.scrollTop ?? 0);
      lift = Math.max(0, Math.round(tall + GAP - under));
    }
    setState((was) => (was.up === up && was.lift === lift ? was : { up, lift }));
  };
  useEffect(() => {
    const again = () => read.current();
    const watch = new MutationObserver(again);
    watch.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
    document.addEventListener("focusin", again);
    again();
    return () => {
      watch.disconnect();
      document.removeEventListener("focusin", again);
    };
  }, []);
  // A line more, a longer line: the panel is another height now.
  useEffect(() => {
    if (!tools.current || typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(() => read.current());
    watch.observe(tools.current);
    return () => watch.disconnect();
  }, [tools]);
  useEffect(() => read.current(), [place]);
  return state;
}

/** In a field that's being typed in: the tick that puts the keyboard away. Its room is always there. */
export function Done({ show, label = "Done typing" }) {
  return (
    // (Kept from taking the focus itself, so the keyboard goes once, in one move.)
    <button type="button" className="tool-done" data-show={show || undefined} inert={!show} aria-label={label} onPointerDown={(e) => e.preventDefault()} onClick={doneTyping}>
      <Icon name="tick" />
    </button>
  );
}

// ---------- one of a few ----------
/**
 * A few choices of one kind side by side: `items`: `[{ key, label, say?, far? }]`. The raised one is a piece of
 * its own that slides under the next. `tabs`: they lead to something, rather than being chosen.
 */
export function Switch({ items, value, onPick, label, tabs = false, className = "" }) {
  const at = Math.max(0, items.findIndex((item) => item.key === value));
  return (
    <div className={`tool-switch ${className}`} role={tabs ? "tablist" : "radiogroup"} aria-label={label} style={{ "--n": items.length }}>
      <i className="tool-switch__thumb" style={{ transform: `translate3d(${at * 100}%, 0, 0)` }} aria-hidden="true" />
      {items.map((item) => (
        <button key={item.key} type="button" role={tabs ? "tab" : "radio"} {...{ [tabs ? "aria-selected" : "aria-checked"]: item.key === value }} aria-label={item.say} data-far={item.far || undefined} onClick={() => onPick(item.key)}>
          {item.label}
        </button>
      ))}
    </div>
  );
}

/** Small words in a row, the chosen one on a soft pill that travels. `onPick(key)`. */
export function Chips({ items, value, onPick, label }) {
  const row = useRef(null);
  const inner = useRef(null);
  const mark = useTravel(inner, "[data-on]", [value, items.length]);
  useEffect(() => {
    const on = row.current?.querySelector("[data-on]");
    if (on) row.current.scrollTo?.({ left: on.offsetLeft - (row.current.clientWidth - on.offsetWidth) / 2, behavior: still() ? "auto" : "smooth" });
  }, [value]);
  return (
    <div ref={row} className="chips" role="group" aria-label={label}>
      <div ref={inner} className="chips__in">
        <span ref={mark} className="pill" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        {items.map((item) => (
          <button key={item.key} type="button" data-on={item.key === value || undefined} aria-pressed={item.key === value} onClick={() => onPick(item.key)}>
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
