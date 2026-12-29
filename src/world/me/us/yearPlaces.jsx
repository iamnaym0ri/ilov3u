// The grandest places on their road (round 6): one for every year, and one for the thousandth day. Each its own: a carousel,
// a castle with two towers, a big wheel, a ship, a house for looking at stars, a home in a tree. After six they come round
// again in other colours. Drawn on a sheet from -75 -156 to 75 10.
import { BigTree, Bush, LEAF, r } from "./road.jsx";
import { Flag, Glow, Live, Num, Pic, Roses, Shade, heartAt, lamp } from "./stopParts.jsx";

export const YEAR_BOX = [-75, -156, 150, 166];

/** A round shield with the number on it, in the middle of things. */
const Shield = ({ p, x = 0, y, s = 16, n, colour = "#fffaf2", ink = "#c32344" }) => (
  <>
    <circle cx={x} cy={y} r={s} fill={p.t(colour)} {...p.line} strokeWidth="2" />
    <circle cx={x} cy={y} r={s - 3} fill="none" stroke={p.t("#f0b84c")} strokeWidth="1.600" />
    <Num text={n} x={x} y={y + s * 0.56} h={s * 1.12} most={s * 1.45} fill={p.t(ink)} />
  </>
);

// ---------- 1: the carousel ----------
const Pony = ({ p, x, y, coat, saddle }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M1-46V16" stroke={p.ink} strokeWidth="4.200" strokeLinecap="round" />
    <path d="M1-46V16" stroke={p.t("#f0b84c")} strokeWidth="2" strokeLinecap="round" />
    <path d="M11-4C17-6 19 1 15.500 8 14.500 4 13 2 10 1Z" fill={p.t("#8a5d44")} {...p.thin} />
    <path d="M-10 4C-13 2-12.500-4-9.500-6.500-11-10-13-10.500-15-8.500-17-6.500-20.500-7-20.500-10-20.500-13-16-17.500-12-18L-10.500-21-8.500-17.500C-5-15.500-3-11-1-9H5C10.500-9 13-5.500 12.500-.5 12.300 2 11.500 4 10 5.500L13 13.500H8.500L5 7H-3.500L-8 12-11.500 9.500Z" fill={p.t(coat)} {...p.line} />
    <path d="M-8.500-17.500C-3-17-1-12-1.500-9" fill="none" stroke={p.t("#8a5d44")} strokeWidth="3" strokeLinecap="round" />
    <path d="M-2.500-9H5.500L6.500 0C3 2-.500 2-3.500 0Z" fill={p.t(saddle)} {...p.thin} />
    <path d="M-15-12.500h.01" stroke={p.ink} strokeWidth="2.200" strokeLinecap="round" />
  </g>
);
function Carousel({ p, n, alt }) {
  const [red, deep] = alt ? ["#8f78c9", "#6c569f"] : ["#d6304f", "#a81e3b"];
  const edge = [-64, -42.700, -21.300, 0, 21.300, 42.700, 64];
  const slice = (a, b) => `M0-134C${r(a * 0.25)}-114 ${r(a * 0.69)}-96 ${a}-84L${b}-84C${r(b * 0.69)}-96 ${r(b * 0.25)}-114 0-134Z`;
  const roof = "M0-134C-16-114-44.200-96-64-84H64C44.200-96 16-114 0-134Z";
  const herd = [0, 1].map((k) => [["#fffaf2", red], ["#e8c39a", "#7aa7d9"], ["#f7dfe2", "#f0b84c"]].map(([coat, saddle], i) => <Pony key={`${k}${i}`} p={p} x={-52 + k * 105 + i * 35 + 17} y={i % 2 ? -33 : -27} coat={coat} saddle={saddle} />));
  return (
    <>
      <Pic>
        <Glow p={p} y={-50} s={70} much={0.2} />
        <Shade p={p} w={66} h={7} />
        <path d="M-60-9C-60-19 60-19 60-9V-1C60 9-60 9-60-1Z" fill={p.t(deep)} {...p.line} />
        <path d="M-60-9C-60-19 60-19 60-9S-60 1-60-9Z" fill={p.t("#e9cda0")} {...p.line} />
        <path d="M-52 3.200h.01M-37 5.200h.01M-20 6.200h.01M0 6.600h.01M20 6.200h.01M37 5.200h.01M52 3.200h.01" stroke={p.on(0) ? "#ffe08f" : p.t("#f0b84c")} strokeWidth="4" strokeLinecap="round" />
        <path d="M-15-12V-84H15V-12C6-9-6-9-15-12Z" fill={p.on(0) ? "#ffe9b0" : p.t("#fff1da")} {...p.line} />
        <path d="M-15-26 15-40M-15-44 15-58M-15-62 15-76" stroke={p.t("#f2b8c2")} strokeWidth="5" />
        <path d="M-15-12V-84M15-12V-84" {...p.line} />
      </Pic>
      <Live box={[-56, -88, 112, 80]} clip move="turn" wide={210 / 112} lead>
        <g transform="translate(-4 0)">{herd}</g>
      </Live>
      <Pic>
        <path d="M-58-84V-9M58-84V-9" stroke={p.ink} strokeWidth="6.400" strokeLinecap="round" />
        <path d="M-58-84V-9M58-84V-9" stroke={p.t("#f0b84c")} strokeWidth="3.200" strokeLinecap="round" />
        <path d={roof} fill={p.t("#fff8ee")} />
        {[0, 2, 4].map((k) => <path key={k} d={slice(edge[k], edge[k + 1])} fill={p.t(red)} />)}
        <path d={roof} fill="none" {...p.line} strokeWidth="2" />
        <path d={`M-66-86H66V-77${"q-8.250 10-16.500 0".repeat(8)}Z`} fill={p.t("#fff1cf")} {...p.line} />
        <path d="M-66-86H66V-81.500H-66Z" fill={p.t(deep)} {...p.thin} />
        <path d="M-57.700-76.500h.01M-41.200-76.500h.01M-24.700-76.500h.01M-8.200-76.500h.01M8.300-76.500h.01M24.800-76.500h.01M41.300-76.500h.01M57.800-76.500h.01" stroke={p.on(0) ? "#ffc83d" : p.t("#f0b84c")} strokeWidth="3.600" strokeLinecap="round" />
        <path d="M0-134V-154" {...p.line} strokeWidth="2.600" />
        <path d="M0-136h.01" stroke={p.ink} strokeWidth="9" strokeLinecap="round" />
        <path d="M0-136h.01" stroke={p.t("#f0b84c")} strokeWidth="5.600" strokeLinecap="round" />
        <Shield p={p} y={-98} n={n} s={17} ink={red} />
      </Pic>
      <Flag p={p} x={0} y={-154} colour={red} />
    </>
  );
}

