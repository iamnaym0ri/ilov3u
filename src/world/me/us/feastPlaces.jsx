// The days everybody has and the days only they have (round 6): a cart full of roses, a boat for two, a bike for two, two
// birds in a wreath, the big cake, a clock at midnight, a house in a pumpkin, a tree with a star. And for a day of their own
// that has no house to live in: a little pavilion with their charm in it. Drawn on a sheet from -54 -94 to 54 8.
import { Bush, r } from "./road.jsx";
import { Flag, Glow, Live, Num, Pic, Roses, Shade, heartAt, lamp } from "./stopParts.jsx";

export const FEAST_BOX = [-54, -94, 108, 102];

// ---------- valentine's day: the flower cart ----------
function Cart({ p }) {
  return (
    <>
      <Pic>
        <Glow p={p} y={-40} s={48} much={0.24} />
        <Shade p={p} w={44} />
        <path d="M-32-24V-70M32-24V-70" stroke={p.ink} strokeWidth="5" strokeLinecap="round" />
        <path d="M-32-24V-70M32-24V-70" stroke={p.t("#f0c79a")} strokeWidth="2.400" strokeLinecap="round" />
        {/* The buckets of roses, tulips and lavender. */}
        <path d="M-27-34C-31-44-24-50-19-46-16-54-6-52-6-45-1-50 7-48 6-42 11-52 22-50 21-43 28-44 30-37 27-32H-27Z" fill={p.t("#5a9f66")} {...p.line} />
        <Roses p={p} at={[[-23, -42, 4], [-14, -47, 4.400], [-6, -42, 3.800], [-17, -37, 3.600]]} colour="#d6304f" />
        <Roses p={p} at={[[1, -47, 3.600], [4, -39, 3.800], [-2, -36, 3]]} colour="#f4a5b4" />
        <Roses p={p} at={[[13, -45, 4], [21, -42, 3.800], [14, -37, 3.400], [23, -35, 3.200]]} colour="#fff1cf" />
        <path d="M-38-32H38L33-10H-33Z" fill={p.t("#c32344")} {...p.line} strokeWidth="2" />
        <path d="M-37-27H37L36.200-23.500H-36.200Z" fill={p.t("#f7ca75")} />
        <path d={heartAt(-1, -15, 0.95)} fill={p.t("#fffaf2")} />
        <path d="M38-28C46-29 50-32 53-37" fill="none" {...p.line} strokeWidth="5" />
        <path d="M38-28C46-29 50-32 53-37" fill="none" stroke={p.t("#f0c79a")} strokeWidth="2.200" strokeLinecap="round" />
        <path d="M-43-70C-40-80-36-82-32-82H32C36-82 40-80 43-70 38-63 31-63 28.500-69 26-63 17-63 14.300-69 11-63 3-63 0-69-3-63-11-63-14.300-69-17-63-26-63-28.500-69-31-63-38-63-43-70Z" fill={p.t("#fff8ee")} {...p.line} strokeWidth="2" />
        <path d="M-43-70C-40-80-36-82-32-82H-22L-28.500-69C-31-63-38-63-43-70ZM-11-82H0V-69C-3-63-11-63-14.300-69ZM11-82H22L28.500-69C26-63 17-63 14.300-69Z" fill={p.t("#d6304f")} />
        <path d="M-43-70C-40-80-36-82-32-82H32C36-82 40-80 43-70 38-63 31-63 28.500-69 26-63 17-63 14.300-69 11-63 3-63 0-69-3-63-11-63-14.300-69-17-63-26-63-28.500-69-31-63-38-63-43-70Z" fill="none" {...p.line} strokeWidth="2" />
        <circle cx="-17" cy="-5" r="10.500" fill={p.t("#fff1da")} {...p.line} strokeWidth="2.200" />
        <path d="M-17-15V5M-27-5H-7M-24-12-10 2M-10-12-24 2" {...p.thin} />
        <circle cx="-17" cy="-5" r="3" fill={p.t("#f0b84c")} {...p.thin} />
        <path d="M24-10V4" {...p.line} strokeWidth="4.600" />
        <path d="M24-10V4" stroke={p.t("#f0c79a")} strokeWidth="2" strokeLinecap="round" />
      </Pic>
      <Live box={[30, -90, 28, 60]} at={[47, -33]} move="lean" lead>
        <path d="M47.500-30.500C45-42 49-50 45-66" fill="none" stroke={p.ink} strokeWidth="1.300" />
        <path d="M47.500-31C44-36 40-32 43-29.500 45-28.500 46.500-30 47.500-31 48.500-30 51-29 52-32 52-35.500 49-35 47.500-31ZM47.500-31l-2 5.500M47.500-31l3 5" fill={p.t("#e0405e")} {...p.thin} />
        <path d={heartAt(45, -72, 1.250)} fill={p.t("#e0405e")} {...p.line} strokeWidth="1.900" />
        <path d="M38.500-75c.5-2.600 2.400-3.800 4.200-3.700" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".75" />
      </Live>
    </>
  );
}

