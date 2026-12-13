// The streak's little bubble (#277, the owner said yes): a tap on the flame or its number shows
// "128 days in a row" just under it. It closes by itself after about 2.5 s, or on a tap anywhere
// else, a second tap on the streak, a scroll, or the keyboard opening. The header draws it
// (header.jsx); this is its timing, kept apart so it can be tested without a page.

export const TIP_MS = 2500;
export const TIP_IN_MS = 180;
export const TIP_OUT_MS = 140;

/**
 * The bubble's life: "closed" → "open" → "leaving" (its 140 ms fade) → "closed". `onChange(state)`
 * hears every change. `tap()` answers "opened" or "closed"; `dismiss(reason)` closes it if open.
 */
export function createStreakTip({ onChange, schedule = setTimeout, cancel = clearTimeout, ms = TIP_MS, outMs = TIP_OUT_MS } = {}) {
  let state = "closed";
  let timer = null;
  let outTimer = null;
  let reason = null;
  const set = (next) => {
    if (state === next) return;
    state = next;
    onChange?.(next);
  };
  const dismiss = (why = "dismiss") => {
    if (state !== "open") return false;
    cancel(timer);
    timer = null;
    reason = why;
    set("leaving");
    outTimer = schedule(() => {
      outTimer = null;
      set("closed");
    }, outMs);
    return true;
  };
  const open = () => {
    cancel(outTimer);
    outTimer = null;
    cancel(timer);
    reason = null;
    set("open");
    timer = schedule(() => {
      timer = null;
      dismiss("timer");
    }, ms);
  };
  return {
    get state() {
      return state;
    },
    /** Why it last closed: "timer", "tap" (the streak again), "outside", "scroll" or "keyboard". */
    get reason() {
      return reason;
    },
    tap() {
      if (state === "open") {
        dismiss("tap");
        return "closed";
      }
      open();
      return "opened";
    },
    dismiss,
    destroy() {
      cancel(timer);
      cancel(outTimer);
      timer = outTimer = null;
    },
  };
}

const isTextField = (node) => Boolean(node && (node.isContentEditable || /^(INPUT|TEXTAREA)$/.test(node.tagName ?? "")));

/**
 * Whether a page event closes the open bubble, and why: a tap anywhere but the streak ("outside"),
 * a scroll anywhere ("scroll"), or a text field taking the focus, which brings the keyboard
 * ("keyboard"). The streak's own taps are its button's, so they never count as outside.
 */
export function closesTip(event, streak) {
  if (!event) return null;
  if (event.type === "scroll") return "scroll";
  if (event.type === "pointerdown" || event.type === "touchstart" || event.type === "mousedown") return streak?.contains?.(event.target) ? null : "outside";
  if (event.type === "focusin") return isTextField(event.target) ? "keyboard" : null;
  return null;
}

/** How far to slide the bubble so it stays 8 pt inside the screen: its box, the screen's width. */
export function tipShift(rect, width, margin = 8) {
  if (!rect || !width) return 0;
  if (rect.width + 2 * margin >= width) return Math.round(margin - rect.left);
  if (rect.left < margin) return Math.round(margin - rect.left);
  if (rect.right > width - margin) return Math.round(width - margin - rect.right);
  return 0;
}