// ---------- 2: the castle with two towers ----------
function Castle({ p, n, alt }) {
  const [one, two] = alt ? [["#5f8fb8", "#41698c"], ["#e59c1f", "#b06f12"]] : [["#d6304f", "#a81e3b"], ["#8f78c9", "#6c569f"]];
  const tower = (x, top, tip, [roof, deep], i) => (
    <g key={x}>
      <path d={`M${x - 17} 2V${top}H${x + 17}V2Z`} fill={p.t("#fff3df")} {...p.line} />
      <path d={`M${x + 8} 2V${top}H${x + 17}V2Z`} fill={p.t("#ecd6b8")} />
      <path d={`M${x - 17} 2V${top}H${x + 17}V2Z`} fill="none" {...p.line} />
      <path d={`M${x - 24} ${top + 2}C${x - 14} ${top - 14} ${x - 5} ${tip + 16} ${x} ${tip} ${x + 5} ${tip + 16} ${x + 14} ${top - 14} ${x + 24} ${top + 2} ${x + 12} ${top + 7} ${x - 12} ${top + 7} ${x - 24} ${top + 2}Z`} fill={p.t(roof)} {...p.line} strokeWidth="1.900" />
      <path d={`M${x + 1} ${tip + 9}C${x + 5} ${tip + 22} ${x + 13} ${top - 12} ${x + 21} ${top}C${x + 15} ${top + 3} ${x + 9} ${top + 4} ${x + 6} ${top + 4.500} ${x + 6} ${top - 12} ${x + 4} ${tip + 24} ${x + 1} ${tip + 9}Z`} fill={p.t(deep)} opacity=".75" />
      <path d={`M${x} ${tip}v-9`} {...p.line} strokeWidth="2.200" />
      {[top + 26, top + 54].filter((y) => y < -14).map((y, k) => (
        <path key={y} d={`M${x - 5} ${y}V${y - 9}C${x - 5} ${y - 16} ${x + 5} ${y - 16} ${x + 5} ${y - 9}V${y}Z`} fill={lamp(p, i + k)} {...p.thin} />
      ))}
      <path d={`M${x - 8} ${top + 27.500}h16`} stroke={p.t("#5a9f66")} strokeWidth="4" strokeLinecap="round" />
      <path d={`M${x - 6} ${top + 26.500}h.01M${x} ${top + 27}h.01M${x + 6} ${top + 26.500}h.01`} stroke={p.t("#f4738b")} strokeWidth="3.400" strokeLinecap="round" />
    </g>
  );
  return (
    <>
      <Pic>
        <Glow p={p} y={-58} s={68} much={0.18} />
        <Shade p={p} w={66} h={7} />
        <path d="M-28 2V-54H-19V-61H-9V-54H9V-61H19V-54H28V2Z" fill={p.t("#f8e6cb")} {...p.line} />
        <path d="M-24-12h7M12-22h8M-22-42h6M15-40h6" stroke={p.t("#dfc29b")} strokeWidth="2.200" strokeLinecap="round" />
        {tower(-44, -80, -122, one, 0)}
        {tower(44, -94, -138, two, 1)}
        <path d="M-15 2V-17C-15-34 15-34 15-17V2Z" fill={p.t("#6b3f3a")} {...p.line} />
        <path d="M-15 2V-17C-15-30-5-31-1-30V2ZM15 2V-17C15-30 5-31 1-30V2Z" fill={p.t("#b07d4f")} {...p.thin} />
        <path d="M-4-10h.01M4-10h.01" stroke={p.t("#ffd56b")} strokeWidth="3" strokeLinecap="round" />
        {/* The thread between the two, with its small flags. */}
        <path d="M-27-84C-12-70 12-74 27-96" fill="none" stroke={p.t("#c32344")} strokeWidth="1.700" strokeLinecap="round" />
        <path d="M-20-79.500l6.500 3-4.500 5.500ZM-8-75l7 .5-3.500 6.500ZM5-76l6.500-2.500-1.500 7.500ZM16-83l5-5.500.500 7.500Z" fill={p.t("#f7ca75")} {...p.thin} strokeWidth="1" />
        <path d={heartAt(0, -48, 2.7)} fill={p.t("#fffaf2")} {...p.line} strokeWidth="2" />
        <Num text={n} x={0} y={-40.500} h={16} most={24} fill={p.t("#c32344")} />
        <Bush p={p} season="summer" x={-62} y={6} s={0.62} />
        <Bush p={p} season="summer" x={62} y={6} s={0.56} />
      </Pic>
      <Flag p={p} x={-44} y={-131} colour={one[0]} />
      <Flag p={p} x={44} y={-147} colour={two[0]} late={-1.4} />
    </>
  );
}

