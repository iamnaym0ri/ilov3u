// What stands in the country the two of them walk through (round 5), next to the pieces of road.jsx: a bakery, an orchard, a
// willow, a wood, a mill, the beach. Every piece stands on 0 0 and is drawn with the pens of the hour (road.jsx `pens`), so
// the same drawing does for the card, for the whole road and for every season. Lines keep their weight at any size (`sized`).
import { BigTree, Foot, LEAF, at, r } from "./road.jsx";

/** Pens whose lines stay as thin as they are on paper when the drawing itself is made larger or smaller. */
export const sized = (p, s, keep = 0.75) => {
  const k = 1 / s ** keep;
  return { ...p, line: { ...p.line, strokeWidth: r(p.line.strokeWidth * k * 10) / 10 }, thin: { ...p.thin, strokeWidth: r(p.thin.strokeWidth * k * 10) / 10 } };
};
const green = (season) => (season === "spring" ? "summer" : season);
const dots = (list) => list.map(([x, y]) => `M${x} ${y}h.01`).join("");
/** Wood drawn as one stroke: its line, then its colour in it. */
export const Stick = ({ p, d, w = 3.4, colour = "#c98f5c", k = 0.5 }) => (
  <>
    <path d={d} fill="none" {...p.line} strokeWidth={w + p.line.strokeWidth * 0.9} />
    <path d={d} fill="none" stroke={p.t(colour)} strokeWidth={r(w * (0.5 + k * 0.5) * 10) / 10} strokeLinecap="round" strokeLinejoin="round" />
  </>
);

// ---------- the village ----------

/** The bakery: blue roof, striped blind, loaves in the window, a table for two outside. */
export function Bakery({ p, season, ...where }) {
  const snow = season === "winter" && p.t("#f8fbfe");
  const lit = p.on(0);
  return (
    <g {...at(where.x, where.y, where.s)}>
      <path d="M24-78v-13h9v18Z" fill={p.t("#c69a80")} {...p.line} />
      <path d="M22.500-92.500h12v4h-12Z" fill={p.t("#a97a62")} {...p.line} />
      <path d="M-40 1V-46H40V1Z" fill={p.t("#ffeedd")} {...p.line} />
      <path d="M-40-7H40V1H-40Z" fill={p.t("#e2b9a0")} />
      <path d="M-46-44C-43-52-40-66-37-79-36-81-35-82-33-82H33C35-82 36-81 37-79 40-66 43-52 46-44 45-42 44-42 42-42H-42C-44-42-45-42-46-44Z" fill={p.t("#6d86ba")} {...p.line} />
      <path d="M-35-72h11M-18-72h11M10-72h9M-38-60h9M20-60h13M-24-52h13M9-52h15" fill="none" stroke={p.t("#5570a5")} strokeWidth="1.800" strokeLinecap="round" />
      {snow && <path d="M-38-77C-37-82-35-84-33-84H33C35-84 37-82 38-76 33-73 29-79 24-75S14-79 8-75-4-78-10-75-22-79-27-74-35-73-38-77Z" fill={snow} {...p.thin} />}
      <path d="M-9-45V-58C-9-68 9-68 9-58V-45Z" fill={p.t("#ffeedd")} {...p.line} />
      <path d="M-5.500-47V-57C-5.500-63.500 5.500-63.500 5.500-57V-47Z" fill={p.on(2) ? "#ffd977" : p.t("#a5cfe2")} {...p.thin} />
      <path d="M0-61.500V-47M-5.500-54H5.500" fill="none" {...p.thin} />
      <path d="M-34-9V-31H6V-9Z" fill={lit ? "#ffe08f" : p.t("#bfe0ea")} {...p.thin} strokeWidth="1.500" />
      <path d="M-34-15H6" {...p.thin} />
      <path d="M-31-15c0-5 8-5 8 0ZM-21-15c-.5-4 1.500-6 4-6s4.500 2 4 6Z" fill={p.t("#d99a52")} {...p.thin} strokeWidth="1" />
      <path d="M-9-15v-5h11v5ZM-9.500-20c1.500-3.500 10.500-3.500 12 0Z" fill={p.t("#f7c3cc")} {...p.thin} strokeWidth="1" />
      <path d="M-3.500-23v-3" stroke={p.t("#c32344")} strokeWidth="1.800" strokeLinecap="round" />
      <path d="M14 1V-27C14-32 32-32 32-27V1Z" fill={p.t("#4d6399")} {...p.line} />
      <path d="M18-11V-25.500C19-28 27-28 28-25.500V-11Z" fill={lit ? "#ffe08f" : p.t("#bfe0ea")} {...p.thin} />
      <circle cx="17.500" cy="-7" r="1.200" fill="#ffd56b" />
      <path d="M-41-41H41L45-30C42-25 36-25 33.700-30 31-25 25-25 22.400-30 20-25 14-25 11.200-30 8-25 3-25 0-30-3-25-8-25-11.200-30-14-25-20-25-22.400-30-25-25-31-25-33.700-30-36-25-42-25-45-30Z" fill={p.t("#fffaf0")} {...p.line} />
      <path d="M-41-41H-30.800L-33.700-30C-36-25-42-25-45-30ZM-20.500-41H-10.200L-11.200-30C-14-25-20-25-22.400-30ZM0-41H10.200L11.200-30C8-25 3-25 0-30ZM20.500-41H30.800L33.700-30C31-25 25-25 22.400-30Z" fill={p.t("#e8697f")} />
      <path d="M-41-41H41L45-30C42-25 36-25 33.700-30 31-25 25-25 22.400-30 20-25 14-25 11.200-30 8-25 3-25 0-30-3-25-8-25-11.200-30-14-25-20-25-22.400-30-25-25-31-25-33.700-30-36-25-42-25-45-30Z" fill="none" {...p.line} />
      <Stick p={p} d="M41-54H53" w={1.8} colour="#6d5a78" />
      <path d="M50-54v4" {...p.thin} />
      <circle cx="50" cy="-43" r="7.500" fill={p.t("#fffaf0")} {...p.line} />
      <path d="M46.500-45.500h6.500v3c0 4-6.500 4-6.500 0ZM53-45c2.500-.5 2.500 3 0 2.500" fill="none" {...p.thin} />
    </g>
  );
}

