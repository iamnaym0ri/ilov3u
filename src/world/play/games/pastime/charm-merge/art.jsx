// Charm ladder's charms: a bead becomes a heart, a star, a bell, a ribbon, a moon, a blossom, a gem and
// at last a crown (and a few fancier crowns after it). Heart, star, moon and blossom are charm grid's
// own, so a charm is the same charm in every game. Every rung has its own shape and its own colour.
import { Charm } from "../../brain/charm-grid/Charms.jsx";

const shine = { fill: "none", stroke: "#fff", strokeWidth: 2.4, strokeOpacity: 0.85 };

const crown = (
  <>
    <path d="M8.500 29.500C13 22.500 27 22.500 31.500 29.500Z" fill="#d9304f" stroke="#7f1231" strokeWidth="2" />
    <path d="M6.500 30.500 3.700 14.200C3.400 12.300 5.200 11.500 6.600 12.700L12.800 18 18.300 8.300C19.100 6.900 20.900 6.900 21.700 8.300L27.200 18 33.400 12.700C34.800 11.500 36.600 12.300 36.300 14.200L33.500 30.500Z" fill="#fcc63d" stroke="#8a5207" />
    <path d="M6.500 29.500C15 26.800 25 26.800 33.500 29.500L33 34.500C25 32.300 15 32.300 7 34.500Z" fill="#ffdf83" stroke="#8a5207" strokeWidth="2.300" />
    <path d="M20 26C17.500 24.200 16.200 22.900 16.200 21.200 16.200 19.200 18.900 18.600 20 20.500 21.100 18.600 23.800 19.200 23.800 21.200 23.800 22.900 22.500 24.200 20 26Z" fill="#e8476a" stroke="#8a1533" strokeWidth="1.700" />
    <path d="M8.300 16.500l1.200 7.500" {...shine} />
  </>
);

const DRAWN = {
  1: (
    <>
      <path d="M1 22C5 24 9 24 13 22M27 22C31 24 35 24 39 22" fill="none" stroke="#d9304f" strokeWidth="2.600" />
      <path d="M20 6.200C28.300 6.200 34 12.200 34 20S28.300 33.800 20 33.800 6 27.800 6 20 11.700 6.200 20 6.200Z" fill="#d3c0f6" stroke="#5f4299" />
      <path d="M8.200 24C15 28.500 25.500 28.300 31.900 23.500 30.300 28.800 25.800 32.300 20 32.300 14.300 32.300 9.800 28.900 8.200 24Z" fill="#b196e6" />
      <path d="M11.500 17.500C12.300 14.300 14.500 12.200 17.300 11.600" {...shine} />
    </>
  ),
  4: (
    <>
      <path d="M16.500 33C16.500 36.800 23.500 36.800 23.500 33Z" fill="#8f3f14" stroke="#7a3109" />
      <path d="M20 4.500C22 4.500 23.300 5.900 23.200 7.700 28.600 9 31 13.500 31 19 31 24.500 32.500 26.300 34.600 28.300 36.500 30.200 35.800 32.800 33 32.800H7C4.200 32.800 3.500 30.200 5.400 28.300 7.500 26.300 9 24.500 9 19 9 13.500 11.400 9 16.800 7.700 16.700 5.900 18 4.500 20 4.500Z" fill="#fb9a45" stroke="#7a3109" />
      <path d="M8.300 25.500C15.500 28 24.500 28 31.700 25.500" fill="none" stroke="#7a3109" strokeWidth="2" />
      <path d="M13 18.500C13 15 14.200 12.800 16.300 11.600" {...shine} />
    </>
  ),
  5: (
    <>
      <path d="M17.500 21 9.500 34 15.500 32.500 18.500 36.500 21.500 23ZM22.500 21 30.500 34 24.500 32.500 21.500 36.500 18.500 23Z" fill="#e2638f" stroke="#8a2350" strokeWidth="2.300" />
      <path d="M18 17C13.500 9.500 5 6.200 3.300 10.500 2 14 2 19.500 3.500 23 5.500 27 13.500 24.500 18 20.500ZM22 17C26.500 9.500 35 6.200 36.700 10.500 38 14 38 19.500 36.500 23 34.500 27 26.500 24.500 22 20.500Z" fill="#f58db1" stroke="#8a2350" />
      <path d="M16.500 13.800C18.500 12.800 21.500 12.800 23.500 13.800 24.800 17 24.800 20.500 23.500 23.500 21.500 24.500 18.500 24.500 16.500 23.500 15.200 20.500 15.200 17 16.500 13.800Z" fill="#e2638f" stroke="#8a2350" strokeWidth="2.300" />
      <path d="M7 16C7 13.800 7.500 12.600 8.700 12" {...shine} />
    </>
  ),
  8: (
    <>
      <path d="M11.500 5.500H28.500L37 15.500 21.500 34.500C20.700 35.500 19.300 35.500 18.500 34.500L3 15.500Z" fill="#6bd2bf" stroke="#0f5a55" />
      <path d="M11.500 5.500 3 15.500H13.500ZM28.500 5.500 37 15.500H26.500Z" fill="#a6ebdc" />
      <path d="M13.500 15.500H26.500L20 35Z" fill="#46b8a5" />
      <path d="M3 15.500H37M11.500 5.500 13.500 15.500 20 34.500 26.500 15.500 28.500 5.500M13.500 15.500 20 5.500 26.500 15.500" fill="none" stroke="#0f5a55" strokeWidth="1.900" />
      <path d="M11.500 5.500H28.500L37 15.500 21.500 34.500C20.700 35.500 19.300 35.500 18.500 34.500L3 15.500Z" fill="none" stroke="#0f5a55" />
    </>
  ),
  9: crown,
};
const SAME = { 2: 1, 3: 2, 6: 3, 7: 4 }; // our tier → charm grid's charm
const TOPPED = { 10: 2, 11: 3, 12: 1, 13: 4 }; // the fancier crowns carry one on top