// ---------- 3: the big wheel ----------
const AROUND = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4 + 0.39), Math.sin((i * Math.PI) / 4 + 0.39)]);
function Wheel({ p, n, alt }) {
  const cabins = alt ? ["#7aa7d9", "#f0b84c", "#fffaf2", "#7fb37a"] : ["#d6304f", "#fffaf2", "#8f78c9", "#f0b84c"];
  const y = -86;
  return (
    <>
      <Pic>
        <Glow p={p} y={y} s={74} much={0.2} />
        <Shade p={p} w={56} h={6} />
        <path d={`M9 ${y}L38 2M-9 ${y}L-38 2`} stroke={p.ink} strokeWidth="6" strokeLinecap="round" opacity=".55" />
      </Pic>
      <Live box={[-68, y - 68, 136, 136]} at={[0, y]} move="wheel" lead>
        <g fill="none">
          <circle cx="0" cy={y} r="54" stroke={p.ink} strokeWidth="6.600" />
          <circle cx="0" cy={y} r="54" stroke={p.t("#fff1da")} strokeWidth="3.400" />
          <circle cx="0" cy={y} r="39" stroke={p.ink} strokeWidth="4.200" />
          <circle cx="0" cy={y} r="39" stroke={p.t("#f4a5b4")} strokeWidth="1.800" />
          <path d={AROUND.map(([a, b]) => `M0 ${y}L${r(a * 54)} ${r(y + b * 54)}`).join("")} stroke={p.ink} strokeWidth="4" />
          <path d={AROUND.map(([a, b]) => `M0 ${y}L${r(a * 54)} ${r(y + b * 54)}`).join("")} stroke={p.t("#fff1da")} strokeWidth="1.600" />
        </g>
        {AROUND.map(([a, b], i) => (
          <g key={i}>
            <circle cx={r(a * 56)} cy={r(y + b * 56)} r="10.500" fill={p.t(cabins[i % 4])} {...p.line} strokeWidth="2" />
            <circle cx={r(a * 56)} cy={r(y + b * 56)} r="5" fill={lamp(p, i)} {...p.thin} />
          </g>
        ))}
        {p.lit > 0.25 && <path d={AROUND.map(([a, b]) => [18, 28, 46].map((s) => `M${r(a * s)} ${r(y + b * s)}h.01`).join("")).join("")} stroke="#ffe08f" strokeWidth="3" strokeLinecap="round" />}
      </Live>
      <Pic>
        <path d={`M0 ${y}L-27 4M0 ${y}L27 4M-17-30H17`} stroke={p.ink} strokeWidth="8.400" strokeLinecap="round" />
        <path d={`M0 ${y}L-27 4M0 ${y}L27 4M-17-30H17`} stroke={p.t(alt ? "#5f8fb8" : "#c32344")} strokeWidth="5" strokeLinecap="round" />
        <Shield p={p} y={y} n={n} s={19} ink={alt ? "#41698c" : "#c32344"} />
        <path d="M-40 6V-5C-40-9 40-9 40-5V6C20 9-20 9-40 6Z" fill={p.t("#f8e6cb")} {...p.line} />
        <path d="M-32 1h12M-12 2h24M20 1h12" stroke={p.t("#dfc29b")} strokeWidth="2.200" strokeLinecap="round" />
        <path d="M-8 7V-18C-8-26 8-26 8-18V7Z" fill={p.on(0) ? "#ffdb7d" : p.t("#8f1c36")} {...p.line} />
        <path d="M-15-19H15L11-28H-11Z" fill={p.t("#fff8ee")} {...p.line} />
        <path d="M-5-19-4-28H4L5-19Z" fill={p.t("#d6304f")} />
        <Bush p={p} season="summer" x={-52} y={6} s={0.66} />
        <Bush p={p} season="summer" x={52} y={6} s={0.6} />
      </Pic>
    </>
  );
}