/** A round table with two cups and two chairs: always for two. */
export const TableForTwo = ({ p, ...where }) => (
  <g {...at(where.x, where.y, where.s)}>
    <Stick p={p} d="M-19 1V-12M-28 1V-22M-28-12H-19" w={1.6} colour="#6d5a78" />
    <Stick p={p} d="M19 1V-12M28 1V-22M28-12H19" w={1.6} colour="#6d5a78" />
    <Stick p={p} d="M0 0V-16M-7 1.500C-4-2 4-2 7 1.500" w={1.8} colour="#6d5a78" />
    <path d="M-13-19.500H13C14.500-19.500 14.500-16 13-16H-13C-14.500-16-14.500-19.500-13-19.500Z" fill={p.t("#fffaf0")} {...p.thin} strokeWidth="1.500" />
    <path d="M-9-24h6v3c0 2-6 2-6 0ZM3-24h6v3c0 2-6 2-6 0Z" fill={p.t("#e8697f")} {...p.thin} />
  </g>
);

/** The village well: two posts, a little roof, a bucket on a rope. */
export const Well = ({ p, season, ...where }) => (
  <g {...at(where.x, where.y, where.s)}>
    <Foot p={p} w={24} />
    <Stick p={p} d="M-15-10V-46M15-10V-46" w={3} />
    <path d="M0-44V-25" {...p.thin} />
    <path d="M-5-25H5L4-17H-4Z" fill={p.t("#b07d4f")} {...p.thin} />
    <Stick p={p} d="M-15-37H15" w={1.6} />
    <path d="M-26-42C-14-48-6-55-1.500-60.500-.5-61.500.5-61.500 1.500-60.500 6-55 14-48 26-42 25-38.500 22-38.500 20-39.500H-20C-22-38.500-25-38.500-26-42Z" fill={p.t(season === "winter" ? "#f8fbfe" : "#d6304f")} {...p.line} />
    <path d="M-19 1V-13C-19-17 19-17 19-13V1C19 3-19 3-19 1Z" fill={p.t("#cfc6d2")} {...p.line} />
    <path d="M-19-13C-19-9 19-9 19-13" fill="none" {...p.thin} />
    <path d="M-12-6h7M2-5.500h9M-16 .5h6M-4 .5h9M10 0h6" stroke={p.t("#a99db0")} strokeWidth="2" strokeLinecap="round" />
  </g>
);

/** Washing between two posts; the clothes themselves flutter on their own layer (places.jsx). */
export const Line = ({ p, ...where }) => (
  <g {...at(where.x, where.y, where.s)}>
    <Stick p={p} d="M-40 1V-36M40 1V-36M-45-34H-35M35-34H45" w={2.6} />
    <path d="M-40-34Q0-28 40-34" fill="none" {...p.thin} strokeWidth="1" />
  </g>
);

/** Low stone wall, from 0 to `w`, with a rounded end on both sides. */
export function Wall({ p, x, w, y }) {
  const n = Math.round(w / 15);
  const stones = Array.from({ length: n }, (_, i) => `M${r((i + 0.5) * (w / n) - 3)} ${i % 2 ? -4.5 : -9}h${i % 3 ? 5 : 7}`).join("");
  return (
    <g transform={`translate(${r(x)} ${r(y)})`}>
      <path d={`M0 1V-9C0-14 4-14 7-13.500L${w - 7}-13.500C${w - 3}-14 ${w}-13 ${w}-9V1Z`} fill={p.t("#cbc2cd")} {...p.line} />
      <path d={`M4-10.500H${w - 5}`} fill="none" stroke={p.t("#e6dfe7")} strokeWidth="2" strokeLinecap="round" />
      <path d={stones} fill="none" stroke={p.t("#a69bae")} strokeWidth="1.700" strokeLinecap="round" />
    </g>
  );
}

// ---------- the orchard ----------