// ---------- girlfriend day: the boat for two ----------
function SwanBoat({ p }) {
  return (
    <>
      <Pic>
        <path d="M-52-4C-54-15-28-19 0-19S54-15 52-4C50 7 26 8 0 8S-50 7-52-4Z" fill={p.t("#7fc0de")} {...p.line} />
        <path d="M-44 0h12M26 2h14M-12 4h10" stroke={p.t("#eaf7fc")} strokeWidth="2" strokeLinecap="round" />
        <path d="M44-10C38-14 40-18 45-17 48-20 53-16 50-12Z" fill={p.t("#7fb37a")} {...p.thin} />
        <Roses p={p} at={[[45, -17, 2.600]]} />
      </Pic>
      <Live box={[-46, -92, 88, 92]} at={[-4, -6]} move="rock" lead>
        <path d="M-28-8C-41-14-45-28-38-36-31-30-32-42-34-52-37-72-24-84-14-78-6-73-8-62-15-61-20-62-23-58-22-52-20-42-19-32-14-30H20C28-34 34-42 40-48 42-32 36-14 24-6 6 1-14 0-28-8Z" fill={p.t("#fffdf9")} {...p.line} strokeWidth="2.200" />
        <path d="M-32-20C-20-8 12-8 30-22 27-14 23-9 18-6 4-1-12-1-24-6-29-9-32-14-32-20Z" fill={p.t("#e6dcea")} />
        <path d="M-12-67.500C-6-69 0-66 3-62-3-60-10-60-13-62Z" fill={p.t("#f0903a")} {...p.line} />
        <path d="M-17-71h.01" stroke={p.ink} strokeWidth="3" strokeLinecap="round" />
        <path d="M-20-65h.01" stroke={p.t("#f7b3bd")} strokeWidth="4.600" strokeLinecap="round" />
        <path d="M-29-47C-25-44-23-43-20-43" fill="none" stroke={p.t("#d6304f")} strokeWidth="5" strokeLinecap="round" />
        <path d="M-6-30C-7-40 1-42 5-39 9-43 18-40 17-30Z" fill={p.t("#d6304f")} {...p.line} />
        <path d="M6-39V-30" {...p.thin} />
        <path d="M-8-30H20" {...p.line} strokeWidth="4" />
        <path d="M-6-17C2-24 14-24 24-31 22-20 10-13-2-13Z" fill="none" {...p.line} />
        <g transform="translate(7 0)">
        <path d="M13-32V-66" {...p.line} strokeWidth="3.400" />
        <path d="M-11-62C-8-78 4-84 14-84S36-78 38-62C33-66 28-66 25.500-62 22-67 16-67 13.500-62 11-67 5-67 1.500-62-1-66-6-66-11-62Z" fill={p.t("#f4a5b4")} {...p.line} strokeWidth="1.900" />
        <path d="M14-84C7-78 2-70 1.500-62 5-67 11-67 13.500-62 16-67 22-67 25.500-62 25-70 20-78 14-84Z" fill={p.t("#fff8ee")} {...p.thin} />
        </g>
      </Live>
      <Pic>
        <path d="M-52-3q6.500-5 13 0t13 0 13 0 13 0 13 0 13 0 13 0 13 0C50 7 26 8 0 8S-50 7-52-3Z" fill={p.t("#8ccbe6")} {...p.line} />
        <path d="M-38 3h13M0 4.500h14M28 2h10" stroke={p.t("#eaf7fc")} strokeWidth="1.900" strokeLinecap="round" />
      </Pic>
    </>
  );
}

