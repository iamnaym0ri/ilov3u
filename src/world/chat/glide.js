// How the chat moves (request 481 B). Each time the list changes, every row starts from where it
// really was and glides to its new place, and what this person sends lifts out of the field it was
// typed in. Transforms only, one animation a row: a change that comes halfway (several messages in
// a row) takes each row on from where it is at that moment, so nothing jumps back or restarts.
// With Reduce Motion everything is simply in its place.

const GLIDE = { duration: 320, easing: "cubic-bezier(0.22, 0.9, 0.3, 1)" };
const LAUNCH = { duration: 400, easing: "cubic-bezier(0.2, 0.9, 0.25, 1)" };
/** How much further than the screen rows are followed, for the ones about to come into view. */
const MARGIN = 160;

export const still = () => typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Each row's own glide, and the ghost of one still lifting out of the field. */
const gliding = new WeakMap();
const flying = new WeakMap();

const rowsOf = (content) => [...(content?.children ?? [])].filter((row) => !row.hidden);

/**
 * Where each row is on the screen right now, mid-glide included: Map(row → its top, or for one
 * still lifting out of the field, where its bubble is).
 */
export function places(content) {
  const found = new Map();
  if (!content || still()) return found;
  const rows = rowsOf(content);
  const end = window.innerHeight + MARGIN;
  // From the newest up: the rest of a long history is above the screen.
  for (let i = rows.length - 1; i >= 0; i--) {
    const box = rows[i].getBoundingClientRect();
    if (box.bottom < -MARGIN) break;
    if (box.top > end) continue;
    const flight = flying.get(rows[i]);
    found.set(rows[i], flight ? { bubble: flight.ghost.firstElementChild.getBoundingClientRect() } : { top: box.top });
  }
  return found;
}

function run(node, dx, dy) {
  const motion = node.animate([{ transform: `translate3d(${dx}px, ${dy}px, 0)` }, { transform: "none" }], GLIDE);
  gliding.set(node, motion);
  motion.onfinish = () => gliding.get(node) === motion && gliding.delete(node);
}

/** Takes each row from where it was (`places`, read before the change) to where it is now. */
export function glide(content, before) {
  if (!before?.size || still()) return;
  const moves = [];
  for (const row of before.keys()) {
    gliding.get(row)?.cancel();
    gliding.delete(row);
  }
  for (const [row, was] of before) {
    if (!row.isConnected) continue;
    if (was.bubble) {
      flying.get(row)?.land();
      const bubble = bubbleOf(row);
      const box = bubble?.getBoundingClientRect();
      if (box) moves.push([bubble, was.bubble.left - box.left, was.bubble.bottom - box.bottom]);
    } else moves.push([row, 0, was.top - row.getBoundingClientRect().top]);
  }
  // Read first, then moved: one layout for the lot.
  for (const [node, dx, dy] of moves) if (Math.abs(dy) >= 0.5 || Math.abs(dx) >= 0.5) run(node, dx, dy);
}

/** The whole list was moved by `by` points in one go (the composer grew or shrank): it glides there. */
export function glideBy(content, by) {
  if (!by || still()) return;
  const now = places(content);
  for (const was of now.values()) if (was.top !== undefined) was.top += by;
  glide(content, now);
}

const bubbleOf = (row) => row.querySelector(".msg:not(.msg--quote) > .msg__swipe");

/**
 * What was just sent lifts out of the field it was typed in: a copy of the bubble (over the composer,
 * which the list itself can't reach) flies from `from` to the bubble's own place, and hands over there.
 * @param from { left, bottom, width? } on the screen; with a width (a photo in the tray) it grows from that size.
 */
export function launch(row, from, host) {
  const bubble = row && bubbleOf(row);
  if (!bubble || !from || !host || still()) return false;
  // Chat.css: the bubble waits unseen while its copy flies, and doesn't arrive a second time after.
  row.dataset.launching = "";
  row.dataset.launched = "";
  const line = bubble.parentElement;
  const to = bubble.getBoundingClientRect();
  const place = line.getBoundingClientRect();
  const frame = host.getBoundingClientRect();
  const ghost = line.cloneNode(false);
  for (const name of ["data-id", "data-arrive", "data-pressed"]) ghost.removeAttribute(name);
  ghost.classList.add("chat__launch");
  ghost.setAttribute("aria-hidden", "true");
  ghost.append(bubble.cloneNode(true));
  Object.assign(ghost.style, { left: `${place.left - frame.left - host.clientLeft}px`, top: `${place.top - frame.top - host.clientTop}px`, width: `${place.width}px` });
  host.append(ghost);
  const scale = from.width ? Math.min(1, from.width / Math.max(1, to.width)) : 1;
  const start = `translate3d(${from.left - to.left}px, ${from.bottom - to.bottom}px, 0) scale(${scale})`;
  const motion = ghost.firstElementChild.animate(
    [
      { transform: start, opacity: from.width ? 1 : 0.35 },
      { opacity: 1, offset: 0.2 },
      { transform: "none", opacity: 1 },
    ],
    LAUNCH,
  );
  const land = () => {
    if (!flying.delete(row)) return;
    ghost.remove();
    delete row.dataset.launching;
  };
  flying.set(row, { ghost, land });
  motion.onfinish = land;
  motion.oncancel = land;
  return true;
}

/** Something sent from far up the chat: the newest messages rise into view instead of cutting in. */
export function rise(viewport) {
  if (still()) return;
  viewport?.animate([{ opacity: 0, transform: "translate3d(0, 36px, 0)" }, { opacity: 1, transform: "none" }], GLIDE);
}

/**
 * A part of the composer that opens or gets taller grows from the height it had (`from`), and the
 * list follows its edge frame by frame (ChatPage.jsx reads data-growing), rather than both jumping.
 */
export function grow(node, from = 0) {
  const to = node?.offsetHeight ?? 0;
  if (!node || still() || Math.abs(to - from) < 2) return;
  const composer = node.closest(".composer");
  const { marginBottom, paddingTop, paddingBottom } = getComputedStyle(node);
  const opening = from === 0;
  const motion = node.animate(
    [
      { height: `${from}px`, ...(opening ? { opacity: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0, minHeight: 0, overflow: "hidden" } : {}) },
      { height: `${to}px`, ...(opening ? { opacity: 1, marginBottom, paddingTop, paddingBottom, minHeight: 0, overflow: "hidden" } : {}) },
    ],
    { duration: opening ? 240 : 150, easing: GLIDE.easing },
  );
  composer?.setAttribute("data-growing", "");
  const done = () => composer?.getAnimations({ subtree: true }).some((other) => other !== motion && other.id === "grow" && other.playState === "running") || composer?.removeAttribute("data-growing");
  motion.id = "grow";
  motion.onfinish = done;
  motion.oncancel = done;
}