const FRUIT = [[-34, -58], [-24, -45], [-13, -63], [-4, -47], [7, -71], [14, -55], [27, -42], [32, -60]];
/** An apple tree: blossom in spring, apples in summer and autumn. */
export const AppleTree = ({ p, season, n = 8, ...where }) => (
  <>
    <BigTree p={p} season={season} {...where} />
    {(season === "autumn" || season === "summer") && (
      <g {...at(where.x, where.y, where.s, where.flip)}>
        <path d={dots(FRUIT.slice(0, n))} stroke={p.ink} strokeWidth="8.600" strokeLinecap="round" />
        <path d={dots(FRUIT.slice(0, n))} stroke={p.t(season === "summer" ? "#e8574f" : "#c9253f")} strokeWidth="6" strokeLinecap="round" />
        <path d={dots(FRUIT.slice(0, n).map(([x, y]) => [x - 1, y - 1.2]))} stroke={p.t("#ffc1b0")} strokeWidth="1.800" strokeLinecap="round" />
      </g>
    )}
  </>
);
export const Ladder = ({ p, ...where }) => (
  <g {...at(where.x, where.y, where.s, where.flip)}>
    <Stick p={p} d="M-9 1 2-52M4 1 9-51M-7-8.500H4.500M-5-18H5.500M-3-27.500H6.500M-1-37H7.500" w={2.2} colour="#dba873" />
  </g>
);
export const Basket = ({ p, season, ...where }) => (
  <g {...at(where.x, where.y, where.s)}>
    <path d="M-9-9C-9-21 9-21 9-9" fill="none" {...p.line} strokeWidth="2.800" />
    <path d="M-9-9C-9-21 9-21 9-9" fill="none" stroke={p.t("#c98f5c")} strokeWidth="1.200" />
    {season !== "winter" && (
      <>
        <path d={dots([[-6, -9.5], [0, -11.5], [6, -9.5]])} stroke={p.ink} strokeWidth="9" strokeLinecap="round" />
        <path d={dots([[-6, -9.5], [0, -11.5], [6, -9.5]])} stroke={p.t(season === "spring" ? "#f7a8b8" : "#d6304f")} strokeWidth="6.400" strokeLinecap="round" />
      </>
    )}
    <path d="M-12-9H12L9.500 0C9.200 1.300-9.200 1.300-9.500 0Z" fill={p.t("#d9a566")} {...p.line} />
    <path d="M-10.500-5.500H10.500M-10-2H10M-5-9l1 9.500M0-9V.5M5-9 4 .5" fill="none" stroke={p.t("#b07d4f")} strokeWidth="1.200" />
  </g>
);
/** Two straw hives on a board. */
export const Hives = ({ p, season, ...where }) => (
  <g {...at(where.x, where.y, where.s)}>
    <Foot p={p} w={28} />
    <Stick p={p} d="M-24 1V-7M24 1V-7" w={2.6} />
    <path d="M-31-10H31V-6H-31Z" fill={p.t("#c98f5c")} {...p.thin} />
    {[-15, 14].map((x, i) => (
      <g key={x} {...at(x, -10, i ? 0.9 : 1)}>
        <path d="M-12 0C-14.500-1.500-14.500-5.500-12-7-14-9-13-12.500-10.500-14-12-17-9.500-20-7-20.500-6-26 6-26 7-20.500 9.500-20 12-17 10.500-14 13-12.500 14-9 12-7 14.500-5.500 14.500-1.500 12 0Z" fill={p.t("#f3c667")} {...p.line} />
        <path d="M-11.500-7H11.500M-10-14H10M-6.500-20.500H6.500" fill="none" stroke={p.t("#d39a3c")} strokeWidth="1.600" strokeLinecap="round" />
        <path d="M-3 0C-3-5.500 3-5.500 3 0Z" fill={p.t("#6b4030")} />
        {season === "winter" && <path d="M-8-19C-7-26 7-26 8-19 5-17 3-20 0-18S-5-20-8-19Z" fill={p.t("#f8fbfe")} {...p.thin} />}
      </g>
    ))}
  </g>
);
/** A scarecrow with somebody's old red scarf. */
export const Scarecrow = ({ p, ...where }) => (
  <g {...at(where.x, where.y, where.s, where.flip)}>
    <Foot p={p} w={10} />
    <Stick p={p} d="M0 1V-40M-25-33H25" w={2.6} />
    <path d="M-21-39H21C23-35 23-30 21-28L10-29 13-9C6-6-6-6-13-9L-10-29-21-28C-23-30-23-35-21-39Z" fill={p.t("#6f93bd")} {...p.line} />
    <path d="M-22-38-29-35M-22-33-30-31M-21-29-28-27M22-38 29-35M22-33 30-31M21-29 28-27M-9-8-11-3M-3-7V-2M4-7 5-2M9-8 12-4" fill="none" stroke={p.t("#e0b45a")} strokeWidth="2" strokeLinecap="round" />
    <path d="M2-26h7v7h-7Z" fill={p.t("#f3c667")} {...p.thin} />
    <path d="M-11-47C-12-58 12-58 11-47 10-38-10-38-11-47Z" fill={p.t("#f6deb0")} {...p.line} />
    <path d="M-4.500-48h.01M4.500-48h.01" {...p.line} strokeWidth="2.800" />
    <path d="M-4-43.500q4 2.600 8 0M-1-42.300v1.600M2-42.500v1.600" fill="none" {...p.thin} />
    <path d="M-10-41C-5-37.500 5-37.500 10-41L11-37C5-33-5-33-11-37ZM5-36l3 9 5-1.500-3-8.500Z" fill={p.t("#c32344")} {...p.thin} />
    <path d="M-19-52C-10-49 10-49 19-52 15-55 11-56 9-56L7-66C2-69-5-68-7-65L-9-56C-12-56-16-55-19-52Z" fill={p.t("#a8713f")} {...p.line} />
    <path d="M-9-56.500C-4-54.500 4-54.500 9-56.500" fill="none" stroke={p.t("#d6304f")} strokeWidth="2.200" strokeLinecap="round" />
  </g>
);

// ---------- the brook ----------

/** A willow with its hair in the water. */
export function Willow({ p, season, ...where }) {
  const [a, b, c] = LEAF[season === "spring" ? "summer" : season].map(p.t);
  const none = season === "winter" || season === "bare";
  return (
    <g {...at(where.x, where.y, where.s, where.flip)}>
      <Foot p={p} w={22} />
      <path d="M-8 1C-4-7-5-22-10-36L-22-50C-14-46-8-44-5-40-3-46 0-54 6-62 4-52 4-44 5-39 10-44 16-48 24-50 14-42 7-32 6-22 5-12 6-4 10 1 5 2.500-3 2.500-8 1Z" fill={p.t("#8b664c")} {...p.line} />
      {none ? (
        <>
          <path d="M-10-36C-24-60-38-52-42-30M-14-44C-26-62-34-52-35-34M-5-44C-10-70-22-70-26-52M5-50C10-74 24-72 28-52M8-42C22-64 34-56 37-34M10-40C28-58 42-52 45-28M3-56C2-74-6-76-12-66" fill="none" stroke={p.t("#8b664c")} strokeWidth="1.900" strokeLinecap="round" />
          <path d="M-42-30v9M-35-34v11M-26-52v12M28-52v12M37-34v11M45-28v9M-12-66v10" fill="none" stroke={season === "winter" ? c : p.t("#a0906a")} strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M-46-19C-50-46-40-74-14-82 0-88 20-86 31-76 47-63 52-40 49-17 48-13 45-13 44-17 43-13 39-12 37-17L36-27C35-22 31-21 30-26L28-38C26-33 22-34 21-39 18-34 13-35 12-40 9-36 4-36 2-41-1-36-6-36-8-41-11-36-16-36-17-40-19-35-24-35-25-39L-27-27C-28-22-32-22-33-27L-35-17C-36-12-40-12-41-17-42-13-45-14-46-19Z" fill={a} {...p.line} />
          <path d="M-39-27C-40-46-33-62-20-70M-29-42C-28-54-21-63-11-68M-12-49C-10-58-4-65 3-68M9-49C10-57 15-63 20-66M25-46C27-52 27-58 25-63M38-28C40-42 38-54 32-63" fill="none" stroke={b} strokeWidth="2.400" strokeLinecap="round" />
          <path d="M-31-68C-24-76-14-79-5-79M8-80C15-80 21-78 26-74" fill="none" stroke={c} strokeWidth="2.800" strokeLinecap="round" />
        </>
      )}
    </g>
  );
}

/** Reeds with brown heads, `n` of them. */
export const Reeds = ({ p, season, x, y, s = 1, flip = false }) => (
  <g {...at(x, y, s, flip)}>
    <path d="M-9 2C-10-9-12-17-16-25M-4 2C-4-11-5-22-4-33M2 2C3-9 5-19 10-28M7 2C9-5 12-11 17-15M-12 2C-15-4-18-8-23-10" fill="none" stroke={p.t(season === "winter" ? "#a9a184" : season === "autumn" ? "#a08a4a" : "#5a8f57")} strokeWidth="2.300" strokeLinecap="round" />
    <path d="M-16-25c-3.500-3-3.500-11-.5-12.500 3 1.500 3 9 .5 12.500ZM-4-33c-3-3.500-2.500-11.500 .3-12.800 2.900 1.500 2.900 9.300-.3 12.800ZM10-28c-2-4 .5-11.500 3.500-12 2.300 2.300 0 9.500-3.500 12Z" fill={p.t("#9c5f3b")} {...p.thin} />
  </g>
);

