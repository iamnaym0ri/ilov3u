// Where the two of them wait for each other (round 4, the distance card): on the left this person's own place, on the
// right the partner's, each with its season and its hour, and between them what really lies between two people that far
// apart: one garden, a town, hills and mountains, or the sea. Drawn with the pieces of the road (road.jsx). It's one still
// picture, drawn again only when the light has changed; what moves in it is weather.jsx's.
import { memo, useMemo } from "react";
import { BigTree, Bush, Cottage, FirTree, GRASS, House, Lamp, OfTheSeason, Signpost, at, groundsOf, pens, r } from "./road.jsx";

export const W = 370;
export const H = 240;
export const GROUND = 212; // where their feet are
/** How high one sits: the top of a seat, above the ground. */
export const SEAT = 14;

const ISLES = new Set("Europe/London|Europe/Dublin|Atlantic/Reykjavik|Asia/Tokyo|Asia/Manila|Asia/Taipei|Asia/Jakarta|Asia/Makassar|Asia/Colombo|America/Havana|America/Jamaica|America/Santo_Domingo|America/Puerto_Rico".split("|"));
const partOf = (zone) => ({ America: "west", Europe: "old", Asia: "old", Africa: "old", Arctic: "old", Australia: "south" })[String(zone).split("/")[0]] ?? "sea";
/** What lies between them: "one" (the same place), "town", "land" or "sea". Only a picture, from the rounded distance and the two zones. */
export function betweenOf(km, zones, joined = false) {
  if (joined || (km != null && km < 5)) return "one";
  if (km == null) return "land";
  if (km < 90) return "town";
  const [a, b] = zones.map(partOf);
  const water = a !== b || a === "sea" || (zones[0] !== zones[1] && zones.some((zone) => ISLES.has(zone)));
  return water && km > 250 ? "sea" : "land";
}

/** Which windows are lit: the kitchen first as it gets dark, the bedroom last; at night the house sleeps. */
const windowsAt = (light, hour) => (n) => {
  const evening = hour >= 14 || hour < 1;
  if (n === 0) return light < 0.72 && (evening ? hour >= 14 && hour < 23.2 : hour >= 5.6);
  if (n === 1) return light < 0.5 && (evening ? hour >= 14 && hour < 22.2 : hour >= 6.6);
  return light < 0.3 && evening && (hour >= 17 || hour < 0.7);
};
export const pensOf = (side) => ({ ...pens(side.light, side.cast, windowsAt(side.light, side.hour)), lamp: side.light < 0.6 });

/** Where one sits. The shared one is a bench for two. */
export function Seat({ p, kind, x, wide = 58 }) {
  const w = wide / 2;
  if (kind === "log")
    return (
      <g {...at(x, GROUND + 1)}>
        <path d={`M${-w} ${-SEAT + 1}H${w - 4}C${w + 5} ${-SEAT + 1} ${w + 5} 0 ${w - 4} 0H${-w}C${-w - 7} 0 ${-w - 7} ${-SEAT + 1} ${-w} ${-SEAT + 1}Z`} fill={p.t("#a9764f")} {...p.line} />
        <path d={`M${-w} ${-SEAT + 1}C${-w - 7} ${-SEAT + 1} ${-w - 7} 0 ${-w} 0 ${-w + 7} 0 ${-w + 7} ${-SEAT + 1} ${-w} ${-SEAT + 1}Z`} fill={p.t("#ecc89c")} {...p.line} />
        <path d={`M${-w} ${-SEAT / 2 - 2.6}c-2.6 0-2.600 5.6 0 5.6`} fill="none" stroke={p.t("#a9764f")} strokeWidth="1.3" strokeLinecap="round" />
        <path d={`M${-w + 12} -4h12M${2} -8.500h15M${w - 16} -4h8`} stroke={p.t("#855638")} strokeWidth="1.5" strokeLinecap="round" />
      </g>
    );
  const wood = p.t("#d19a63");
  return (
    <g {...at(x, GROUND + 1)}>
      <path d={`M${-w + 6} 0V-28M${w - 6} 0V-28`} {...p.line} strokeWidth="3.4" />
      <path d={`M${-w} -31.500Q0 -34 ${w} -31.500V-26.500Q0 -29 ${-w} -26.500ZM${-w} -24Q0 -26.500 ${w} -24V-19Q0 -21.500 ${-w} -19Z`} fill={wood} {...p.thin} strokeWidth="1.4" />
      <path d={`M${-w + 5} 0v-11M${w - 5} 0v-11`} {...p.line} strokeWidth="3.4" />
      <path d={`M${-w - 2} ${-SEAT + 0.5}H${w + 2}V${-SEAT + 5.5}H${-w - 2}Z`} fill={p.t("#e3b27c")} {...p.thin} strokeWidth="1.4" />
    </g>
  );
}

