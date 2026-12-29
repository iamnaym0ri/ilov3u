// The hundreds on their road, and the halves of a year (round 6). Every hundred is something one knows from far off, with its
// number on it: a balloon tugging at its rope, a lighthouse, a fountain, a glasshouse, a bell tower, a little train, a teapot
// somebody lives in, a rocket. Then they come round again in other colours. A half year is a half moon with a swing for two.
// Drawn on a sheet from -58 -114 to 58 8.
import { Bush, r } from "./road.jsx";
import { Flag, Glow, Live, Num, Pic, Roses, Shade, heartAt, lamp } from "./stopParts.jsx";

export const HUNDRED_BOX = [-58, -114, 116, 122];

// ---------- 100: the balloon ----------
function Balloon({ p, n, alt }) {
  const [one, two, deep] = alt ? ["#7aa7d9", "#fff8ee", "#4d7bab"] : ["#d6304f", "#fff8ee", "#a81e3b"];
  const skin = "M0-112C24-112 37-96 37-77 37-58 22-46 10-35H-10C-22-46-37-58-37-77-37-96-24-112 0-112Z";
  return (
    <>
      <Pic>
        <Shade p={p} w={40} h={5} />
        <path d="M-22 5C-24-3-10-6 2-5 16-6 28-2 26 5 14 8-10 8-22 5Z" fill={p.t("#e9cda0")} {...p.line} />
        <Bush p={p} season="summer" x={-38} y={5} s={0.62} />
        <path d="M34 5V-7" {...p.line} strokeWidth="4.600" />
        <path d="M34 4V-7" stroke={p.t("#b07d4f")} strokeWidth="2" strokeLinecap="round" />
      </Pic>
      <Live box={[-44, -114, 88, 116]} at={[34, -6]} move="tug" lead>
        <Glow p={p} y={-74} s={46} much={0.34} />
        <path d="M34-5C26-2 16-6 8-10" fill="none" stroke={p.ink} strokeWidth="1.700" strokeLinecap="round" />
        <path d={skin} fill={p.lit > 0.3 ? "#ffe3a6" : p.t(two)} />
        <path d="M0-112C-11-112-17-96-17-77-17-58-9-46-4-35H-10C-22-46-37-58-37-77-37-96-24-112 0-112ZM0-112C11-112 17-96 17-77 17-58 9-46 4-35H10C22-46 37-58 37-77 37-96 24-112 0-112Z" fill={p.t(one)} />
        <path d="M22-106C32-99 37-89 37-77 37-58 22-46 10-35H7C16-47 27-58 28-77 28.500-88 27-98 22-106Z" fill={p.t(deep)} opacity=".6" />
        <path d="M-28-92C-31-84-31-76-29-69" fill="none" stroke="#fff" strokeWidth="3.400" strokeLinecap="round" opacity=".65" />
        <path d="M-37-80C-24-73 24-73 37-80V-62C24-55-24-55-34-62Z" fill={p.t("#fff8ee")} />
        <path d="M-37-80C-24-73 24-73 37-80M-34.500-62C-24-55 24-55 34.500-62" fill="none" {...p.thin} />
        <path d={skin} fill="none" {...p.line} strokeWidth="2" />
        <Num text={n} x={0} y={-59.500} h={15} most={44} fill={p.t(deep)} />
        <path d="M-9-35-8-22M9-35 8-22M0-35V-22" {...p.thin} />
        <path d="M-6-22C-7-28-1-29 0-25 2-29 7-27 6-22Z" fill={p.t("#fffdf9")} {...p.thin} />
        <path d="M-10-22H10L8-8C5-6-5-6-8-8Z" fill={p.t("#c98f5c")} {...p.line} />
        <path d="M-9-16.500H9M-3-21-2.500-7.500M3.500-21 3-7.500" stroke={p.t("#8a5d44")} strokeWidth="1.300" />
        <path d="M-11.500-22.500H11.500" stroke={p.ink} strokeWidth="4.600" strokeLinecap="round" />
        <path d="M-11.500-22.500H11.500" stroke={p.t("#f0c79a")} strokeWidth="2" strokeLinecap="round" />
      </Live>
    </>
  );
}

