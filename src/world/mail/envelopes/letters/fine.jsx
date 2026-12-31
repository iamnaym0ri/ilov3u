import { BODY, turnedUp } from "../kit.jsx";

// How a letter's envelope is made: a sheet folded round its lining. The back is what one sees inside (the lining goes on in there), the
// pocket two side flaps under a bottom one, the flap a cut of its own (its `rim`: from the fold's left end round to its right end) and the
// lining is glued inside that flap, a finger's breadth from its edge. One light, from above left; shadows in the paper's own hue.

export const R = (n) => Math.round(n * 100) / 100;
export const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i));
/** The same "random" number every time. */
export const rnd = (i, k = 1) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const pen = (stroke, strokeWidth = 1, opacity) => ({ fill: "none", stroke, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round", opacity });
export const HEART = "M0 8.4C-7.6 3.4-9.6-1.4-7.7-4.6-5.7-7.7-1.6-6.9 0-3.7 1.6-6.9 5.7-7.7 7.7-4.6 9.6-1.4 7.6 3.4 0 8.4Z";
export const STAR = "M0-5C.7-1.5 1.5-.7 5 0 1.5.7.7 1.5 0 5-.7 1.5-1.5.7-5 0-1.5-.7-.7-1.5 0-5Z";
const LINE = 1.5;
const line = { fill: "none", stroke: "var(--pl)", strokeWidth: LINE, strokeLinejoin: "round", strokeLinecap: "round" };
const UP = turnedUp();

/** Two of the pocket's mouths: the classic one, cut in a soft V, and a shallow one for a flap that isn't deep. */
export const mouth = (deep = 88, half = 14) => `M6 44C6 39 9 38 12.6 40.4L${100 - half} ${deep - half * 0.36}C${R(100 - half * 0.42)} ${deep} ${R(100 + half * 0.42)} ${deep} ${100 + half} ${R(deep - half * 0.36)}L187.4 40.4C191 38 194 39 194 44V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z`;
export const SEAM = "M7 145C36 122 62 103 87 91.5C95 88 105 88 113 91.5C138 103 164 122 193 145";
/** Both side seams of a pocket that is one whole panel. */
export const SIDES = "M12.5 40V139C12.5 142 11 144.5 9 146M187.5 40V139C187.5 142 189 144.5 191 146";

/** What one sees inside: the lining, dark towards the bottom of the pocket. */
export function Inside({ id, ground = "var(--pi)", children }) {
  return (
    <>
      <path d={BODY} transform="translate(0 2)" fill="var(--le-sh)" opacity=".32" />
      <clipPath id={`${id}-b`}>
        <path d={BODY} />
      </clipPath>
      <linearGradient id={`${id}-d`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--le-sh)" stopOpacity=".34" />
        <stop offset=".14" stopColor="var(--le-sh)" stopOpacity=".12" />
        <stop offset=".6" stopColor="var(--le-sh)" stopOpacity=".5" />
      </linearGradient>
      <g clipPath={`url(#${id}-b)`}>
        <rect x="6" y="32" width="188" height="114" fill={ground} />
        {children}
        <rect x="6" y="32" width="188" height="114" fill={`url(#${id}-d)`} />
      </g>
      <path d={BODY} {...line} />
    </>
  );
}

/** The flap standing open: its lining, and the paper's own margin round it. */
export function Liner({ id, rim, hem = rim, ground = "var(--pi)", margin = 4.6, paper = "var(--p2)", up = UP, children }) {
  return (
    <>
      <clipPath id={`${id}-l`}>
        <path d={`${rim}Z`} transform={up} />
      </clipPath>
      <linearGradient id={`${id}-f`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="var(--le-sh)" stopOpacity=".36" />
        <stop offset=".12" stopColor="var(--le-sh)" stopOpacity=".1" />
        <stop offset=".5" stopColor="var(--le-sh)" stopOpacity="0" />
      </linearGradient>
      <g clipPath={`url(#${id}-l)`}>
        <rect x="-4" y="-44" width="208" height="84" fill={ground} />
        {children}
        <rect x="-4" y="-44" width="208" height="80.4" fill={`url(#${id}-f)`} />
        {margin > 0 && (
          <g transform={up} fill="none" strokeLinejoin="round">
            <path d={hem} stroke="var(--le-sh)" strokeWidth={margin * 2 + 2.2} opacity=".24" />
            <path d={hem} stroke={paper} strokeWidth={margin * 2} />
          </g>
        )}
      </g>
      <path d={rim} transform={up} {...line} />
    </>
  );
}

/** A flap's rim from the points between its two rounded corners, and its `hem`: the same run on past the fold, for what goes along the edge. */
export const cut = (from, core, to, steep = 0.7) => ({
  rim: `M14 32C9.5 32 6 35.2 6 39.6C6 42 ${from[0] - 2} ${from[1] - 1.6} ${from.join(" ")}${core}${to.join(" ")}C${to[0] + 2} ${to[1] - 1.6} 194 42 194 39.6C194 35.2 190.5 32 186 32`,
  hem: `M${from[0] - 24} ${R(from[1] - 24 * steep)}L${from.join(" ")}${core}${to.join(" ")}L${to[0] + 24} ${R(to[1] - 24 * steep)}`,
});

/** The closed flap, with its shadow on the pocket. `band`: a line pressed into it all the way round, so far from its edge. */
export function Leaf({ id, rim, hem = rim, fill = null, band = 0, bandInk = "var(--pa)", shadow = 1, children, over }) {
  const d = `${rim}Z`;
  return (
    <>
      <clipPath id={`${id}-e`}>
        <path d={BODY} />
      </clipPath>
      <clipPath id={`${id}-c`}>
        <path d={d} />
      </clipPath>
      <linearGradient id={`${id}-g`} x1=".2" y1="0" x2=".55" y2="1">
        <stop offset="0" stopColor="var(--p2)" />
        <stop offset=".5" stopColor="var(--p2)" />
        <stop offset="1" stopColor="var(--p)" />
      </linearGradient>
      <g clipPath={`url(#${id}-e)`} fill="var(--le-sh)">
        <path d={d} transform="translate(.5 1.5)" opacity={0.2 * shadow} />
        <path d={d} transform="translate(1.1 3.2)" opacity={0.11 * shadow} />
        <path d={d} transform="translate(1.8 5.6)" opacity={0.06 * shadow} />
      </g>
      <g clipPath={`url(#${id}-c)`}>
        <path d={d} fill={fill ?? `url(#${id}-g)`} />
        {children}
        {band > 0 && (
          <g fill="none" strokeLinejoin="round">
            <path d={hem} transform="translate(0 .7)" stroke="var(--le-hi)" strokeWidth={band * 2 + 1} />
            <path d={hem} stroke={bandInk} strokeWidth={band * 2 + 0.9} />
            <path d={hem} stroke="var(--p2)" strokeWidth={band * 2 - 0.9} />
          </g>
        )}
        <path d={rim} fill="none" stroke="var(--le-hi)" strokeWidth="4" />
        <path d="M6 33.4H194" stroke="var(--le-hi)" strokeWidth="1.6" />
      </g>
      {over}
      <path d={d} {...line} />
    </>
  );
}

/** The pocket: `d` its outline with the mouth, `seam` where the bottom flap lies over the sides. `under`: printed under the seam's shadow. */
export function Pouch({ id, d, seam = SEAM, ground = "var(--p)", under, children }) {
  return (
    <>
      <clipPath id={`${id}-p`}>
        <path d={d} />
      </clipPath>
      <linearGradient id={`${id}-q`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="var(--le-hi)" stopOpacity=".5" />
        <stop offset=".45" stopColor="var(--le-hi)" stopOpacity="0" />
        <stop offset=".6" stopColor="var(--le-sh)" stopOpacity="0" />
        <stop offset="1" stopColor="var(--le-sh)" stopOpacity=".1" />
      </linearGradient>
      <g clipPath={`url(#${id}-p)`}>
        <path d={d} fill={ground} />
        {under}
        <path d={d} fill={`url(#${id}-q)`} />
        {seam && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={seam} transform="translate(0 -1.6)" stroke="var(--le-sh)" strokeWidth="4" opacity=".07" />
            <path d={seam} transform="translate(0 -.7)" stroke="var(--le-sh)" strokeWidth="2" opacity=".12" />
            <path d={seam} transform="translate(0 1)" stroke="var(--le-hi)" strokeWidth="1.2" />
            <path d={seam} stroke="var(--pl)" strokeWidth="1" opacity=".85" />
          </g>
        )}
        {children}
        <path d={d} fill="none" stroke="var(--le-hi)" strokeWidth="3.6" opacity=".8" />
      </g>
      <path d={d} {...line} />
    </>
  );
}

/** An envelope whose lining goes on inside: `Print` draws it in both. */
export const lined = (shape, Print, { ground, margin, paper } = {}) => ({
  Back: ({ id }) => (
    <Inside id={id} ground={ground}>
      <Print id={`${id}i`} />
    </Inside>
  ),
  Lining: ({ id }) => (
    <Liner id={id} {...shape} ground={ground} margin={margin} paper={paper}>
      <Print id={`${id}i`} />
    </Liner>
  ),
});

/** A pattern over everything the lining can cover. */
export const Tiles = ({ id, w, h, turn, x = 0, y = 0, children }) => (
  <>
    <pattern id={id} x={x} y={y} width={w} height={h} patternUnits="userSpaceOnUse" patternTransform={turn}>
      {children}
    </pattern>
    <rect x="-8" y="-48" width="216" height="200" fill={`url(#${id})`} />
  </>
);