const Lighthouse = ({ p, x, y }) => (
  <g {...at(x, y)}>
    {p.lamp && <path d="M4-49 78-66V-30ZM-4-49-78-66V-30Z" fill="#ffe7a2" opacity={r(p.lit * 2.2) / 10} />}
    <path d="M-8 1-5-42H5L8 1Z" fill={p.t("#fff6e8")} {...p.line} />
    <path d="M-7.300-9.500 7.300-9.500 6.500-19H-6.500ZM-5.900-28H5.900L5.300-36H-5.300Z" fill={p.t("#d6304f")} />
    <path d="M-8 1-5-42H5L8 1Z" fill="none" {...p.line} />
    <path d="M-5-42v-11H5v11Z" fill={p.lamp ? "#ffe9a8" : p.t("#cfe5ee")} {...p.thin} />
    <path d="M-7.500-53C-5-58-2-60 0-61 2-60 5-58 7.500-53Z" fill={p.t("#8f1c36")} {...p.thin} />
    <path d="M-8-42H8" {...p.line} strokeWidth="2.2" />
  </g>
);

/** The sea's own colour under a sky. */
const waterOf = (p) => p.t("#74b6d6");

/** Everything still on one side, from the sky's edge to the grass. `out`: a person far at the edge, their home on the hill behind them. */
function Place({ side, p, right, x, between, words }) {
  const flip = right ? { transform: `translate(${W} 0) scale(-1 1)` } : {};
  const season = side.ground;
  const own = right ? W - x : x;
  const out = own < 84;
  const bits = { p, season };
  if (between === "one")
    return (
      <g {...flip}>
        {right && words ? (
          <>
            <FirTree {...bits} x={14} y={189} s={0.8} />
            <FirTree {...bits} x={40} y={187} s={0.52} />
            <Bush {...bits} x={112} y={193} s={0.62} />
          </>
        ) : right ? (
          <>
            <House {...bits} kind="lavender" x={64} y={188} s={0.62} />
            <FirTree {...bits} x={20} y={190} s={0.72} />
            <Bush {...bits} x={104} y={192} s={0.7} />
          </>
        ) : (
          <>
            <House {...bits} kind="red" x={62} y={189} s={0.62} />
            <BigTree {...bits} x={12} y={190} s={0.56} />
            <Bush {...bits} x={104} y={193} s={0.62} />
          </>
        )}
      </g>
    );
  return (
    <g {...flip}>
      <House {...bits} kind={right ? "lavender" : "red"} x={out ? 27 : 26} y={out ? 172 : 187} s={out ? 0.5 : 0.6} />
      {between === "sea" ? (
        <>
          <FirTree {...bits} x={62} y={178} s={0.42} />
          <BigTree {...bits} x={95} y={190} s={0.44} />
        </>
      ) : (
        <>
          <BigTree {...bits} x={out ? 104 : 66} y={188} s={0.48} />
          <FirTree {...bits} x={out ? 124 : 6} y={189} s={0.46} />
        </>
      )}
    </g>
  );
}

