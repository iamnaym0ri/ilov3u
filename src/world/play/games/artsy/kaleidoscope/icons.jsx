// The small things on the sill (sillArt.js, stones.js), and the two signs on the keys above.
import { memo } from "react";
import { box, brush, mirror, sizes, slices } from "./sillArt.js";
import { six, stone } from "./stones.js";

// (Small and many: they stand in the page as they are, that's sooner than a picture of each.)
const Thing = memo(({ of, width = 32, wide = 32 }) => <svg className="kal-thing" viewBox={`0 0 ${wide} 32`} width={width} height={(width * 32) / wide} aria-hidden="true" dangerouslySetInnerHTML={{ __html: of }} />);
export const BrushIcon = memo(({ id }) => <Thing of={brush(id)} />);
export const SizeIcon = memo(({ size }) => <Thing of={sizes(size)} />);
export const SliceIcon = memo(({ n }) => <Thing of={slices(n)} />);
export const MirrorIcon = memo(({ on }) => <Thing of={mirror(on)} />);
export const PaletteIcon = memo(({ palette }) => <Thing width={36} of={box(palette.colors)} />);
/** A stone of the palette: every place in it has a cut of its own; `all`: one stone with all the colours. */
export const Gem = memo(({ colour, cut = 0, all = null }) => <Thing width={38} of={stone(all ? "round" : cut, all ?? colour, all ? "kg-all" : `kg${cut}`)} />);
export const Six = memo(({ palette }) => <Thing wide={48} width={51} of={six(palette.colors, palette.id)} />);
export const SpinIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300M19.500 3.800v4.200h-4.200" />
    <circle cx="12" cy="12" r="1.600" fill="currentColor" />
  </svg>
);
export const SweepIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.100" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18.500 4.500 12.600 12M8.600 11l6 4.800c-.6 3-3 4.700-6.400 4.700H4.500c1.600-1.600 2-3 2.200-5.200.2-2 .8-3.300 1.900-4.300ZM8.800 20.300c1-.8 1.600-1.700 1.900-2.900" />
  </svg>
);
