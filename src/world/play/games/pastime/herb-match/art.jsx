// Herb patch's own pictures: its six herbs (herbs.jsx), the special pieces, the vine and the woven baskets (wicker.jsx). Each is painted
// once (_solo/paint.jsx); the board points at them with <use>, so 56 herbs stay light.
import { useEffect } from "react";
import { usePiece } from "../../_solo/paint.jsx";
import { inkOf, light, mix, shade } from "../../artsy/bouquet/colour.js";
import { Leaf } from "../../artsy/bouquet/leaves.jsx";
import { curve, draw, eye } from "../../artsy/bouquet/petals.jsx";
import { Herb } from "./herbs.jsx";
import { Arch, WickerBack, WickerFront } from "./wicker.jsx";

export const HERB_NAMES = {
  mint: "mint",
  lavender: "lavender",
  chamomile: "chamomile",
  rose: "rosebud",
  borage: "borage",
  marigold: "marigold",
};
const BOX = [0, 0, 48, 48], round = { strokeLinecap: "round", strokeLinejoin: "round" };

/** A wild rose: how well a garden went, counted in these. */
export function Star({ c = "#f77f9f" }) {
  const view = eye({ tilt: 16, roll: 6, at: [24, 24.500], scale: 1 });
  const petals = Array.from({ length: 5 }, (_, i) => ({ phi: i * 72, c, dye: (v) => mix("#fff3d8", c, Math.min(1, v * 2.2)), deep: 0.25, from: 1.6, high: (i % 2) * 0.5, len: 18.500, wid: 11.500, claw: 0.3, full: 0.66, drop: 0.16, round: 2.8, open: [78, 84, 96], bend: [28, 16], rim: (u) => -0.12 * Math.exp(-((u / 0.2) ** 2)), veins: 3, shadow: 1.2, line: 2.6 }));
  return <g>{draw(petals, view, "w")}<circle cx="24" cy="24" r="5" fill="#ffd460" stroke="#a8641a" strokeWidth="1.300" /><circle cx="22.500" cy="22.500" r="1.500" fill="#fff" opacity="0.75" /></g>;
}
/** A jar of honey, the light comes through it; a cloth over its lid. */
export function Honey() {
  const c = "#f7ab2b", ink = inkOf(c), cloth = "#f06f8c", line = inkOf(cloth);
  const jar = "M15 18.500C10 20 7.500 24 7.500 30C7.500 39 11 44.500 16 45.500C21 46.500 27 46.500 32 45.500C37 44.500 40.500 39 40.500 30C40.500 24 38 20 33 18.500Z";
  return (
    <g {...round}>
      <defs>
        <linearGradient id="hj" x1="0" y1="0" x2="1" y2="0.6"><stop offset="0" stopColor="#ffe08a" /><stop offset="0.45" stopColor={c} /><stop offset="1" stopColor="#cf7213" /></linearGradient>
        <radialGradient id="hg" cx="0.36" cy="0.66" r="0.42"><stop offset="0" stopColor="#fff1b0" stopOpacity="0.95" /><stop offset="1" stopColor="#fff1b0" stopOpacity="0" /></radialGradient>
        <linearGradient id="hc" x1="0" y1="0" x2="1" y2="0.3"><stop offset="0" stopColor={light(cloth, 0.4)} /><stop offset="1" stopColor={shade(cloth, 0.25)} /></linearGradient>
      </defs>
      <path d={jar} transform="translate(0.6 1.200)" fill={ink} opacity="0.25" />
      <path d={jar} fill="url(#hj)" /><path d={jar} fill="url(#hg)" />
      <path d="M9.500 27C14 24.500 19 28.500 24 26.500S34 24.500 38.800 27" fill="none" stroke="#fff3c4" strokeOpacity="0.8" strokeWidth="1.200" />
      <path d={jar} fill="none" stroke={ink} strokeWidth="1.300" />
      <path d="M11.500 26C11 31 11.500 36 13.500 40" fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="1.900" /><circle cx="31" cy="37" r="1.300" fill="#fff" opacity="0.55" /><circle cx="28" cy="40.500" r="0.800" fill="#fff" opacity="0.5" />
      <path d="M24 41C20 38 17.800 35.600 18 32.800C18.300 30 22.400 29.200 24 32C25.600 29.200 29.700 30 30 32.800C30.200 35.600 28 38 24 41Z" fill="#e23f63" stroke="#8a1533" strokeWidth="1" /><path d="M20.300 33.500C20.300 32.200 21 31.600 22 31.700" fill="none" stroke="#ffc2cc" strokeWidth="1.100" />
      <path d="M12.500 9.500C16 4.500 32 4.500 35.500 9.500L36.500 16C39 18 40 21 39.500 23.500L36.500 21.500 34 24.500 31 21.800 27.800 24.800 24 22 20.200 24.800 17 21.800 14 24.500 11.500 21.500 8.500 23.500C8 21 9 18 11.500 16Z" fill="url(#hc)" stroke={line} strokeWidth="1.200" />
      <path d="M15.500 11L13 20M20 9.500L18.600 21M28 9.500L29.400 21M32.500 11L35 20" fill="none" stroke={line} strokeOpacity="0.4" strokeWidth="0.700" /><path d="M16 8.500C19 6.800 24 6.400 28 7" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.300" />
      <path d="M11.500 15.500C18 18.200 30 18.200 36.500 15.500" fill="none" stroke="#8a5a2b" strokeWidth="2.600" /><path d="M11.500 15.500C18 18.200 30 18.200 36.500 15.500" fill="none" stroke="#e9c27c" strokeWidth="1.500" strokeDasharray="1.400 1" strokeLinecap="butt" />
    </g>
  );
}
/** A satin ribbon tied round a herb: it clears a whole row (or, turned, a column). */
export const Ribbon = ({ c = "#dc3557" }) => (
  <g {...round}>
    {[1, -1].map((m) => (
      <g key={m} transform={m < 0 ? "rotate(180 24 24)" : undefined}>
        <path d="M15.500 19.800L8 18 0.800 24 8 30 15.500 28.200C14 25.500 14 22.500 15.500 19.800Z" fill={c} stroke={inkOf(c)} strokeWidth="1.300" />
        <path d="M13.600 21.300L8.200 20.100 4.200 23.300" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.300" /><path d="M13.800 26.600L8.200 27.800" fill="none" stroke={shade(c, 0.7)} strokeOpacity="0.6" strokeWidth="1.200" />
      </g>
    ))}
  </g>
);
/** A great drop of dew with the herb in it. */
export const Dew = () => (
  <g {...round}>
    <defs><radialGradient id="hd" cx="0.4" cy="0.34" r="0.7"><stop offset="0" stopColor="#f3fbff" stopOpacity="0.5" /><stop offset="0.7" stopColor="#bfe2f8" stopOpacity="0.7" /><stop offset="1" stopColor="#7fbbe6" stopOpacity="0.95" /></radialGradient></defs>
    <circle cx="24" cy="24" r="22" fill="url(#hd)" stroke="#4a8abf" strokeWidth="1.200" /><path d="M6.500 27C7.500 36 14.500 42.500 23.500 43.200" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" />
    <path d="M8 17.500C10.500 11.500 14.500 8 20 6.500" fill="none" stroke="#fff" strokeWidth="3" /><circle cx="26" cy="5.800" r="1.300" fill="#fff" />
  </g>
);
/** Bindweed that holds a herb fast. */
export function Vine() {
  const c = "#5d9a55", ink = inkOf(c), ways = [[[46, 5], [41, 11], [43.500, 20], [40, 28], [43, 36], [38, 42]], [[1, 7], [7, 12], [4.500, 21], [8, 30], [5, 38], [9, 43]], [[2, 42], [12, 40], [22, 43.500], [33, 40.500], [46, 43]]];
  const cord = (way, i) => <g key={i} fill="none"><path d={curve(way)} transform="translate(0.6 1.600)" stroke="#24432f" strokeOpacity="0.22" strokeWidth="4" /><path d={curve(way)} stroke={ink} strokeWidth="4" /><path d={curve(way)} stroke={c} strokeWidth="2.700" /><path d={curve(way)} transform="translate(-0.400 -0.700)" stroke={light(c, 0.55)} strokeWidth="0.900" /></g>;
  const leaf = { shape: "heart", c: "#7cbd62", line: 1.7, veins: 3 };
  return (
    <g {...round}>
      {ways.map(cord)}<path d="M9 13C14 10 18 13 16.500 16.500S11.500 17 12.800 14" fill="none" stroke={ink} strokeWidth="1.500" />
      <Leaf at={[42, 13]} a={-66} len={12} wid={5.600} {...leaf} /><Leaf at={[42, 30]} a={-42} len={11} wid={5.200} {...leaf} c="#6fb05a" /><Leaf at={[5, 22]} a={48} len={11} wid={5.200} {...leaf} /><Leaf at={[7, 34]} a={62} len={11} wid={5.200} {...leaf} c="#6fb05a" /><Leaf at={[24, 43]} a={12} len={9} wid={4.200} {...leaf} />
      <g transform="translate(37 42) rotate(24)"><path d="M0 0C-5.500-0.500-8-4-7-8C-3-10.500 3-10.500 7-8C8-4 5.500-0.500 0 0Z" fill="#fff4fa" stroke="#a35f8e" strokeWidth="0.900" /><path d="M0-1.500V-8.800M-1.500-2.200L-5-7.200M1.500-2.200L5-7.200" stroke="#f0a9cf" strokeWidth="1.100" fill="none" /></g>
    </g>
  );
}