// ---------- boyfriend day: the bike for two ----------
function Tandem({ p }) {
  const wheel = (x) => (
    <g key={x} fill="none">
      <circle cx={x} cy="-13" r="15" stroke={p.ink} strokeWidth="5.600" />
      <circle cx={x} cy="-13" r="15" stroke={p.t("#fff1da")} strokeWidth="2.200" />
      <path d={`M${x}-28V2M${x - 15}-13H${x + 15}M${x - 10.600}-23.600l21.200 21.200M${x + 10.600}-23.600l-21.200 21.200`} stroke={p.ink} strokeWidth="1" opacity=".65" />
      <circle cx={x} cy="-13" r="2.600" fill={p.t("#f0b84c")} {...p.thin} />
    </g>
  );
  const frame = "M33-13 22-44M33-13 6-13-2-44M6-13 22-40-2-38M6-13H-10L-20-44M-10-13-2-38-19-38M-10-13-34-13-20-40M22-44 17-52M22-44 25-55";
  return (
    <>
      <Pic>
        <Glow p={p} x={26} y={-40} s={30} much={0.3} />
        <Shade p={p} w={48} h={4} />
        {wheel(-34)}
        {wheel(33)}
        <path d={frame} fill="none" stroke={p.ink} strokeWidth="6.400" strokeLinecap="round" strokeLinejoin="round" />
        <path d={frame} fill="none" stroke={p.t("#4f9a86")} strokeWidth="3.400" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-28-46C-28-50-13-50-12-46-16-43-24-43-28-46ZM-10-46C-10-50 5-50 6-46 2-43-6-43-10-46Z" fill={p.t("#a8553c")} {...p.line} />
        <path d="M15-53H27C31-54 31-59 27-59M-6-56H3" fill="none" {...p.line} strokeWidth="4" />
        <path d="M-2-44-3-56" {...p.line} strokeWidth="3" />
        <circle cx="6" cy="-13" r="4.600" fill={p.t("#f0b84c")} {...p.line} />
        <circle cx="-10" cy="-13" r="4.600" fill={p.t("#f0b84c")} {...p.line} />
        {/* The basket in front, with a loaf and flowers. */}
        <path d="M31-58C36-66 40-62 42-58 44-66 51-64 49-55Z" fill={p.t("#7fb37a")} {...p.thin} />
        <Roses p={p} at={[[35, -62, 3.200], [42, -64, 3.600], [48, -59, 3]]} colour="#f0b84c" />
        <path d="M28-56H53L49-39H32Z" fill={p.t("#e0a96c")} {...p.line} />
        <path d="M30-50H51M31.500-44.500H50M36-56 37-39M44.500-56 44-39" stroke={p.t("#a3714a")} strokeWidth="1.300" />
        {p.lit > 0.25 && <path d="M52-36C54-32 54-28 52-24L40-32Z" fill="#ffe08f" opacity=".8" />}
      </Pic>
      <Live box={[-50, -94, 44, 62]} at={[-19, -37]} move="lean" lead>
        <path d="M-19-37C-24-45-37-50-38-60M-19-37C-22-47-19-54-20-64" fill="none" stroke={p.ink} strokeWidth="1.300" />
        <path d="M-19-37C-22-41-26-38-24-35-22-33.500-20-35-19-37-17.500-35-15-34-14-37-14-40-17-40-19-37Z" fill={p.t("#d6304f")} {...p.thin} />
        <path d="M-38-88C-30-88-27-81-28-74-29-67-34-61-38-60-42-61-47-67-48-74-49-81-46-88-38-88Z" fill={p.t("#7aa7d9")} {...p.line} />
        <path d="M-20-92C-12-92-9-85-10-78-11-71-16-65-20-64-24-65-29-71-30-78-31-85-28-92-20-92Z" fill={p.t("#d6304f")} {...p.line} />
        <path d="M-43-79C-43-82-41-84-39-84.500M-25-83C-25-86-23-88-21-88.500" fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" opacity=".75" />
      </Live>
    </>
  );
}

