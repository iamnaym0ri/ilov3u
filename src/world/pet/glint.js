// A pet that's cared for as well as can be shines: now and then three small stars around it, one after the other, while it's calm.
// Little elements that move by themselves (pet.css .pt-glint); nothing runs in between.
import { still } from "../../shared/edit/motion.js";

const EVERY = 7000;
const AROUND = [[-0.42, 0.86], [0.46, 0.66], [0.3, 1.02], [-0.5, 0.5], [0.02, 1.1], [0.52, 0.36]];
const STAR = '<svg width="16" height="16" viewBox="0 0 24 24"><path d="M12 1.500c1.300 6.200 4.300 9.200 10.500 10.500C16.300 13.300 13.300 16.300 12 22.500 10.700 16.300 7.700 13.300 1.500 12 7.700 10.700 10.700 7.700 12 1.500Z"/></svg>';

/** `lifeOf()`: the pet that's alive here (live/life.js), `box`: what it's drawn in. Gives the way to end it. */
export function shine(lifeOf, box, { first = 900 } = {}) {
  if (still()) return () => {};
  let n = 0;
  const go = () => {
    const life = lifeOf(), into = box();
    if (!life || !into || document.hidden || life.air) return;
    for (let i = 0; i < 3; i++) {
      const [x, y] = AROUND[(n * 3 + i * 2) % AROUND.length], node = document.createElement("i");
      node.className = "pt-glint";
      node.innerHTML = STAR;
      node.style.cssText = `left:${(life.x + x * 64 * life.scale - 8).toFixed(1)}px;top:${(life.y - y * 66 * life.scale - 8).toFixed(1)}px;animation-delay:${i * 240}ms;--pt-s:${[1, 0.7, 0.55][i]}`;
      node.addEventListener("animationend", () => node.remove());
      into.append(node);
    }
    n++;
  };
  const begin = setTimeout(go, first), timer = setInterval(go, EVERY);
  return () => (clearTimeout(begin), clearInterval(timer));
}
