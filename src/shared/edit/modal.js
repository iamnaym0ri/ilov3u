// What everything that opens over the page does (sheets, the shrine's editor): the focus stays inside, Escape
// asks to close, and the page underneath holds still and gives the focus back after.
import { useEffect, useRef } from "react";

let open = 0; // the page stays still while any of them is up

/**
 * What moves on a shrine under something open rests (editor.css `[data-rests]`). Said on the shrine itself: a rule for
 * everything under a class of the whole page makes the phone look at everything on it again, sheet and all.
 */
export function restShrines(how) {
  for (const stage of document.querySelectorAll(".shrine--stage:not(.live-shrine)")) {
    if (how === null) delete stage.dataset.rests;
    else stage.dataset.rests = how;
  }
}

/** `rests: false`: the page goes on moving under it (the shrine's editor says itself when it may rest). */
export function useModal(ref, active, onEscape, { rests = true } = {}) {
  const escape = useRef(onEscape);
  escape.current = onEscape;
  useEffect(() => {
    if (!active) return undefined;
    const previous = document.activeElement;
    const node = ref.current;
    if (!node.contains(document.activeElement)) node.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        escape.current?.();
      }
      if (event.key !== "Tab") return;
      const items = [...node.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter((item) => !item.disabled && item.offsetParent !== null && !item.closest("[inert]"));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    open += 1;
    document.documentElement.classList.add("edit-sheet-open");
    if (rests) restShrines("");
    return () => {
      document.removeEventListener("keydown", onKey);
      open -= 1;
      if (open <= 0) {
        document.documentElement.classList.remove("edit-sheet-open");
        restShrines(null);
      }
      previous?.focus?.({ preventScroll: true });
    };
  }, [ref, active]); // eslint-disable-line react-hooks/exhaustive-deps
}