// ---------- kissing day: two birds in a wreath ----------
const RING = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)]);
function Wreath({ p }) {
  const bird = (flip, colour, belly) => (
    <g transform={`translate(${flip ? 13.500 : -13.500} -37) scale(${flip ? -1.180 : 1.180} 1.180)`}>
      <path d="M-9-1C-13-3-15-6-16-9-12-8-10-9-8-10-7-17 3-20 7-14 9-13 10-12.500 11.500-12L8-8.500C8-2 1 2-9-1Z" fill={p.t(colour)} {...p.line} />
      <path d="M-1-1C5-1 7-4 7.500-8 3-8 0-5-1-1Z" fill={p.t(belly)} />
      <path d="M1.500-12q1.700-1.700 3.400 0" fill="none" {...p.thin} strokeWidth="1.500" />
    </g>
  );
  return (
    <>
      <Pic>
        <Glow p={p} y={-46} s={44} much={0.3} />
        <Shade p={p} w={30} h={4} />
        <path d="M-14 4-4-16M14 4 4-16M0 4V-14" stroke={p.ink} strokeWidth="5" strokeLinecap="round" />
        <path d="M-14 4-4-16M14 4 4-16M0 4V-14" stroke={p.t("#c98f5c")} strokeWidth="2.400" strokeLinecap="round" />
        <circle cx="0" cy="-48" r="33" fill={p.t("#ffe9e8")} />
        <circle cx="0" cy="-48" r="35" fill="none" stroke={p.ink} strokeWidth="13" />
        <circle cx="0" cy="-48" r="35" fill="none" stroke={p.t("#5a9f66")} strokeWidth="9.600" />
        <path d={RING.map(([a, b]) => `M${r(a * 33)} ${r(-48 + b * 33)}L${r(a * 38 - b * 4)} ${r(-48 + b * 38 + a * 4)}`).join("")} stroke={p.t("#a9d897")} strokeWidth="2.600" strokeLinecap="round" />
        <Roses p={p} at={RING.filter((_, i) => i % 2 === 0 && i !== 12).map(([a, b], i) => [r(a * 35), r(-48 + b * 35), i % 2 ? 3 : 4.200])} colour="#d6304f" />
        <path d="M-12-88C-22-94-24-80-3-82ZM12-88C22-94 24-80 3-82Z" fill={p.t("#d6304f")} {...p.line} />
        <path d="M0-83h.01" stroke={p.ink} strokeWidth="8.600" strokeLinecap="round" />
        <path d="M0-83h.01" stroke={p.t("#e8566f")} strokeWidth="5.400" strokeLinecap="round" />
        <path d="M-29-35C-12-32 12-32 29-35" fill="none" stroke={p.ink} strokeWidth="5" strokeLinecap="round" />
        <path d="M-29-35C-12-32 12-32 29-35" fill="none" stroke={p.t("#a3714a")} strokeWidth="2.400" strokeLinecap="round" />
      </Pic>
      <Live box={[-34, -64, 36, 34]} at={[-16, -36]} move="peck" lead>{bird(false, "#7aa7d9", "#e6f2fb")}</Live>
      <Live box={[-2, -64, 36, 34]} at={[16, -36]} move="peck">{bird(true, "#f0a35e", "#ffe9cf")}</Live>
      <Pic><path d={heartAt(0, -65, 1)} fill={p.t("#d6304f")} {...p.thin} /></Pic>
    </>
  );
}