/** What's between them, drawn halfway between the two lights. */
function Between({ between, km, p, season, words, stands }) {
  if (between === "one") return words ? <Signpost p={p} words={words} x={302} y={204} s={0.86} /> : null;
  if (between === "sea")
    return (
      <>
        <path d="M150 220C156 210 168 207 185 207S214 210 220 220C206 224.500 164 224.500 150 220Z" fill={groundsOf(season, 1 - p.lit, p)[2]} {...p.thin} />
        <path d="M150 220C156 217 164 218.500 170 217.500S184 219 192 217.500 212 218.500 220 220C206 224.500 164 224.500 150 220Z" fill={p.t("#f6e3bd")} />
        {words ? <Signpost p={p} words={words} x={185} y={210} s={0.84} /> : <Lighthouse p={p} x={185} y={211} />}
        <path d="M143 224q6 3 12 0M205 225.500q7 3 14 0M176 227q6 2.600 12 0" fill="none" stroke={p.t("#e8f6fc")} strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
      </>
    );
  if (between === "town") {
    // The sign as large as there's room for; too near for one, there's none.
    const room = (stands[1] - stands[0] - 66) / Math.max(50, Math.min(16, words?.length ?? 0) * 6.6 + 24);
    const sign = words && room > 0.62;
    return (
      <>
        <Cottage p={p} x={sign ? 150 : 158} y={187} s={1.1} roof="#d98a3f" />
        <Cottage p={p} x={sign ? 221 : 213} y={187} s={1} roof="#5f8fb8" />
        {sign && <Signpost p={p} words={words} x={185} y={200} s={Math.min(0.86, r(room * 10) / 10)} />}
      </>
    );
  }
  // Land: the farther apart, the higher what's in the way. (Room for the sign between the two of them.)
  const wide = stands[1] - stands[0];
  return (
    <>
      {wide > 190 && (
        <>
          <FirTree p={p} season={season} x={140} y={189} s={0.4} />
          <FirTree p={p} season={season} x={236} y={190} s={0.44} />
        </>
      )}
      {words ? <Signpost p={p} words={words} x={185} y={200} s={0.86} /> : km == null ? null : <OfTheSeason p={p} season={season} x={185} y={201} s={0.8} />}
    </>
  );
}

/**
 * The land under both skies. `sides`: this person's and the partner's { light, cast, ground, hour }; `stands`: where the two
 * of them are; `words`: the place they'll meet, or null.
 */
