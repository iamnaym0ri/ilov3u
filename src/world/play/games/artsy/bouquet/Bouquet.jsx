import { memo, useEffect, useId, useMemo, useRef, useState } from "react";
import { PaintedIn, picture, usePicture, usePiece } from "../../_solo/paint.jsx";
import { inkOf, light, shade } from "./colour.js";
import { GROW, flowerById, footOf } from "./flowers.jsx";
import { FOLIAGE_BOX, Foliage, carries } from "./leaves.jsx";
import { insideOf, openFor } from "./paper.js";
import { CardWords, PARTS, PART_BOX, RibbonFlies, RibbonPart, TAG_BOX, Tag } from "./ribbons.jsx";
import { WrapBack, WrapFront, wrapById } from "./wraps.jsx";
import { H, PAD, VIEW, VIEW_W, headTransform, lookOf, seat, stemPath, turnOf } from "./logic.js";

// A whole bouquet as one SVG (bouquet space 300 × 400, shown with a margin each side: logic.js VIEW): the back of the wrap, every stem
// with its leaves, every flower head, then the front of the wrap, the ribbon and the card. All of it is painted once and shown as
// pictures (_solo/paint.jsx), the same ones wherever the bouquet stands: the editor (which moves heads, leaves and stems through refs
// while a finger drags), the shelves, the card. What's kept or sent is put together from the same pictures: `onto`.

const SCALE = 1.2, BACK = 1; // (px per unit on the largest phone's table; everything smaller uses the same pictures)
const grown = (box) => box.map((v) => v * GROW);
export const FULL = [-PAD, 0, VIEW_W, H];
export const FRONT_BOX = [0, 144, 300, 256];
/** A big flower is painted bigger, in steps, so that sizing one doesn't paint it again and again. */
const sizeStep = (s = 1) => (s <= 1.2 ? 1 : s <= 1.55 ? 1.3 : 1.6);

/** What stems are made of. */
const STEMS = { rose: ["#6b9a55", 3], peony: ["#74a25a", 3.2], ranunculus: ["#84ad63", 2.6], tulip: ["#93bf80", 3.6], lily: ["#6fa35c", 3.2], hydrangea: ["#7d9a5c", 3.4], carnation: ["#8fb8a0", 2.4], cosmos: ["#8bb56a", 1.8], sunflower: ["#7ba14f", 4.2], daisy: ["#83b064", 2], forget: ["#88b574", 1.8], lavender: ["#94b18e", 1.6], lilac: ["#8c7358", 2.6], "babys-breath": ["#9dbb8a", 1.5], "sweet-pea": ["#94c088", 2], cherry: ["#84604c", 3.4], eucalyptus: ["#9d8f78", 2], fern: ["#7d9a58", 2], leaves: ["#8a7a58", 2.2], "heart-pick": ["#d3aa70", 2.4], "star-pick": ["#d3aa70", 2.4], pearls: ["#d6b878", 1.5], butterfly: ["#b9b3bd", 1.1] };
const stemOf = (kind) => STEMS[kind] ?? ["#7ba464", 2.6];
const colourOf = (flower, item) => flower.colors[item.c] ?? flower.colors[0];
export const headKey = (flower, c, look) => `bq:${flower.id}:${c}:${look % flower.looks}`;

export const StemLines = ({ d, kind }) => {
  const [c, w] = stemOf(kind);
  return (
    <>
      <path d={d} fill="none" stroke={inkOf(c)} strokeWidth={w + 0.9} strokeLinecap="round" />
      <path d={d} fill="none" stroke={shade(c, 0.16)} strokeWidth={w} strokeLinecap="round" />
      <path d={d} fill="none" stroke={light(c, 0.4)} strokeWidth={w * 0.36} strokeLinecap="round" transform={`translate(${-w * 0.2} 0)`} />
    </>
  );
};
/** One flower's stem, and the leaves on it (behind every head). */
export const Stem = memo(function Stem({ item, register, clip }) {
  const flower = flowerById(item.kind);
  if (!flower) return null;
  const look = lookOf(item.id), at = seat(item), box = grown(flower.box);
  // (its stem comes with its head: a bare stalk stood there for a moment otherwise)
  const there = usePicture(headKey(flower, item.c, look), <Grown flower={flower} item={item} />, box, box[2] * (SCALE * sizeStep(item.s)));
  if (!there) return null;
  return (
    <g clipPath={clip}>
      <g ref={register ? (el) => register(item.id, "stem", el) : undefined}><StemLines d={stemPath(at, footOf(flower, look))} kind={item.kind} /></g>
      {carries(item.kind) && (
        <g ref={register ? (el) => register(item.id, "leaf", el) : undefined} transform={headTransform(at)}>
          <PaintedIn id={`bl:${item.kind}:${look % 3}`} box={grown(FOLIAGE_BOX)} scale={SCALE}><g transform={`scale(${GROW})`}><Foliage kind={item.kind} look={look % 3} /></g></PaintedIn>
        </g>
      )}
    </g>
  );
});