// ---------- a birthday: the big cake ----------
function Cake({ p, mine }) {
  const [one, deep, drip] = mine ? ["#f7b7bf", "#ea93a0", "#fffaf2"] : ["#cbbcf0", "#a893dc", "#fff6dc"];
  return (
    <>
      <Pic>
        <Glow p={p} y={-56} s={46} much={0.36} />
        <Shade p={p} w={44} />
        <path d="M-42 3C-42-4 42-4 42 3 30 8-30 8-42 3Z" fill={p.t("#fffdf9")} {...p.line} strokeWidth="1.900" />
        <path d="M-36 1V-27C-36-33 36-33 36-27V1C24 5-24 5-36 1Z" fill={p.t(one)} {...p.line} strokeWidth="2" />
        <path d="M26-31C32-30 36-29 36-27V1C33 2 29 2.800 25 3.200Z" fill={p.t(deep)} opacity=".75" />
        <path d="M-36-27C-36-33 36-33 36-27V-20C33-13 28-13 27-20 25-12 18-12 17-18 15-8 7-8 6-17 4-10-4-10-5-17-7-9-15-9-16-18-18-12-25-12-27-20-29-13-34-14-36-20Z" fill={p.t(drip)} {...p.line} />
        <path d="M-24-28V-50C-24-55 24-55 24-50V-28C14-24-14-24-24-28Z" fill={p.t(deep)} {...p.line} strokeWidth="2" />
        <path d="M-24-50C-24-55 24-55 24-50V-44C21-38 17-38 16-44 14-36 8-36 7-42 5-35-4-35-6-42-8-36-14-36-16-44-18-38-22-39-24-44Z" fill={p.t(drip)} {...p.line} />
        <Roses p={p} at={[[-30, -2, 3], [-18, 0, 3], [-6, 1, 3], [6, 1, 3], [18, 0, 3], [30, -2, 3]]} colour="#d6304f" />
        {[[-13, "#7aa7d9"], [0, "#f0b84c"], [13, "#7fb37a"]].map(([x, colour]) => (
          <g key={x}>
            <path d={`M${x - 2.600}-51V-68H${x + 2.600}V-51Z`} fill={p.t("#fffdf9")} {...p.line} />
            <path d={`M${x - 2.200}-56l4.400-3M${x - 2.200}-62l4.400-3`} stroke={p.t(colour)} strokeWidth="2.200" />
            <path d={`M${x}-68v-3`} {...p.thin} />
          </g>
        ))}
      </Pic>
      <Live box={[-20, -88, 40, 20]} at={[0, -70]} move="flicker" lead>
        {[-13, 0, 13].map((x) => (
          <g key={x}>
            {p.lit > 0.25 && !p.mist && <circle cx={x} cy="-76" r="8" fill="#ffd36b" opacity=".45" />}
            <path d={`M${x}-86C${x + 5}-80 ${x + 4.600}-71 ${x}-70.500 ${x - 4.600}-71 ${x - 5}-80 ${x}-86Z`} fill={p.mist ? p.t("#ffffff") : "#ffb52e"} {...p.thin} />
            <path d={`M${x}-79C${x + 2}-76 ${x + 1.700}-72.500 ${x}-72 ${x - 1.700}-72.500 ${x - 2}-76 ${x}-79Z`} fill={p.mist ? p.t("#ffffff") : "#fff3c4"} />
          </g>
        ))}
      </Live>
    </>
  );
}