// ---------- 4: the ship ----------
function Ship({ p, n, alt }) {
  const [hull, band] = alt ? ["#5f8fb8", "#fff1da"] : ["#a8553c", "#f0b84c"];
  return (
    <>
      <Pic>
        <path d="M-70-3C-72-16-40-22 0-22S72-16 70-3C68 9 34 10 0 10S-68 9-70-3Z" fill={p.t("#6fb4d6")} {...p.line} />
        <path d="M-62-3C-60-12-34-16 0-16S60-12 62-3" fill="none" stroke={p.t("#a5d6ea")} strokeWidth="2.400" strokeLinecap="round" />
      </Pic>
      <Live box={[-64, -154, 128, 156]} at={[0, -6]} move="rock" lead>
        <Glow p={p} y={-60} s={56} much={0.16} />
        <path d="M-3-26V-136M-36-26V-104M30-26V-112" stroke={p.ink} strokeWidth="5.600" strokeLinecap="round" />
        <path d="M-3-26V-136M-36-26V-104M30-26V-112" stroke={p.t("#c98f5c")} strokeWidth="2.600" strokeLinecap="round" />
        <path d="M46-36-3-134-50-34" fill="none" stroke={p.ink} strokeWidth="1.100" opacity=".55" />
        <path d="M-54-96C-46-93-28-93-20-96-16-82-16-68-20-55-29-50-46-50-55-55-50-68-50-82-54-96Z" fill={p.t("#fff3df")} {...p.line} />
        <path d="M14-102C22-99 38-99 46-102 51-86 51-70 47-56 38-51 22-51 13-56 18-70 18-86 14-102Z" fill={p.t("#fff3df")} {...p.line} />
        <path d="M-27-126C-15-122 9-122 21-126 28-104 28-78 22-54 9-47-15-47-28-54-21-78-21-104-27-126Z" fill={p.t("#fffaf2")} {...p.line} strokeWidth="2" />
        <path d="M-25-120C-13-116 8-116 20-120L21.500-113C9-109-13-109-24-113Z" fill={p.t(alt ? "#5f8fb8" : "#d6304f")} />
        <path d="M-27-58C-14-52 9-52 21-58L22-54C9-47-15-47-28-54Z" fill={p.t("#ecd6b8")} />
        <Num text={n} x={0} y={-65} h={36} most={34} fill={p.t(alt ? "#41698c" : "#c32344")} />
        <path d="M-58-33C-48-30-40-29-30-29H36C44-29 50-32 58-38 57-24 50-8 40 0H-40C-50-6-57-20-58-33Z" fill={p.t(hull)} {...p.line} strokeWidth="2" />
        <path d="M-57-29C-48-25-40-24-30-24H36C44-24 51-27 57.500-32L56.500-26C50-21 44-19 36-19H-31C-41-19-49-20-55.500-24Z" fill={p.t(band)} />
        {[-32, -14, 4, 22, 38].map((x, i) => <path key={x} d={`M${x} ${i === 4 ? -12 : -11}h.01`} stroke={p.ink} strokeWidth="8.400" strokeLinecap="round" />)}
        {[-32, -14, 4, 22, 38].map((x, i) => <path key={x} d={`M${x} ${i === 4 ? -12 : -11}h.01`} stroke={lamp(p, i, "#cfe9f3")} strokeWidth="5.400" strokeLinecap="round" />)}
        <path d="M56-36 63-46" {...p.line} strokeWidth="3" />
      </Live>
      <Flag p={p} x={-3} y={-150} colour={alt ? "#f0b84c" : "#d6304f"} w={20} />
      <Pic>
        <path d="M-70-3q8.750-7 17.500 0t17.500 0 17.500 0 17.500 0 17.500 0 17.500 0 17.500 0 17.500 0C68 9 34 10 0 10S-68 9-70-3Z" fill={p.t("#7fc4e2")} {...p.line} />
        <path d="M-50 4h14M-20 5.500h16M14 5h14M40 3h12" stroke={p.t("#eaf7fc")} strokeWidth="2" strokeLinecap="round" />
      </Pic>
    </>
  );
}

