// The jewel box, drawn in px for the size it has on this phone, and the cushions its charms lie on. Art for paint.jsx.
import { mix } from "../../artsy/bouquet/colour.js";
import { CHARM, Fall, GOLD, HEART, Metal, Round, dice, n } from "../../_solo/charms.jsx";

const DAY = { hide: "#bf3049", hideLow: "#8a1a35", hideLine: "#4f0a20", velvet: "#8e6fd0", velvetLow: "#5b3f9e", velvetLit: "#b9a0ee", satin: "#fff1ee", satinLow: "#eebfc6", dim: 0 };
const NIGHT = { hide: "#8a2039", hideLow: "#561024", hideLine: "#24040e", velvet: "#4b3580", velvetLow: "#2a1a52", velvetLit: "#7258ab", satin: "#6b4350", satinLow: "#452833", dim: 0.3 };
const plate = (x, y, w, h, r) => `M${n(x + r)} ${n(y)}H${n(x + w - r)}Q${n(x + w)} ${n(y)} ${n(x + w)} ${n(y + r)}V${n(y + h - r)}Q${n(x + w)} ${n(y + h)} ${n(x + w - r)} ${n(y + h)}H${n(x + r)}Q${n(x)} ${n(y + h)} ${n(x)} ${n(y + h - r)}V${n(y + r)}Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)}Z`;