// ---------- the new year: midnight ----------
function Midnight({ p, year }) {
  return (
    <>
      <Pic>
        <Glow p={p} y={-56} s={46} much={0.36} />
        <Shade p={p} w={34} />
        <path d="M-24 4V-3H24V4Z" fill={p.t("#d9c9d6")} {...p.line} />
        <path d="M-17-3V-10H17V-3Z" fill={p.t("#efe4ec")} {...p.line} />
        <path d="M-5-10V-34H5V-10Z" fill={p.t("#5a4a8a")} {...p.line} />
        <circle cx="0" cy="-56" r="28" fill={p.t("#f0b84c")} {...p.line} strokeWidth="2.200" />
        <circle cx="0" cy="-56" r="22" fill={p.on(0) ? "#fff3c9" : p.t("#fffdf9")} {...p.line} />
        <path d="M0-74.500V-71M18.500-56H15M-18.500-56H-15M0-37.500V-41M13-69l-2 2M-13-69l2 2M13-43l-2-2M-13-43l2-2" stroke={p.ink} strokeWidth="2.200" strokeLinecap="round" />
        <path d="M0-56V-71" stroke={p.ink} strokeWidth="2.800" strokeLinecap="round" />
        <path d="M0-56-3.600-65" stroke={p.t("#d6304f")} strokeWidth="3.400" strokeLinecap="round" />
        <path d="M0-56h.01" stroke={p.ink} strokeWidth="5" strokeLinecap="round" />
        <path d={heartAt(0, -86, 0.9)} fill={p.t("#d6304f")} {...p.thin} />
        <path d="M-32-24H32L26-17 32-10H-32L-26-17Z" fill={p.t("#d6304f")} {...p.line} strokeWidth="1.900" />
        <Num text={year} x={0} y={-11.600} h={10.800} most={44} fill={p.t("#fffaf2")} />
        {/* Two glasses. */}
        <path d="M-46-26 -34-26C-34-17-37-13-39-12V1H-34M-39 1H-45M-41 1V-12C-43-13-46-17-46-26Z" fill={p.t("#fff3cf")} {...p.line} />
        <path d="M-45.500-22H-34.500C-35-17-37-13-39.500-12.500-43-13-45-17-45.500-22Z" fill={p.t("#ffcf5c")} />
        <path d="M34-26H46C46-17 43-13 41-12V1H46M41 1H34M39 1V-12C37-13 34-17 34-26Z" fill={p.t("#fff3cf")} {...p.line} />
        <path d="M34.500-22H45.500C45-17 43-13 40.500-12.500 37-13 35-17 34.500-22Z" fill={p.t("#ffcf5c")} />
      </Pic>
      <Live box={[-54, -94, 34, 34]} at={[-37, -77]} move="spark" lead><Burst p={p} x={-37} y={-77} colour="#f7ca75" /></Live>
      <Live box={[20, -94, 34, 34]} at={[37, -77]} move="spark" late={-3.2}><Burst p={p} x={37} y={-77} colour="#f4738b" /></Live>
    </>
  );
}
const RAYS = Array.from({ length: 10 }, (_, i) => [Math.cos((i * Math.PI) / 5), Math.sin((i * Math.PI) / 5)]);
export const Burst = ({ p, x, y, colour, s = 1 }) => (
  <path d={RAYS.map(([a, b], i) => `M${r(x + a * 5 * s)} ${r(y + b * 5 * s)}L${r(x + a * (i % 2 ? 11 : 14.500) * s)} ${r(y + b * (i % 2 ? 11 : 14.500) * s)}`).join("")} stroke={p && p.lit < 0.3 ? p.t(colour) : colour} strokeWidth={2.600 * s} strokeLinecap="round" />
);