/** Each rung's own colour; the tile under it is a breath of it (Game.css). */
export const TONES = [null, "#a88be0", "#ef5b78", "#f7bd2f", "#f58a35", "#ee7aa4", "#6d94e8", "#a274dc", "#3fb8a4", "#f7b719", "#f2a51c", "#7c8fe0", "#e8476a", "#a274dc"];

export function CharmArt({ tier, size = 48 }) {
  if (SAME[tier]) return <span className="rung-art" style={{ width: size, height: size }}><Charm value={SAME[tier]} /></span>;
  return (
    <span className="rung-art" style={{ width: size, height: size }}>
      <svg viewBox="0 0 40 40" aria-hidden="true" strokeWidth="2.600" strokeLinejoin="round" strokeLinecap="round">
        {TOPPED[tier] ? <g transform="translate(2.500 6) scale(.87)">{crown}</g> : DRAWN[tier]}
      </svg>
      {TOPPED[tier] && <Charm value={TOPPED[tier]} className="rung-art__top" />}
    </span>
  );
}

export function CharmMergeIcon() {
  const tile = (x, y, w, fill, line) => <rect x={x} y={y} width={w} height={w} rx={w * 0.27} fill={fill} stroke={line} strokeWidth="2.200" />;
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      {tile(5, 33, 25, "#fbdbe1", "#a3344f")}
      {tile(34, 33, 25, "#fbdbe1", "#a3344f")}
      <g strokeWidth="3">
        <g transform="translate(8.500 36.500) scale(.45)">{HEART}</g>
        <g transform="translate(37.500 36.500) scale(.45)">{HEART}</g>
      </g>
      {tile(17, 4, 31, "#fdedc0", "#8a5207")}
      <g transform="translate(20 6.500) scale(.62)" strokeWidth="3">{crown}</g>
    </svg>
  );
}
const HEART = <path d="M20 34.500C9 27.200 4.700 21.300 4.700 15 4.700 9.800 8.200 6.400 12.600 6.400 15.900 6.400 18.600 8.200 20 11.200 21.400 8.200 24.100 6.400 27.400 6.400 31.800 6.400 35.300 9.800 35.300 15 35.300 21.300 31 27.200 20 34.500Z" fill="#ee4f6e" stroke="#8a1533" />;