// ---------- 200: the lighthouse ----------
function Lighthouse({ p, n, alt }) {
  const one = alt ? "#5f8fb8" : "#d6304f";
  return (
    <>
      <Pic>
        <Shade p={p} w={46} h={5} />
        <path d="M-52 5C-54-6-40-9-32-8-28-16-12-16-4-14 10-19 26-15 30-8 42-10 54-4 51 5 30 9-32 9-52 5Z" fill={p.t("#c9b9c0")} {...p.line} />
        <path d="M-40-2h10M-14-7h9M30-1h11M8-9h8" stroke={p.t("#a5929d")} strokeWidth="2" strokeLinecap="round" />
      </Pic>
      {p.lit > 0.25 && !p.mist && (
        <Live box={[-58, -108, 116, 34]} at={[0, -91]} move="beam" lead>
          <path d="M3-94 58-108V-74L3-88ZM-3-94-58-108V-74L-3-88Z" fill="#ffe9a8" opacity=".5" />
        </Live>
      )}
      <Pic>
        <path d="M-19-9-11.500-78H11.500L19-9C10-4-10-4-19-9Z" fill={p.t("#fffaf2")} {...p.line} strokeWidth="2" />
        <path d="M-12.700-67-11.500-78H11.500L12.700-67C6-64-6-64-12.700-67ZM-15-46-13.900-56C-6-53 6-53 13.900-56L15-46C8-42-8-42-15-46ZM-19-9-17.900-19.500C-8-15 8-15 17.900-19.500L19-9C10-4-10-4-19-9Z" fill={p.t(one)} />
        <path d="M7-78H11.500L19-9C16-7.500 13-6.500 10-6Z" fill={p.ink} opacity=".1" />
        <path d="M-19-9-11.500-78H11.500L19-9C10-4-10-4-19-9Z" fill="none" {...p.line} strokeWidth="2" />
        <path d="M-24-42C-10-37 10-37 24-42V-22C10-17-10-17-24-22Z" fill={p.t("#fff1cf")} {...p.line} strokeWidth="1.800" />
        <Num text={n} x={0} y={-23.500} h={13} most={36} fill={p.t(alt ? "#41698c" : "#c32344")} />
        <path d="M-4-60V-63C-4-66.500 4-66.500 4-63V-60Z" fill={lamp(p, 0)} {...p.thin} />
        <Glow p={p} y={-91} s={24} much={0.5} />
        <path d="M-9-81V-98H9V-81Z" fill={p.lit > 0.25 ? "#ffe89a" : p.t("#cfe9f3")} {...p.line} />
        <path d="M-3.500-98V-81M3.500-98V-81" {...p.thin} />
        <path d="M-16-78V-83H16V-78Z" fill={p.t("#5a4a6b")} {...p.line} />
        <path d="M-12-97C-9-108-3-110 0-112 3-110 9-108 12-97Z" fill={p.t(one)} {...p.line} strokeWidth="2" />
        <path d="M-6-8V-9C-6-12-2-14 0-14S6-12 6-9V-6H-6Z" fill={p.t("#8f1c36")} {...p.thin} />
      </Pic>
      {!(p.lit > 0.25) && (
        <Live box={[-50, -92, 26, 14]} at={[-37, -85]} move="gull" lead>
          <path d="M-48-84C-45-90-40-90-37-84.500-34-90-29-90-26-84-30-86-34-85-37-81-40-85-44-86-48-84Z" fill={p.t("#fffdf9")} {...p.thin} />
        </Live>
      )}
      <Pic>
        <path d="M-56 6q7-6 14 0t14 0 14 0 14 0 14 0 14 0 14 0 14 0" fill="none" stroke={p.ink} strokeWidth="5.400" strokeLinecap="round" />
        <path d="M-56 6q7-6 14 0t14 0 14 0 14 0 14 0 14 0 14 0 14 0" fill="none" stroke={p.t("#7fc4e2")} strokeWidth="2.800" strokeLinecap="round" />
      </Pic>
    </>
  );
}

