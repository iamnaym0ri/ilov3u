// What lies ahead on the whole road (round 5 in ThreadSheet.jsx; round 6: here). The next day is an island of its own land in
// the clouds, close and large: still being built behind its scaffolding, light coming out of it, and in its last three days
// under a cloth with a bow, trembling a little. The ones after it sleep on clouds, each a little smaller and fainter.
import { memo } from "react";
import { Blend } from "./blend.jsx";
import { inDays, nice } from "./DaysCard.jsx";
import { Landmark } from "./landmarks.jsx";
import { Stick, sized } from "./country.jsx";
import { r } from "./road.jsx";
import { Drift } from "./country.jsx";
import { Birds, Bit, Heart, u } from "./roadLife.jsx";
import { useDrawn } from "./roadDraw.js";
import { WIDE } from "./roadWay.js";
import { between } from "./sky.js";

const CLOUDS = [
  "M30 98C4 98-4 72 13 60 2 38 30 20 52 31 62 7 100 3 115 22 138 3 176 5 187 25 212 10 246 18 248 40 276 31 302 50 293 71 300 88 284 98 266 98Z",
  "M34 98C6 100-5 78 11 64 4 42 30 27 54 37 66 17 98 14 112 27 128 1 178-2 194 21 216 6 250 14 254 37 284 32 303 54 291 74 299 90 283 98 264 98Z",
  "M28 98C2 98-3 74 12 63 6 41 34 24 57 36 72 12 104 9 120 26 142 13 170 13 184 30 208 17 234 23 240 43 268 33 298 46 293 70 303 86 286 98 268 98Z",
];
const NEXT = 306; // how tall the next one is
const soonTall = (i) => 124 - Math.min(5, i) * 4; // and the ones after it (`i`: 1, 2, ...)
const sideAhead = (i) => (i ? (i % 2 ? 252 : 138) : 196); // where the way goes behind it

/** The road up there, as faint as breath on a window, with their one line on it in small lights. `d`: where it goes. */
const Breath = ({ d, look, mask }) => (
  <g fill="none" strokeLinecap="round" mask={mask}>
    <path d={d} stroke="#fff" strokeWidth="31.500" strokeLinecap="butt" opacity={look.night ? 0.09 : 0.26} />
    <path d={d} stroke="#fff" strokeWidth="24" strokeLinecap="butt" opacity={look.night ? 0.12 : 0.36} />
    <path d={d} stroke={look.lines.pinkRim} strokeWidth="5" strokeDasharray=".1 9.500" opacity={look.night ? 0.7 : 0.9} />
    <path d={d} stroke={look.lines.pink} strokeWidth="3.400" strokeDasharray=".1 9.500" />
  </g>
);
/** The way to all of them, one line from today up. */
export const WayAhead = memo(function WayAhead({ n, look }) {
  const tall = Array.from({ length: n }, (_, k) => (n - 1 - k ? soonTall(n - 1 - k) : NEXT)); // from the top down
  const h = tall.reduce((sum, one) => sum + one, 0);
  let top = 0;
  const spots = tall.map((one, k) => { const i = n - 1 - k; const y = top + (i ? one / 2 : 250); top += one; return [sideAhead(i), y]; });
  spots.push([318, h]);
  let d = `M${spots[0].join(" ")}`;
  for (let k = 1; k < spots.length; k += 1) {
    const [[x, y], [x1, y1]] = [spots[k - 1], spots[k]];
    d += `C${x} ${r(y + (y1 - y) * 0.6)} ${x1} ${r(y1 - (y1 - y) * 0.6)} ${x1} ${r(y1)}`;
  }
  d += "v14"; // (down to today, which lies over the end of it)
  return (
    <li className="soon__way" aria-hidden="true">
      <svg viewBox={`0 0 ${WIDE} ${h + 14}`} style={{ height: u(h + 14) }} focusable="false">
        <Breath d={d} look={look} />
      </svg>
    </li>
  );
});

/** The last of it, over the sky of today: down to the road they walk on. */
export const WayDown = memo(function WayDown({ look }) {
  return (
    <svg className="road-page__on" viewBox={`0 0 ${WIDE} 253`} data-chrome="" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="rd-down" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="150" y2="232">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity=".12" />
        </linearGradient>
        <mask id="rd-downs" maskUnits="userSpaceOnUse" x="0" y="0" width={WIDE} height="253"><rect width={WIDE} height="253" fill="url(#rd-down)" /></mask>
      </defs>
      <Breath d="M318 0C318 34 356 48 366 92S332 172 352 232" look={look} mask="url(#rd-downs)" />
    </svg>
  );
});

