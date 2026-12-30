// The dressing room: a painted sheet hangs from a brass roller on the wall and runs down behind the counter; the doll stands on it.
// In the counter: a lit niche with a brass rail, where the clothes hang on hangers, or tissue paper with the small things in it, and
// along its front the colours to choose from.
import { memo, useLayoutEffect, useRef, useState } from "react";
import { Painted, Still, usePiece } from "../../_solo/paint.jsx";
import { spring, stillness } from "../../_solo/motion.js";
import { DollPicture, itemArt } from "./Doll.jsx";
import { SPACE } from "./Live.jsx";
import { DollIris, skinTones } from "./body.jsx";
import { Lock, chance } from "./strands.jsx";
import { Backdrop } from "./wardrobe.jsx";
import { hairTones } from "./hair.jsx";

/** `view`: the same window onto the doll's space as hers. Another `id`: its sheet comes down over the last one, once it's painted. */
export function Scene({ id, view, width, height }) {
  const [sheets, setSheets] = useState([id]);
  if (sheets.at(-1) !== id) setSheets([sheets.at(-1), id]);
  const top = useRef(null);
  useLayoutEffect(() => {
    const node = top.current;
    if (sheets.length < 2) return undefined;
    if (stillness() || !node?.animate) return void setSheets([id]);
    let frame = 0, one = null, waited = 0;
    node.style.transform = "translateY(-102%)";
    const start = () => {
      if (!node.querySelector("img")?.complete && waited++ < 90) return void (frame = requestAnimationFrame(start));
      node.style.transform = "";
      one = node.animate([{ transform: "translateY(-102%)", easing: "cubic-bezier(0.45, 0.05, 0.7, 0.75)" }, { transform: "none", offset: 0.72, easing: "ease-out" }, { transform: "translateY(-1.600%)", offset: 0.86, easing: "ease-in" }, { transform: "none" }], { duration: 560 });
      one.finished.then(() => setSheets([id]), () => {});
    };
    start();
    return () => {
      cancelAnimationFrame(frame);
      node.style.transform = "";
      one?.cancel();
    };
  }, [sheets.length, id]);
  return (
    <div className="pd-sheet" style={{ width, height }}>
      {sheets.map((each, i) => (
        <div key={each} ref={i === sheets.length - 1 ? top : undefined} className="pd-sheet__one">
          <Still id={each} box={view} width={width}><Backdrop id={each} /></Still>
        </div>
      ))}
    </div>
  );
}
/** The roller it hangs from, over its upper edge, and the cord. */
export function Roller({ width, at }) {
  const cord = useRef(null), first = useRef(at), w = Math.round(width + 26);
  useLayoutEffect(() => {
    if (first.current === at) return;
    first.current = at;
    spring(cord.current, { y: 20 }, {}, { kind: "lively" });
  }, [at]);
  const end = (x, way) => <g transform={`translate(${x} 9) scale(${way} 1)`}><path d="M0 -8.200H5.500C7 -8.200 7.500 -7 7.500 -5.800 10.500 -5.400 12.500 -3 12.500 0S10.500 5.400 7.500 5.800C7.500 7 7 8.200 5.500 8.200H0Z" fill="url(#pd-brass)" stroke="#7a4a26" strokeWidth="1" strokeLinejoin="round" /><path d="M7.500 -5.800V5.800" stroke="#7a4a26" strokeWidth="0.7" opacity="0.6" /><path d="M9 -3.200C10.300 -2.400 10.900 -1.200 10.900 .2" fill="none" stroke="#fff7dc" strokeWidth="1.200" strokeLinecap="round" /></g>;
  return (
    <div className="pd-roller" style={{ width: w }} aria-hidden="true">
      <svg width={w} height="20" viewBox={`0 0 ${w} 20`}>
        <Brass />
        <rect x="6" y="2.500" width={w - 12} height="13" rx="4" fill="url(#pd-brass)" stroke="#7a4a26" strokeWidth="1" />
        <path d={`M14 5.600H${w - 14}`} stroke="#fff3cf" strokeWidth="1.300" strokeLinecap="round" opacity="0.85" />
        {end(w - 13.5, 1)}{end(13.5, -1)}
      </svg>
      <svg ref={cord} className="pd-roller__cord" viewBox="0 0 24 84">
        <path d="M12 0C13.500 14 10 30 12 48" fill="none" stroke="#8d1b38" strokeWidth="2.600" strokeLinecap="round" />
        <path d="M12 0C13.500 14 10 30 12 48" fill="none" stroke="#e8637f" strokeWidth="1.200" strokeDasharray="2.200 1.800" />
        <path d="M12 70C4.500 64.500 1.800 60.500 1.800 56 1.800 52.800 4.200 50.400 7.200 50.400c2.100 0 3.900 1.200 4.800 3.100.9-1.900 2.700-3.100 4.800-3.100 3 0 5.400 2.400 5.400 5.600 0 4.500-2.700 8.500-10.200 14Z" fill="#dc2f51" stroke="#8d1b38" strokeWidth="1.200" strokeLinejoin="round" />
        <path d="M4.400 57.200C4 54.900 5.300 53 7.400 53" fill="none" stroke="#ffb9c6" strokeWidth="1.600" strokeLinecap="round" /><path d="M12 70C17 66.300 20.500 62.900 21.600 59.300 19.500 62 16 64.500 11 66Z" fill="#a51d3f" opacity="0.55" />
      </svg>
    </div>
  );
}
const Brass = () => <defs><linearGradient id="pd-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c98a47" /><stop offset="0.24" stopColor="#ffe6ae" /><stop offset="0.52" stopColor="#dfa45c" /><stop offset="1" stopColor="#9a5f30" /></linearGradient></defs>;