// ---------- 300: the fountain ----------
function Fountain({ p, n, alt }) {
  const stone = p.t(alt ? "#e3d9f3" : "#fff1da");
  const shade = p.t(alt ? "#bfaee0" : "#e3c9a4");
  const water = p.t("#8ccbe6");
  return (
    <>
      <Pic>
        <Glow p={p} y={-46} s={52} much={0.24} />
        <Shade p={p} w={54} h={6} />
        <path d="M-52-14C-52-25 52-25 52-14S-52-3-52-14Z" fill={water} {...p.line} />
        <path d="M-6-12V-62H6V-12Z" fill={stone} {...p.line} />
        <path d="M-30-44C-30-52 30-52 30-44 28-36 14-30 7-30H-7C-14-30-28-36-30-44Z" fill={stone} {...p.line} strokeWidth="1.900" />
        <path d="M-30-44C-30-52 30-52 30-44S-30-36-30-44Z" fill={water} {...p.line} />
        <path d="M-17-70C-17-76 17-76 17-70 16-64 9-60 5-60H-5C-9-60-16-64-17-70Z" fill={stone} {...p.line} strokeWidth="1.900" />
        <path d="M-17-70C-17-76 17-76 17-70S-17-64-17-70Z" fill={water} {...p.line} />
        <path d={heartAt(0, -86, 2.1)} fill={p.t("#d6304f")} {...p.line} strokeWidth="2" />
        <path d="M-9-91c1-2.600 3-3.600 5-3.400" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".7" />
      </Pic>
      <Live box={[-56, -92, 112, 84]} at={[0, -8]} move="water" lead>
        <g fill="none" strokeLinecap="round">
          <path d="M-12-74C-22-78-27-62-27-47M12-74C22-78 27-62 27-47M-24-49C-38-52-44-36-44-16M24-49C38-52 44-36 44-16" stroke={p.ink} strokeWidth="5" opacity=".25" />
          <path d="M-12-74C-22-78-27-62-27-47M12-74C22-78 27-62 27-47M-24-49C-38-52-44-36-44-16M24-49C38-52 44-36 44-16" stroke={p.t("#d8f0fa")} strokeWidth="3.400" />
          <path d="M-46-15h7M39-15h8M-29-46h5M24-46h5" stroke="#fff" strokeWidth="2.400" opacity=".85" />
        </g>
      </Live>
      <Pic>
        <path d="M-52-14C-52-3 52-3 52-14V-2C52 10-52 10-52-2Z" fill={stone} {...p.line} strokeWidth="2" />
        <path d="M34-6C44-7.500 51-10 52-14V-2C51 2 44 4.500 34 6Z" fill={shade} opacity=".8" />
        <path d="M-52-14C-52-3 52-3 52-14V-2C52 10-52 10-52-2Z" fill="none" {...p.line} strokeWidth="2" />
        <Num text={n} x={0} y={4.200} h={9.200} most={40} fill={p.t(alt ? "#5a4a8a" : "#c32344")} />
        <path d="M-34-18C-36-23-33-26-29-24-28-29-23-30-21-26L-18-25-21-23C-21-18-29-15-34-18Z" fill={p.t("#fffdf9")} {...p.thin} />
        <path d="M-24.500-26h.01" stroke={p.ink} strokeWidth="1.700" strokeLinecap="round" />
        <Roses p={p} at={[[-50, 4, 3], [-44, 6.500, 3.400], [50, 4, 3], [44, 6.500, 3.400]]} colour={alt ? "#f0b84c" : "#f4738b"} />
      </Pic>
    </>
  );
}