// ---------- 5: where they look at the stars ----------
function Stars({ p, n, alt }) {
  const [dome, deep, light] = alt ? ["#d6304f", "#a81e3b", "#f58a9c"] : ["#7d68bd", "#5a4a8a", "#b9a6ea"];
  return (
    <>
      <Pic>
        <Glow p={p} y={-64} s={66} much={0.16} />
        <Shade p={p} w={64} h={7} />
      </Pic>
      <Live box={[-6, -152, 78, 82]} at={[4, -84]} move="nod" lead>
        <path d="M2-90 40-128 53-115 14-78Z" fill={p.t("#f0b84c")} {...p.line} strokeWidth="2" />
        <path d="M36-132 44-140C48-142 65-125 63-121L55-113Z" fill={p.t("#fff1cf")} {...p.line} strokeWidth="2" />
        <path d="M20-108 33-95" stroke={p.t("#c9862a")} strokeWidth="3.600" />
        <path d="M44-140C48-142 65-125 63-121 60-119 43-136 44-140Z" fill={lamp(p, 1, "#bfe3f2")} {...p.thin} />
      </Live>
      <Pic>
        <path d="M-52 3V-48H52V3Z" fill={p.t("#fff3df")} {...p.line} strokeWidth="2" />
        <path d="M34 3V-48H52V3Z" fill={p.t("#ecd6b8")} />
        <path d="M-52 3V-48H52V3Z" fill="none" {...p.line} strokeWidth="2" />
        <path d="M-48-54C-48-106-22-116 0-116S48-106 48-54Z" fill={p.t(dome)} {...p.line} strokeWidth="2" />
        <path d="M20-113C40-106 48-90 48-54H31C33-82 30-102 20-113Z" fill={p.t(deep)} opacity=".7" />
        <path d="M-40-64C-39-84-32-98-20-105" fill="none" stroke={p.t(light)} strokeWidth="3.600" strokeLinecap="round" />
        <path d="M-9-115.500C-15-96-16-74-15-54H15C16-74 15-96 9-115.500Z" fill={p.on(0) ? "#ffe9a8" : p.t("#3b3160")} {...p.thin} />
        <path d="M-58-55C-58-61 58-61 58-55V-48C58-45-58-45-58-48Z" fill={p.t("#f0b84c")} {...p.line} strokeWidth="2" />
        {[-28, 28].map((x, i) => <path key={x} d="M0-7 2.200-2.200 7.200-1.800 3.400 1.600 4.600 6.500 0 3.800-4.600 6.500-3.400 1.600-7.200-1.800-2.200-2.200Z" transform={`translate(${x} ${i ? -76 : -80}) scale(${i ? 0.72 : 0.9})`} fill={p.t("#ffe08a")} />)}
        <path d="M-13 3V-17C-13-31 13-31 13-17V3Z" fill={p.t("#8f1c36")} {...p.line} />
        <path d="M0 3V-27" {...p.thin} />
        {[-34, 32].map((x, i) => <g key={x}><circle cx={x} cy="-22" r="9" fill={lamp(p, i)} {...p.line} /><path d={`M${x - 9}-22h18M${x}-31v18`} {...p.thin} /></g>)}
        <circle cx="0" cy="-68" r="17" fill={p.t("#fffaf2")} {...p.line} strokeWidth="2" />
        <Num text={n} x={0} y={-59} h={18} most={24} fill={p.t(alt ? "#a81e3b" : "#5a4a8a")} />
        <path d="M-60 8C-58 1-22 1-14 3H14C24 1 58 1 60 8 30 11-30 11-60 8Z" fill={p.t("#d9c7b2")} {...p.line} />
        <Bush p={p} season="summer" x={-60} y={7} s={0.6} />
        <Bush p={p} season="summer" x={60} y={7} s={0.66} />
      </Pic>
    </>
  );
}

