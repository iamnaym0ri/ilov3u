// The hearts that rise out of its fur when somebody strokes it: one for each stroke, a few kinds, each with its own small way up
// (live/stroke.js says when and where). Every heart is two things that move: it floats, and it sways.
import { still } from "../../shared/edit/motion.js";

const HEART = "M12 20.6C9.4 18.700 2.900 14.300 2.900 8.700 2.900 5.700 5.200 3.600 7.700 3.600c1.900 0 3.400 1 4.300 2.700.9-1.700 2.400-2.700 4.300-2.700 2.500 0 4.800 2.100 4.800 5.100 0 5.600-6.500 10-9.100 11.900Z";
const LINE = "#46152a";
const one = (fill, deep, shine, more = "") => `<path d="${HEART}" fill="${fill}" stroke="${LINE}" stroke-width="1.700" stroke-linejoin="round"/><path d="M12 19.100c2.700-2 7.800-5.700 7.800-10.300 0-1.700-.9-3-2.200-3.600 1 5.400-3 9.600-8.300 11.600.9.900 1.900 1.700 2.700 2.300Z" fill="${deep}"/><path d="M5.400 8.900c0-1.700 1-2.900 2.300-3.200" fill="none" stroke="${shine}" stroke-width="1.900" stroke-linecap="round"/>${more}`;
/** Red, like the ones on the page; a soft lilac one; one of two that belong together; and the one you type. */
const KINDS = [
  { w: 19, svg: one("#e5405b", "#c62643", "#ffc9c9") },
  { w: 16, svg: one("#c9b2f2", "#a98ae0", "#f4edff") },
  { w: 23, box: "0 0 31 24", svg: `<g transform="rotate(-10 12 12)">${one("#e5405b", "#c62643", "#ffc9c9")}</g><g transform="translate(17.500 9.500) rotate(14) scale(.58)">${one("#ffd58a", "#f2b45c", "#fff6df")}</g>` },
  { w: 20, box: "0 0 27 22", svg: `<path d="M11.500 4.500 3.800 10.800 11.500 17.200M16 5.200c1.600-1.700 6.400-1.600 6.300 1.700-.1 2.400-2.200 3.400-4.100 3.600 2.600 0 5 1.200 4.700 4-.3 3.500-5.600 4.100-7.900 1.700" fill="none" stroke="${LINE}" stroke-width="5.600" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.500 4.500 3.800 10.800 11.500 17.200M16 5.200c1.600-1.700 6.400-1.600 6.300 1.700-.1 2.400-2.200 3.400-4.100 3.600 2.600 0 5 1.200 4.700 4-.3 3.500-5.600 4.100-7.900 1.700" fill="none" stroke="#ff8fa0" stroke-width="2.700" stroke-linecap="round" stroke-linejoin="round"/>` },
];
/** Mostly red; now and then another one. */
const ORDER = [0, 1, 0, 2, 0, 3, 1, 0, 2];
const MOST = 5;

/** One goes up from `x`, `y` of `layer`. `n`: the how manieth; `quiet`: a small one, for one that's weak. */
export function heartUp(layer, { x, y, n = 0, quiet = false }) {
  if (!layer || layer.querySelectorAll(".pt-heart").length >= MOST) return;
  const kind = KINDS[quiet ? 1 : ORDER[n % ORDER.length]];
  const node = document.createElement("i");
  node.className = "pt-heart";
  node.setAttribute("aria-hidden", "true");
  if (quiet) node.dataset.quiet = "";
  if (still()) node.dataset.calm = "";
  const side = n % 2 ? 1 : -1;
  node.style.cssText = `left:${(x - kind.w / 2 + side * (3 + (n % 3) * 3)).toFixed(1)}px;top:${y.toFixed(1)}px;--pt-way:${side}`;
  node.innerHTML = `<svg viewBox="${kind.box ?? "0 0 24 23"}" width="${kind.w}" height="${Math.round(kind.w * (kind.box ? 0.79 : 0.96))}">${kind.svg}</svg>`;
  node.addEventListener("animationend", (event) => event.target === node && node.remove());
  layer.append(node);
}