// ---------- 400: the glasshouse ----------
function Glasshouse({ p, n, alt }) {
  const glass = p.on(0) ? "#ffeab0" : p.t("#cdeaf0");
  const rib = { stroke: p.t(alt ? "#e9c46a" : "#fffdf9"), strokeWidth: 2.4, strokeLinecap: "round", fill: "none" };
  const whole = "M-48 3V-32C-48-42-34-48-26-49-24-78-12-88 0-92 12-88 24-78 26-49 34-48 48-42 48-32V3Z";
  const ribs = "M-26 3V-49M26 3V-49M-13 3V-72C-12-80-6-86 0-92 6-86 12-80 13-72V3M-37 3V-45M37 3V-45M-48-20H48M-48-38C-30-44 30-44 48-38M-24-62C-12-66 12-66 24-62";
  return (
    <>
      <Pic>
        <Glow p={p} y={-40} s={56} much={0.4} />
        <Shade p={p} w={54} h={6} />
        <path d={whole} fill={glass} />
        <path d="M-42 2C-46-14-36-24-30-14-28-30-14-30-14-14ZM42 2C46-16 36-26 30-14 28-28 14-30 14-14Z" fill={p.t("#5a9f66")} />
        <path d="M0-14C-4-30-2-46 0-56 2-46 4-30 0-14ZM0-40C-10-50-19-46-21-40-12-42-6-40 0-34 6-40 12-42 21-40 19-46 10-50 0-40ZM0-52C-6-62-15-62-18-57-10-57-4-54 0-47 4-54 10-57 18-57 15-62 6-62 0-52Z" fill={p.t("#7fb37a")} {...p.thin} />
        <Roses p={p} at={[[-37, -12, 2.8], [-30, -20, 3.2], [-23, -10, 2.8], [36, -14, 3.2], [28, -20, 2.8], [23, -9, 2.8]]} colour={alt ? "#b79ae0" : "#f4738b"} />
        <path d={ribs} {...rib} stroke={p.ink} strokeWidth="4.400" opacity=".5" />
        <path d={ribs} {...rib} />
        <path d="M-17-66C-15-74-11-79-7-82M-43-26V-34" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" opacity=".7" />
        <path d={whole} fill="none" {...p.line} strokeWidth="2.200" />
        <path d="M0-92V-104" {...p.line} strokeWidth="2.200" />
        <path d={heartAt(0, -106, 0.95)} fill={p.t("#d6304f")} {...p.thin} />
        <path d="M-10 3V-13C-10-23 10-23 10-13V3Z" fill={p.t(alt ? "#8f78c9" : "#4f8a68")} {...p.line} />
        <path d="M0 3V-20" {...p.thin} />
        <path d="M-2.600-8h.01M2.600-8h.01" stroke={p.t("#ffd56b")} strokeWidth="2.600" strokeLinecap="round" />
        <path d="M-21-39H21V-22H-21Z" fill={p.t("#fffaf2")} {...p.line} strokeWidth="1.900" />
        <Num text={n} x={0} y={-24.500} h={12} most={34} fill={p.t(alt ? "#6c569f" : "#3a7055")} />
        <path d="M-54 5C-54-1 54-1 54 5 40 9-40 9-54 5Z" fill={p.t("#e9cda0")} {...p.line} />
      </Pic>
      <Live box={[26, -84, 20, 18]} at={[36, -75]} move="flutter" lead>
        <path d="M36-75C30-84 25-80 29-75 26-70 31-67 36-75ZM36-75C42-84 47-80 43-75 46-70 41-67 36-75Z" fill={p.t(alt ? "#f0b84c" : "#f0903a")} {...p.thin} />
      </Live>
    </>
  );
}

