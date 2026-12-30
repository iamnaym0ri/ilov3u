// The garden the two ponds lie in, seen from above, as pictures (pond-art.jsx draws them): the lawn through the whole screen, a
// pond's water in its ring of stones, what grows there, and its flag.
import { memo } from "react";
import { Painted, Still, usePicture } from "../../../games/_solo/paint.jsx";
import { night } from "../_tables/parts.jsx";
import { FlagArt, GreenArt, LawnArt, PondArt, pondFrame } from "./pond-art.jsx";

const FREE = { width: null, height: null };

/** The lawn: blades, clover, daisies, mown in soft stripes. */
export function Lawn() {
  const dark = night();
  const url = usePicture(`pb:lawn:${dark}`, <LawnArt dark={dark} />, [0, 0, 296, 380], 296, { soon: true });
  return <i className="pb-lawn" style={url ? { backgroundImage: `url("${url}")` } : undefined} aria-hidden="true" />;
}

// A pond is 400 wide (50 a square); the stones lie on its edge, and so do the pictures: a little larger than the water.
const over = (wide, tall) => { const [x, y, w, h] = pondFrame(wide, tall); return { left: `${(x / wide) * 100}%`, top: `${(y / tall) * 100}%`, width: `${(w / wide) * 100}%`, height: `${(h / tall) * 100}%` }; };
/** The water and its stones; `theirs`: by evening light. */
export const Water = memo(function Water({ wide = 400, tall = 400, theirs = false }) {
  const dark = night(), box = pondFrame(wide, tall);
  return <Still id={`pb:pond:${wide}:${tall}:${theirs}:${dark}`} box={box} width={box[2]} className="pb-pond__art" style={over(wide, tall)}><PondArt wide={wide} tall={tall} theirs={theirs} dark={dark} /></Still>;
});
/** Lilies in it, reeds beside it. */
export const Green = memo(function Green({ wide = 400, tall = 400, theirs = false }) {
  const dark = night(), box = pondFrame(wide, tall);
  return <Still id={`pb:green:${wide}:${tall}:${theirs}:${dark}`} box={box} width={box[2]} className="pb-pond__art" style={over(wide, tall)}><GreenArt wide={wide} tall={tall} theirs={theirs} dark={dark} /></Still>;
});

/** Whose pond this is: their little flag, stuck between the stones. */
export const Flag = memo(function Flag({ owner }) {
  const dark = night();
  return (
    <span className="pb-flag" aria-hidden="true">
      <Painted id={`pb:pole:${dark}`} box={[0, 0, 48, 60]} width={40} style={FREE}><FlagArt part="pole" owner={owner} dark={dark} /></Painted>
      <Painted id={`pb:flag:${owner}`} box={[0, 0, 48, 60]} width={40} className="pb-flag__cloth" style={FREE}><FlagArt part="cloth" owner={owner} /></Painted>
    </span>
  );
});