/** A small duck, afloat (its layer rocks it); the second one is lighter. */
export const Duck = ({ p, light = false }) => (
  <>
    <path d="M4 15C2 12 1 9 4 9 7 10 10 9 12 7 12 1 21 0 22 6 22 9 20 10 20 12 19 17 9 18 4 15Z" fill={p.t(light ? "#fff6e6" : "#b98a5e")} {...p.thin} strokeWidth="1.300" />
    {!light && <path d="M12.300 5.500C13 1 21 1 21.700 6 21 9 14 9.500 12.300 5.500Z" fill={p.t("#3f7d62")} />}
    <path d="M22 5.500C25 5 26 7 25 8L21.500 8.300Z" fill={p.t("#f2a33c")} {...p.thin} strokeWidth="1.100" />
    <path d="M18.300 4.800h.01" stroke={p.ink} strokeWidth="1.800" strokeLinecap="round" />
    <path d="M7 12.500c3 1.500 6 1 8-1.500" fill="none" {...p.thin} strokeWidth="1.100" />
  </>
);

// ---------- the wood ----------

/** A tall fir, twice as high as the ones in the gardens. */
export function TallFir({ p, season, ...where }) {
  const snow = season === "winter";
  const [a, b] = [p.t(snow ? "#6b9890" : where.dark ? "#3f7760" : "#4f8a68"), p.t(snow ? "#54807a" : where.dark ? "#30614e" : "#3c7458")];
  return (
    <g {...at(where.x, where.y, where.s, where.flip)}>
      <Foot p={p} w={20} />
      <path d="M-4 1C-3-4-3.500-10-3.500-16H3.500C3.500-10 3-4 4.500 1 1.500 2-1.500 2-4 1Z" fill={p.t("#8a5d44")} {...p.line} />
      <path d="M0-114C3-106 7-100 12-95L7-94C11-86 16-80 21-75L14-74.500C18-66 23-59 29-54L20-53.500C24-44 30-36 36-31L27-31C30-23 34-17 38-13 26-7-26-7-38-13-34-17-30-23-27-31L-36-31C-30-36-24-44-20-53.500L-29-54C-23-59-18-66-14-74.500L-21-75C-16-80-11-86-7-94L-12-95C-7-100-3-106 0-114Z" fill={a} {...p.line} />
      <path d="M-7-88c3 1.800 7 1.800 10 .3M-12-68c5 2.400 10 2.400 15 .3M-18-47c7 3 14 3 21 .3M-24-25c9 3.500 19 3.600 28 .5M14-22c4-.6 8-1.600 11-3M11-46c4-.7 7-1.700 9-2.600" fill="none" stroke={b} strokeWidth="2.300" strokeLinecap="round" />
      {snow && <path d="M0-114C3-106 7-100 12-95 7-95 6-97 3-95S-3-97-5-95-8-95-12-95C-7-100-3-106 0-114ZM-14-84C-9-81-7-84-3-82S5-84 9-81L21-75C16-73 13-77 9-75S-1-78-6-75-14-74-21-75ZM-21-62C-15-58-10-62-5-59S6-62 11-58 19-61 21-62L29-54C23-52 18-56 12-53S-1-57-8-53-22-52-29-54ZM-28-38C-22-34-15-38-9-35S6-38 13-34 24-36 28-38L36-31C30-28 23-33 15-30S-2-34-10-30-28-28-36-31Z" fill={p.t("#f8fbfe")} />}
    </g>
  );
}

/** A birch: white and slender, its leaves in three airy clouds. */
const TWIGS = "M19-72C22-78 24-82 24-88M19-72C25-73 28-76 31-80M-20-56C-25-60-27-64-28-70M-20-56C-26-56-30-58-33-62M-14-86C-18-91-19-95-19-100M14-92C17-97 18-101 17-106";
export function Birch({ p, season, ...where }) {
  const [a, b, c] = LEAF[green(season)].map(p.t);
  const none = season === "winter" || season === "bare";
  return (
    <g {...at(where.x, where.y, where.s, where.flip)}>
      <Foot p={p} w={13} />
      <path d="M-5 1C-3-24-5-52-1-86L1-102 3-86C2-52 4-24 6 1 2 2.200-2 2.200-5 1Z" fill={p.t("#f8f3ec")} {...p.line} />
      <path d="M1-60C7-66 13-70 19-72M0-46C-7-52-13-55-20-56M1-76C-4-82-9-85-14-86M2-82C6-88 10-91 14-92" fill="none" {...p.line} strokeWidth="2.200" />
      <path d="M-3.500-14h5M0-27h4M-2.500-38h4M-.5-52h3M-3-6h3.500M-1-68h2.500" stroke={p.t("#5d4a58")} strokeWidth="1.800" strokeLinecap="round" />
      {none ? (
        <>
          <path d={TWIGS} fill="none" stroke={p.t(season === "winter" ? "#6d5561" : "#8b7468")} strokeWidth={season === "winter" ? 2.200 : 1.900} strokeLinecap="round" />
          {season === "winter" && <path d={`${TWIGS}M1-61C7-67 13-71 19-73M0-47C-7-53-13-56-20-57`} fill="none" stroke={c} strokeWidth="1.500" strokeLinecap="round" transform="translate(-.4 -1.300)" />}
        </>
      ) : (
        <>
          <path d="M-33-50C-40-53-39-62-33-64-32-72-20-74-17-67-9-67-8-57-14-54-16-47-28-45-33-50Z" fill={a} {...p.line} />
          <path d="M10-64C5-68 8-77 14-78 16-85 27-85 29-78 36-77 37-67 31-65 28-58 14-57 10-64Z" fill={a} {...p.line} />
          <path d="M-21-85C-28-90-25-101-17-101-16-113 0-119 7-110 17-112 24-101 18-94 18-85 8-81 2-85-5-79-17-79-21-85Z" fill={a} {...p.line} />
          <path d="M-31-54c4 3 9 3 13 0M13-66c4 3 10 3 14 0M-17-88c5 3 10 3 14 0M4-91c4 1.500 8 1 10-2" fill="none" stroke={b} strokeWidth="2.200" strokeLinecap="round" />
          <path d="M-32-61c1-3 3-5 6-5.500M15-75c1-2.600 3-4 6-4M-15-101c2-5 6-8 10-9" fill="none" stroke={c} strokeWidth="2.200" strokeLinecap="round" />
        </>
      )}
    </g>
  );
}