// ---------------------------------------------------------------- what hangs and lies in the niche
export const RAIL = new Set(["top", "bottom", "dress", "outer", "back"]);
const HOOK = { bottom: 157 }, SHOULDERS = 113; // (where in doll space a hanger's hook goes over the rail)
const DENSE = 1.35; // (painted a little finer than it lies there: it flies out towards you)

/** A hanger in doll space, made to her shoulders; for skirts and trousers a bar with two clips. */
export function Hanger({ clips }) {
  const hook = (y) => <g fill="none" strokeLinecap="round"><path d={`M120.500 ${y + 17}V${y + 11.500}C120.500 ${y + 9} 124.600 ${y + 8.200} 124.600 ${y + 4.400}A4.300 4.300 0 0 0 116 ${y + 4.200}`} stroke="#7a4a26" strokeWidth="2.200" /><path d={`M120.500 ${y + 17}V${y + 11.500}C120.500 ${y + 9} 124.600 ${y + 8.200} 124.600 ${y + 4.400}A4.300 4.300 0 0 0 116 ${y + 4.200}`} stroke="#f0c684" strokeWidth="1.100" /></g>;
  if (clips) {
    const clip = (x, y) => <g transform={`translate(${x} ${y})`}><path d="M-3 -9H3L3.600 4C2 5 -2 5 -3.600 4Z" fill="#f3b9c4" stroke="#8a4a5c" strokeWidth="0.8" strokeLinejoin="round" /><path d="M-1.800 -7.500L-2.200 2.500" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" opacity="0.8" /><path d="M-3.200 -2.500H3.300" stroke="#8a4a5c" strokeWidth="0.6" /></g>;
    return <g>{hook(HOOK.bottom)}<path d="M100 173.500C108 171.500 133 171.500 141 173.500" fill="none" stroke="#7a4a26" strokeWidth="3.400" strokeLinecap="round" /><path d="M100 173.100C108 171.100 133 171.100 141 173.100" fill="none" stroke="#efc383" strokeWidth="2" strokeLinecap="round" />{clip(106.500, 180.500)}{clip(134.500, 180)}</g>;
  }
  return (
    <g>
      {hook(SHOULDERS)}
      <path d="M120.500 128.500C113 131.500 105 136.500 100.600 143.200 99.800 144.800 101 146 102.600 145.600 113 141.500 128.500 140.300 138.800 143 140.400 143.300 141.300 142 140.500 140.500 136 134.500 128 130.500 120.500 128.500Z" fill="#f6ccd3" stroke="#8a4a5c" strokeWidth="1" strokeLinejoin="round" />
      <path d="M119.500 131.200C113.500 133.800 107.500 137.600 103.800 142" fill="none" stroke="#fff" strokeWidth="1.300" strokeLinecap="round" opacity="0.8" />
      <path d="M102.600 145.600C113 141.500 128.500 140.300 138.800 143 128 141.300 114 142 104.500 144.300Z" fill="#c9808f" opacity="0.55" />
    </g>
  );
}