const Grown = ({ flower, item }) => <g transform={`scale(${GROW})`}><flower.Draw c={colourOf(flower, item)} look={lookOf(item.id) % flower.looks} /></g>;
/** One flower alone, in the bucket or in the hand: the same picture that then stands in the paper. */
export function Bloom({ flower, c, look, first = false }) {
  const box = grown(flower.box), url = usePiece(headKey(flower, c, look), <g transform={`scale(${GROW})`}><flower.Draw c={flower.colors[c] ?? flower.colors[0]} look={look % flower.looks} /></g>, box, box[2] * SCALE, first ? { soon: true } : {})?.url;
  return url ? <image href={url} x={box[0]} y={box[1]} width={box[2]} height={box[3]} preserveAspectRatio="none" /> : null;
}
/** Leaves of its kind, as they stand on its stem. */
export const Greens = ({ kind, look = 0 }) => (carries(kind) ? <PaintedIn id={`bl:${kind}:${look}`} box={grown(FOLIAGE_BOX)} scale={SCALE}><g transform={`scale(${GROW})`}><Foliage kind={kind} look={look} /></g></PaintedIn> : null);
export const Head = memo(function Head({ item, register }) {
  const flower = flowerById(item.kind);
  if (!flower) return null;
  const look = lookOf(item.id);
  return (
    <g ref={register ? (el) => register(item.id, "head", el) : undefined} transform={headTransform(seat(item))} data-flower={item.id}>
      <PaintedIn id={headKey(flower, item.c, look)} box={grown(flower.box)} scale={SCALE * sizeStep(item.s)}><Grown flower={flower} item={item} /></PaintedIn>
    </g>
  );
});

// ---------------------------------------------------------------- its pictures, before it's shown
const paperName = (wrap, open) => `${wrapById(wrap?.id).id}:${wrap?.c ?? 0}:${open}`;
const backOf = (wrap, open, small = 1) => picture(`bwb:${paperName(wrap, open)}`, <WrapBack wrap={wrap} open={open} />, FULL, FULL[2] * BACK * small, { soon: true });
const frontOf = (wrap, open, small = 1) => picture(`bwf:${paperName(wrap, open)}`, <WrapFront wrap={wrap} open={open} />, FRONT_BOX, FRONT_BOX[2] * SCALE * small, { soon: true });
const headOf = (flower, item, how = { soon: true }) => picture(headKey(flower, item.c, lookOf(item.id)), <Grown flower={flower} item={item} />, grown(flower.box), grown(flower.box)[2] * (SCALE * sizeStep(item.s)), how);
const leavesOf = (item) => picture(`bl:${item.kind}:${lookOf(item.id) % 3}`, <g transform={`scale(${GROW})`}><Foliage kind={item.kind} look={lookOf(item.id) % 3} /></g>, grown(FOLIAGE_BOX), grown(FOLIAGE_BOX)[2] * SCALE, { soon: true });
/** Paints what a bouquet needs, one after the other (so whatever else is waited for gets its turn in between). `still()`: is it still wanted? */
export async function prepare({ items = [], wrap }, still = () => true) {
  const all = items.filter((item) => flowerById(item.kind)).map(seat), open = openFor(all);
  for (const make of [() => backOf(wrap, open), () => frontOf(wrap, open), ...all.flatMap((item) => [() => headOf(flowerById(item.kind), item), carries(item.kind) && (() => leavesOf(item))])]) {
    if (!still()) return;
    if (make) await make().making;
  }
}