// ---------- 500: the bell tower ----------
function Bells({ p, n, alt }) {
  const roof = alt ? "#8f78c9" : "#d6304f";
  return (
    <>
      <Pic>
        <Glow p={p} y={-62} s={44} much={0.36} />
        <Shade p={p} w={36} h={5} />
        <path d="M-24 4V-84H24V4Z" fill={p.t("#fff1da")} {...p.line} strokeWidth="2" />
        <path d="M13 4V-84H24V4Z" fill={p.t("#ecd6b8")} />
        <path d="M-24 4V-84H24V4Z" fill="none" {...p.line} strokeWidth="2" />
        <path d="M-15-44V-66C-15-82 15-82 15-66V-44Z" fill={p.on(0) ? "#ffc65c" : p.t("#7a4b52")} {...p.line} />
      </Pic>
      <Live box={[-15, -76, 30, 34]} at={[0, -74]} move="ring" lead>
        <path d="M0-75V-70" {...p.line} strokeWidth="2.600" />
        <path d="M0-46h.01" stroke={p.ink} strokeWidth="7" strokeLinecap="round" />
        <path d="M-11-48C-8-52-9-58-8-62-7-69-3-71 0-71S7-69 8-62C9-58 8-52 11-48 6-46-6-46-11-48Z" fill={p.t("#f0b84c")} {...p.line} strokeWidth="1.900" />
        <path d="M-5-64C-4.500-67-3-68-1.500-68.500" fill="none" stroke={p.t("#fff3cf")} strokeWidth="2.400" strokeLinecap="round" />
        <path d="M-9-51.500C-4-50 4-50 9-51.500" fill="none" stroke={p.t("#c9862a")} strokeWidth="1.800" />
      </Live>
      <Pic>
        <path d="M-29-41H29V-46H-29Z" fill={p.t("#f3dcb8")} {...p.line} />
        <path d="M-32-82C-18-88-6-102 0-112 6-102 18-88 32-82 30-78-30-78-32-82Z" fill={p.t(roof)} {...p.line} strokeWidth="2" />
        <path d="M4-104C9-95 19-87 28-82.500 24-80.500 16-80 9-79.500 8-88 6-97 4-104Z" fill={p.ink} opacity=".14" />
        <path d="M-29-18C-14-13 14-13 29-18V-37C14-32-14-32-29-37Z" fill={p.t(roof)} {...p.line} strokeWidth="1.900" />
        <Num text={n} x={0} y={-18.500} h={13.500} most={42} fill={p.t("#fffaf2")} />
        <path d="M-7 4V-5C-7-12 7-12 7-5V4Z" fill={p.t("#8f1c36")} {...p.line} />
        <path d="M-22 5C-30-2-20-10-24-18-30-26-22-34-26-42" fill="none" stroke={p.ink} strokeWidth="5" strokeLinecap="round" />
        <path d="M-22 5C-30-2-20-10-24-18-30-26-22-34-26-42" fill="none" stroke={p.t("#5a9f66")} strokeWidth="2.800" strokeLinecap="round" />
        <Roses p={p} at={[[-27, -2, 3.2], [-21, -12, 2.6], [-28, -25, 3], [-23, -38, 2.6]]} colour={alt ? "#f0b84c" : "#f4738b"} />
        <Bush p={p} season="summer" x={32} y={5} s={0.66} />
      </Pic>
    </>
  );
}

// ---------- 600: the little train ----------
function Train({ p, n, alt }) {
  const [one, deep] = alt ? ["#5f8fb8", "#41698c"] : ["#d6304f", "#a81e3b"];
  const wheel = (x, y, s) => (
    <g key={x}>
      <circle cx={x} cy={y} r={s} fill={p.t("#5a4a6b")} {...p.line} strokeWidth="1.900" />
      <circle cx={x} cy={y} r={s * 0.5} fill={p.t("#f0b84c")} {...p.thin} />
    </g>
  );
  return (
    <>
      <Live box={[-52, -112, 44, 50]} at={[-37, -66]} move="puff" lead>
        <path d="M-41-70C-49-70-49-80-42-81-43-90-32-92-29-86-23-88-19-80-24-76-26-70-36-68-41-70Z" fill={p.t("#ffffff")} {...p.line} strokeWidth="1.500" />
      </Live>
      <Live box={[-52, -112, 44, 50]} at={[-37, -66]} move="puff" late={-2.6}>
        <path d="M-39-70C-45-71-44-79-38-80-37-86-29-86-28-80-23-79-23-72-28-71-31-68-36-68-39-70Z" fill={p.t("#ffffff")} {...p.line} strokeWidth="1.500" />
      </Live>
      <Pic>
        <Shade p={p} w={54} h={5} />
        <path d="M-56 6H56" stroke={p.ink} strokeWidth="5" strokeLinecap="round" />
        <path d="M-52 6h6M-38 6h6M-24 6h6M-10 6h6M4 6h6M18 6h6M32 6h6M46 6h6" stroke={p.t("#b07d4f")} strokeWidth="2.600" />
        <path d="M-42-40V-58L-47-66H-27L-32-58V-40Z" fill={p.t("#5a4a6b")} {...p.line} strokeWidth="1.900" />
        <path d="M-47-66H-27" stroke={p.t("#f0b84c")} strokeWidth="2.600" strokeLinecap="round" />
        <path d="M-48-38C-54-34-54-14-48-10H12V-42H-42C-45-42-47-40-48-38Z" fill={p.t(one)} {...p.line} strokeWidth="2" />
        <path d="M-51-18C-50-14-49-11-48-10H12V-18Z" fill={p.t(deep)} />
        <path d="M-18-42C-18-51-6-51-6-42Z" fill={p.t("#f0b84c")} {...p.line} />
        <path d="M-43-37H8V-19H-43Z" fill={p.t("#fff8ee")} {...p.thin} />
        <Num text={n} x={-17.500} y={-21.500} h={13} most={44} fill={p.t(deep)} />
        <path d="M10-8V-70H48V-8Z" fill={p.t(one)} {...p.line} strokeWidth="2" />
        <path d="M10-16H48V-8H10Z" fill={p.t(deep)} />
        <path d="M5-68C16-78 42-78 53-68 52-64 6-64 5-68Z" fill={p.t(deep)} {...p.line} strokeWidth="2" />
        <path d="M17-36V-58H41V-36Z" fill={lamp(p, 0)} {...p.line} />
        {/* Two at the window. */}
        <path d="M20-36C19-45 28-45 28-36ZM29.500-36C29-47 39-46 38-36Z" fill={p.t("#46304a")} opacity=".72" />
        <path d={heartAt(29, -26, 1.05)} fill={p.t("#ffd3da")} />
        <circle cx="-52" cy="-28" r="5" fill={p.lit > 0.25 ? "#ffe08f" : p.t("#fff1cf")} {...p.line} />
        <path d="M-50-8-58 3H-44Z" fill={p.t("#f0b84c")} {...p.line} />
        {wheel(-34, -3, 7.500)}{wheel(-14, -3, 7.500)}{wheel(6, -3, 7.500)}{wheel(33, -5, 10)}
        <path d="M-34-2H6" stroke={p.ink} strokeWidth="4.200" strokeLinecap="round" />
        <path d="M-34-2H6" stroke={p.t("#fff1cf")} strokeWidth="1.900" strokeLinecap="round" />
      </Pic>
    </>
  );
}

