import { useEffect, useId, useState } from "react";
import { PaintedIn, usePiece } from "../../../games/_solo/paint.jsx";
import { flowerById } from "../../../games/artsy/bouquet/flowers.jsx";
import { FRONT_BOX, FULL, Head, Stem, prepare } from "../../../games/artsy/bouquet/Bouquet.jsx";
import { seat } from "../../../games/artsy/bouquet/logic.js";
import { insideOf, openFor } from "../../../games/artsy/bouquet/paper.js";
import { CardWords, PARTS, PART_BOX, RibbonPart, TAG_BOX, Tag } from "../../../games/artsy/bouquet/ribbons.jsx";
import { WrapBack, WrapFront, paperOf } from "../../../games/artsy/bouquet/wraps.jsx";
import { light, mix, shade } from "../../../games/artsy/bouquet/colour.js";
import { CORD_BOX, CROWN_BOX, Cord, LEAF_BOX, OuterCrown, OuterLeaf } from "./bouquet-paper.jsx";

// A bouquet, wrapped the way a florist hands it over: its own paper folded in over the flowers and
// tied at the neck with a red thread. Opening pulls the thread, the two leaves of paper fall open to
// the sides and the flowers come up in three waves, the ones at the back first. Every part only has
// two resting places (gift.css, [data-open]), so the same film closes it again, from any moment.
// All of it is painted pictures (_solo/paint.jsx); only they move.
// The paper outside is painted first and nothing is shown before it's there, so nobody sees what's inside too early.
const WAVES = 3, SCALE = 1.1, FIRST = { soon: true };
const usePic = (id, art, box, scale) => { const url = usePiece(id, art, box, box[2] * scale, FIRST)?.url; return url ? { href: url, x: box[0], y: box[1], width: box[2], height: box[3], preserveAspectRatio: "none" } : null; };

/** `onReady`: called once the flowers inside are painted too; only then can it be opened (or after a few seconds in any case). */
export default function BouquetGift({ bouquet, open, onReady }) {
  const items = (bouquet?.items ?? []).filter((item) => flowerById(item.kind));
  const wrap = bouquet?.wrap ?? { id: "kraft", c: 0 }, ribbon = bouquet?.ribbon;
  const { kind, c, a, turned } = paperOf(wrap), wide = openFor(items.map(seat));
  // The outer paper is always plain, in the wrap's own colour, so what's inside stays a surprise.
  const main = kind === "gingham" || kind === "hearts" ? light(a, 0.62) : kind === "cellophane" ? mix(c, a, 0.7) : c, under = mix(main, shade(main, 0.6), 0.22);
  const name = `${kind}:${wrap.c ?? 0}`, clip = `bqg${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const below = usePic(`bqol:${name}:u`, <OuterLeaf main={under} turned={turned} under />, LEAF_BOX, SCALE), over = usePic(`bqol:${name}:o`, <OuterLeaf main={main} turned={turned} />, LEAF_BOX, SCALE);
  const crown = usePic(`bqoc:${name}`, <OuterCrown main={main} turned={turned} />, CROWN_BOX, SCALE), cord = usePic("bqcord", <Cord />, CORD_BOX, SCALE), front = usePic(`bwf:${name}:${wide}`, <WrapFront wrap={wrap} open={wide} />, FRONT_BOX, 1.2);
  const tied = PARTS.map((part) => usePic(`br:${ribbon?.id}:${ribbon?.c ?? 0}:${part}`, <RibbonPart ribbon={ribbon} part={part} />, PART_BOX[part], 1.2)), tag = usePic("btag", <Tag />, TAG_BOX, 1.2); // eslint-disable-line react-hooks/rules-of-hooks
  const all = Boolean(bouquet) && [below, over, crown, cord, front, tag, ...tied].every(Boolean), [there, setThere] = useState(all);
  useEffect(() => { if (all) setThere(true); }, [all]);
  useEffect(() => { const late = setTimeout(() => setThere(true), 10000); return () => clearTimeout(late); }, []); // (whatever happens to a picture: a gift can always be opened)
  useEffect(() => {
    if (!there) return undefined;
    let here = true;
    Promise.race([prepare({ items: bouquet?.items ?? [], wrap }), new Promise((go) => setTimeout(go, 9000))]).then(() => here && onReady?.());
    return () => { here = false; };
  }, [there]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <svg className="bqg" data-open={open || undefined} data-there={there || undefined} viewBox="0 0 340 400" role="img" aria-label={open ? "a bouquet" : "a wrapped bouquet"} style={{ "--bq-shut": 0.7 / wide }}>
      <defs><clipPath id={clip}><path d={insideOf(wide)} /></clipPath></defs>
      <g transform="translate(20 0)">
      {there && <g className="bqg__papers">
        <PaintedIn id={`bwb:${name}:${wide}`} box={FULL}><WrapBack wrap={wrap} open={wide} /></PaintedIn>
      </g>}
      {there && Array.from({ length: WAVES }, (_, wave) => (
        <g key={wave} className="bqg__wave" style={{ "--wave": wave }}>
          {items.filter((_, i) => Math.floor((i * WAVES) / items.length) === wave).map((item) => (
            <Stem key={item.id} item={item} clip={`url(#${clip})`} />
          ))}
          {items.filter((_, i) => Math.floor((i * WAVES) / items.length) === wave).map((item) => (
            <Head key={item.id} item={item} />
          ))}
        </g>
      ))}
      <g className="bqg__leaf bqg__leaf--under"><g transform="translate(300 0) scale(-1 1)"><image {...below} /></g></g>
      <g className="bqg__leaf bqg__leaf--over"><image {...over} /></g>
      <g className="bqg__crown"><image {...crown} /></g>
      <g className="bqg__thread"><image {...cord} /></g>
      <g className="bqg__front"><image {...front} /></g>
      {tied.map((part, i) => <image key={PARTS[i]} {...part} />)}
      <g className="bqg__card">{bouquet?.card ? <><image {...tag} /><CardWords text={bouquet.card} /></> : null}</g>
      </g>
    </svg>
  );
}