/** What's round the box in the picture: room for its shadow, the lock, the corners. */
export const ROUND = { left: 10, top: 6, right: 10, bottom: 40 };
export function JewelBox({ board, rim, lid, gap, cell, r, dark = false }) {
  const c = dark ? NIGHT : DAY, next = dice(17);
  const w = board + rim * 2, top = lid - 7, h = board + rim * 2, foot = 15, slots = [];
  for (let i = 0; i < 16; i++) slots.push([rim + gap + (i % 4) * (cell + gap), top + rim + gap + Math.floor(i / 4) * (cell + gap)]);
  const cover = `M24 2H${w - 24}Q${w - 12} 2 ${w - 9} 14L${w - 3} ${top + 12}H3L9 14Q12 2 24 2Z`, inside = `M30 12H${w - 30}Q${w - 21} 12 ${w - 19} 21L${w - 14} ${top + 12}H14L19 21Q21 12 30 12Z`;
  const body = plate(0, top, w, h + foot, r + 15), face = plate(0, top, w, h, r + 15), well = plate(rim, top + rim, board, board, r + 5), lockY = top + h + 1;
  // (Leather has a grain: tiny strokes in two tones.)
  const grain = (many, y0, y1) => Array.from({ length: many }, () => { const x = next() * w, y = y0 + next() * (y1 - y0), a = next() * 3; return `M${n(x)} ${n(y)}q${n(1 + a)} ${n(next() * 2 - 1)} ${n(2 + a)} ${n(next() * 1.6)}`; }).join("");
  const quilt = Array.from({ length: 24 }, (_, i) => { const x = i * 26 - 110; return `M${x} 8L${x + top + 10} ${top + 18}M${x + top + 10} 8L${x} ${top + 18}`; }).join("");
  return (
    <>
      <defs>
        <Metal id="gold" /><Metal id="goldh" x1={0} y1={0} x2={1} y2={0.15} />
        <Fall id="hide" x1={0.1} y1={0} x2={0.5} y2={1} stops={[[0, mix(c.hide, "#ffb3a8", 0.3)], [0.25, c.hide], [1, mix(c.hide, c.hideLow, 0.6)]]} />
        <Fall id="foot" x1={0} y1={0} x2={0} y2={1} stops={[[0, c.hideLow], [0.9, mix(c.hideLow, c.hideLine, 0.3)], [1, mix(c.hideLow, c.hideLine, 0.75)]]} />
        <Fall id="cover" x1={0.2} y1={0} x2={0.4} y2={1} stops={[[0, mix(c.hide, "#ffb3a8", 0.36)], [0.3, c.hide], [1, c.hideLow]]} />
        <Fall id="satin" x1={0.2} y1={0} x2={0.7} y2={1} stops={[[0, mix(c.satin, c.satinLow, 0.55)], [0.35, c.satin], [0.7, mix(c.satin, c.satinLow, 0.2)], [1, c.satinLow]]} />
        <Round id="velvet" cx={0.34} cy={0.22} r={0.95} stops={[[0, mix(c.velvet, c.velvetLit, 0.7)], [0.5, c.velvet], [1, mix(c.velvet, c.velvetLow, 0.7)]]} />
        <Fall id="slot" x1={0.2} y1={0} x2={0.7} y2={1} stops={[[0, mix(c.velvetLow, "#1d0b44", 0.45)], [0.45, c.velvetLow], [1, mix(c.velvetLow, c.velvet, 0.62)]]} />
        <clipPath id="in"><path d={inside} /></clipPath><clipPath id="on"><path d={face} /></clipPath>
        <clipPath id="wells"><path d={well} /></clipPath>
      </defs>
      {[[8, 0.1, 12], [5, 0.13, 5], [3, 0.16, 0]].map(([y, o, s]) => <path key={y} d={plate(3, top + 20, w - 6, h + foot - 10, r + 15)} transform={`translate(2 ${y})`} fill="#4a1d3c" stroke="#4a1d3c" strokeWidth={s} opacity={o + c.dim * 0.4} />)}
      {/* the lid */}
      <path d={cover} fill="url(#cover)" stroke={c.hideLine} strokeWidth="1.600" strokeLinejoin="round" />
      <path d={`M25 4.500H${w - 25}`} stroke="#ffd0c4" strokeOpacity={dark ? 0.35 : 0.7} strokeWidth="1.500" strokeLinecap="round" />
      <path d={`M27 7.300H${w - 27}Q${w - 17} 7.300 ${w - 14.500} 17L${w - 9} ${top + 12}M27 7.300Q17 7.300 14.500 17L9 ${top + 12}`} stroke={mix(c.hide, "#ffe0c0", 0.62)} strokeWidth="1.100" strokeDasharray="4 3" strokeLinecap="round" fill="none" />
      <path d={inside} fill="url(#satin)" stroke={GOLD.deep} strokeWidth="3.600" />
      <g clipPath="url(#in)">
        <path d={quilt} stroke={mix(c.satin, c.satinLow, 0.8)} strokeWidth="1.100" strokeOpacity="0.75" />
        <path d={quilt} stroke="#fff" strokeWidth="0.900" strokeOpacity={dark ? 0.1 : 0.85} transform="translate(1.100 1)" />
        <path d={inside} fill="none" stroke="#5e1230" strokeWidth="9" strokeOpacity="0.13" transform="translate(2 3)" />
        <path d={`M0 ${top - 12}H${w}V${top + 12}H0Z`} fill="#5e1230" opacity="0.13" />
        <path d={`M0 ${top - 4}H${w}V${top + 12}H0Z`} fill="#5e1230" opacity="0.16" />
      </g>
      <path d={inside} fill="none" stroke="url(#goldh)" strokeWidth="2.200" />
      {/* the box */}
      <path d={body} fill="url(#foot)" stroke={c.hideLine} strokeWidth="1.800" />
      <path d={`M${r + 4} ${top + h + foot - 4.500}H${w - r - 4}`} stroke="url(#goldh)" strokeWidth="1.500" strokeLinecap="round" />
      <path d={face} fill="url(#hide)" stroke={c.hideLine} strokeWidth="1.300" />
      <g clipPath="url(#on)">
        <path d={grain(260, top, top + h)} stroke={c.hideLow} strokeWidth="0.700" strokeOpacity="0.4" fill="none" />
        <path d={grain(200, top, top + h)} stroke="#ffc9b8" strokeWidth="0.600" strokeOpacity={dark ? 0.12 : 0.28} fill="none" />
        <path d={face} fill="none" stroke="#ffd3c4" strokeWidth="2.600" strokeOpacity={dark ? 0.3 : 0.62} transform="translate(1.300 1.700)" strokeDasharray={`${w * 1.05} ${w * 9}`} />
        <path d={face} fill="none" stroke={c.hideLine} strokeWidth="3" strokeOpacity="0.3" transform="translate(-1.200 -1.600)" />
      </g>
      <path d={plate(4.600, top + 4.600, w - 9.200, h - 9.200, r + 10.500)} fill="none" stroke={c.hideLine} strokeOpacity="0.4" strokeWidth="1.300" strokeDasharray="4.500 3.200" transform="translate(0 .8)" />
      <path d={plate(4.600, top + 4.600, w - 9.200, h - 9.200, r + 10.500)} fill="none" stroke={mix(c.hide, "#ffe6c4", 0.75)} strokeWidth="1.200" strokeDasharray="4.500 3.200" />
      {/* velvet, pressed in for every charm */}
      <path d={well} fill={GOLD.deep} stroke={GOLD.deep} strokeWidth="5" />
      <path d={well} fill="url(#velvet)" stroke="url(#gold)" strokeWidth="3.200" />
      <g clipPath="url(#wells)">
        <path d={Array.from({ length: 420 }, () => { const x = rim + next() * board, y = top + rim + next() * board; return `M${n(x)} ${n(y)}l${n(0.8 + next())} ${n(1.6 + next() * 1.6)}`; }).join("")} stroke={c.velvetLit} strokeWidth="0.600" strokeOpacity="0.38" />
        <path d={well} fill="none" stroke="#1d0b44" strokeWidth="9" strokeOpacity="0.2" transform="translate(1.500 2.500)" />
        <path d={well} fill="none" stroke="#1d0b44" strokeWidth="4" strokeOpacity="0.32" transform="translate(.6 1.200)" />
        {slots.map(([x, y], i) => (
          <g key={i}>
            <path d={plate(x, y, cell, cell, r)} fill="none" stroke={c.velvetLit} strokeWidth="2.400" strokeOpacity="0.75" transform="translate(.7 1.300)" />
            <path d={plate(x, y, cell, cell, r)} fill="url(#slot)" />
            <path d={plate(x + 1.200, y + 1.500, cell - 2.400, cell - 2.700, r - 1)} fill="none" stroke="#160637" strokeWidth="2.600" strokeOpacity="0.28" />
            <path d={`M${n(x + cell * 0.2)} ${n(y + cell * 0.86)}Q${n(x + cell * 0.55)} ${n(y + cell * 0.97)} ${n(x + cell * 0.86)} ${n(y + cell * 0.72)}`} stroke={c.velvetLit} strokeWidth="2.400" strokeOpacity="0.32" fill="none" strokeLinecap="round" />
          </g>
        ))}
      </g>
      {/* hinges, corners, lock */}
      {[w * 0.2, w * 0.8].map((x) => (
        <g key={x}>
          <path d={plate(x - 15, top - 4.500, 30, 9, 3.500)} fill="url(#gold)" stroke={GOLD.deep} strokeWidth="1.100" />
          <path d={`M${x - 5} ${top - 4}v8M${x + 5} ${top - 4}v8`} stroke={GOLD.deep} strokeWidth="0.900" strokeOpacity="0.7" />
          {[-10, 0, 10].map((k) => <circle key={k} cx={x + k} cy={top} r="1.300" fill={GOLD.lit} stroke={GOLD.deep} strokeWidth="0.500" />)}
        </g>
      ))}
      <g transform={`translate(${w / 2 - 21} ${lockY - 14}) scale(.42)`}>
        <path d={HEART} fill="#2b0414" opacity="0.35" transform="translate(3 6)" />
        <path d={HEART} fill="url(#gold)" stroke={GOLD.deep} strokeWidth="3" />
        <path d={HEART} fill="none" stroke={GOLD.lit} strokeWidth="2.400" strokeOpacity="0.9" transform="translate(6 6) scale(.88)" strokeDasharray="90 300" />
        <path d={HEART} fill="none" stroke={GOLD.deep} strokeWidth="1.600" strokeOpacity="0.6" transform="translate(9 8) scale(.82)" />
        <path d="M50 34C55 34 58.500 37.500 58.500 42C58.500 45.500 56.500 48 54.500 49.500L58 62H42L45.500 49.500C43.500 48 41.500 45.500 41.500 42C41.500 37.500 45 34 50 34Z" fill="#3b1206" stroke={GOLD.deep} strokeWidth="1.500" />
        <path d="M43 43C43 38.500 46 36 50 36" stroke={GOLD.lit} strokeWidth="1.400" strokeOpacity="0.6" fill="none" />
      </g>
    </>
  );
}