// ---------- 700: a teapot somebody lives in ----------
function Teapot({ p, n, alt }) {
  const [one, deep, light] = alt ? ["#f4a5b4", "#d9798d", "#ffe0e4"] : ["#8fc7b2", "#66a08c", "#cdeadd"];
  return (
    <>
      <Live box={[-58, -112, 26, 48]} at={[-46, -66]} move="puff" lead>
        <path d="M-47-68C-54-74-40-80-47-88-53-95-42-99-45-106" fill="none" stroke={p.ink} strokeWidth="6" strokeLinecap="round" opacity=".5" />
        <path d="M-47-68C-54-74-40-80-47-88-53-95-42-99-45-106" fill="none" stroke={p.t("#ffffff")} strokeWidth="3.600" strokeLinecap="round" />
      </Live>
      <Pic>
        <Glow p={p} y={-38} s={54} much={0.26} />
        <Shade p={p} w={50} h={6} />
        <path d="M34-54C58-62 60-22 36-16" fill="none" stroke={p.ink} strokeWidth="11" strokeLinecap="round" />
        <path d="M34-54C58-62 60-22 36-16" fill="none" stroke={p.t(one)} strokeWidth="7" strokeLinecap="round" />
        <path d="M-32-24C-44-28-42-52-54-62L-43-66C-34-58-34-46-28-44Z" fill={p.t(one)} {...p.line} strokeWidth="2" />
        <path d="M-30 4C-48-10-46-58-18-66H18C46-58 48-10 30 4 16 9-16 9-30 4Z" fill={p.t(one)} {...p.line} strokeWidth="2" />
        <path d="M23-64C46-54 47-10 30 4 24 6 18 7 12 7.300 34-8 36-44 23-64Z" fill={p.t(deep)} opacity=".7" />
        <path d="M-33-42C-31-50-27-55-21-58" fill="none" stroke={p.t(light)} strokeWidth="4" strokeLinecap="round" />
        <path d="M-23-66C-20-80 20-80 23-66 14-62-14-62-23-66Z" fill={p.t(deep)} {...p.line} strokeWidth="2" />
        <path d="M0-76V-80" {...p.line} strokeWidth="5" />
        <path d={heartAt(0, -85, 1.25)} fill={p.t("#d6304f")} {...p.line} />
        <path d="M-23-51H23V-32H-23Z" fill={p.t("#fffaf2")} {...p.line} strokeWidth="1.900" />
        <Num text={n} x={0} y={-34.500} h={14} most={38} fill={p.t(alt ? "#a81e3b" : "#3a7055")} />
        <path d="M-10 7V-13C-10-25 10-25 10-13V7Z" fill={p.t("#8f1c36")} {...p.line} />
        <path d={heartAt(0, -10, 0.7)} fill={p.on(0) ? "#ffdb7d" : p.t("#ffd3da")} />
        {[-22, 22].map((x, i) => <g key={x}><circle cx={x} cy="-18" r="7" fill={lamp(p, i)} {...p.line} /><path d={`M${x - 7}-18h14M${x}-25v14`} {...p.thin} /></g>)}
        <Bush p={p} season="summer" x={-38} y={6} s={0.56} />
        <Roses p={p} at={[[34, 4, 3], [40, 5, 3.400], [28, 6.500, 2.600]]} />
      </Pic>
    </>
  );
}