// ---------- halloween: a house in a pumpkin ----------
function Pumpkin({ p }) {
  const glow = p.lit > 0.25 && !p.mist ? "#ffd34d" : p.t("#ffcb52");
  return (
    <>
      <Pic>
        <Glow p={p} y={-32} s={52} much={0.4} colour="#ffb24a" />
        <Shade p={p} w={46} h={5} />
        <path d="M-6-66C-6-76-12-80-10-87-4-88 6-84 7-66Z" fill={p.t("#5d8a4e")} {...p.line} strokeWidth="1.900" />
        <path d="M4-76C16-84 28-80 32-72 24-68 12-68 4-72Z" fill={p.t("#7fb37a")} {...p.line} />
        <path d="M0-66C-12-73-26-70-32-62-50-58-50-10-32 1-22 6-8 6 0 4 8 6 22 6 32 1 50-10 50-58 32-62 26-70 12-73 0-66Z" fill={p.t("#ee8a36")} {...p.line} strokeWidth="2.200" />
        <path d="M32-62C50-58 50-10 32 1 28 3 24 4 20 4.500 38-12 38-48 26-67 28-66 30-64 32-62Z" fill={p.t("#c4651f")} opacity=".6" />
        <path d="M-20-66C-32-50-32-14-20 4M20-66C32-50 32-14 20 4M0-66C-5-60-6-56-6-52M0-66C5-60 6-56 6-52" fill="none" stroke={p.t("#c4651f")} strokeWidth="2.400" strokeLinecap="round" />
        <path d="M-37-46C-36-52-33-55-30-57" fill="none" stroke={p.t("#ffc58a")} strokeWidth="3.600" strokeLinecap="round" />
        <path d="M-25-33C-25-43-9-43-9-33V-29H-25ZM9-33C9-43 25-43 25-33V-29H9Z" fill={glow} {...p.line} />
        <path d="M-17-40V-29M-25-34H-9M17-40V-29M9-34H25" {...p.thin} />
        <path d="M-10 5V-12C-10-24 10-24 10-12V5Z" fill={p.t("#5a4a8a")} {...p.line} />
        <path d="M-5-8V-13C-5-18 5-18 5-13V-8Z" fill={glow} {...p.thin} />
        <path d="M6-3h.01" stroke={p.t("#ffd56b")} strokeWidth="2.600" strokeLinecap="round" />
        <path d="M-46 6C-52-2-44-12-37-9-32-12-24-6-26 0-26 4-28 6-30 6Z" fill={p.t("#f3ae5c")} {...p.line} />
        <path d="M-37-9C-39-5-39 1-37 6" fill="none" stroke={p.t("#c98336")} strokeWidth="1.700" />
      </Pic>
      <Live box={[24, -94, 28, 30]} at={[38, -80]} move="gull" lead>
        <path d="M38-76C34-80 30-86 26-86 27-82 28-80 26-77 30-78 31-75 32-73 35-74 36-72 38-69 40-72 41-74 44-73 45-75 46-78 50-77 48-80 49-82 50-86 46-86 42-80 38-76ZM35.500-78 35-82 37.500-80H39.500L42-82 41.500-78" fill={p.t("#5a4a6b")} {...p.thin} />
      </Live>
    </>
  );
}

