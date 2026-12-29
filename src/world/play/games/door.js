// A game opens out of its own picture on the shelf and closes back into it. The picture's tint grows to
// the whole screen while the little drawing flies to the middle and the game fades in over both; closing
// is the same road back, quicker. Only transforms and opacity move. No picture in sight (a link, a
// notification, a scrolled shelf): the sheet rises and falls as it always did.
import { prefersLessMotion } from "../../../shared/effects.js";

const OPEN_MS = 400;
const CLOSE_MS = 260;
const GO = "cubic-bezier(.22, 1, .36, 1)";
const MOVE = "cubic-bezier(.5, 0, .2, 1)";
const UNDER = 2147482499; // right under the sheet (GameSheet.css)

// The picture tapped last: a game can be on the page twice (in its shelf and in "played lately").
let tapped = null;
export const tappedDoor = (node) => {
  tapped = node;
};

/** The picture a game was opened from, if it's on the screen: `data-door="<id>"` on its art. */
function pictureOf(id) {
  if (!id) return null;
  const all = [...document.querySelectorAll(`[data-door="${CSS.escape(id)}"]`)];
  for (const node of all.sort((a, b) => (b === tapped) - (a === tapped))) {
    const rect = node.getBoundingClientRect();
    const middle = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    if (rect.width && middle.x > 0 && middle.x < innerWidth && middle.y > 0 && middle.y < innerHeight) return { node, rect };
  }
  return null;
}

/** The tint, as a plain sheet of colour that covers the screen, and how it looks shrunk onto the picture. */
function sheetOfTint({ node, rect }) {
  const tint = document.createElement("div");
  tint.setAttribute("aria-hidden", "true");
  Object.assign(tint.style, { position: "fixed", inset: "0", zIndex: UNDER, transformOrigin: "0 0", background: getComputedStyle(node).backgroundColor, pointerEvents: "none", willChange: "transform" });
  document.body.append(tint);
  return { tint, small: `translate(${rect.left}px, ${rect.top}px) scale(${rect.width / innerWidth}, ${rect.height / innerHeight})` };
}

/** Opens `panel` out of the picture. False when there's none to open from. */
export function openDoor(id, panel) {
  const from = !prefersLessMotion() && panel?.animate ? pictureOf(id) : null;
  if (!from) return false;
  const { tint, small } = sheetOfTint(from);
  tint.animate([{ transform: small }, { transform: "none" }], { duration: OPEN_MS, easing: GO, fill: "both" });
  const art = from.node.querySelector("img, svg");
  if (art) {
    const at = art.getBoundingClientRect();
    const copy = art.cloneNode(true);
    Object.assign(copy.style, { position: "fixed", left: `${at.left}px`, top: `${at.top}px`, width: `${at.width}px`, height: `${at.height}px`, margin: "0", zIndex: UNDER, pointerEvents: "none", objectFit: "cover", borderRadius: getComputedStyle(from.node).borderRadius });
    copy.removeAttribute("loading");
    document.body.append(copy);
    const go = `translate(${innerWidth / 2 - at.left - at.width / 2}px, ${innerHeight * 0.42 - at.top - at.height / 2}px) scale(2.1)`;
    copy.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.55 }, { transform: go, opacity: 0 }], { duration: OPEN_MS, easing: GO, fill: "both" }).finished.finally(() => copy.remove());
  }
  panel.animate(
    [{ opacity: 0, transform: "scale(.95)" }, { opacity: 0, transform: "scale(.95)", offset: 0.38 }, { opacity: 1, transform: "none" }],
    { duration: OPEN_MS + 60, easing: "cubic-bezier(.3, .7, .3, 1)" },
  ).finished.finally(() => tint.remove());
  return true;
}

/** Closes `panel` back into the picture. Answers with how long that takes, or 0 when there's none in sight. */
export function closeDoor(id, panel) {
  const to = !prefersLessMotion() && panel?.animate ? pictureOf(id) : null;
  if (!to) return 0;
  const { tint, small } = sheetOfTint(to);
  panel.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.94)" }], { duration: 130, easing: "ease-in", fill: "forwards" });
  tint.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.8 }, { transform: small, opacity: 0.4 }], { duration: CLOSE_MS, easing: MOVE, fill: "both" }).finished.finally(() => tint.remove());
  return CLOSE_MS;
}