/** A satin cushion in the charm's own tone, piped in gold, and the charm on it. 100 × 100. */
export function Rung({ kind, look, carries, tone, dark = false, grand = false }) {
  const c = dark ? mix(tone, "#4a2f45", 0.52) : mix(tone, "#fff8f4", grand ? 0.5 : 0.7), low = mix(tone, dark ? "#1c0c1e" : "#6a2f5e", dark ? 0.62 : 0.34);
  const d = "M17 4.500Q50 7.500 83 4.500Q96 4 95.500 17Q92.500 48 95.500 79Q96 92.500 83 92Q50 89 17 92Q4 92.500 4.500 79Q7.500 48 4.500 17Q4 4 17 4.500Z";
  const Art = CHARM[kind], Top = CHARM[carries];
  return (
    <>
      <defs>
        <Round id="pillow" cx={0.38} cy={0.3} r={0.8} stops={[[0, mix(c, "#ffffff", dark ? 0.12 : 0.75)], [0.5, c], [0.86, mix(c, low, 0.34)], [1, mix(c, low, 0.62)]]} />
        <clipPath id="pc"><path d={d} /></clipPath>
      </defs>
      <path d={d} transform="translate(.8 5)" fill={mix(low, "#2a0b33", 0.45)} opacity="0.55" />
      <path d={d} transform="translate(.4 2.700)" fill={mix(low, "#2a0b33", 0.2)} stroke={mix(low, "#2a0b33", 0.4)} strokeWidth="1" />
      <path d={d} fill="url(#pillow)" stroke={GOLD.deep} strokeWidth="2.600" />
      <g clipPath="url(#pc)">
        <path d="M6 6Q22 17 31 31M94 6Q79 18 70 30M6 91Q21 80 30 68M94 91Q79 79 71 68" stroke={low} strokeWidth="1.600" strokeOpacity="0.32" fill="none" strokeLinecap="round" />
        <path d="M9 5Q25 16 33 29M91 9Q79 19 72 28" stroke="#fff" strokeWidth="1.800" strokeOpacity={dark ? 0.16 : 0.75} fill="none" strokeLinecap="round" />
        <path d="M12 16Q30 9 62 11" stroke="#fff" strokeWidth="4" strokeOpacity={dark ? 0.14 : 0.8} fill="none" strokeLinecap="round" />
        <ellipse cx="52" cy="54" rx="34" ry="30" fill={low} opacity="0.13" />
        <ellipse cx="53" cy="57" rx="27" ry="23" fill={low} opacity="0.14" />
      </g>
      <path d={d} fill="none" stroke={GOLD.mid} strokeWidth="1.500" />
      <path d={d} fill="none" stroke={GOLD.lit} strokeWidth="1.500" strokeDasharray="1.700 2.100" strokeOpacity={dark ? 0.6 : 0.95} />
      <g transform={carries ? "translate(17 22) scale(.67)" : "translate(14 11) scale(.72)"}><Art {...look} /></g>
      {carries && <g transform="translate(33 5) scale(.34)"><Top /></g>}
    </>
  );
}