export const Sides = memo(function Sides({ id, sides, between, km, words, stands, seats }) {
  const [a, b] = sides;
  const [pa, pb] = useMemo(() => sides.map(pensOf), [sides]);
  const half = useMemo(() => ({ ...pens((a.light + b.light) / 2, a.cast === b.cast ? a.cast : "", () => a.light + b.light < 1), lamp: a.light + b.light < 1.2 }), [a, b]);
  const [ga, gb] = [groundsOf(a.ground, a.light, pa), groundsOf(b.ground, b.light, pb)];
  const blend = (name, left, right) => (
    <linearGradient id={`${id}-${name}`} gradientUnits="userSpaceOnUse" x1="0" x2={W} y1="0" y2="0">
      <stop offset=".3" stopColor={left} />
      <stop offset=".7" stopColor={right} />
    </linearGradient>
  );
  const fill = (name) => `url(#${id}-${name})`;
  const sea = between === "sea";
  // Mountains rise as the way gets longer.
  const peaks = between === "land" && km != null ? Math.min(1, Math.max(0, Math.log10(km / 90) / 1.7)) : 0;
  const season = a.light >= b.light ? a.ground : b.ground;
  // Their lamps stand between them when there's room for it, else behind them.
  const lampAt = stands[1] - stands[0] > 214 ? 53 : -38;
  return (
    <svg className="apart__art" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      <defs>
        {blend("far", ga[0], gb[0])}
        {blend("mid", ga[1], gb[1])}
        {blend("near", ga[2], gb[2])}
        {sea && blend("sea", waterOf(pa), waterOf(pb))}
        {sea && blend("glint", pa.t("#e4f5fc"), pb.t("#e4f5fc"))}
        {sea && blend("sand", pa.t(a.ground === "winter" ? "#eef3f7" : "#f3dcae"), pb.t(b.ground === "winter" ? "#eef3f7" : "#f3dcae"))}
      </defs>
      {peaks > 0.05 && (
        <g transform={`translate(0 ${r(26 - peaks * 26)})`}>
          <path d="M96 178C112 160 126 148 141 126 144 122 148 122 151 126L168 149 187 116C190 111 195 111 198 116L222 153 232 141C235 138 239 138 242 141 252 154 262 166 278 178Z" fill={half.t("#a6b2cf")} opacity=".9" />
          <path d="M141 126C144 122 148 122 151 126L158 135.500 152 139 147 134.500 141 140 134 136ZM187 116C190 111 195 111 198 116L207 130 200 135 194 128 187 135 178.500 131Z" fill={half.t("#f6f9fd")} opacity=".95" />
        </g>
      )}
      {sea ? (
        <>
          <path d={`M0 170C30 158 58 160 82 170H288C312 160 340 158 ${W} 170V${H}H0Z`} fill={fill("sea")} />
          <path d="M126 181h22M166 176h14M214 180h26M196 190h18M136 196h12M232 197h14M178 184h9" stroke={fill("glint")} strokeWidth="1.6" strokeLinecap="round" opacity=".75" />
          <path d="M0 158C30 152 56 156 74 168 88 178 104 182 118 190 134 200 138 208 128 216 120 223 130 232 146 240H0Z" fill={fill("mid")} />
          <path d={`M${W} 158C340 152 314 156 296 168 282 178 266 182 252 190 236 200 232 208 242 216 250 223 240 232 224 240H${W}Z`} fill={fill("mid")} />
          <path d="M118 190C134 200 138 208 128 216 120 223 130 232 146 240H132C116 232 110 223 118 215 126 207 122 199 106 191ZM252 190C236 200 232 208 242 216 250 223 240 232 224 240H238C254 232 260 223 252 215 244 207 248 199 264 191Z" fill={fill("sand")} />
        </>
      ) : (
        <>
          <path d={`M0 162C34 142 66 140 98 157S158 172 185 161s56-26 92-14 54 14 93 2V${H}H0Z`} fill={fill("far")} />
          <path d={`M0 180C40 166 84 174 122 185s74 7 120-3 82-15 128-5V${H}H0Z`} fill={fill("mid")} />
        </>
      )}
      <Place side={a} p={pa} x={stands[0]} between={between} />
      <Place side={b} p={pb} x={stands[1]} between={between} words={words} right />
      {!sea && <path d={`M0 201C60 193 120 203 185 200s126-8 185-1V${H}H0Z`} fill={fill("near")} />}
      {sea && (
        <>
          <path d="M0 202C40 196 82 200 112 204 126 206 124 214 116 219 110 224 114 232 126 240H0Z" fill={fill("near")} />
          <path d={`M${W} 202C330 196 288 200 258 204 244 206 246 214 254 219 260 224 256 232 244 240H${W}Z`} fill={fill("near")} />
        </>
      )}
      <Between between={between} km={km} p={half} season={season} words={words} stands={stands} />
      {between === "one" && <Lamp p={pa} x={116} y={206} s={0.86} />}
      {between !== "one" && (
        <>
          <Lamp p={pa} x={r(stands[0] + lampAt)} y={208} s={0.78} />
          <Lamp p={pb} x={r(stands[1] - lampAt)} y={208} s={0.78} />
        </>
      )}
      {seats.map((seat) => (
        <Seat key={seat.key} p={seat.right ? pb : pa} kind={seat.kind} x={seat.x} wide={seat.wide} />
      ))}
      <Tufts p={pa} season={a.ground} />
      <Tufts p={pb} season={b.ground} right />
    </svg>
  );
});

/** A few blades and stones at their feet. */
function Tufts({ p, season, right }) {
  const flip = right ? { transform: `translate(${W} 0) scale(-1 1)` } : {};
  const snow = season === "winter";
  return (
    <g {...flip}>
      <path d="M14 222h.01M52 229h.01M98 224h.01M126 233h.01" stroke={p.t(snow ? "#ffffff" : "#e9dcc0")} strokeWidth="4" strokeLinecap="round" />
      <path d="M26 227l-2.500-6M29 227l.5-8M32 227l3-5.500M80 234l-2.500-6M83 234l.5-8M86 234l3-5.500M112 218l-2-5M114.500 218l.5-6.500M117 218l2.500-4.500" fill="none" stroke={p.t(GRASS[season])} strokeWidth="1.8" strokeLinecap="round" />
      {(season === "spring" || season === "summer") && <path d="M44 220h.01M66 231h.01M8 233h.01" stroke={p.t(season === "spring" ? "#f4738b" : "#ffcf4d")} strokeWidth="4.600" strokeLinecap="round" />}
      {season === "autumn" && <path d="M44 221c3-3 7-2 8 0-3 2-6 2-8 0ZM64 232c3-3 7-2 8 0-3 2-6 2-8 0Z" fill={p.t("#d3622f")} />}
      {snow && <path d="M-6 240C-4 231 10 229 16 234 24 228 36 232 38 240ZM96 240C100 234 112 233 118 240Z" fill={p.t("#ffffff")} />}
    </g>
  );
}
