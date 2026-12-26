// How the field grows (the owner, 26 Dec): line by line as they write, each new line rising in, and, once a
// message gets long, up to a whole page to write on, over the messages, down again the same way.
//
// A line: the field's own height glides from what it was to what it is (150 to 200 ms); the messages follow its edge.
// The page: the field leaves the row for a place of its own (Chat.css `.composer[data-page]`), so the messages
// behind it never move; it goes from the box it had to the box it gets. The words are the same field all along: the
// caret, the keyboard and what they typed stay as they are.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { still } from "./glide.js";

const GO = "cubic-bezier(.22, 1, .36, 1)";
const LINE_MS = 200;
const PAGE_MS = 380;
/** From here on there's a way to the page: four lines, or this many characters. */
const LONG = 140;
const FOUR_LINES = 100;

const px = (value) => `${Math.round(value * 10) / 10}px`;

/** The box of `node` measured from the composer's edges, as `position: absolute` counts them. */
function boxIn(root, node) {
  const a = root.getBoundingClientRect();
  const b = node.getBoundingClientRect();
  return { left: b.left - a.left, right: a.right - b.right, bottom: a.bottom - b.bottom, height: b.height };
}
const frame = (box) => ({ left: px(box.left), right: px(box.right), bottom: px(box.bottom), height: px(box.height) });

/** Room for the page: from under the chat's header down to the row of buttons, wherever the keyboard has them. */
function measure(root) {
  const shell = root.closest(".chat");
  const head = shell?.querySelector(".chat__head");
  const buttons = root.querySelector(".composer__send");
  if (!shell || !buttons) return;
  const number = (name) => parseFloat(shell.style.getPropertyValue(name)) || 0;
  const foot = shell.getBoundingClientRect().bottom - number("--chat-settled") + number("--chat-lift");
  const bottom = root.getBoundingClientRect().bottom - buttons.getBoundingClientRect().bottom + 50;
  const top = head?.getBoundingClientRect().bottom ?? 0;
  root.style.setProperty("--page-bottom", px(bottom));
  root.style.setProperty("--page-h", px(Math.max(150, foot - bottom - top - 8)));
  root.style.setProperty("--page-ground", px(Math.max(0, foot - top)));
}

/** The line they're on stays in sight when the field changes its size. */
function keepCaret(field) {
  const selection = window.getSelection?.();
  if (!field) return;
  if (field.tagName === "TEXTAREA") {
    if (field.selectionEnd === field.value.length) field.scrollTop = field.scrollHeight;
    return;
  }
  if (!selection?.rangeCount || !field.contains(selection.anchorNode)) return;
  const caret = selection.getRangeAt(0).getBoundingClientRect();
  const box = field.getBoundingClientRect();
  if (!caret.height) return;
  if (caret.bottom > box.bottom - 16) field.scrollTop += caret.bottom - box.bottom + 24;
  else if (caret.top < box.top + 8) field.scrollTop -= box.top - caret.top + 24;
}

/**
 * @param root the composer; @param field the words' own element; @param text what's in it.
 * @returns { long, page, setPage }: whether there's a way to the page, whether it's open, and the way there and back.
 */
