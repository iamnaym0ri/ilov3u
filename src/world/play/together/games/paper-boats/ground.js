// Where things lie in the garden: the same while the boats are folded and while the pebbles fly, so the pond one has just set stays
// where it is when it begins.
import { useBox } from "../_tables/useBox.js";

const HEAD = 34;
const DOCK_MIN = 92;
const MINI_MAX = 112;

function layout(width, height) {
  const GAP = height < 480 ? 17 : 24;
  const big = Math.max(120, Math.min(width - 42, height - HEAD - GAP * 2 - DOCK_MIN - 8));
  const x = (width - big) / 2;
  const mini = Math.max(64, Math.min(MINI_MAX, height - HEAD - 4 - big - GAP - 2 - 30));
  // Centre the whole thing (title, pond, dock and the little pond's label under it) in the height left.
  const used = HEAD + 4 + big + GAP + 2 + mini + 26;
  const lift = Math.max(0, Math.floor((height - used) / 2));
  const top = lift + HEAD + 4;
  const dockTop = top + big + GAP + 2;
  return { big, mini, x, top, dockTop, head: lift };
}

export function useGround(root, size) {
  const box = useBox(root);
  const ground = layout(box.width, box.height);
  const vars = {
    "--x": `${ground.x}px`,
    "--big": `${ground.big}px`,
    "--mini": `${ground.mini}px`,
    "--top": `${ground.top}px`,
    "--dock": `${ground.dockTop}px`,
    "--head": `${ground.head}px`,
    "--cell": `${ground.big / size}px`,
  };
  return { ground, vars, there: box.width > 0 };
}

let set = null;
/** The match whose boats were set on the water while one looked: its first pebble gets a beginning (Battle.jsx). */
export const boatsSet = (id) => (set = id);
export const justSet = (id) => set === id;