// ---------- 6: a home in a tree ----------
function TreeHome({ p, n, season, alt }) {
  const [a, b, c] = LEAF[season === "bare" ? "autumn" : season].map(p.t);
  const bark = p.t("#a3714a");
  const roof = alt ? "#8f78c9" : "#d6304f";
  return (
    <>
      <Pic>
        <Glow p={p} y={-78} s={64} much={0.18} />
        <Shade p={p} w={54} h={6} />
        <path d="M-19 4C-9-6-10-32-14-56L-34-84M17 4C9-8 10-34 14-54L36-82" fill="none" stroke={p.ink} strokeWidth="9" strokeLinecap="round" />
        <path d="M-24 5C-11-4-12-34-16-60L16-58C11-34 11-6 24 5 10 9-10 9-24 5Z" fill={bark} {...p.line} strokeWidth="2" />
        <path d="M-34-84-14-56M36-82 14-54" stroke={bark} strokeWidth="6" strokeLinecap="round" />
        <path d="M-60-66C-76-70-76-92-62-96-68-116-46-128-32-120-24-142 14-146 24-126 44-136 66-122 60-102 76-96 74-72 58-68 46-56-44-54-60-66Z" fill={a} {...p.line} strokeWidth="2" />
        <path d="M-56-76C-46-68-34-70-28-76M28-70C38-64 52-68 56-78M-48-104C-40-98-32-100-28-106M30-110C38-106 48-108 52-114" fill="none" stroke={b} strokeWidth="4" strokeLinecap="round" />
        <path d="M-56-106C-52-114-44-117-37-114M-16-132C-8-138 6-138 13-132M38-124C46-126 53-120 54-113" fill="none" stroke={c} strokeWidth="3.600" strokeLinecap="round" />
        <path d="M-36-52H36V-45H-36Z" fill={p.t("#c98f5c")} {...p.line} />
        <path d="M-26-52V-86H26V-52Z" fill={p.t("#fff1da")} {...p.line} strokeWidth="2" />
        <path d="M-36-82C-22-92-10-104 0-116 10-104 22-92 36-82 34-78 30-77 26-80L0-104-26-80C-30-77-34-78-36-82Z" fill={p.t(roof)} {...p.line} strokeWidth="2" />
        <path d="M-18-58V-72H-6V-58Z" fill={lamp(p, 0)} {...p.thin} />
        <path d="M-12-72V-58M-18-65H-6" {...p.thin} />
        <circle cx="10" cy="-69" r="13" fill={p.t("#fffaf2")} {...p.line} strokeWidth="1.800" />
        <Num text={n} x={10} y={-61.500} h={15} most={19} fill={p.t(alt ? "#6c569f" : "#c32344")} />
        <path d="M-4-45V4M8-45V4M-4-36H8M-4-26H8M-4-16H8M-4-6H8" stroke={p.ink} strokeWidth="4.200" strokeLinecap="round" />
        <path d="M-4-45V4M8-45V4M-4-36H8M-4-26H8M-4-16H8M-4-6H8" stroke={p.t("#f0d3a6")} strokeWidth="1.900" strokeLinecap="round" />
        {p.lit > 0.25 && <path d="M-50-62C-30-52 30-52 52-62" fill="none" stroke="#ffe08f" strokeWidth="3.600" strokeLinecap="round" strokeDasharray=".1 11" />}
      </Pic>
      <Live box={[32, -62, 34, 60]} at={[48, -60]} move="swing" lead>
        <path d="M42-62 40-14M56-62 58-14" fill="none" stroke={p.t("#c32344")} strokeWidth="1.900" strokeLinecap="round" />
        <path d="M36-15H62V-10H36Z" fill={p.t("#f0c79a")} {...p.line} />
      </Live>
    </>
  );
}

