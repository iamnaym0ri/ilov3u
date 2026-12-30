// Something that goes through the air from one place of a game to another, over everything else: a copy of a drawing that flies and
// is gone. The game's own pieces are already where they belong by then.
import { fly, stillness } from "../../_solo/motion.js";

/** A copy of `drawing` (an svg) flies from box `a` to box `b` in `host` (positioned). Options as for `fly`. `then(node)`: what comes of it; without it, it's gone. */
export function send(host, drawing, a, b, options, then) {
  if (!host || !drawing || stillness()) return;
  const all = host.getBoundingClientRect();
  const node = document.createElement("i");
  const copy = drawing.cloneNode(true);
  Object.assign(copy.style, { display: "block", width: "100%", height: "100%", opacity: 1, transform: "none" });
  node.setAttribute("aria-hidden", "true");
  node.append(copy);
  node.style.cssText = `position:absolute;z-index:6;pointer-events:none;left:${a.left - all.left}px;top:${a.top - all.top}px;width:${a.width}px;height:${a.height}px`;
  host.append(node);
  fly(node, a, b, { scale: [1, b.width / (a.width || 1)], ...options, hold: true }).then(() => (then ? then(node) : node.remove()));
}
