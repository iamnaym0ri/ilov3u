// How a section's page waits while another one shows (KeptTabs.jsx, glide.js).
//
// React hides such a page with `display: none`, and then the browser forgets everything it had worked out for it: coming back means
// every style and every place on it again, thousands of things, while a finger waits. On the shelf it stays as it is, worked out and
// in place, only not drawn (`content-visibility`, app-shell.css; where iOS doesn't know that yet it's taken off the page as before).
import { keepsResting } from "./rest.js";

const AWAY = "data-sx-away", OLD = "data-sx-old";
const held = new WeakMap(); // a page on the shelf → its style, which mustn't be forgotten while it's held
const resting = new WeakMap(); // a page on the shelf → its endless drawings, stopped
const WAKE = 520; // ms after it's taken out: once it has come (glide.js TIME). To ask a drawing anything has the whole page worked out

/** What moves without end on a page nobody sees stops where it is (not every iOS does that by itself), and goes on from there. */
function rest(page) {
  if (!page.hasAttribute(AWAY) || resting.has(page)) return;
  const endless = (page.getAnimations?.({ subtree: true }) ?? []).filter((one) => one.playState === "running" && one.effect?.getTiming().iterations === Infinity);
  endless.forEach((one) => one.pause());
  resting.set(page, endless);
}
function wake(page) {
  if (held.has(page)) return; // (gone again meanwhile: it rests on)
  // (First every question, then every change: each answer after a change costs a pass over the whole page, and Us has a hundred of
  // them. One that ended meanwhile, because what it was on has changed, stays ended.)
  const still = (resting.get(page) ?? []).filter((one) => one.playState === "paused");
  resting.delete(page);
  still.forEach((one) => keepsResting(one) || one.play());
}

/** React hides a page once more whenever it has a moment for it: while we hold it, that's not its business. */
function hold(page) {
  if (held.has(page)) return;
  const style = page.style;
  style.removeProperty("display");
  style.setProperty = (name, ...more) => void (name === "display" || CSSStyleDeclaration.prototype.setProperty.call(style, name, ...more));
  held.set(page, style);
}
/** The page that's just been left stays where it is, under the new one. */
export function keepUnder(page) {
  hold(page);
  page.setAttribute(OLD, "");
}
export function putAway(page) {
  hold(page);
  page.removeAttribute(OLD);
  page.setAttribute(AWAY, "");
  setTimeout(rest, 900, page); // (not while they only leaf through the sections)
  page.setAttribute("aria-hidden", "true");
}
/** One picture drawn, and a breath after it, for whoever else wants something. */
const picture = () => new Promise((go) => requestAnimationFrame(() => setTimeout(go)));
const folded = new WeakMap(); // a page being worked out → unfolds all that's left of it at once
const PIECES = 8;
/**
 * A page in pieces, from the top: all of them folded away, so the first picture is only its frame. Returns what unfolds the next one
 * (false when that was the last). The pieces are the things on its longest way down that has three or more of them.
 */
function fold(page) {
  let list = page;
  for (let deep = 0; deep < 4 && list && (list === page || list.children.length < 3); deep += 1) {
    list = [...list.children].reduce((most, node) => (!most || node.getElementsByTagName("*").length > most.getElementsByTagName("*").length ? node : most), null);
  }
  const all = [...(list?.children ?? [])].filter((node) => node.style?.display === ""), size = Math.ceil(all.length / PIECES);
  if (all.length < 3) return () => false;
  all.forEach((node) => node.style.setProperty("display", "none", "important"));
  const next = (many = size) => {
    all.splice(0, many).forEach((node) => node.style.removeProperty("display"));
    return all.length > 0;
  };
  folded.set(page, () => (folded.delete(page), next(Infinity)));
  return next;
}
/**
 * A page nobody has seen yet is worked out while there's time: it lies under the one that shows, piece by piece with a picture for
 * each, so nothing that moves on the one that shows has to wait for long, and goes on the shelf. True once it's there.
 */
export async function makeReady(page) {
  if (held.has(page) || !CSS.supports("content-visibility", "hidden")) return false;
  // (Not every page has a ground of its own to cover it with.)
  const ground = document.createElement("div");
  ground.className = "sx-ground";
  page.before(ground);
  const next = fold(page), mine = () => held.has(page) && page.hasAttribute(OLD);
  keepUnder(page);
  page.setAttribute("aria-hidden", "true");
  await picture();
  while (mine() && next()) await picture();
  await picture();
  folded.get(page)?.();
  ground.remove();
  // (Called for meanwhile: then it's out already.)
  if (!mine()) return false;
  putAway(page);
  return true;
}
/** It's shown again, and React has it back. */
export function takeOut(page) {
  const style = held.get(page);
  if (!style) return;
  folded.get(page)?.();
  delete style.setProperty;
  held.delete(page);
  page.removeAttribute(OLD);
  page.removeAttribute(AWAY);
  page.removeAttribute("aria-hidden");
  setTimeout(wake, WAKE, page);
}
export const isOut = (page) => page.className !== "sx-ground" && page.style?.display !== "none" && !page.hasAttribute(AWAY) && !page.hasAttribute(OLD);