/** `i`: how many come before it. `parts`, `name`: when it's drawn, and in which light (roadDraw.js). */
export const Soon = memo(function Soon({ name, parts, m, i, day, built, season }) {
  const look = useDrawn(parts, name);
  const s = 1 - Math.min(6, i - 1) * 0.022;
  return (
    <li className="soon" data-row="" data-part={name} style={{ height: u(soonTall(i)), "--i": i }}>
      <span className="soon__cloud" style={{ [i % 2 ? "right" : "left"]: u(18), width: u(306), height: u(102), top: u((soonTall(i) - 102) / 2), scale: r(s * 100) / 100 }}>
        {look && <Blend look={look}>
          {(now) => (
            <>
              <svg className="soon__shape" viewBox="0 0 306 102" aria-hidden="true" focusable="false">
                <path d={CLOUDS[i % 3]} fill={now.cloud} />
                <path d="M24 88C70 96 120 90 160 92S250 94 282 84" fill="none" stroke={now.cloudShade} strokeWidth="4" strokeLinecap="round" opacity=".7" />
              </svg>
              <span className="soon__place" style={{ width: u(m.big ? 98 : 78), left: u(m.big ? 13 : 22), bottom: u(12), opacity: r((1 - Math.min(5, i - 1) * 0.11) * 100) / 100 }}>
                <Landmark m={m} p={now.p} mist={now.mist} season={season} built={Math.min(0.6, built)} />
              </span>
            </>
          )}
        </Blend>}
        <span className="soon__words">
          <b>{m.label}</b>
          <span>{nice(m.date, { day: "numeric", month: "long", year: "numeric" })}</span>
          <em>{inDays(m.day - day)}</em>
        </span>
      </span>
    </li>
  );
});

// ---------- the next one ----------