/** Tissue paper in a drawer: two thin sheets with their corners up, pressed down in the middle, soft folds running to the dip. One tile goes on in the next. */
const f1 = (v) => Math.round(v * 10) / 10;
const TISSUE = [0, 1, 2].map((seed) => {
  const next = chance(seed * 37 + 9);
  const sheets = [[25, 15, 4], [39, 13, 3]].map(([y, high, n]) => {
    // corners that stand up, and between them the paper folded down towards the dip
    const edge = [[0, y]]; for (let i = 0; i < n; i++) { edge.push([((i + 0.5 + (next() - 0.5) * 0.62) / n) * 96, y - high * (0.3 + next() * 0.7)]); if (i < n - 1) edge.push([((i + 1 + (next() - 0.5) * 0.36) / n) * 96, y + next() * 5]); } edge.push([96, y]);
    const d = edge.slice(1).reduce((all, [x, ty], i) => { const [px, py] = edge[i], bow = (next() - 0.35) * 2.4; return `${all}Q${f1((px + x) / 2)} ${f1((py + ty) / 2 + bow)} ${f1(x)} ${f1(ty)}`; }, `M0 ${y}`);
    const folds = edge.slice(1, -1).map(([x, ty], i) => {
      const up = i % 2 === 0, long = (up ? 30 : 24) + next() * 14, to = x + (48 - x) * 0.42 + (next() - 0.5) * 6, bend = (next() - 0.5) * 6, wide = (next() < 0.5 ? -1 : 1) * (6 + next() * 5), run = `M${f1(x)} ${f1(ty)}C${f1(x + bend * 0.4)} ${f1(ty + long * 0.33)} ${f1(to + bend)} ${f1(ty + long * 0.66)} ${f1(to)} ${f1(ty + long)}`;
      return { up, line: run, side: `${run}C${f1(to + wide * 0.5)} ${f1(ty + long * 0.7)} ${f1(x + wide)} ${f1(ty + long * 0.42)} ${f1(x + wide * 0.62)} ${f1(ty + (up ? 5 : 1.5))}Z` };
    });
    return { edge: d, folds };
  });
  // the small creases a hand leaves
  const creases = Array.from({ length: 7 }, () => { const turn = next() * 6.28, far = 0.55 + next() * 0.5, x = 48 + Math.cos(turn) * 40 * far, y = 72 + Math.sin(turn) * 26 * far, a = turn + (next() - 0.5) * 1.6, long = 9 + next() * 12, bend = (next() - 0.5) * 5; return { d: `M${f1(x)} ${f1(y)}q${f1((Math.cos(a) * long) / 2 - bend * 0.4)} ${f1((Math.sin(a) * long) / 2 + bend)} ${f1(Math.cos(a) * long)} ${f1(Math.sin(a) * long)}`, dark: next() < 0.55 }; });
  return { sheets, creases };
});
function Tissue({ n }) {
  const { sheets, creases } = TISSUE[n];
  return (
    <g strokeLinejoin="round" strokeLinecap="round" fill="none">
      <defs>
        <linearGradient id="s0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe9e9" /><stop offset="0.3" stopColor="#f6cbd0" /></linearGradient>
        <linearGradient id="s1" gradientUnits="userSpaceOnUse" x1="0" y1="28" x2="0" y2="112"><stop offset="0" stopColor="#fffafa" /><stop offset="0.45" stopColor="#ffeeec" /><stop offset="1" stopColor="#f8dadb" /></linearGradient>
        <linearGradient id="lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <linearGradient id="dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d98d9c" stopOpacity="0.5" /><stop offset="1" stopColor="#d98d9c" stopOpacity="0" /></linearGradient>
        <radialGradient id="dip"><stop offset="0" stopColor="#a85f76" stopOpacity="0.3" /><stop offset="0.55" stopColor="#b9788a" stopOpacity="0.17" /><stop offset="1" stopColor="#c58b99" stopOpacity="0" /></radialGradient>
      </defs>
      {sheets.map((sheet, i) => (
        <g key={i}>
          <path d={`${sheet.edge}V112H0Z`} fill="#8f4460" opacity="0.13" transform="translate(0 -1.600)" />
          <path d={`${sheet.edge}V112H0Z`} fill={`url(#s${i})`} />
          <clipPath id={`c${i}`}><path d={`${sheet.edge}V112H0Z`} /></clipPath>
          <g clipPath={`url(#c${i})`}>{sheet.folds.map((fold, j) => <g key={j}><path d={fold.side} fill={`url(#${fold.up ? "lit" : "dark"})`} /><path d={fold.line} stroke={fold.up ? "#d596a3" : "#c27f8f"} strokeWidth="0.5" opacity="0.5" /></g>)}</g>
          <path d={sheet.edge} stroke="#cf8f9c" strokeWidth="0.55" opacity="0.7" />
        </g>
      ))}
      <ellipse cx="48" cy="66" rx="40" ry="27" fill="url(#dip)" />
      {creases.map((one, i) => <g key={i}><path d={one.d} stroke={one.dark ? "#c98795" : "#fff"} strokeWidth={one.dark ? 0.5 : 0.8} opacity={one.dark ? 0.32 : 0.6} />{one.dark && <path d={one.d} stroke="#fff" strokeWidth="0.7" opacity="0.55" transform="translate(-0.500 0.700)" />}</g>)}
    </g>
  );
}