// ---------- 800: the rocket ----------
function Rocket({ p, n, alt }) {
  const one = alt ? "#8f78c9" : "#d6304f";
  const body = "M0-112C16-98 22-78 21-52 21-38 18-26 14-18H-14C-18-26-21-38-21-52-22-78-16-98 0-112Z";
  return (
    <>
      <Pic>
        <Shade p={p} w={44} h={6} />
        <path d="M-40 6C-40-4 40-4 40 6 24 9-24 9-40 6Z" fill={p.t("#d9c9d6")} {...p.line} />
        <path d="M34 3V-74M46 3V-74M34-74 46-60M34-60 46-46M34-46 46-32M34-32 46-18M34-18 46-4" fill="none" stroke={p.ink} strokeWidth="4.400" strokeLinecap="round" />
        <path d="M34 3V-74M46 3V-74M34-74 46-60M34-60 46-46M34-46 46-32M34-32 46-18M34-18 46-4" fill="none" stroke={p.t("#f0b84c")} strokeWidth="1.900" strokeLinecap="round" />
        <path d="M46-74C54-74 54-66 50-66" fill="none" {...p.line} />
        <path d="M20-56H34" {...p.line} strokeWidth="4.600" />
        <path d="M20-56H34" stroke={p.t("#f0b84c")} strokeWidth="2" />
      </Pic>
      <Live box={[-40, -114, 80, 122]} at={[0, 0]} move="hum" lead>
        <path d="M-18-34C-32-28-36-12-34 0L-14-12ZM18-34C32-28 36-12 34 0L14-12Z" fill={p.t(one)} {...p.line} strokeWidth="2" />
        <path d="M-10-18-13-8H13L10-18Z" fill={p.t("#5a4a6b")} {...p.line} />
        <path d={body} fill={p.t("#fffaf2")} {...p.line} strokeWidth="2" />
        <path d="M7-105C18-92 22-74 21-52 21-38 18-26 14-18H5C12-36 14-82 7-105Z" fill={p.t("#e6d8df")} />
        <path d="M0-112C8-105 13.500-96.500 17-87 8-83-8-83-17-87-13.500-96.500-8-105 0-112Z" fill={p.t(one)} />
        <path d={body} fill="none" {...p.line} strokeWidth="2" />
        <circle cx="0" cy="-67" r="10" fill={lamp(p, 0, "#bfe3f2")} {...p.line} strokeWidth="2" />
        <path d="M-6-60C-7-68-1-69-1-61ZM0-60C0-69 7-68 6-60Z" fill={p.t("#46304a")} opacity=".7" />
        <path d="M-6.500-71C-5-73.500-3-74.500-1-74.700" fill="none" stroke="#fff" strokeWidth="1.900" strokeLinecap="round" />
        <path d="M-23-48H23V-31H-23Z" fill={p.t("#fff1cf")} {...p.line} strokeWidth="1.900" />
        <Num text={n} x={0} y={-33.500} h={12.500} most={38} fill={p.t(alt ? "#5a4a8a" : "#c32344")} />
      </Live>
      <Pic>
        <path d="M-32 6C-38 0-28-7-22-3-18-9-6-8-4-3 2-8 14-8 16-2 24-7 34 0 28 6 12 9-16 9-32 6Z" fill={p.t("#ffffff")} {...p.line} />
      </Pic>
    </>
  );
}