const RAYS = Array.from({ length: 12 }, (_, i) => { const [a, w] = [(i * Math.PI) / 6, i % 2 ? 0.1 : 0.15]; return `M0 0L${r(Math.cos(a - w) * 150)} ${r(Math.sin(a - w) * 150)}A150 150 0 0 1 ${r(Math.cos(a + w) * 150)} ${r(Math.sin(a + w) * 150)}Z`; }).join("");
/** `low`: how high the lower plank lies (never over the number). Poles, planks and a ladder in front of what's being built, and the bucket that goes up. */
const Scaffold = ({ p: pens, w, h, low }) => {
  const p = sized(pens, 0.9, 1);
  const x = w / 2 + 7;
  return (
    <>
      <Stick p={p} d={`M${-x} 4V${-h - 8}M${x} 4V${-h + 6}`} w={3.4} colour="#e0b47e" />
      <Stick p={p} d={`M${-x} ${-h * 0.36}L${-x + 26} ${-h * 0.03}M${x} ${-h * 0.36}L${x - 24} ${-h * 0.03}`} w={2} colour="#c98f5c" />
      <path d={`M${-x - 7} ${r(-h * low)}H${x + 7}V${r(-h * low + 5)}H${-x - 7}ZM${-x - 7} ${r(-h * 0.84)}H${r(-x + w * 0.5)}V${r(-h * 0.84 + 5)}H${-x - 7}Z`} fill={p.t("#efc994")} {...p.thin} strokeWidth="1.500" />
      <Stick p={p} d={`M${-x + 9} ${r(-h * low)}L${-x + 14} ${r(-h * 0.84)}M${-x + 20} ${r(-h * low)}L${-x + 25} ${r(-h * 0.84)}${(low > 0.3 ? [0.52, 0.62, 0.72] : [0.28, 0.41, 0.54, 0.67]).map((t) => `M${r(-x + 9 + (t - low) * (5 / (0.84 - low)))} ${r(-h * t)}h11`).join("")}`} w={1.8} colour="#dba873" />
      <path d={`M${-x} ${-h - 8}L${-x + 15} ${-h - 4} ${-x} ${-h + 1}Z`} fill={p.t("#e8455f")} {...p.thin} />
    </>
  );
};
/** A cloth over it, tied with the thread; in the dark the light inside shines through. */
const Cloth = ({ p: pens, w }) => {
  const p = pens.lit > 0.4 ? { ...pens, t: (c) => ({ "#d6304f": "#d93a55", "#e8455f": "#f0566d", "#c32344": "#c32f4b" }[c] ?? pens.t(c)) } : pens;
  return (
  <g transform={`scale(${r((w / 128) * 100) / 100})`}>
    <path d="M-64 3C-60-30-54-66-36-92-22-108 22-108 36-92 54-66 60-30 64 3 54 9 46 0 37 5 27 9 19 0 9 5-1 9-9 0-19 5-29 9-37 0-47 5-56 9-62 3-64 3Z" fill={p.lit > 0.4 ? "#ffdf9f" : p.t("#fff3dc")} {...p.line} />
    <path d="M-44 2C-42-24-38-52-28-76M42 1C41-24 37-52 27-76M-20 3C-19-18-17-40-12-60" fill="none" stroke={p.lit > 0.4 ? "#f3b87c" : p.t("#ecd3ac")} strokeWidth="2.400" strokeLinecap="round" />
    {[[-38, -30], [-22, -62], [27, -58], [40, -26], [-26, -10], [22, -16]].map(([x, y], i) => <Heart key={x} x={x} y={y} s={0.7} turn={i * 9 - 20} fill={p.lit > 0.4 ? (i % 2 ? "#ff9d92" : "#fff6d8") : p.t(i % 2 ? "#ffb0bd" : "#f6c06a")} />)}
    <path d="M-5 5C-7-34-6-70-3-101H4C7-70 8-34 6 4Z" fill={p.t("#d6304f")} {...p.thin} />
    <path d="M-59-34C-30-26 30-26 59-34L60.500-25C30-17-30-17-60.500-25Z" fill={p.t("#d6304f")} {...p.thin} />
    <path d="M-1-100C-10-122-36-124-34-108-33-96-12-94-1-100ZM1-100C10-122 36-124 34-108 33-96 12-94 1-100Z" fill={p.t("#e8455f")} {...p.line} />
    <path d="M-5-103C-3-107 4-107 6-103S4-95 0-95-7-99-5-103Z" fill={p.t("#c32344")} {...p.line} />
    <path d="M-26-111C-22-112-16-109-12-105M26-111C22-112 16-109 12-105" fill="none" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" opacity=".55" />
  </g>
  );
};
/** `row`: the day with its season and its feeling (as a hill of the road has it). */
export const NextUp = memo(function NextUp({ name, parts, row, day, built }) {
  const look = useDrawn(parts, name);
  const { season, size } = row;
  const left = row.day - day;
  const wrapped = left <= 3;
  const near = left <= 14;
  const more = Math.min(1.7, 172 / size.w, 158 / (size.h - size.foot)); // so much larger than it'll be by the road
  const w = size.w * more;
  const base = 200; // where it stands
  const high = (size.h - size.foot) * more;
  return (
    <li className="soon soon--next" data-row="" data-part={name} data-near={wrapped ? "very" : near ? "" : undefined} style={{ height: u(NEXT), color: "#46152a" }}>
      {look && <Blend look={look}>
        {(now) => {
          const p = now.p;
          const land = now.land(row);
          return (
            <>
              <Bit x={196} y={base - high * 0.45} box={[-150, -150, 300, 300]} className="rd-rays">
                <defs>
                  <radialGradient id={`${now.id}rays`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="150">
                    <stop offset=".2" stopColor={now.night ? "#ffd98a" : "#fffdf0"} stopOpacity={now.night ? 0.62 : 0.95} />
                    <stop offset="1" stopColor={now.night ? "#ffb487" : "#fff3cf"} stopOpacity="0" />
                  </radialGradient>
                </defs>
                <path d={RAYS} fill={`url(#${now.id}rays)`} />
              </Bit>
              <Bit x={196} y={base - high * 0.45} s={3.6} box={[-30, -30, 60, 60]} className="rd-dawn"><circle r="30" fill="url(#rd-lamp)" /></Bit>
              <svg className="stop__land" viewBox={`0 0 ${WIDE} ${NEXT}`} aria-hidden="true" focusable="false">
                <path d="M34 262C14 262 6 240 22 230 14 212 34 200 52 208 62 194 84 194 94 206L306 204C314 194 336 194 344 208 362 202 380 214 372 232 386 242 376 262 358 262Z" fill={between(now.cloud, now.cloudShade, 0.55)} />
                <path d="M42 232C44 206 96 186 196 184S346 206 350 232C350 252 300 262 196 262S42 252 42 232Z" fill={land.body} stroke={p.ink} strokeWidth="1.800" />
                <path d="M46 226C56 204 110 188 196 187S336 204 346 226" fill="none" stroke={land.crest} strokeWidth="5" strokeLinecap="round" />
                <path d="M196 262C196 246 186 236 178 226S172 210 184 203" fill="none" stroke={now.tones(season).edge} strokeWidth="19" strokeLinecap="round" />
                <path d="M196 262C196 246 186 236 178 226S172 210 184 203" fill="none" stroke={now.tones(season).road} strokeWidth="15" strokeLinecap="round" />
                <ellipse cx="196" cy={base + 3} rx={r(w * 0.52)} ry={r(w * 0.085)} fill={now.tones(season).road} stroke={now.tones(season).edge} strokeWidth="2" />
                <Drift p={p} season={season} x={62} y={228} w={56} seed={2} many={1.2} />
                <Drift p={p} season={season} x={276} y={228} w={56} seed={5} many={1.2} />
              </svg>
              <span className="soon__next" style={{ left: u(196 - w / 2), top: u(base - high), width: u(w), height: u(size.h * more) }}>
                {!wrapped && <Landmark m={row} p={p} mist={now.mist} season={season} built={Math.min(0.9, Math.max(0.24, built))} />}
                {wrapped && (
                  <svg className="rd-piece" viewBox={`${r(-w / 2)} ${r(-high)} ${r(w)} ${r(size.h * more)}`} style={{ inset: 0, width: "100%", height: "100%" }} aria-hidden="true" focusable="false">
                    <Cloth p={p} w={Math.max(98, Math.min(136, w))} />
                  </svg>
                )}
              </span>
              {!wrapped && (
                <>
                  <svg className="stop__land" viewBox={`-196 ${-base - 2} ${WIDE} ${NEXT}`} aria-hidden="true" focusable="false"><Scaffold p={p} w={w} h={high} low={row.big ? 0.42 : 0.16} /></svg>
                  <Birds p={p} x={196 - w / 2 + 18} y={base - high * 0.84 - 1} s={0.86} />
                  <Bit x={196 + w / 2 + 7} y={base - high * (row.big ? 0.42 : 0.6)} box={[-9, -14, 18, 40]} className="rd-swing">
                    <path d="M0-12V8" {...p.thin} />
                    <path d="M-6 8H6L4.500 19H-4.500Z" fill={p.t("#8fc7e8")} {...p.thin} strokeWidth="1.500" />
                    <Heart x={0} y={12.500} s={0.5} fill={p.t("#e8455f")} />
                  </Bit>
                </>
              )}
              {[[84, 96, 1], [316, 78, 1.3]].map(([x, y, s], i) => (
                <Bit key={x} x={x} y={y} s={s * 1.3} box={[-7, -7, 14, 14]} className="rd-air rd-twinkle" style={{ "--rd-i": i, "--rd-go": "0px" }}>
                  <path d="M0-6C.8-1.500 1.500-.8 6 0 1.500.8.8 1.500 0 6-.8 1.500-1.500.8-6 0-1.500-.8-.8-1.500 0-6Z" fill={now.night ? "#ffe9b0" : "#ffffff"} />
                </Bit>
              ))}
              <svg className="stop__land" viewBox={`0 0 ${WIDE} ${NEXT}`} aria-hidden="true" focusable="false">
                <path d="M52 304C22 306 12 276 34 264 24 240 60 226 82 242 98 224 132 226 144 242 160 230 190 230 202 242 220 226 254 228 264 244 286 228 326 234 326 256 356 254 372 288 350 300 342 306 330 304 320 304Z" fill={now.cloud} />
                <path d="M50 296C110 303 160 298 210 300S310 302 340 294" fill="none" stroke={now.cloudShade} strokeWidth="4" strokeLinecap="round" opacity=".7" />
              </svg>
            </>
          );
        }}
      </Blend>}
      <span className="soon__say">
        <span><b>{row.label}</b><span>{nice(row.date, { weekday: "short", day: "numeric", month: "long" })}</span></span>
        <em>{inDays(left)}</em>
      </span>
    </li>
  );
});

// ---------- far behind them ----------

/**
 * Small clouds, and at night the stars. They stay where they are while everything before them goes by under the finger
 * (`position: sticky`, so it's the phone itself that does it): that's how far off they are.
 */
const FAR = [[34, 150, 0.5], [286, 96, 0.62], [206, 262, 0.42], [70, 392, 0.58], [318, 356, 0.46], [168, 520, 0.6], [30, 640, 0.44], [300, 610, 0.56]];
export const FarSky = memo(function FarSky({ look }) {
  return (
    <div className="road-page__far" aria-hidden="true">
      <Blend look={look}>
        {(now) => (
          <svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMin slice" focusable="false">
            {now.night &&
              Array.from({ length: 34 }, (_, i) => [r(((i * 0.618034 + 0.13) % 1) * 380 + 5), r((((i * 0.381966) % 1) * 760) + 70), 0.8 + ((i * 7) % 4) * 0.3]).map(([x, y, s]) => <circle key={x} cx={x} cy={y} r={s} fill="#fff" opacity=".8" />)}
            {FAR.map(([x, y, s], i) => (
              <g key={x} transform={`translate(${x} ${y}) scale(${s * 0.36} ${s * 0.32})`} opacity={now.night ? 0.16 : 0.5}>
                <path d={CLOUDS[(i + 1) % 3]} fill={now.cloud} />
              </g>
            ))}
          </svg>
        )}
      </Blend>
    </div>
  );
});