/** Three red caps in the moss; in winter they're asleep under the snow. */
export const Mushrooms = ({ p, season, ...where }) => (
  <g {...at(where.x, where.y, where.s, where.flip)}>
    {season === "winter" ? (
      <path d="M-17 2C-16-5-7-7-2-3 3-9 14-6 16 2Z" fill={p.t("#fdfeff")} {...p.thin} />
    ) : (
      <>
        <path d="M-3.500 1C-2.500-4-2.500-8-3-12H3C2.500-8 2.500-4 3.500 1Z" fill={p.t("#fff3e2")} {...p.thin} />
        <path d="M-12.500-11C-12-23 12-23 12.500-11 8-9-8-9-12.500-11Z" fill={p.t("#d6304f")} {...p.line} />
        <path d="M-6.500-14.500h.01M0-17h.01M6.500-13.500h.01" stroke={p.t("#fff8ee")} strokeWidth="3" strokeLinecap="round" />
        <path d="M10 1.500C10.500-1 10.500-3 10.200-5H14.200C14-3 14 -1 14.600 1.500Z" fill={p.t("#fff3e2")} {...p.thin} />
        <path d="M5.500-4.500C6-12 18.500-12 19-4.500 16-3.200 8.500-3.200 5.500-4.500Z" fill={p.t("#e8574f")} {...p.thin} strokeWidth="1.500" />
        <path d="M10-7h.01M14.500-7.500h.01" stroke={p.t("#fff8ee")} strokeWidth="2.200" strokeLinecap="round" />
        <path d="M-15 1.500c.4-2 .4-3.500 .2-5h3c0 1.500 0 3 .4 5Z" fill={p.t("#fff3e2")} {...p.thin} />
        <path d="M-18-3C-17.500-9-8.500-9-8-3-10-2-16-2-18-3Z" fill={p.t("#e8574f")} {...p.thin} strokeWidth="1.500" />
      </>
    )}
  </g>
);

export const Fern = ({ p, season, ...where }) => {
  const c = p.t(season === "winter" ? "#8fb0ab" : season === "autumn" ? "#b9812f" : season === "bare" ? "#7c8f56" : "#4f8f5c");
  return (
    <g {...at(where.x, where.y, where.s, where.flip)} fill={c} stroke={p.ink} strokeWidth="1.100" strokeLinejoin="round">
      <path d="M0 1C-4-9-12-17-25-19-22-16-23-15-20-13-22-13-19-11-16-10-17-9-13-7-11-6.500-11-4-6-1 0 1Z" />
      <path d="M0 1C4-10 11-19 24-22 21-18 23-18 19-15.500 21-15 18-13 15-12 16-11 12-9 10-8 9-5 5-1 0 1Z" />
      <path d="M0 1C-5-11-6-22-1-33 1-29 2.500-30 2.500-26 5-26 3.500-22 4-20 6-18 3.500-15 3.500-13 4.500-8 3-3 0 1Z" />
    </g>
  );
};

/** Cut logs, three below and two above, with their rings. */
export const Woodpile = ({ p, season, ...where }) => (
  <g {...at(where.x, where.y, where.s)}>
    <Foot p={p} w={26} />
    {[[-14, -6.5], [0, -6.5], [14, -6.5], [-7, -18], [7, -18]].map(([x, y]) => (
      <g key={`${x}${y}`}>
        <circle cx={x} cy={y} r="7.200" fill={p.t("#e2b684")} {...p.line} />
        <circle cx={x} cy={y} r="3.400" fill="none" stroke={p.t("#b07d4f")} strokeWidth="1.300" />
        <circle cx={x} cy={y} r=".6" fill={p.t("#b07d4f")} />
      </g>
    ))}
    {season === "winter" && <path d="M-14-23C-12-28 12-28 14-23 9-20 5-23 0-21S-9-21-14-23Z" fill={p.t("#f8fbfe")} {...p.thin} />}
  </g>
);

/** The owl of the wood: asleep by day, all eyes at night. */
export const Owl = ({ p, ...where }) => {
  const awake = p.lit > 0.5;
  return (
    <g {...at(where.x, where.y, where.s)}>
      <path d="M-8 0C-12-8-11-17-9-21L-8-25-3-22.500C-1-23 1-23 3-22.500L8-25 9-21C11-17 12-8 8 0 4 2.500-4 2.500-8 0Z" fill={p.t("#a57a58")} {...p.line} />
      <path d="M-5-1C-6-6-5-10 0-11 5-10 6-6 5-1 2 .8-2 .8-5-1Z" fill={p.t("#ead0a8")} />
      <circle cx="-4" cy="-16.500" r="4.200" fill={p.t("#fff3dc")} {...p.thin} strokeWidth="1" />
      <circle cx="4" cy="-16.500" r="4.200" fill={p.t("#fff3dc")} {...p.thin} strokeWidth="1" />
      {awake ? <path d="M-4-16.500h.01M4-16.500h.01" stroke={p.ink} strokeWidth="4" strokeLinecap="round" /> : <path d="M-6.200-16.500q2.200 2 4.400 0M1.800-16.500q2.200 2 4.400 0" fill="none" stroke={p.ink} strokeWidth="1.300" strokeLinecap="round" />}
      <path d="M-1.300-14.500h2.600L0-12Z" fill={p.t("#f2a33c")} {...p.thin} strokeWidth=".9" />
      <path d="M-3 .8v1.600M3 .8v1.600" {...p.thin} />
    </g>
  );
};

// ---------- the hill ----------