// ---------- the halves: a half moon, and a swing for two ----------
export function HalfMoon({ p, n = 0 }) {
  const gold = p.lit > 0.3 && !p.mist ? "#ffe08f" : p.t("#f7ca75");
  return (
    <>
      <Pic>
        <Glow p={p} y={-60} s={52} much={0.42} />
        <Shade p={p} w={42} h={5} />
        <path d="M14-110C-22-114-46-88-46-58-46-28-22-4 12-7-8-18-18-36-18-58S-8-100 14-110Z" fill={gold} {...p.line} strokeWidth="2.200" />
        <path d="M-6-105C-28-98-39-80-39-59-39-46-35-34-27-25" fill="none" stroke={p.t("#fff6dc")} strokeWidth="4" strokeLinecap="round" />
        <path d="M-30-62q4 3.600 8 0" fill="none" {...p.line} strokeWidth="2.200" />
        <path d="M-25-49q2.500 2 5-.500" fill="none" {...p.line} strokeWidth="1.900" />
        <path d="M-31-53h.01" stroke={p.t("#f58a8f")} strokeWidth="6" strokeLinecap="round" />
        <path d="M-44 7C-54 5-52-7-42-6-40-17-24-18-20-9-12-17 4-15 6-7 14-14 30-10 28-1 38-2 40 7 30 7Z" fill={p.t("#fffdf9")} {...p.line} strokeWidth="2" />
        <path d="M-34 0c5 2 10 2 14-1M-4 1c5 2 11 2 15-1" fill="none" stroke={p.t("#e2d5e6")} strokeWidth="2.600" strokeLinecap="round" />
      </Pic>
      <Live box={[-4, -110, 56, 92]} at={[18, -108]} move="swing" lead>
        <path d="M12-109 4-34M14-109 40-34" fill="none" stroke={p.ink} strokeWidth="3.600" strokeLinecap="round" />
        <path d="M12-109 4-34M14-109 40-34" fill="none" stroke={p.t("#c32344")} strokeWidth="1.500" strokeLinecap="round" />
        <path d="M2-48H42V-36H2Z" fill={p.t("#dba873")} {...p.line} />
        <path d="M15-48V-36M28.500-48V-36" {...p.thin} />
        <path d="M-1-34H45V-28H-1Z" fill={p.t("#c98f5c")} {...p.line} strokeWidth="1.900" />
        <path d="M7-34C5-42 9-45 14-43 19-45 21-41 20-34Z" fill={p.t("#d6304f")} {...p.thin} />
        <path d="M24-34C23-41 26-45 31-43 36-45 38-40 37-34Z" fill={p.t("#8f78c9")} {...p.thin} />
      </Live>
      <Pic>
        <path d="M14 7V-14H48V7Z" fill={p.t("#fffaf2")} {...p.line} strokeWidth="1.900" />
        <Num text={n ? `${n}½` : "½"} x={31} y={4} h={14} most={28} fill={p.t("#a86512")} />
      </Pic>
      <Live box={[34, -106, 16, 16]} at={[42, -98]} move="shine">
        <path d="M42-106 44.200-100.200 50-98 44.200-95.800 42-90 39.800-95.800 34-98 39.800-100.200Z" fill={p.on(0) ? "#ffe9a8" : p.t("#f0b84c")} {...p.thin} />
      </Live>
    </>
  );
}

const HUNDREDS = [Balloon, Lighthouse, Fountain, Glasshouse, Bells, Train, Teapot, Rocket];
const which = (n) => Math.round(n / 100) - 1 - Math.floor(n / 1000); // (the thousands have their own)
export function Hundred({ n, ...all }) {
  const i = which(n);
  const One = HUNDREDS[i % HUNDREDS.length];
  return <One {...all} n={n.toLocaleString("en-GB")} alt={Math.floor(i / HUNDREDS.length) % 2 === 1} />;
}
export const movesLike = (n) => ["up", "beam", "water", "flutter", "ring", "puff", "puff", "up"][which(n) % HUNDREDS.length];
