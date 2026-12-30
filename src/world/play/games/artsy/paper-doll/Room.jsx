// The dressing room: a painted sheet hangs from a roller on the wall and runs down behind the chest of drawers; the doll stands on
// it. The red cord lets another one down.
import { memo, useLayoutEffect, useRef, useState } from "react";
import { spring, stillness } from "../../_solo/motion.js";
import Doll from "./Doll.jsx";
import { DollHead, INK, browOf } from "./body.jsx";
import { tieFor } from "./hair.jsx";
import { Backdrop, EYE_COLOURS, HAIR_COLOURS, SKINS } from "./wardrobe.jsx";

/** `view`: the same window onto the doll's space as hers. Another `id`: its sheet comes down over the last one. */
export function Scene({ id, view, width, height }) {
  const [sheets, setSheets] = useState([id]);
  if (sheets.at(-1) !== id) setSheets([sheets.at(-1), id]);
  const top = useRef(null);
  useLayoutEffect(() => {
    if (sheets.length < 2) return undefined;
    if (stillness() || !top.current?.animate) return void setSheets([id]);
    const one = top.current.animate([{ translate: "0 -102%", easing: "cubic-bezier(0.45, 0.05, 0.7, 0.75)" }, { translate: "0 0", offset: 0.72, easing: "ease-out" }, { translate: "0 -1.600%", offset: 0.86, easing: "ease-in" }, { translate: "0 0" }], { duration: 520 });
    one.finished.then(() => setSheets([id]), () => {});
    return () => one.cancel();
  }, [sheets.length, id]);
  return (
    <div className="pd-sheet" style={{ width, height }}>
      {sheets.map((each, i) => (
        <div key={each} ref={i === sheets.length - 1 ? top : undefined} className="pd-sheet__one">
          <svg viewBox={view} preserveAspectRatio="xMidYMax slice" aria-hidden="true"><Backdrop id={each} /></svg>
        </div>
      ))}
    </div>
  );
}
/** The roller it hangs from, over its upper edge, and the cord. */
export function Roller({ width, at }) {
  const cord = useRef(null);
  const first = useRef(at);
  useLayoutEffect(() => {
    if (first.current === at) return;
    first.current = at;
    spring(cord.current, { y: 20 }, {}, { kind: "lively" });
  }, [at]);
  return (
    <div className="pd-roller" style={{ width: width + 26 }} aria-hidden="true">
      <span className="pd-roller__bar" />
      <svg ref={cord} className="pd-roller__cord" viewBox="0 0 20 74">
        <path d="M10 0C12 16 8 30 10 48" fill="none" stroke="#dc2f51" strokeWidth="2.200" strokeLinecap="round" />
        <path d="M10 66C4 61.500 1.500 58 1.500 54.200 1.500 51.400 3.500 49.500 6 49.500c1.700 0 3.200 1 4 2.600.800-1.600 2.300-2.600 4-2.600 2.500 0 4.500 1.900 4.500 4.700 0 3.800-2.500 7.300-8.500 11.800Z" fill="#dc2f51" stroke="#8d1b38" strokeWidth="1.600" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------- what lies in the drawers
// A thumbnail frames its item: drawn once in doll space, then the view is fitted to the drawing's
// own bounds (remembered per item, so the drawer slides smoothly afterwards).
export const boxes = new Map();
const around = (b) => {
  const side = Math.max(b.width, b.height) * 1.12 + 6;
  return [b.x + b.width / 2 - side / 2, b.y + b.height / 2 - side / 2, side, side];
};
/** The same from the pieces on the doll herself, for one whose drawer was never open. */
export function boxOf(id, groups) {
  if (boxes.has(id)) return boxes.get(id);
  const all = groups.map((one) => one.getBBox()).filter((b) => b.width && b.height);
  if (!all.length) return null;
  const x = Math.min(...all.map((b) => b.x)), y = Math.min(...all.map((b) => b.y));
  return around({ x, y, width: Math.max(...all.map((b) => b.x + b.width)) - x, height: Math.max(...all.map((b) => b.y + b.height)) - y });
}
export const ItemThumb = memo(function ItemThumb({ item, c }) {
  const group = useRef(null);
  const [box, setBox] = useState(() => boxes.get(item.id) ?? null);
  useLayoutEffect(() => {
    if (boxes.has(item.id) || !group.current) return;
    try {
      const b = group.current.getBBox();
      if (!b.width || !b.height) return;
      const next = around(b);
      boxes.set(item.id, next);
      setBox(next);
    } catch {
      // not laid out yet (a hidden drawer): the whole doll space shows instead
    }
  }, [item.id]);
  const [main, accent] = item.colors[c] ?? item.colors[0];
  const Draw = item.draw, Sleeves = item.sleeves;
  return (
    <svg className="pd-thing" viewBox={box ? box.map((v) => v.toFixed(1)).join(" ") : "0 0 240 400"} aria-hidden="true">
      <g ref={group}>
        <Draw c={main} a={accent} />
        {Sleeves && <Sleeves c={main} a={accent} />}
      </g>
    </svg>
  );
});

export const HairThumb = memo(function HairThumb({ hair, c, skin = 0, eyes = 0 }) {
  const colour = HAIR_COLOURS[c] ?? HAIR_COLOURS[0];
  return (
    <svg className="pd-thing pd-thing--hair" viewBox="6 6 228 304" aria-hidden="true">
      {hair.back(colour, tieFor(colour))}
      <DollHead skin={SKINS[skin] ?? SKINS[0]} eyes={EYE_COLOURS[eyes] ?? EYE_COLOURS[0]} brow={browOf(colour)} />
      {hair.front(colour, tieFor(colour))}
    </svg>
  );
});
/** Her eyes or her mouth, near to. */
export const FaceThumb = memo(function FaceThumb({ look, eyeStyle, mouth }) {
  const hair = HAIR_COLOURS[look.hair?.c] ?? HAIR_COLOURS[0];
  return (
    <svg className="pd-thing pd-thing--face" viewBox={eyeStyle ? "80 82 80 56" : "96 106 48 33.600"} aria-hidden="true">
      <DollHead skin={SKINS[look.skin] ?? SKINS[0]} eyes={EYE_COLOURS[look.eyes] ?? EYE_COLOURS[0]} eyeStyle={eyeStyle ?? look.eyeStyle} mouth={mouth ?? look.mouth} brow={browOf(hair)} />
    </svg>
  );
});
export const SceneThumb = memo(({ id }) => (
  <svg className="pd-thing pd-thing--scene" viewBox="-30 60 300 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <Backdrop id={id} />
  </svg>
));
export const Photo = ({ look, backdrop, label = "", viewBox }) => <span className="pd-photo"><Doll look={look} backdrop={backdrop} label={label} viewBox={viewBox} /></span>;

const line = { fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round", strokeLinejoin: "round", width: 20, height: 20, viewBox: "0 0 24 24", "aria-hidden": "true" };
export const BackIcon = () => <svg {...line}><path d="M14.500 5.500 8 12l6.500 6.500" /></svg>;
export const RedoIcon = () => <svg {...line} strokeWidth="2.300"><path d="M15 5l5 5-5 5M20 10H10a5 5 0 0 0 0 10h3" /></svg>;
export const BookIcon = () => (
  <svg {...line}>
    <path d="M5 4.500h11a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3Z" />
    <path d="M5 16.500a3 3 0 0 1 3-3h11M12 7.500c-1.400-1.600-4-.6-3 1.400.6 1.200 3 2.600 3 2.600s2.400-1.400 3-2.600c1-2-1.600-3-3-1.400Z" />
  </svg>
);
export const CameraIcon = () => (
  <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
    <path d="M9.200 4.500h5.600l1.500 2.500H19a2.500 2.500 0 0 1 2.500 2.500v8A2.500 2.500 0 0 1 19 20H5a2.500 2.500 0 0 1-2.500-2.500v-8A2.500 2.500 0 0 1 5 7h2.700Zm2.800 12.600c2.600-1.900 4-3.200 4-4.900 0-1.200-.9-2-2-2-.8 0-1.600.5-2 1.200-.4-.7-1.200-1.200-2-1.200-1.100 0-2 .8-2 2 0 1.700 1.400 3 4 4.900Z" fill="currentColor" fillRule="evenodd" />
  </svg>
);
export const HeartIcon = () => (
  <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
    <path d="M12 20.200C8.100 17.400 3.600 14 3.600 9.600 3.600 7 5.600 5 8 5c1.700 0 3.100.9 4 2.300C12.900 5.900 14.300 5 16 5c2.400 0 4.400 2 4.400 4.600 0 4.400-4.500 7.800-8.400 10.600Z" fill="currentColor" />
  </svg>
);
/** Four corners round her, the moment the picture is taken. */
export const Finder = ({ nodeRef }) => (
  <svg ref={nodeRef} className="pd-finder" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="M2 14V2H16M84 2H98V14M98 86V98H84M16 98H2V86" fill="none" stroke="#fff" strokeWidth="5" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export { INK };