const Sheet1 = ({ n, ...rest }) => <Painted id={`tissue:${n % 3}`} box={[0, 0, 96, 112]} width={96} {...rest}><Tissue n={n % 3} /></Painted>;
/** The paper goes on to the drawer's end when there are only a few things in it. */
export const TissueRest = ({ from, high = 104 }) => Array.from({ length: Math.max(0, 5 - from) }, (_, i) => <span key={i} className="pd-lies" style={{ flex: "none", height: high + 8, marginTop: 8 }} aria-hidden="true"><Sheet1 n={from + i} /></span>);

/** Where a drawn thing goes: `fits` [w, h] px. */
const fit = ([, , w, h], [wide, high], most) => Math.min(wide / w, high / h, most);
/** One piece of clothing on its place: on the rail or in tissue paper. Only that place is left while she wears it. */
export const ItemThumb = memo(function ItemThumb({ item, c, n = 0, high = 104 }) {
  const rail = RAIL.has(item.slot), room = rail ? [90, high] : [76, high - 22], most = rail ? 1 : 1.05;
  const one = usePiece(`thing:${item.id}:${c}`, itemArt(item, c), SPACE, SPACE[2], { within: [room[0] * DENSE, room[1] * DENSE, most * DENSE] });
  const box = one?.box ?? [70, 130, 100, 100];
  if (rail) {
    const wings = item.slot === "back", hook = wings ? Math.min(SHOULDERS, box[1] - 17) : HOOK[item.slot] ?? SHOULDERS, k = Math.min(room[0] / box[2], room[1] / (box[1] + box[3] - hook), most), left = (x) => 48 + (x - 120) * k;
    return (
      <span className="pd-hang" style={{ height: high + 8 }}>
        <Painted id={`hanger:${item.slot === "bottom"}`} box={[94, (HOOK[item.slot] ?? SHOULDERS) - 2, 53, 38]} width={wings ? 34 : 53 * Math.max(k, 0.5)} style={{ position: "absolute", left: wings ? 31 : left(94), top: 1 }}><Hanger clips={item.slot === "bottom"} /></Painted>
        {one && <img className="pd-thing" src={one.url} alt="" draggable="false" data-box={box.join(" ")} style={{ left: left(box[0]), top: 3 + (box[1] - hook) * k, width: box[2] * k, height: box[3] * k }} />}
      </span>
    );
  }
  const k = fit(box, room, most);
  return (
    <span className="pd-lies" style={{ height: high + 8 }}>
      <Sheet1 n={n} style={{ position: "absolute", left: 0, top: 0 }} />
      {one && <img className="pd-thing" src={one.url} alt="" draggable="false" data-box={box.join(" ")} style={{ left: 48 - (box[2] * k) / 2, top: 62 - (box[3] * k) / 2, width: box[2] * k, height: box[3] * k }} />}
    </span>
  );
}, (a, b) => a.item === b.item && a.c === b.c && a.high === b.high);