// ---------- the thousandth day ----------
export function Thousand({ p, text = "1,000" }) {
  const gold = p.t("#f0b84c");
  return (
    <>
      <Pic>
        <Glow p={p} y={-70} s={74} much={0.26} />
        <Shade p={p} w={68} h={7} />
        <path d="M-60 4V-88H60V4H26V-34C26-66-26-66-26-34V4Z" fill={p.t("#fff6e4")} {...p.line} strokeWidth="2.200" />
        <path d="M46 4V-88H60V4ZM-26 4V-34C-26-42-23-48-18-52-21-46-21-40-21-34V4Z" fill={p.t("#ecd6b8")} />
        <path d="M-60 4V-88H60V4H26V-34C26-66-26-66-26-34V4Z" fill="none" {...p.line} strokeWidth="2.200" />
        <path d="M-66 6V-4H-21V6ZM21 6V-4H66V6Z" fill={p.t("#f3e0c2")} {...p.line} />
        {[-50, -36, 36, 50].map((x) => <path key={x} d={`M${x - 4}-4V-56H${x + 4}V-4Z`} fill={p.t("#fffdf9")} {...p.thin} />)}
        {[-50, -36, 36, 50].map((x) => <path key={x} d={`M${x - 6}-56H${x + 6}V-61H${x - 6}Z`} fill={gold} {...p.thin} />)}
        <path d="M-68-86V-98H68V-86Z" fill={gold} {...p.line} strokeWidth="2" />
        <path d="M-58-98V-122H58V-98Z" fill={p.t("#c32344")} {...p.line} strokeWidth="2" />
        <Num text={text} x={0} y={-101} h={18} most={104} fill={p.on(0) ? "#ffe9a8" : p.t("#fff1cf")} bold={3} />
        <path d="M-64-122V-128H64V-122Z" fill={gold} {...p.line} strokeWidth="2" />
        <path d="M-26-34C-26-66 26-66 26-34" fill="none" stroke={p.t("#5a9f66")} strokeWidth="6" strokeLinecap="round" />
        <Roses p={p} at={[[-26, -32, 3.4], [-23, -44, 4], [-14, -54, 4.4], [0, -58, 5], [14, -54, 4.4], [23, -44, 4], [26, -32, 3.4]]} />
      </Pic>
      <Live box={[-20, -156, 40, 40]} at={[0, -138]} move="shine" lead>
        <path d="M0-155 4.700-144.300 16.500-143.300 7.600-135.600 10.300-124 0-130.200-10.300-124-7.600-135.600-16.500-143.300-4.700-144.300Z" fill={p.on(0) ? "#ffe08f" : gold} {...p.line} strokeWidth="2" />
      </Live>
    </>
  );
}

const YEARS = [Carousel, Castle, Wheel, Ship, Stars, TreeHome];
export function Year({ n, ...all }) {
  const One = YEARS[(n - 1) % YEARS.length];
  return <One {...all} n={String(n)} alt={Math.floor((n - 1) / YEARS.length) % 2 === 1} />;
}
