// The window of its room: the sky as it is right now over two hills, a house over there with somebody at home, curtains that breathe.
import { memo } from "react";

/** "day", "dusk" or "night" by this phone's clock. */
export const skyNow = (hour = new Date().getHours()) => (hour >= 7 && hour < 17 ? "day" : (hour >= 17 && hour < 20) || hour === 6 ? "dusk" : "night");

const INK = "#46152a";
const SKIES = {
  day: { top: "#8ecbf2", low: "#cdeafb", far: "#a5d6ac", near: "#79bb86", house: "#fff6ea", roof: "#e0647c", pane: "#8a6a86" },
  dusk: { top: "#f08a86", low: "#ffc98f", far: "#b0719f", near: "#7f4f86", house: "#e6b3b0", roof: "#a33f63", pane: "#ffe39a" },
  night: { top: "#27305f", low: "#46508c", far: "#333f70", near: "#232c55", house: "#54598f", roof: "#3a2f5e", pane: "#ffd879" },
};
const star = (x, y, k) => `M${x} ${y - 3 * k}l${0.9 * k} ${2.1 * k} ${2.1 * k} ${0.9 * k}-${2.1 * k} ${0.9 * k}-${0.9 * k} ${2.1 * k}-${0.9 * k}-${2.1 * k}-${2.1 * k}-${0.9 * k} ${2.1 * k}-${0.9 * k}Z`;

const Window = memo(function Window({ sky = "day", className = "pt-win" }) {
  const c = SKIES[sky] ?? SKIES.day;
  return (
    <svg className={className} viewBox="0 0 78 88" width="78" height="88" aria-hidden="true" focusable="false">
      <rect x="10" y="8" width="58" height="62" rx="8" fill={c.top} />
      <path d="M10 40C24 34 50 45 68 37V62a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8Z" fill={c.low} />
      {sky === "day" && (
        <>
          <circle cx="54" cy="21" r="6.800" fill="#ffd66e" />
          <path d="M50 17.500c1-1.800 3-2.800 5-2.600" fill="none" stroke="#fff3c4" strokeWidth="1.500" strokeLinecap="round" />
          <path className="ph-cloud" d="M18 34.500c.4-4 5-5.600 7.400-3 1.600-4.600 9-4.800 10.200-.2 3.600-1 6 1 5.800 3.600Z" fill="#fff" />
        </>
      )}
      {sky === "dusk" && (
        <>
          <circle cx="28" cy="44" r="9" fill="#ffe3a0" />
          <path d="M16 24h15M42 18h14M36 30h20" stroke="#ffe9d6" strokeWidth="2.200" strokeLinecap="round" opacity=".7" />
        </>
      )}
      {sky === "night" && (
        <>
          <path d="M53 14a8.600 8.600 0 1 0 6.400 13A7.400 7.400 0 0 1 53 14Z" fill="#ffe9a8" />
          <path className="ph-star" d={star(24, 20, 1)} fill="#fff6da" />
          <path className="ph-star ph-star--two" d={star(33, 33, 0.8)} fill="#fff6da" />
          <path d={`${star(17, 32, 0.6)}${star(44, 30, 0.5)}`} fill="#fff6da" opacity=".8" />
        </>
      )}
      <path d="M10 53C20 44 34 45 44 52S61 54 68 48V62a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8Z" fill={c.far} />
      {/* (the other one's house: at dusk somebody puts the light on) */}
      <path d="M47.500 49.500h9.500V58H47.500Z" fill={c.house} />
      <path d="M45.600 50.300 52.200 44.600l6.700 5.700Z" fill={c.roof} />
      <path d="M50.800 52h3.100v3.200h-3.100Z" fill={c.pane} />
      <path d="M10 61C24 53 38 60 50 59s13-3 18-4v7a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8Z" fill={c.near} />
      <path d="M39 8v62M10 39h58" stroke="var(--pt-wood)" strokeWidth="3.800" />
      <path d="M40.400 10v27M12 40.400h25" stroke="#46152a" strokeWidth=".9" opacity=".2" />
      <rect x="10" y="8" width="58" height="62" rx="8" fill="none" stroke={INK} strokeWidth="7.400" />
      <rect x="10" y="8" width="58" height="62" rx="8" fill="none" stroke="var(--pt-wood)" strokeWidth="4" />
      <path d="M12 9.200h52" stroke="#fff" strokeWidth="1" strokeLinecap="round" opacity=".35" />
      {/* the sill, and what stands on it */}
      <path d="M6 72.500h66a2.800 2.800 0 0 1 0 6.200H6a2.800 2.800 0 0 1 0-6.200Z" fill="var(--pt-wood)" stroke={INK} strokeWidth="1.800" />
      <path d="M7 74h63" stroke="#fff" strokeWidth="1" strokeLinecap="round" opacity=".35" />
      <path d="M49.500 63.500c-2.700-1-4.600-3-4.900-5.700 2.800-.2 4.800 1.400 5.600 4M51.500 63c-.6-3.400.6-6.400 3.300-8.200 1.700 3 1 6-1.600 8.200" fill="var(--pt-leaf)" stroke={INK} strokeWidth="1.400" strokeLinejoin="round" />
      <path d="M46.500 64h10l-1.200 7.600a1.600 1.600 0 0 1-1.600 1.300h-4.400a1.600 1.600 0 0 1-1.600-1.300Z" fill="#e58a72" stroke={INK} strokeWidth="1.600" strokeLinejoin="round" />
      <path d="M46.800 65.200h9.400l-.3 1.900h-8.800Z" fill="#f5b39c" />
      <g className="ph-curtain">
        <path d="M5 5C4.500 25 6 40 1.500 61 9 60 16.500 48 18.800 34S23 12 24 5Z" fill="var(--pt-cloth)" stroke={INK} strokeWidth="1.700" strokeLinejoin="round" />
        <path d="M10 7c.3 17 .4 30-3.600 47M16 7c-.4 13-1.200 23-4.800 37" fill="none" stroke="var(--pt-cloth-deep)" strokeWidth="1.400" strokeLinecap="round" />
      </g>
      <g className="ph-curtain ph-curtain--right">
        <path d="M73 5c.5 20-1 35 3.500 56C69 60 61.500 48 59.200 34S55 12 54 5Z" fill="var(--pt-cloth)" stroke={INK} strokeWidth="1.700" strokeLinejoin="round" />
        <path d="M68 7c-.3 17-.4 30 3.600 47M62 7c.4 13 1.200 23 4.800 37" fill="none" stroke="var(--pt-cloth-deep)" strokeWidth="1.400" strokeLinecap="round" />
      </g>
      <path d="M1.500 3.800h75" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M1.500 3.800h75" stroke="var(--pt-wood-deep)" strokeWidth="2.800" strokeLinecap="round" />
      <circle cx="1.800" cy="3.800" r="2.600" fill="#f7ca75" stroke={INK} strokeWidth="1.400" />
      <circle cx="76.200" cy="3.800" r="2.600" fill="#f7ca75" stroke={INK} strokeWidth="1.400" />
    </svg>
  );
});
export default Window;