/** A sheep that eats; its head is on its own layer when it moves. */
export const Sheep = ({ p, head = true }) => (
  <>
    <path d="M9 24v7M14 25v7M24 25v7M29 24v7" fill="none" {...p.line} strokeWidth="3.200" />
    <path d="M9 25C3 26 1 20 5 17 1 12 6 7 11 9 13 4 21 4 23 8 28 4 35 8 33 13 38 15 37 22 32 23 30 28 24 28 21 25 18 29 11 29 9 25Z" fill={p.t("#fffaf2")} {...p.line} />
    <path d="M11 17c2 2 5 2 7 0M20 12c2 1.800 4 1.800 6 0M22 20c2 1.600 4 1.600 6 0" fill="none" stroke={p.t("#dccfc4")} strokeWidth="1.800" strokeLinecap="round" />
    {head && <SheepHead p={p} />}
  </>
);
export const SheepHead = ({ p }) => (
  <>
    <path d="M33 12C31 9 34 8 36 10 39 8 44 10 45 14 47 19 44 23 41 23 37 23 34 19 34 15Z" fill={p.t("#5d4a58")} {...p.thin} strokeWidth="1.400" />
    <path d="M33 11C33 6 39 5 41 9 38 12 35 13 33 11Z" fill={p.t("#fffaf2")} {...p.thin} strokeWidth="1.200" />
    <path d="M41 14h.01" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" />
  </>
);
/** The mill without its sails: they turn on their own layer, around 0 -62. */
export const Mill = ({ p, season, ...where }) => (
  <g {...at(where.x, where.y, where.s)}>
    <Foot p={p} w={24} />
    <path d="M-17 1-11-58H11L17 1Z" fill={p.t("#fff1da")} {...p.line} />
    <path d="M-15.500-14H15.500L17 1H-17Z" fill={p.t("#e2c49d")} />
    <path d="M-14-57C-14-76 14-76 14-57Z" fill={p.t(season === "winter" ? "#f8fbfe" : "#d6304f")} {...p.line} />
    <path d="M-5 1V-9C-5-15 5-15 5-9V1Z" fill={p.t("#8f1c36")} {...p.line} />
    <path d="M-3.500-28C-3.500-34 3.500-34 3.500-28V-24H-3.500Z" fill={p.on(0) ? "#ffd977" : p.t("#a5cfe2")} {...p.thin} />
    <path d="M-17 1-11-58M17 1 11-58" fill="none" {...p.line} />
  </g>
);
export const Sails = ({ p }) => (
  <>
    {[45, 135, 225, 315].map((a) => (
      <g key={a} transform={`rotate(${a} 32 32)`}>
        <path d="M33 30V4H41V25H33" fill={p.t("#fffaf0")} {...p.thin} />
        <path d="M33 11H41M33 18H41M37 4V25" fill="none" {...p.thin} strokeWidth=".9" />
        <path d="M32 32V2" {...p.line} strokeWidth="2.400" />
      </g>
    ))}
    <circle cx="32" cy="32" r="3.600" fill={p.t("#c98f5c")} {...p.line} />
  </>
);
/** A spyglass on a post, for looking out over the sea. */
export const Spyglass = ({ p, ...where }) => (
  <g {...at(where.x, where.y, where.s)}>
    <Stick p={p} d="M0 1V-27M-7 1.500 0-6 7 1.500" w={2.8} colour="#6d5a78" />
    <path d="M-15-25 14-38 18-30-12-20Z" fill={p.t("#d9a441")} {...p.line} />
    <path d="M12-39.500 19-28 22-30 15.500-41.500Z" fill={p.t("#f0c465")} {...p.line} />
    <path d="M-3-30 0-23.500M5-33.500 8.500-26.500" fill="none" {...p.thin} />
  </g>
);

// ---------- the sea ----------

