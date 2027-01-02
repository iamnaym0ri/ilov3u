// A collar on a pet that rolls over: the band stays round its neck, and what hangs from it slides down onto its chest. So its head
// never lies on its name.
import { drawCollar } from "./collar.js";

/** Like drawCollar. `over`: 0 to 1, how much it has slid, `to`: { x, y, tilt }, how far that is with its nose to the right. */
export function hangOn(ctx, at, look, part, over, to) {
  if (over < 0.01) return drawCollar(ctx, at, look, part);
  const down = { ...at, x: at.x + to.x * over * at.k, y: at.y + to.y * over, swing: at.swing + to.tilt * over * at.k };
  if (part !== "tag") drawCollar(ctx, at, { ...look, only: "band" }); // (and its bow)
  if (part === "band" || look.only === "band") return;
  for (const only of ["charm", "tag"]) if (!look.only || look.only === only) drawCollar(ctx, down, { ...look, only }, "tag");
}