// ---------- christmas: the tree ----------
function XmasTree({ p }) {
  const bulbs = [[-14, -56, 0], [4, -52, 1], [16, -44, 2], [-20, -38, 1], [-4, -34, 2], [12, -28, 0], [26, -20, 1], [-28, -18, 0], [-12, -14, 1], [6, -12, 2]];
  const tones = ["#e0405e", "#f7ca75", "#a9c8ee"];
  return (
    <>
      <Pic>
        <Glow p={p} y={-40} s={48} much={0.34} />
        <Shade p={p} w={42} />
        <path d="M-5 4V-8H5V4Z" fill={p.t("#8a5d44")} {...p.line} />
        <path d="M0-80C6-70 12-62 20-57L13-56C18-46 25-39 33-34L25-33C30-22 37-15 44-9 26-1-26-1-44-9-37-15-30-22-25-33L-33-34C-25-39-18-46-13-56L-20-57C-12-62-6-70 0-80Z" fill={p.t("#4f8a68")} {...p.line} strokeWidth="2.200" />
        <path d="M-13-56C-6-52 6-52 13-56M-25-33C-12-28 12-28 25-33" fill="none" stroke={p.t("#356b50")} strokeWidth="2.600" strokeLinecap="round" />
        <path d="M-16-60C-6-50 10-52 19-46M-28-37C-10-24 14-28 31-22M-38-14C-16-4 16-8 34-14" fill="none" stroke={p.t("#fff1cf")} strokeWidth="1.700" strokeLinecap="round" opacity=".85" />
        {bulbs.map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y}h.01`} stroke={p.ink} strokeWidth="8" strokeLinecap="round" />)}
        {bulbs.map(([x, y, c]) => <path key={`${x}${y}`} d={`M${x} ${y}h.01`} stroke={p.lit > 0.25 && !p.mist ? tones[c] : p.t(tones[c])} strokeWidth="5.200" strokeLinecap="round" />)}
        <path d="M-40 6V-9H-22V6Z" fill={p.t("#d6304f")} {...p.line} />
        <path d="M-31-9V6M-40-3.500H-22" stroke={p.t("#f7ca75")} strokeWidth="2.600" />
        <path d="M-31-9C-37-16-41-9-31-9-21-9-25-16-31-9Z" fill={p.t("#f7ca75")} {...p.thin} />
        <path d="M20 7V-6H42V7Z" fill={p.t("#cbbcf0")} {...p.line} />
        <path d="M31-6V7" stroke={p.t("#d6304f")} strokeWidth="2.800" />
        <path d="M31-6C25-13 21-6 31-6 41-6 37-13 31-6Z" fill={p.t("#d6304f")} {...p.thin} />
      </Pic>
      <Live box={[-14, -94, 28, 28]} at={[0, -81]} move="shine" lead>
        <path d="M0-93 3.500-85 12-84.300 5.600-78.700 7.600-70.500 0-74.900-7.600-70.500-5.600-78.700-12-84.300-3.500-85Z" fill={p.lit > 0.25 && !p.mist ? "#ffe08f" : p.t("#f0b84c")} {...p.line} strokeWidth="1.900" />
      </Live>
    </>
  );
}

// ---------- a day of their own: the pavilion ----------
export function Pavilion({ p }) {
  return (
    <>
      <Pic>
        <Glow p={p} y={-36} s={46} much={0.34} />
        <Shade p={p} w={44} />
        <path d="M-40 4V-3H40V4Z" fill={p.t("#e9cda0")} {...p.line} />
        <path d="M-33-3V-9H33V-3Z" fill={p.t("#f6e4c6")} {...p.line} />
        <path d="M-28-9V-56M28-9V-56" stroke={p.ink} strokeWidth="6.400" strokeLinecap="round" />
        <path d="M-28-9V-56M28-9V-56" stroke={p.t("#fffaf2")} strokeWidth="3.400" strokeLinecap="round" />
        <path d="M-41-54C-26-60-12-70 0-84 12-70 26-60 41-54 38-49-38-49-41-54Z" fill={p.t("#8f78c9")} {...p.line} strokeWidth="2" />
        <path d="M4-79C13-69 24-61 36-55.500 30-53 20-52 12-51.500 11-62 8-71 4-79Z" fill={p.t("#6c569f")} opacity=".7" />
        <path d="M-26-60C-18-64-11-69-5-75" fill="none" stroke={p.t("#cbbcf0")} strokeWidth="3" strokeLinecap="round" />
        <path d="M0-50V-46" {...p.line} />
        <path d="M-28-46C-20-36-10-44-6-50M28-46C20-36 10-44 6-50" fill="none" stroke={p.t("#5a9f66")} strokeWidth="3.400" strokeLinecap="round" />
        <Roses p={p} at={[[-26, -44, 3], [-17, -41, 3.400], [-9, -46, 2.800], [26, -44, 3], [17, -41, 3.400], [9, -46, 2.800]]} />
        <Bush p={p} season="summer" x={-38} y={5} s={0.6} />
        <Bush p={p} season="summer" x={39} y={5} s={0.54} />
      </Pic>
      <Flag p={p} x={0} y={-93} w={14} h={9} />
      <Pic><path d="M0-84V-93" {...p.line} strokeWidth="2" /></Pic>
    </>
  );
}

const FEASTS = { valentine: Cart, girlfriend: SwanBoat, boyfriend: Tandem, kissing: Wreath, birthday: Cake, newyear: Midnight, halloween: Pumpkin, christmas: XmasTree };
export function Feast({ m, ...all }) {
  const One = FEASTS[m.occasion] ?? Cart;
  return <One {...all} mine={m.whose === "mine"} year={String(m.date ?? "").slice(0, 4)} />;
}