/** The paper's two halves, always changed together: the new ones come in over the last ones, which go. */
function usePapers(wrap, open, small) {
  const name = `${paperName(wrap, open)}:${small}`, [shown, setShown] = useState(null), latest = useRef(wrap);
  latest.current = wrap;
  useEffect(() => {
    let here = true;
    const two = [backOf(latest.current, open, small), frontOf(latest.current, open, small)];
    two.forEach((one) => one.users++);
    Promise.all(two.map((one) => one.making)).then(() => {
      const [back, front] = two.map((one) => one.url);
      if (here && back && front) setShown((old) => (old?.name === name ? old : { name, back, front, was: old && { back: old.back, front: old.front } }));
    });
    return () => {
      here = false;
      two.forEach((one) => one.users--);
    };
  }, [name]); // eslint-disable-line react-hooks/exhaustive-deps
  return shown;
}
function Half({ papers, side, box }) {
  if (!papers) return null;
  const at = { x: box[0], y: box[1], width: box[2], height: box[3], preserveAspectRatio: "none" };
  return <>{papers.was && <image key={`${papers.name}was`} href={papers.was[side]} className="bq-paper-goes" {...at} />}<image key={papers.name} href={papers[side]} className={papers.was ? "bq-paper" : undefined} {...at} /></>;
}
/** All its flowers are painted: then it's shown, whole, instead of coming in one by one. */
function useWhole(items) {
  const [there, setThere] = useState(items.length === 0), first = useRef(items);
  useEffect(() => {
    let here = true;
    Promise.all(first.current.map((item) => headOf(flowerById(item.kind), item).making)).then(() => here && setThere(true));
    return () => { here = false; };
  }, []);
  return there;
}

/** The front of the paper, the ribbon and the card, over the flowers. */
function Front({ bouquet, papers, ribbon = "tied", live = false }) {
  const { ribbon: bow, card } = bouquet, name = `${bow?.id}:${bow?.c ?? 0}`;
  return (
    <>
      <Half papers={papers} side="front" box={FRONT_BOX} />
      <g key={live ? `${ribbon === "open"}${name}` : "bow"} className={live ? "bq-bow" : undefined}>
        {(ribbon === "open" ? ["open"] : PARTS).map((part) => (
          <g key={part} className={`bq-rib bq-rib--${part}`}><PaintedIn id={`br:${name}:${part}`} box={PART_BOX[part]} scale={SCALE}><RibbonPart ribbon={bow} part={part} /></PaintedIn></g>
        ))}
      </g>
      {ribbon === "tying" && <RibbonFlies ribbon={bow} />}
      {card ? <g key={live ? card : "card"} className={live ? "bq-tag" : undefined}><PaintedIn id="btag" box={TAG_BOX} scale={SCALE}><Tag /></PaintedIn><CardWords text={card} /></g> : null}
    </>
  );
}
/**
 * `ribbon`: "tied" as always, "open" while it's still being made, "tying" for the moment between. `register`: the editor's, which moves
 * the parts itself. `small`: its papers only need this much of the full size (a shelf).
 */
export default function Bouquet({ bouquet, svgRef, className = "", label = "a bouquet", register, children, width, height, ribbon = "tied", small = 1 }) {
  const items = useMemo(() => (bouquet.items ?? []).filter((item) => flowerById(item.kind)), [bouquet.items]);
  const clip = `bqc${useId().replace(/[^a-zA-Z0-9]/g, "")}`, open = useMemo(() => openFor(items.map(seat)), [items]), papers = usePapers(bouquet.wrap, open, small), whole = useWhole(items) && Boolean(papers);
  return (
    <svg ref={svgRef} className={`bq-whole ${className}`.trim()} data-whole={whole || undefined} viewBox={VIEW} width={width} height={height} role="img" aria-label={label}>
      <defs><clipPath id={clip}><path d={insideOf(open)} /></clipPath></defs>
      <Half papers={papers} side="back" box={FULL} />
      <g>
        {items.map((item) => (
          <Stem key={item.id} item={item} register={register} clip={`url(#${clip})`} />
        ))}
      </g>
      <g>
        {items.map((item) => (
          <Head key={item.id} item={item} register={register} />
        ))}
      </g>
      <g pointerEvents="none">
        <Front bouquet={bouquet} papers={papers} ribbon={ribbon} live={Boolean(register)} />
      </g>
      {children}
    </svg>
  );
}