// ---------------------------------------------------------------- portraits and prints
const BARE = { outfit: {} };
export const HairThumb = memo(function HairThumb({ hair, look, high = 92 }) {
  return <DollPicture className="pd-portrait" look={{ ...BARE, skin: look.skin, eyes: look.eyes, eyeStyle: "round", mouth: "smile", hair: { id: hair.id, c: look.hair?.c ?? 0 } }} box={[36, 26, 168, 186]} width={(high * 168) / 186} />;
}, (a, b) => a.hair === b.hair && a.high === b.high && ["skin", "eyes"].every((key) => a.look[key] === b.look[key]) && a.look.hair?.c === b.look.hair?.c);
/** Her eyes or her mouth, near to, in a little mirror. */
export const FaceThumb = memo(function FaceThumb({ look, eyeStyle, mouth }) {
  return (
    <span className="pd-mirror">
      <DollPicture look={{ ...BARE, skin: look.skin, eyes: look.eyes, eyeStyle: eyeStyle ?? look.eyeStyle, mouth: mouth ?? look.mouth, hair: look.hair }} box={eyeStyle ? [84, 77, 74, 58] : [99, 104, 44, 34.500]} width={74} />
      <svg viewBox="0 0 84 92" aria-hidden="true">
        <Brass />
        <path d="M37 72H47L49.500 85H34.500Z" fill="url(#pd-brass)" stroke="#7a4a26" strokeWidth="1" strokeLinejoin="round" /><path d="M24 90C24 86 33 84 42 84S60 86 60 90Z" fill="url(#pd-brass)" stroke="#7a4a26" strokeWidth="1" strokeLinejoin="round" />
        <path fillRule="evenodd" d="M42 4C64 4 81 18 81 39S64 74 42 74 3 60 3 39 20 4 42 4ZM42 10C24 10 9 22 9 39S24 68 42 68 75 56 75 39 60 10 42 10Z" fill="url(#pd-brass)" stroke="#7a4a26" strokeWidth="1" />
        <path d="M14 26C20 16 30 12.500 40 12.200" fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" opacity="0.75" />
        <path d="M42 9C37.500 5.700 35.500 3.700 35.500 1.500 35.500 -.4 37 -1.700 38.700 -1.700 40.100 -1.700 41.400 -1 42 .2 42.600 -1 43.900 -1.700 45.300 -1.700 47 -1.700 48.500 -.4 48.500 1.500 48.500 3.700 46.500 5.700 42 9Z" fill="#dc2f51" stroke="#8d1b38" strokeWidth="0.9" transform="translate(0 2.500)" />
      </svg>
    </span>
  );
}, (a, b) => a.eyeStyle === b.eyeStyle && a.mouth === b.mouth && ["skin", "eyes", "mouth", "eyeStyle"].every((key) => a.look[key] === b.look[key]) && a.look.hair?.id === b.look.hair?.id && a.look.hair?.c === b.look.hair?.c);
export const SceneThumb = memo(({ id, width = 96, height = 86 }) => <span className="pd-photo" style={{ width, height }}><Painted id={`scene:${id}:near${height}`} box={[-30, 400 - (300 * height) / width, 300, (300 * height) / width]} width={width}><Backdrop id={id} /></Painted></span>);
/** A look as a print. `near`: only the upper half of her. */
export function Photo({ look, backdrop, label = "", width = 96, height = 128, near = false }) {
  const wide = near ? 190 : 300;
  return <span className="pd-photo" style={{ width, height }}><DollPicture look={look} backdrop={backdrop ?? "room"} label={label} box={near ? [26, 22, wide, (wide * height) / width] : [-30, 0, 300, 400]} width={width} /></span>;
}