const PIECES = {
  ...Object.fromEntries(Object.keys(HERB_NAMES).map((kind) => [kind, <Herb kind={kind} />])),
  star: <Star />, honey: <Honey />, dew: <Dew />, vine: <Vine />, "ribbon-row": <Ribbon />, "ribbon-col": <g transform="rotate(90 24 24)"><Ribbon /></g>,
};
const FIRST = { soon: true };
/** The pictures every herb on the board points at with <use>. `onReady` when all of them are there: the bed is shown then, not herb by herb. */
export function HerbSprite({ onReady }) {
  const urls = Object.entries(PIECES).map(([name, art]) => [name, usePiece(`herb:${name}`, art, BOX, 60, FIRST)?.url]); // eslint-disable-line react-hooks/rules-of-hooks
  const all = urls.every(([, url]) => url);
  useEffect(() => { if (all) onReady?.(); }, [all]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>{urls.map(([name, url]) => <symbol key={name} id={`herb-${name}`} viewBox="0 0 48 48">{url && <image href={url} width="48" height="48" />}</symbol>)}</defs>
    </svg>
  );
}

const BASKET = [4, 0, 100, 90], WOVEN = { l: 12, r: 96, t: 41, b: 85, taper: 0.14, sag: 5, rows: 7, cols: 11 };
/** A wicker basket on its nail: it fills up as herbs come in (`full` 0 to 1). */
export function Basket({ kind, full = 0 }) {
  const up = 30 * (1 - Math.min(1, full));
  const back = usePiece("herb:back", <g><path d="M54 1V9" stroke="#5f7168" strokeWidth="5.500" strokeLinecap="round" /><path d="M53.300 1.500V8" stroke="#c4d3cb" strokeWidth="2" strokeLinecap="round" /><Arch from={[19, 43]} over={[54, 7]} to={[89, 43]} /><WickerBack {...WOVEN} /></g>, BASKET, 100, FIRST)?.url;
  const front = usePiece("herb:front", <WickerFront {...WOVEN} />, BASKET, 100, FIRST)?.url, at = { x: BASKET[0], y: BASKET[1], width: BASKET[2], height: BASKET[3] };
  return (
    <svg className="herb-basket__art" viewBox="0 0 108 88" aria-hidden="true">
      {back && <image href={back} {...at} />}
      <g className="herb-basket__heap" style={{ transform: `translateY(${up}px)` }} data-empty={full <= 0 || undefined}>
        <use href={`#herb-${kind}`} x="12" y="14" width="32" height="32" />
        <use href={`#herb-${kind}`} x="64" y="14" width="32" height="32" />
        <use href={`#herb-${kind}`} x="36" y="8" width="36" height="36" />
      </g>
      {front && <image href={front} {...at} />}
      <path className="herb-basket__mouth" d="M34 34H74V48H34Z" fill="none" />
    </svg>
  );
}

/** The kitchen garden behind it all: a soft hedge over the fence, the grass the bed stands on. */
export const Yard = () => (
  <svg className="herb-place" viewBox="0 0 414 896" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <path className="herb-place__far" d="M-10 170C20 132 52 128 78 146 98 112 150 108 172 140 200 116 236 118 252 144 282 112 330 114 346 146 368 130 400 134 430 164V300H-10Z" />
    <path className="herb-place__grass" d="M-10 262H424V900H-10Z" />
  </svg>
);