/** A striped hut on the beach. */
export function Hut({ p, colour = "#e8697f", season, ...where }) {
  const c = p.t(colour);
  return (
    <g {...at(where.x, where.y, where.s)}>
      <Stick p={p} d="M-12 1V-5M12 1V-5" w={2.6} />
      <path d="M-16-4V-39L0-53 16-39V-4Z" fill={p.t("#fffaf0")} {...p.line} />
      <path d="M-16-4V-39L-11.500-43V-4ZM-6.500-4V-47.500L-2-51.300V-4ZM2.500-4V-51L7-47V-4ZM11.500-4V-43L16-39V-4Z" fill={c} />
      <path d="M-16-4V-39L0-53 16-39V-4Z" fill="none" {...p.line} />
      <path d="M-20-38C-13-43-6-49-1.500-55-.5-56 .5-56 1.500-55 6-49 13-43 20-38 19-34.500 16-35 14-36.500L0-48.500-14-36.500C-16-35-19-34.500-20-38Z" fill={p.t(season === "winter" ? "#f8fbfe" : "#fffaf0")} {...p.line} />
      <path d="M-7-4V-26C-7-30 7-30 7-26V-4Z" fill={p.t("#fffaf0")} {...p.line} />
      <path d="M0-23.500c-1-1.500-3.300-.6-2.800 1.200.4 1.200 1.700 2 2.800 2.800 1.100-.8 2.400-1.600 2.800-2.800.5-1.800-1.800-2.700-2.800-1.200Z" fill={c} />
      <path d="M4-14h.01" {...p.line} strokeWidth="2.600" />
    </g>
  );
}
/** A small flag line from hut to hut. */
export const Bunting = ({ p, x, y, w }) => {
  const flags = Array.from({ length: Math.floor(w / 9) }, (_, i) => (i + 0.5) * 9);
  const sag = (v) => 6 * (1 - ((2 * v) / w - 1) ** 2);
  return (
    <g transform={`translate(${r(x)} ${r(y)})`}>
      {flags.map((v, i) => <path key={v} d={`M${r(v - 3)} ${r(sag(v - 3))}L${r(v + 3)} ${r(sag(v + 3))} ${r(v)} ${r(sag(v) + 6.5)}Z`} fill={p.t(["#d6304f", "#f3c667", "#8f78c9"][i % 3])} {...p.thin} strokeWidth=".9" />)}
      <path d={`M0 0Q${w / 2} 12 ${w} 0`} fill="none" {...p.thin} />
    </g>
  );
};
/** A parasol, two towels and a sandcastle; when it's too cold for that, driftwood and shells. */
export function BeachThings({ p, season, ...where }) {
  const warm = season === "summer" || season === "spring";
  return (
    <g {...at(where.x, where.y, where.s)}>
      {warm ? (
        <>
          <Stick p={p} d="M0 1 7-46" w={2} colour="#f4e6d0" />
          <path d="M-27-29C-25-49-8-59 10-56 27-52 38-39 36-22 31-27 25-27 21-23 16-29 9-30 5-25 0-31-7-32-12-28-17-32-23-32-27-29Z" fill={p.t("#fffaf0")} {...p.line} />
          <path d="M-12-28C-9-43-1-53 8.500-56.300 9-46 8-34 5-25 0-31-7-32-12-28ZM21-23C23-36 18-49 10-56 26-53 38-39 36-22 31-27 25-27 21-23Z" fill={p.t("#e8697f")} />
          <path d="M-27-29C-25-49-8-59 10-56 27-52 38-39 36-22 31-27 25-27 21-23 16-29 9-30 5-25 0-31-7-32-12-28-17-32-23-32-27-29Z" fill="none" {...p.line} />
          <path d="M-29 2.500-24-2.500H-3L-6 2.500ZM8 2.500 11-2.500H33L36 2.500Z" fill={p.t("#8fb6dd")} {...p.thin} />
          <path d="M-23 2.500l4-5M-15 2.500l4-5M16 2.500l2-5M25 2.500l1-5" stroke={p.t("#fffaf0")} strokeWidth="2.400" />
          <path d="M52 2V-9h4v3h4v-3h4v3h4v-3h4V2Z" fill={p.t("#e9c682")} {...p.line} />
          <path d="M57-9v-8h10v8Z" fill={p.t("#e9c682")} {...p.line} />
          <path d="M62-17v-9l7 2.500-7 2.500" fill={p.t("#d6304f")} {...p.thin} />
          <path d="M59 2c0-5 6-5 6 0Z" fill={p.t("#b98a4f")} />
        </>
      ) : (
        <>
          <path d="M-32 1C-20-5-6-3 6-7 9-13 13-15 17-15 14-11 14-8 13-6 22-6 30-3 37-6 33 0 18 3 0 2.500-14 4-26 4-32 1Z" fill={p.t("#c9b39b")} {...p.line} />
          <path d="M-20-.5C-10-3 0-2 8-4M16-2C22-1.500 26-1.500 30-2.500" fill="none" stroke={p.t("#a08a75")} strokeWidth="1.500" strokeLinecap="round" />
          <path d="M55 2C49-2 51-10 58-10S67-2 61 2Z" fill={p.t("#f3c3b8")} {...p.thin} strokeWidth="1.400" />
          <path d="M58 1V-9M56 1C54-3 54-6 55-8.500M60 1C62-3 62-6 61-8.500" fill="none" {...p.thin} strokeWidth=".9" />
        </>
      )}
    </g>
  );
}
/** A small boat pulled up on the sand, the two oars in it. */
export const BoatAshore = ({ p, season, ...where }) => (
  <g {...at(where.x, where.y, where.s, where.flip)}>
    <Stick p={p} d="M-26-20 24-12M-20-24 28-9" w={1.8} colour="#dba873" />
    <path d="M-40-19C-28-13 18-12 41-20 38-8 30 1 22 2H-18C-29 1-37-8-40-19Z" fill={p.t("#5f8fb8")} {...p.line} />
    <path d="M-39-17C-26-10 18-9 40-18L38.500-13C18-4-24-5-37-12Z" fill={p.t("#fffaf0")} {...p.thin} />
    <path d="M-25-2C-10 .5 8 .5 24-2.500" fill="none" stroke={p.t("#4a7499")} strokeWidth="1.700" strokeLinecap="round" />
    {season === "winter" && <path d="M-39-18C-26-24 20-24 40-19 20-13-24-12-39-18Z" fill={p.t("#f8fbfe")} {...p.thin} />}
  </g>
);
/** Leaning slats held by two wires: they keep the dunes where they are. `n` slats, 7 apart. */
export const DuneFence = ({ p, x, y, n, line = () => 0 }) => {
  const top = (i) => r(line(x + i * 7) - 17 - ((i * 7919) % 5) * 0.7);
  return (
    <g transform={`translate(${r(x)} ${r(y)})`}>
      {Array.from({ length: n }, (_, i) => {
        const lean = (((i * 31) % 7) - 3) * 0.7;
        return <Stick key={i} p={p} d={`M${i * 7} ${r(line(x + i * 7) + 1)}L${r(i * 7 + lean)} ${top(i)}`} w={1.7} colour="#d8c3a4" />;
      })}
      <path d={`M0 ${r(line(x) - 5)}Q${(n * 7) / 2} ${r((line(x) + line(x + n * 7)) / 2 - 3)} ${(n - 1) * 7} ${r(line(x + n * 7) - 5)}M0 ${r(line(x) - 12)}Q${(n * 7) / 2} ${r((line(x) + line(x + n * 7)) / 2 - 10)} ${(n - 1) * 7} ${r(line(x + n * 7) - 12)}`} fill="none" {...p.thin} strokeWidth=".9" />
    </g>
  );
};
export const Lighthouse = ({ p, ...where }) => (
  <g {...at(where.x, where.y, where.s)}>
    <path d="M-12 1-8-52H8L12 1Z" fill={p.t("#fffaf0")} {...p.line} />
    <path d="M-11-13H11L10-26H-10ZM-9-39H9L8-52H-8Z" fill={p.t("#d6304f")} />
    <path d="M-12 1-8-52H8L12 1Z" fill="none" {...p.line} />
    <path d="M-4 1V-6C-4-10 4-10 4-6V1Z" fill={p.t("#8f1c36")} {...p.thin} />
    <path d="M-11-52H11V-55.500H-11Z" fill={p.t("#6d5a78")} {...p.thin} />
    <path d="M-6-55.500V-65H6V-55.500Z" fill={p.lit > 0.3 ? "#ffe9a8" : p.t("#cfe5ee")} {...p.thin} />
    <path d="M-8-65C-5-72 5-72 8-65Z" fill={p.t("#d6304f")} {...p.line} />
  </g>
);

// ---------- the fields ----------