// ---------------------------------------------------------------- colours to choose from
const PINKED = (() => { const n = 7, r = 16.500, side = []; for (let s = 0; s < 4; s++) for (let i = 0; i < n * 2; i++) { const t = -r + (i * r) / n, out = i % 2 ? r - 1.600 : r, [x, y] = [[t, -out], [out, t], [-t, out], [-out, -t]][s]; side.push(`${x.toFixed(1)} ${y.toFixed(1)}`); } return `M${side.join("L")}Z`; })();
/** A snippet of cloth with pinked edges. */
function Cloth({ c, a, two }) {
  return (
    <g>
      <defs><clipPath id="cut"><path d={PINKED} /></clipPath><linearGradient id="soft" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.5" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#35122c" stopOpacity="0.26" /></linearGradient></defs>
      <path d={PINKED} fill="#5b2a45" opacity="0.2" transform="translate(1.200 1.800)" />
      <path d={PINKED} fill={c} />
      <g clipPath="url(#cut)">
        {two && <path d="M20 -20V20H-20Z" fill={a} />}
        <path d={Array.from({ length: 12 }, (_, i) => `M${-20 + i * 3.500} -20V20M-20 ${-20 + i * 3.500}H20`).join("")} stroke="#fff" strokeWidth="0.35" opacity="0.28" />
        <path d="M-6 -20C-2 -8 -9 4 -3 20M8 -20C5 -6 12 8 7 20" fill="none" stroke="#35122c" strokeWidth="2.600" opacity="0.08" /><path d="M-3.500 -20C.5 -8 -6.500 4 -.5 20" fill="none" stroke="#fff" strokeWidth="1.400" opacity="0.3" />
      </g>
      <path d={PINKED} fill="url(#soft)" /><path d={PINKED} fill="none" stroke="#4b2138" strokeOpacity="0.45" strokeWidth="0.8" strokeLinejoin="round" />
    </g>
  );
}
/** A lock of hair, tied with a thread. */
function Curl({ c }) {
  const t = hairTones(c);
  return (
    <g>
      <Lock id="b" p={[[3, -13], [9, -6], [7, 2], [1, 8], [4, 16]]} t={t} seed={5} w={7} root={0.7} belly={0.4} strands={4} dim={0.35} />
      <Lock id="a" p={[[0, -14], [-7, -7], [-6, 1], [1, 6], [-3, 15]]} t={t} seed={9} w={10} root={0.6} belly={0.45} strands={6} shine={[0.24, 0.4]} hook={4} />
      <path d="M-5.500 -13.500C-2 -11.500 3 -11.300 7 -13.200" fill="none" stroke="#dc2f51" strokeWidth="2.600" strokeLinecap="round" /><path d="M1 -12C-3 -17.500 -7.500 -16.500 -6 -13.500 -5 -11.700 -1 -11.500 1 -12ZM1 -12C4 -17.500 9 -17 8 -14 7.200 -11.900 3.500 -11.500 1 -12Z" fill="#ee5f7b" stroke="#8d1b38" strokeWidth="0.7" strokeLinejoin="round" />
    </g>
  );
}
/** Pressed powder in her skin's tone. */
function Powder({ skin }) {
  const t = skinTones(skin);
  return (
    <g>
      <defs><radialGradient id="pan" cx="0.36" cy="0.3" r="0.85"><stop offset="0" stopColor={t.lit} /><stop offset="0.55" stopColor={t.base} /><stop offset="1" stopColor={t.shade} /></radialGradient></defs>
      <circle cx="0.8" cy="1.600" r="16.200" fill="#5b2a45" opacity="0.2" /><circle r="16" fill="#e2ad68" stroke="#7a4a26" strokeWidth="0.9" /><path d="M-12.500 -7.500A14.600 14.600 0 0 1 3 -14.200" fill="none" stroke="#fff3cf" strokeWidth="1.400" strokeLinecap="round" />
      <circle r="13" fill="url(#pan)" stroke={t.line} strokeOpacity="0.4" strokeWidth="0.6" />
      <path d="M0 6.500C-4.600 3.300 -6.200 1.200 -6.200 -1.400 -6.200 -3.400 -4.800 -4.800 -3 -4.800 -1.700 -4.800 -.6 -4.100 0 -3 .6 -4.100 1.700 -4.800 3 -4.800 4.800 -4.800 6.200 -3.400 6.200 -1.400 6.200 1.200 4.600 3.300 0 6.500Z" fill={t.shade} opacity="0.55" /><path d="M-4.900 -1.200C-5 -2.700 -4.100 -3.700 -2.900 -3.800" fill="none" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
    </g>
  );
}
const DAB = {
  cloth: ([c, a], { two }) => [`cloth:${c}${two ? a : ""}`, [-19, -19, 38, 38], <Cloth c={c} a={a} two={two} />],
  hair: (c) => [`curl:${c}`, [-19, -19, 38, 38], <Curl c={c} />],
  skin: (c) => [`powder:${c}`, [-19, -19, 38, 38], <Powder skin={c} />],
  eyes: (c) => [`eye:${c}`, [94.900, 89.900, 19.400, 19.400], <DollIris eyes={c} only />],
};
/** `kind`: what the colours are of. `two`: cloth in both its colours. */
export function Dabs({ label, kind, colours, value, onPick, two }) {
  return (
    <div className="pd-dabs" role="radiogroup" aria-label={label}>
      {colours.map((colour, i) => {
        const [id, box, art] = DAB[kind](colour, { two });
        return (
          <button key={`${colour}${i}`} type="button" role="radio" aria-checked={value === i} aria-label={`${label} ${i + 1}`} className="pd-dab" onClick={() => onPick(i)}>
            <Painted id={`dab:${id}`} box={box} width={38}>{art}</Painted>
            <i aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}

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
    <path d="M2 14V2H16M84 2H98V14M98 86V98H84M16 98H2V86" fill="none" stroke="#fff" strokeWidth="3.500" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