export function useBigField({ root, field, text }) {
  const [page, setOpen] = useState(false);
  const [tall, setTall] = useState(false);
  const line = useRef({ height: null, motion: null });
  const from = useRef(null);
  const moving = useRef(null);

  const setPage = useCallback((open) => {
    const node = root.current?.querySelector(".composer__field");
    if (!node) return;
    from.current = boxIn(root.current, node);
    moving.current?.cancel();
    setOpen(open);
  }, [root]);

  // Each new line.
  useLayoutEffect(() => {
    const words = field.current;
    const box = words?.parentElement;
    if (!box) return;
    if (words.tagName === "TEXTAREA") {
      words.style.height = "auto";
      if (!page) words.style.height = px(Math.min(words.scrollHeight, 148));
    }
    if (page) return void (line.current.height = null);
    const s = line.current;
    const now = s.motion?.playState === "running" ? box.getBoundingClientRect().height : s.height;
    const to = words.offsetHeight;
    s.height = to;
    setTall(to >= FOUR_LINES);
    if (to >= FOUR_LINES) keepCaret(words);
    if (now === null || Math.abs(to - now) < 2 || still()) return;
    s.motion?.cancel();
    s.motion = box.animate([{ height: px(now) }, { height: px(to) }], { duration: LINE_MS, easing: GO });
  }, [text, page, field]);

  // To the page and back.
  useLayoutEffect(() => {
    const node = root.current;
    const box = node?.querySelector(".composer__field");
    const start = from.current;
    if (!start || !box) return undefined;
    from.current = null;
    const row = box.parentElement;
    const words = field.current;
    const plain = () => {
      for (const name of ["data-page-leaving"]) node.removeAttribute(name);
      row.style.minHeight = "";
      if (words) words.style.width = "";
    };
    let to;
    if (page) {
      measure(node);
      // The row keeps the height it had, so the messages behind don't move.
      row.style.minHeight = px(start.height);
      to = boxIn(node, box);
    } else {
      to = boxIn(node, box);
      const height = row.offsetHeight;
      node.setAttribute("data-page-leaving", "");
      row.style.minHeight = px(height);
    }
    keepCaret(words);
    if (still()) {
      if (!page) plain();
      return undefined;
    }
    const time = { duration: PAGE_MS, easing: GO };
    // The words keep the width they'll have on the page, so no line breaks anew on the way.
    if (words) words.style.width = px(words.offsetWidth);
    // Sideways and up together, but the foot rises off the buttons first, and comes down between them last.
    const wide = ({ bottom, ...rest }) => rest;
    const foot = ({ bottom }) => ({ bottom });
    box.animate([foot(frame(start)), foot(frame(to))], { duration: page ? 170 : PAGE_MS, easing: page ? GO : "cubic-bezier(.7, 0, .5, 1)" });
    const motion = box.animate([wide(frame(start)), wide(frame(to))], time);
    words?.animate(page ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0, offset: 0.35 }, { opacity: 0 }], { duration: page ? 260 : PAGE_MS, easing: "ease-out" });
    moving.current = motion;
    motion.onfinish = () => {
      if (moving.current !== motion) return;
      moving.current = null;
      if (page) {
        if (words) words.style.width = "";
      } else {
        plain();
        words?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" });
      }
      keepCaret(words);
    };
    motion.oncancel = () => words && (words.style.width = "");
    return undefined;
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  // The keyboard comes or goes, the phone turns: the page fits again.
  useEffect(() => {
    const node = root.current;
    const shell = node?.closest(".chat");
    if (!page || !shell) return undefined;
    const fit = () => measure(node);
    const watcher = new MutationObserver(fit);
    watcher.observe(shell, { attributes: true, attributeFilter: ["style"] });
    window.addEventListener("resize", fit);
    window.visualViewport?.addEventListener("resize", fit);
    return () => {
      watcher.disconnect();
      window.removeEventListener("resize", fit);
      window.visualViewport?.removeEventListener("resize", fit);
    };
  }, [page, root]);

  return { long: tall || text.length >= LONG, page, setPage };
}

/** A pull on the little handle or the page's top: up for the page, down for the row. A tap does the same. */
export function usePull(onUp, onDown) {
  const start = useRef(null);
  return {
    onPointerDown: (event) => {
      event.preventDefault(); // the keyboard stays
      start.current = { y: event.clientY, done: false };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    onMouseDown: (event) => event.preventDefault(),
    onPointerMove: (event) => {
      const s = start.current;
      if (!s || s.done) return;
      const by = event.clientY - s.y;
      if (Math.abs(by) < 18) return;
      s.done = true;
      (by < 0 ? onUp : onDown)?.();
    },
    onPointerCancel: () => (start.current = null),
    /** For the click that follows: whether the pull has already done it. */
    pulled: () => {
      const done = start.current?.done ?? false;
      start.current = null;
      return done;
    },
  };
}
