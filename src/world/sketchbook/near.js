// What's near in a long book, and nothing else (Album.jsx): one watcher for every drawing in it, and the ones that come near are
// put on the page a few at a time, the nearest to where one is first, so a quick scroll never waits for a drawing. What one
// would already see (as the book opens) is there at once.
import { useEffect, useRef, useState } from "react";

const REACH = 900; // so far beyond the screen a drawing is there
const KEEP = 1500; // and so far it stays, once it is
const EACH = 2; // in one frame, of those that aren't in sight yet

const told = new Map(); // node -> say(near)
const coming = new Set();
let watcher = null;
let frame = 0;

function step() {
  frame = 0;
  const middle = innerHeight / 2;
  const list = [...coming].map((node) => ({ node, far: Math.abs(node.getBoundingClientRect().top - middle) })).sort((a, b) => a.far - b.far);
  const seen = list.filter(({ far }) => far < middle).length; // (they come first)
  for (const { node, far } of list.slice(0, Math.max(EACH, seen))) {
    coming.delete(node);
    // (Gone by again before its turn came.)
    if (far < middle + KEEP) told.get(node)?.(true);
  }
  if (coming.size) frame = requestAnimationFrame(step);
}
function watch(node, say) {
  watcher ??= new IntersectionObserver((reports) => {
    for (const { target, isIntersecting } of reports) {
      if (isIntersecting) coming.add(target);
      else if (!coming.delete(target)) told.get(target)?.(false);
    }
    if (coming.size && !frame) frame = requestAnimationFrame(step);
  }, { rootMargin: `${REACH}px 0px` });
  told.set(node, say);
  watcher.observe(node);
  return () => {
    told.delete(node);
    coming.delete(node);
    watcher.unobserve(node);
  };
}

/** [ref, near] */
export function useNear() {
  const box = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => watch(box.current, setNear), []);
  return [box, near];
}