// ---------------------------------------------------------------- the same bouquet on a canvas: what's kept, sent or stands small on a shelf
const loaded = (url) => new Promise((done, failed) => { const image = new Image(); image.onload = () => done(image); image.onerror = failed; image.src = url; });
/** Draws it from the pictures there already are, `k` px for one unit, its left edge (the margin too) at 0. Everything but the card's words. */
export async function onto(ctx, bouquet, k) {
  const items = (bouquet.items ?? []).filter((item) => flowerById(item.kind)).map(seat), open = openFor(items);
  const put = async (one, box, place = null) => {
    await one.making;
    if (!one.url) return;
    const image = await loaded(one.url);
    ctx.save();
    if (place) (ctx.translate(place.x, place.y), ctx.rotate((turnOf(place) * Math.PI) / 180), ctx.scale(place.s ?? 1, place.s ?? 1));
    ctx.drawImage(image, ...box);
    ctx.restore();
  };
  ctx.save();
  ctx.scale(k, k);
  ctx.translate(PAD, 0);
  await put(backOf(bouquet.wrap, open), FULL);
  for (const item of items) {
    ctx.save();
    ctx.clip(new Path2D(insideOf(open)));
    const way = new Path2D(stemPath(item, footOf(flowerById(item.kind), lookOf(item.id)))), [c, w] = stemOf(item.kind);
    ctx.lineCap = "round";
    for (const [colour, wide, off] of [[inkOf(c), w + 0.9, 0], [shade(c, 0.16), w, 0], [light(c, 0.4), w * 0.36, -w * 0.2]]) {
      ctx.save();
      ctx.translate(off, 0);
      Object.assign(ctx, { strokeStyle: colour, lineWidth: wide });
      ctx.stroke(way);
      ctx.restore();
    }
    if (carries(item.kind)) await put(leavesOf(item), grown(FOLIAGE_BOX), item);
    ctx.restore();
  }
  for (const item of items) await put(headOf(flowerById(item.kind), item), grown(flowerById(item.kind).box), item);
  await put(frontOf(bouquet.wrap, open), FRONT_BOX);
  for (const part of PARTS) await put(picture(`br:${bouquet.ribbon?.id}:${bouquet.ribbon?.c ?? 0}:${part}`, <RibbonPart ribbon={bouquet.ribbon} part={part} />, PART_BOX[part], PART_BOX[part][2] * SCALE, { soon: true }), PART_BOX[part]);
  if (bouquet.card) await put(picture("btag", <Tag />, TAG_BOX, TAG_BOX[2] * SCALE, { soon: true }), TAG_BOX);
  ctx.restore();
}
const stood = new Map(); // one small picture per bouquet: name -> its address, or the promise of it
const nameFor = ({ items, wrap, ribbon, card }, wide) => JSON.stringify([wide, wrap, ribbon, Boolean(card), (items ?? []).map(({ id, kind, c, x, y, s, t }) => [lookOf(id), kind, c, x, y, s, t])]);
function standing(bouquet, wide) {
  const name = nameFor(bouquet, wide);
  if (!stood.has(name)) stood.set(name, (async () => {
    const canvas = Object.assign(document.createElement("canvas"), { width: wide, height: Math.round((wide * H) / VIEW_W) });
    await onto(canvas.getContext("2d"), bouquet, wide / VIEW_W);
    const url = URL.createObjectURL(await new Promise((go) => canvas.toBlob(go, "image/png")));
    canvas.width = canvas.height = 0;
    await loaded(url);
    stood.set(name, url);
    return url;
  })().catch(() => (stood.delete(name), null)));
  return stood.get(name);
}
/** A bouquet that only stands there, `width` px wide: one picture, however many flowers are in it. */
export function Standing({ bouquet, width, label = "a bouquet", className = "" }) {
  const wide = Math.round(width * Math.min(3, Math.max(1, window.devicePixelRatio || 1))), [url, setUrl] = useState(() => { const one = standing(bouquet, wide); return typeof one === "string" ? one : null; }), latest = useRef(bouquet), name = nameFor(bouquet, wide);
  latest.current = bouquet;
  useEffect(() => {
    let here = true;
    Promise.resolve(standing(latest.current, wide)).then((one) => here && setUrl(one));
    return () => { here = false; };
  }, [name, wide]);
  const size = { width: "100%", aspectRatio: `${VIEW_W} / ${H}` };
  return url ? <img className={`bq-standing ${className}`} style={size} src={url} alt={label} draggable="false" /> : <span className={`bq-standing ${className}`} style={{ ...size, display: "block" }} role="img" aria-label={label} />;
}
