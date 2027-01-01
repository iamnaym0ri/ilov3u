// How a section's page waits while another one shows (KeptTabs.jsx, glide.js).
//
// React hides such a page with `display: none`, and then the browser forgets everything it had worked out for it: coming back means
// every style and every place on it again, thousands of things, while a finger waits. On the shelf it stays as it is, worked out and
// in place, only not drawn (`content-visibility`, app-shell.css; where iOS doesn't know that yet it's taken off the page as before).
const AWAY = "data-sx-away", OLD = "data-sx-old";
const held = new WeakMap(); // a page on the shelf → its style, which mustn't be forgotten while it's held
const resting = new WeakMap(); // a page on the shelf → its endless drawings, stopped

/** What moves without end on a page nobody sees stops where it is (not every iOS does that by itself), and goes on from there. */
function rest(page) {
  if (!page.hasAttribute(AWAY) || resting.has(page)) return;
  const endless = (page.getAnimations?.({ subtree: true }) ?? []).filter((one) => one.playState === "running" && one.effect?.getTiming().iterations === Infinity);
  endless.forEach((one) => one.pause());
  resting.set(page, endless);
}
function wake(page) {
  // (One that ended meanwhile, because what it was on has changed, stays ended.)
  resting.get(page)?.forEach((one) => one.playState === "paused" && one.play());
  resting.delete(page);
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
/** It's shown again, and React has it back. */
export function takeOut(page) {
  const style = held.get(page);
  if (!style) return;
  wake(page);
  delete style.setProperty;
  held.delete(page);
  page.removeAttribute(OLD);
  page.removeAttribute(AWAY);
  page.removeAttribute("aria-hidden");
}
export const isOut = (page) => page.className !== "sx-ground" && page.style?.display !== "none" && !page.hasAttribute(AWAY) && !page.hasAttribute(OLD);