/** Straw rolled up: a round end and its long side. */
export const Bale = ({ p, season, ...where }) => (
  <g {...at(where.x, where.y, where.s, where.flip)}>
    <Foot p={p} w={16} />
    <path d="M-4-27H19C28-27 32-20 32-13S28 1 19 1H-4Z" fill={p.t("#e3b85c")} {...p.line} />
    <path d="M9-22h11M12-15h14M10-8h13" stroke={p.t("#c4933a")} strokeWidth="1.600" strokeLinecap="round" />
    <circle cx="-4" cy="-13" r="14" fill={p.t("#f1cc74")} {...p.line} />
    <path d="M-4-13c2.500-2 5 0 4.500 2.600C0-6.500-5-5-8-7.500-12-11-10.500-18-5.500-19.800.5-22 7-18 7-12" fill="none" stroke={p.t("#c4933a")} strokeWidth="1.700" strokeLinecap="round" />
    {season === "winter" && <path d="M-15-21C-10-30 24-31 29-22 24-19 19-22 13-20S1-23-5-20-12-19-15-21Z" fill={p.t("#f8fbfe")} {...p.thin} />}
  </g>
);
/** A telegraph pole. Its wires hang from `ARMS`: [x, y] of the two cups. */
export const ARMS = [[-9, -98], [9, -98]];
export const Pole = ({ p, stay = 0, ...where }) => (
  <g {...at(where.x, where.y, where.s)}>
    {stay !== 0 && <path d={`M0-88 ${stay} 2`} {...p.thin} />}
    {stay !== 0 && <path d={`M${stay - 3} 2.500h6`} {...p.line} strokeWidth="2.600" />}
    <path d="M-2.600 1-1.800-104H1.800L2.600 1Z" fill={p.t("#9a7257")} {...p.line} />
    <path d="M-13-94.500H13V-91H-13Z" fill={p.t("#9a7257")} {...p.thin} strokeWidth="1.400" />
    <path d="M-9-95v-2M9-95v-2" {...p.line} strokeWidth="4.600" />
    <path d="M-9-95v-2M9-95v-2" stroke={p.t("#cfe5ee")} strokeWidth="2.200" strokeLinecap="round" />
    <path d="M-7-91.500 0-84 7-91.500" fill="none" {...p.thin} />
  </g>
);
/** Two small birds close to each other; they sit with their feet on 0 0. */
export const TwoBirds = ({ p }) => (
  <>
    {[[-6.5, "#8f78c9", 1], [6.5, "#e8697f", -1]].map(([x, colour, side]) => (
      <g key={colour} transform={`translate(${x} 0) scale(${side} 1)`}>
        <path d="M-9-1.500C-7-2-6-3-5.500-5-6-11 5-13 6-6.500 6-1 2 0-1 0-4 0-7-.3-9-1.500Z" fill={p.t(colour)} {...p.thin} strokeWidth="1.300" />
        <path d="M5.500-7.500 9-6.300 5.600-5Z" fill={p.t("#f2a33c")} {...p.thin} strokeWidth=".9" />
        <path d="M2.500-7.500h.01" stroke={p.ink} strokeWidth="1.800" strokeLinecap="round" />
        <path d="M-4.500-4.500C-2-2.500 1-3 2-5" fill="none" {...p.thin} strokeWidth="1" />
      </g>
    ))}
  </>
);
export const Barn = ({ p, season, ...where }) => (
  <g {...at(where.x, where.y, where.s)}>
    <Foot p={p} w={36} />
    <path d="M-34 1V-28L-22-46 0-56 22-46 34-28V1Z" fill={p.t("#cf3f52")} {...p.line} />
    <path d="M-39-26-25-48C-17-53-8-57 0-60 8-57 17-53 25-48L39-26 34-24 21-44 0-54-21-44-34-24Z" fill={p.t(season === "winter" ? "#f8fbfe" : "#8f5a4a")} {...p.line} />
    <path d="M-13 1V-24H13V1Z" fill={p.t("#fff3e2")} {...p.line} />
    <path d="M-13 1 13-24M-13-24 13 1M0-24V1" fill="none" stroke={p.t("#cf3f52")} strokeWidth="2.200" />
    <path d="M-5-33h10v-9C5-45-5-45-5-42Z" fill={p.on(0) ? "#ffd977" : p.t("#7d2c3c")} {...p.thin} />
  </g>
);
export const Church = ({ p, season, ...where }) => (
  <g {...at(where.x, where.y, where.s)}>
    <Foot p={p} w={34} x={9} />
    <path d="M-10 1V-27L16-39 40-27V1Z" fill={p.t("#fff6e8")} {...p.line} />
    <path d="M-12-25 14-42C16-43 18-43 20-42L44-25 39-23H-8Z" fill={p.t(season === "winter" ? "#f8fbfe" : "#6d86ba")} {...p.line} />
    <path d="M-22 1V-52H-4V1Z" fill={p.t("#fff6e8")} {...p.line} />
    <path d="M-26-50-13-82 0-50Z" fill={p.t(season === "winter" ? "#f8fbfe" : "#6d86ba")} {...p.line} />
    <circle cx="-13" cy="-41" r="5" fill={p.t("#fffaf0")} {...p.thin} />
    <path d="M-13-44v3l2 1.500" fill="none" {...p.thin} />
    <path d="M8 1V-13C8-19 17-19 17-13V1ZM25-5V-14C25-18 32-18 32-14V-5ZM-16 1V-9C-16-13-10-13-10-9V1Z" fill={p.on(0) ? "#ffd977" : p.t("#a5cfe2")} {...p.thin} />
  </g>
);

/** Flowers of the season in a drift from 0 to `w`, `up` high at most. */
export function Drift({ p, season, x, y, w, seed = 1, line = null, many = 1 }) {
  if (season === "winter") return null;
  const kinds = { spring: ["#ffffff", "#f7c948", "#f4738b"], summer: ["#e8455f", "#ffffff", "#8f78c9"], autumn: ["#b79ae0", "#e98a3c", "#fff3dc"], bare: ["#fffaf0", "#cfc79a", "#fffaf0"] }[season];
  const all = Array.from({ length: Math.round((w / 9) * many) }, (_, i) => {
    const at = ((i * 0.618 + seed * 0.37) % 1) * w;
    const up = 6 + ((i * 53 + seed * 17) % 9);
    const foot = line ? line(x + at) : 0;
    return [r(at), r(foot - ((i * 29 + seed * 7) % 5)), up, kinds[(i * 7 + seed) % 3], i % 3];
  }).sort((a, b) => a[1] - b[1]);
  return (
    <g transform={`translate(${r(x)} ${r(y)})`}>
      <path d={all.map(([a, b, up]) => `M${a} ${b}q-1.500 ${-up / 2} 0 ${-up}`).join("")} fill="none" stroke={p.t(season === "autumn" || season === "bare" ? "#8d8a4c" : "#4d8a54")} strokeWidth="1.500" strokeLinecap="round" />
      {kinds.map((colour, k) => {
        const mine = all.filter(([, , , c, i]) => c === colour && (kinds.indexOf(colour) === k) && i >= 0);
        return mine.length > 0 && kinds.indexOf(colour) === k && (
          <g key={colour + k}>
            <path d={dots(mine.map(([a, b, up]) => [a, r(b - up)]))} stroke={p.ink} strokeWidth="5.600" strokeLinecap="round" opacity=".8" />
            <path d={dots(mine.map(([a, b, up]) => [a, r(b - up)]))} stroke={p.t(colour)} strokeWidth="3.900" strokeLinecap="round" />
            <path d={dots(mine.map(([a, b, up]) => [a, r(b - up)]))} stroke={p.t(colour === "#f7c948" ? "#c9802a" : "#ffcf4d")} strokeWidth="1.400" strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
}
