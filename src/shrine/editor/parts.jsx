// The small pieces every tool of the shrine's editor is made of (shrine v3): the strip that always has its
// chosen one in the middle, the keyboard's footprint, the button that puts the keyboard away, the icons.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";

export const still = () => Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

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
  look: <><circle cx="10.8" cy="10.8" r="5.6" /><path d="m15 15 4.2 4.2" /></>,
  play: <path className="is-full" d="M9 6.6v10.8l8.4-5.4Z" />,
  pause: <path d="M9.2 7.2v9.6M14.8 7.2v9.6" />,
  undo: <path d="M8.6 6 5 9.6l3.6 3.6M5.4 9.6h8.2a4.4 4.4 0 0 1 0 8.8h-3" />,
  redo: <path d="M15.4 6 19 9.6l-3.6 3.6M18.6 9.6h-8.2a4.4 4.4 0 0 0 0 8.8h3" />,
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

let tallest = 0; // what this phone's keyboard took last time
const guess = () => (window.innerHeight >= 880 ? 346 : window.innerHeight >= 800 ? 336 : 260);
/**
 * `{ height, up }`: how much of the screen the keyboard takes here (what it last took, or this iPhone's usual),
 * known before it ever comes up. A field stands right above that height, and the tools under it lie where the
 * keyboard will: so nothing moves when it comes and goes.
 */
export function useKeyboard() {
  const read = () => {
    const up = document.body.classList.contains("keyboard-open");
    const now = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--kb")) || 0;
    if (up && now > 150) tallest = now;
    return { height: tallest || guess(), up };
  };
  const [state, setState] = useState(read);
  useEffect(() => {
    const again = () => setState((was) => { const now = read(); return now.height === was.height && now.up === was.up ? was : now; });
    const watch = new MutationObserver(again);
    watch.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
    return () => watch.disconnect();
  }, []);
  return state;
}

/** While a field is being typed in: the tick beside it that puts the keyboard away. */
export function Done({ show, label = "Done typing" }) {
  return show ? (
    // (Kept from taking the focus itself, so the keyboard goes once, in one move.)
    <button type="button" className="tool-done" aria-label={label} onPointerDown={(e) => e.preventDefault()} onClick={doneTyping}>
      <Icon name="tick" />
    </button>
  ) : null;
}

// ---------- the strip ----------
/**
 * A sideways strip that snaps: whatever is in the middle is the chosen one. Sliding picks it (with a light
 * tick as each passes), and a tap brings one to the middle. `items`: `[{ key, label }]`; `render(item, chosen)`
 * draws one, `width` px wide.
 */
export function CentreStrip({ items, value, onPick, render, width, gap = 12, label, className = "" }) {
  const strip = useRef(null);
  const step = width + gap;
  const index = Math.max(0, items.findIndex((i) => i.key === value));
  const [at, setAt] = useState(index);
  const hand = useRef({ now: index, own: true, timer: 0, quiet: 0 });
  const latest = useRef({});
  latest.current = { items, value, onPick };

  // Chosen elsewhere (its section opened, "as it was"): straight to it.
  useLayoutEffect(() => {
    const node = strip.current;
    if (!node || hand.current.now === index) {
      if (node && hand.current.own) node.scrollLeft = index * step;
      return;
    }
    hand.current.now = index;
    setAt(index);
    hand.current.own = true;
    node.scrollTo({ left: index * step, behavior: still() ? "auto" : "smooth" });
  }, [index, step, items.length]);

  const onScroll = () => {
    const h = hand.current;
    const i = Math.max(0, Math.min(items.length - 1, Math.round(strip.current.scrollLeft / step)));
    if (!h.own && i !== h.now) {
      h.now = i;
      setAt(i);
      haptic("selection");
    }
    clearTimeout(h.timer);
    h.timer = setTimeout(() => {
      if (h.own) return void (h.own = false);
      const { items: list, value: was, onPick: pick } = latest.current;
      if (list[h.now] && list[h.now].key !== was) pick(list[h.now].key);
    }, 90);
  };
  useEffect(() => () => clearTimeout(hand.current.timer), []);
  const go = (i) => {
    const h = hand.current;
    h.now = i;
    h.own = true;
    setAt(i);
    haptic("selection");
    strip.current.scrollTo({ left: i * step, behavior: still() ? "auto" : "smooth" });
    if (items[i].key !== value) onPick(items[i].key);
  };
  return (
    <div className={`centre-strip ${className}`} style={{ "--w": `${width}px`, "--gap": `${gap}px` }}>
      <div
        ref={strip}
        className="centre-strip__row"
        role="radiogroup"
        aria-label={label}
        data-sheet-no-drag
        onScroll={onScroll}
        onTouchStart={() => (hand.current.own = false)}
        onPointerDown={() => (hand.current.own = false)}
        onWheel={() => (hand.current.own = false)}
      >
        {items.map((item, i) => (
          <button key={item.key} type="button" role="radio" aria-checked={value === item.key} aria-label={item.label} className="centre-strip__one" data-on={i === at || undefined} onClick={() => go(i)} onFocus={(e) => e.target.matches(":focus-visible") && !hand.current.own && go(i)}>
            {render(item, i === at)}
          </button>
        ))}
      </div>
      <p className="centre-strip__label" aria-hidden="true">
        {items[at]?.label}
      </p>
    </div>
  );
}
