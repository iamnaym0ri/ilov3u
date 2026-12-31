// "see all" opens the album out of the book (round 11): in the tap itself the page on the right comes up off it, over whatever is
// still being fetched, and lands as the album's first page; then what lies on it is there. One empty leaf moves, nothing else.
// Anybody else who comes to the album gets the usual push.
import { useLayoutEffect, useState } from "react";
import { prefersLessMotion } from "../../shared/effects.js";

const TIME = 380;
const LONGEST = 2500; // the album never came: the leaf goes
let leaf = null; // { node, box, run, at, off() }
let lands = null; // where the album's first page lay the last time

const put = (from, to) => `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
const inSight = (page) => {
  const box = page.getBoundingClientRect();
  return { left: box.left, top: box.top, width: box.width, height: Math.max(80, Math.min(box.height, innerHeight - box.top + 20)) };
};

/** The play page, as it goes: `page` is the one on the right in the open book. */
export function leaveTheBook(page) {
  leaf?.off();
  if (!page || prefersLessMotion()) return;
  const from = page.getBoundingClientRect();
  const wide = Math.min(680, innerWidth) - 40;
  const to = lands?.wide === innerWidth ? lands : { wide: innerWidth, left: (innerWidth - Math.min(680, innerWidth)) / 2 + 16, top: Math.min(270, innerHeight * 0.4), width: wide, height: innerHeight * 0.62 };
  const node = document.createElement("i");
  node.className = "sb-leaf";
  node.setAttribute("aria-hidden", "true");
  node.style.cssText = `left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px`;
  // (Among the app's own layers, so it stays under the tab bar.)
  (document.querySelector(".world") ?? document.body).append(node);
  const run = node.animate([{ transform: put(from, to) }, { transform: "none" }], { duration: TIME, easing: "cubic-bezier(.3, .7, .2, 1)", fill: "both" });
  const mine = {
    node, run, box: to, at: performance.now(),
    off(slowly = false) {
      if (leaf === mine) leaf = null;
      clearTimeout(timer);
      if (!slowly) return node.remove();
      node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "both" }).finished.catch(() => {}).then(() => node.remove());
    },
  };
  const timer = setTimeout(() => mine.off(true), LONGEST);
  leaf = mine;
}

/**
 * In the album: `root` holds its pages, `ready` when the first is there. Answers what the screen wears: "fly" while the leaf is in
 * the air, then "down"; undefined for everybody who came another way.
 */
export function useOutOfTheBook(root, ready) {
  const [on, setOn] = useState(() => (leaf && performance.now() - leaf.at < LONGEST ? "fly" : undefined));
  useLayoutEffect(() => {
    if (on !== "fly") return undefined;
    if (!leaf) return void setOn("down");
    const page = ready ? root.current?.querySelector(".scrapbook__page") : null;
    if (!page) {
      // Nothing there to land on (an empty book, or none that opened).
      const timer = setTimeout(() => (leaf?.off(true), setOn("down")), 700);
      return () => clearTimeout(timer);
    }
    const mine = leaf;
    const to = inSight(page);
    lands = { ...to, wide: innerWidth };
    let gone = false;
    const down = () => {
      if (gone) return;
      gone = true;
      setOn("down");
      requestAnimationFrame(() => mine.off(true));
    };
    // From where it is now to where the page really lies.
    const now = mine.node.getBoundingClientRect();
    const left = Math.max(140, TIME - (performance.now() - mine.at));
    mine.run.cancel();
    Object.assign(mine.node.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` });
    const still = Math.abs(now.left - to.left) + Math.abs(now.top - to.top) + Math.abs(now.width - to.width) < 2;
    mine.run = mine.node.animate([{ transform: put(now, to) }, { transform: "none" }], { duration: still ? 1 : left, easing: "cubic-bezier(.2, .7, .2, 1)", fill: "both" });
    mine.run.finished.catch(() => {}).then(down);
    return () => {
      if (!gone) mine.off();
      gone = true;
    };
  }, [on, ready, root]);
  return on;
}
