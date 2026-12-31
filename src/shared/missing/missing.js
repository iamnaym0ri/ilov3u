// Something is still missing (round 11, the owner: "not in a loud error way but missing form of way"). A send or save button never
// looks dead: a tap on it while something is empty leads there. The empty place gets a dashed edge, like the free
// spot on a sticker page, a little card says what goes in it, and the keyboard is up. As soon as it's filled, it goes.
//
//   if (pointOut([!title.trim() && { at: () => titleRef.current, say: "a title" }, …], { so: "it can go" })) return;
//
// EditSheet has it built in: `needs` (shared/edit/EditPencil.jsx).
import { haptic } from "../../lib/native.js";
import { left, sentence } from "./words.js";
import "./missing.css";

export { left, sentence };

const LIFE = 6500;
const AIR = 6; // how far the edge stands off the thing it's round
let shown = null; // what's pointed at now: { off() }
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.littleMotion === "off";
const nodeOf = (at) => (typeof at === "function" ? at() : (at?.current ?? at)) ?? null;
/** What scrolls or cuts round it: nothing is drawn outside of that. */
const cutters = (node) => {
  const all = [];
  for (let up = node.parentElement; up && up !== document.body; up = up.parentElement) if (getComputedStyle(up).overflowY !== "visible") all.push(up);
  return all;
};
const typed = (node) => node.matches("input:not([type=file]):not([type=date]):not([type=datetime-local]), textarea, [contenteditable=true]");
const HEART = '<svg viewBox="0 0 20 18" aria-hidden="true"><path d="M10 16.4C4.6 12.7 1.6 9.8 1.6 6.3A4.3 4.3 0 0 1 10 4.7a4.3 4.3 0 0 1 8.4 1.6c0 3.5-3 6.4-8.4 10.1Z"/></svg>';

export function clearMissing() {
  shown?.off();
}

/**
 * Leads to what's missing, if anything is: true then, false if all is there. `on`: it's shown already and only goes on to the
 * next thing (no scrolling, no keyboard of its own).
 */
export function pointOut(needs, { so, on = false } = {}) {
  const list = left(needs)
    .map((need) => ({ ...need, node: nodeOf(need.at) }))
    .filter((need) => need.node?.isConnected);
  const missing = left(needs).length > 0;
  shown?.off(on);
  if (!missing) return false;
  if (!list.length) return true;
  if (!on) haptic("light");
  const first = list[0].node;
  if (!on) {
    first.scrollIntoView({ block: "center", behavior: still() ? "auto" : "smooth" });
    // (In the tap itself, or iOS keeps the keyboard down.)
    if (typed(first) && document.activeElement !== first) first.focus({ preventScroll: true });
  }

  const layer = document.createElement("div");
  layer.className = "ms";
  if (on) layer.dataset.on = "";
  const slots = list.map(({ node }) => {
    const slot = document.createElement("i");
    slot.className = "ms-slot";
    slot.setAttribute("aria-hidden", "true");
    layer.append(slot);
    return { node, slot, cuts: cutters(node) };
  });
  const card = document.createElement("p");
  card.className = "ms-card";
  card.setAttribute("role", "status");
  card.innerHTML = HEART;
  const words = document.createElement("span");
  card.append(words);
  layer.append(card);
  document.body.append(layer);
  words.textContent = sentence(needs, so);
  // As wide as its lines are, once they're balanced.
  card.style.animation = "none"; // (measured lying straight)
  const range = document.createRange();
  range.selectNodeContents(words);
  words.style.width = `${Math.ceil(range.getBoundingClientRect().width) + 1}px`;
  card.style.animation = "";

  let frame = 0;
  let gone = false;
  const lay = () => {
    if (gone) return;
    let first = null;
    let last = null;
    for (const each of slots) {
      const box = each.node.isConnected ? each.node.getBoundingClientRect() : null;
      let [top, bottom, cut] = box ? [box.top - AIR, box.bottom + AIR, false] : [0, 0, false];
      for (const node of each.cuts) {
        const edge = node.getBoundingClientRect();
        if (edge.top + 3 > top) top = edge.top + 3;
        if (edge.bottom - 3 < bottom) [bottom, cut] = [edge.bottom - 3, true];
      }
      const there = box && box.width > 0 && bottom - top > 14 && bottom > 40 && top < innerHeight - 20;
      each.slot.hidden = !there || each.done;
      if (!there || each.done) continue;
      const left = Math.max(3, box.left - AIR);
      Object.assign(each.slot.style, { transform: `translate(${left}px, ${top}px)`, width: `${Math.min(innerWidth - 3, box.right + AIR) - left}px`, height: `${bottom - top}px` });
      const place = { left, top, bottom, cut };
      if (!first || top < first.top) first = place;
      if (!last || bottom > last.bottom) last = place;
    }
    card.hidden = !first;
    if (first) {
      // Under the last of them, so it covers none; or over the first where the keyboard or an edge is near.
      const high = card.offsetHeight;
      // (Down there is the button they tapped, unless the keyboard is.)
      const end = window.visualViewport ? visualViewport.offsetTop + visualViewport.height : innerHeight;
      const low = end - (end > innerHeight - 80 ? 96 : 10);
      const under = last.bottom - 6;
      const over = first.top - high + 6;
      const y = !last.cut && under + high < low ? under : over > 8 ? over : Math.min(first.bottom - 6, low - high);
      const x = Math.min(Math.max(10, first.left + 14), innerWidth - card.offsetWidth - 10);
      card.style.translate = `${x}px ${y}px`;
    }
    frame = requestAnimationFrame(lay);
  };
  lay();

  const off = (now) => {
    if (gone) return;
    gone = true;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    document.removeEventListener("input", filled, true);
    document.removeEventListener("pointerdown", elsewhere, true);
    if (shown === mine) shown = null;
    if (now) return layer.remove();
    layer.dataset.leaving = "";
    setTimeout(() => layer.remove(), 260);
  };
  const filled = (event) => {
    for (const each of slots) if (each.node === event.target || each.node.contains(event.target)) each.done = true;
    if (slots.every(({ done }) => done)) off();
  };
  const since = performance.now();
  const elsewhere = (event) => performance.now() - since > 500 && !slots.some(({ node }) => node.contains(event.target)) && off();
  const timer = setTimeout(off, LIFE);
  document.addEventListener("input", filled, true);
  document.addEventListener("pointerdown", elsewhere, true);
  const mine = (shown = { off });
  return true;
}
