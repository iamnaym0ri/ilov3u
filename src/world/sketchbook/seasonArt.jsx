// A small drawing beside each month in the album (Album.jsx), painted once (_solo/paint.jsx): always two of something, light from
// above left, every line in a deep tone of the thing's own colour. Pure art: no hooks, no filter.
export const SEASON_BOX = [0, 0, 84, 64];

const Lit = ({ id, c, cx = 0.34, cy = 0.28, r = 0.85 }) => <radialGradient id={id} cx={cx} cy={cy} r={r}>{c.map((tone, i) => <stop key={i} offset={i / (c.length - 1)} stopColor={tone} />)}</radialGradient>;
const Down = ({ id, c, x2 = 0, y2 = 1 }) => <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>{c.map((tone, i) => <stop key={i} offset={i / (c.length - 1)} stopColor={tone} />)}</linearGradient>;
/** What a thing throws on the paper it's painted on. */
const Lies = ({ x, y, rx, ry = 2.4 }) => (
  <g fill="#5a2a34">
    <ellipse cx={x} cy={y} rx={rx * 1.12} ry={ry * 1.3} opacity="0.07" />
    <ellipse cx={x} cy={y} rx={rx} ry={ry} opacity="0.1" />
    <ellipse cx={x} cy={y - 0.2} rx={rx * 0.78} ry={ry * 0.62} opacity="0.14" />
  </g>
);
const line = (stroke, strokeWidth = 0.9) => ({ fill: "none", stroke, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round" });
const HEART = "M0 5.200C-3.800 2.600-5.800.6-5.800-1.900-5.800-3.800-4.400-5-2.800-5-1.600-5-.5-4.300 0-3.200.5-4.300 1.600-5 2.800-5 4.400-5 5.800-3.800 5.800-1.900 5.800.6 3.800 2.600 0 5.200Z";

function January() {
  const mitten = "M-7.500-9C-8.800 0-9.600 7-8.300 12.500-7 18.200 5.600 18.400 7.400 12.500 7.900 10.600 8 8.600 8 6.600 10.400 8 13.600 7.200 14.400 4.400 15.200 1.400 12.600-1.200 9.600-1.400 8.400-1.500 7.900-2.600 7.700-4L7-9Z";
  const one = (tone, deep, x, turn, flip) => (
    <g transform={`translate(${x} 36) rotate(${turn}) scale(${flip} 1)`}>
      <path d={mitten} fill="#5a2a34" opacity="0.14" transform="translate(1.300 1.800)" />
      <path d={mitten} fill={`url(#${tone})`} stroke={deep} strokeWidth="0.9" strokeLinejoin="round" />
      {[-4.500, -1, 2.500, 5].map((dx) => <path key={dx} d={`M${dx}-7C${dx - 0.6} 1 ${dx - 0.6} 8 ${dx - 0.2} 14.500`} {...line(deep, 0.45)} strokeDasharray="1.300 1.100" opacity="0.5" />)}
      <path d="M-6.600-7C-7.600 1-8.200 7-7.200 11.500" {...line("#fff", 1)} opacity="0.55" />
      <g transform="translate(-.6 4.500) scale(.72)"><path d={HEART} fill="#fff6ec" stroke={deep} strokeWidth="0.6" /></g>
      <path d="M-8.600-16.500C-3-17.700 3.500-17.700 8.200-16.500 9.200-14 9.200-11 8.200-8.700 3-7.700-3-7.700-8.500-8.700-9.500-11-9.500-14-8.600-16.500Z" fill="#fff3e6" stroke={deep} strokeWidth="0.8" />
      {[-6, -3.500, -1, 1.500, 4, 6.400].map((dx) => <path key={dx} d={`M${dx}-16.600C${dx - 0.5}-14 ${dx - 0.5}-11 ${dx}-8.600`} {...line("#d8b7a0", 0.8)} />)}
    </g>
  );
  return (
    <g>
      <defs><Lit id="a" c={["#f0748a", "#d23a57", "#a21c3c"]} /><Lit id="b" c={["#a9c6ea", "#6f94c9", "#456aa3"]} /></defs>
      <path d="M22 20.500C22 9 33 5 41.500 6.500 51 5 62 9 62 20.500" {...line("#8a1430", 1.900)} />
      <path d="M22 20.500C22 9 33 5 41.500 6.500 51 5 62 9 62 20.500" {...line("#d8415c", 1.100)} strokeDasharray="1.700 0.7" />
      <circle cx="41.700" cy="4.900" r="3" fill="#d9a56c" stroke="#8a5a34" strokeWidth="0.7" /><circle cx="40.900" cy="4.100" r="1" fill="#f8dfba" />
      {one("a", "#7d1230", 23, 7, -1)}
      {one("b", "#33507f", 61, -7, 1)}
    </g>
  );
}

function February() {
  const heart = "M0 15.500C-11 8-17 2-17-5.500-17-11.500-13-15-8.400-15-4.500-15-1.300-12.700 0-9.300 1.300-12.700 4.500-15 8.400-15 13-15 17-11.500 17-5.500 17 2 11 8 0 15.500Z";
  const cookie = (x, y, turn, icing, deep, dots) => (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d={heart} fill="#5a2a34" opacity="0.15" transform="translate(1.500 2.300) scale(1.02)" />
      <path d={heart} fill="#a8683a" transform="translate(.4 1.300)" />
      <path d={heart} fill="url(#dough)" stroke="#9a5a2e" strokeWidth="0.7" />
      <path d="M0 11.300C-8.700 5.200-13.200.4-13.200-5-13.200-9-10.700-11.400-7.700-11.300-4.200-11.200-1.400-8.600 0-4.900 1.400-8.600 4.200-11.200 7.700-11.300 10.700-11.400 13.200-9 13.200-5 13.200.4 8.700 5.200 0 11.300Z" fill={`url(#${icing})`} stroke={deep} strokeWidth="0.55" />
      <path d="M-11.300-6C-11-8.300-9.500-9.600-7.500-9.500" {...line("#fff", 1.400)} opacity="0.85" />
      {dots}
    </g>
  );
  return (
    <g>
      <defs><Lit id="dough" c={["#fbdca6", "#eebc7a", "#d5964f"]} /><Lit id="rose" c={["#fbd0d8", "#f3a3b4", "#e07f98"]} /><Lit id="red" c={["#ee6a80", "#d23a57", "#ae2042"]} /></defs>
      {cookie(57, 27, 13, "rose", "#c25f7b", [[-7, -3], [-3, 3], [3, 5], [7, -1], [6, -7], [1, -1], [-6, -8]].map(([x, y], i) => <path key={i} d={`M${x} ${y}l${[1.600, 0.3, -1.300, 1.200, 0.6, -1, 1.400][i]} ${[0.7, 1.700, 1, -1.200, 1.600, 1.300, -0.7][i]}`} {...line(["#fff", "#c32344", "#fff3c9", "#8a6bd0", "#fff", "#c32344", "#8a6bd0"][i], 1.300)} />))}
      {cookie(29, 33, -11, "red", "#8a1430", <g><path d="M-9.500-2.500C-7-5-4.500 0-2 -2.500S3-5 5-2.500 8.500-2 9.800-3.500" {...line("#fff3ec", 1.300)} /><path d="M-6 2.500C-4 .8-2.500 4.300 0 2.300S4 1 5.700 2.200" {...line("#fff3ec", 1.300)} /></g>)}
      {[[49, 50, 1.200], [53.500, 52, 0.8], [45.500, 53, 0.7], [57, 49.500, 0.6]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#dfa35f" stroke="#9a5a2e" strokeWidth="0.35" />)}
    </g>
  );
}

function March() {
  const crocus = (x, turn, high, a, deep) => (
    <g transform={`translate(${x} 53) rotate(${turn})`}>
      <path d={`M0 0C-.6 ${-high * 0.4} -.4 ${-high * 0.7} 0 ${-high}`} {...line("#d9e2c2", 3)} />
      <path d={`M0 0C-.6 ${-high * 0.4} -.4 ${-high * 0.7} 0 ${-high}`} {...line("#8aa36a", 0.5)} transform="translate(1.300 0)" />
      <g transform={`translate(0 ${-high})`}>
        <path d="M-1-1C-9-4-10.500-13-6.500-19.500-1.500-16-.5-8-.2-1Z" fill={`url(#${a})`} stroke={deep} strokeWidth="0.7" />
        <path d="M1-1C9-4 10.500-13 6.500-19.500 1.500-16 .5-8 .2-1Z" fill={`url(#${a})`} stroke={deep} strokeWidth="0.7" />
        <path d="M-.7-13V-19M.8-13V-18.400" {...line("#f0a52e", 1.500)} />
        <path d="M0 1.500C-6.500-2-7-11 0-18 7-11 6.500-2 0 1.500Z" fill={`url(#${a}2)`} stroke={deep} strokeWidth="0.8" />
        <path d="M0-1C-.3-6-.2-10 0-14M-2.200-2.500C-3.500-6-3.200-9-2-12M2.200-2.500C3.500-6 3.200-9 2-12" {...line(deep, 0.4)} opacity="0.6" />
        <path d="M-3.800-6C-3.800-9-2.500-12-1-14" {...line("#fff", 0.9)} opacity="0.7" />
      </g>
    </g>
  );
  return (
    <g>
      <defs><Down id="a" c={["#b79aec", "#8d69cf"]} /><Down id="a2" c={["#d9c6fa", "#a585e2", "#8a64cc"]} /><Down id="b" c={["#fbe6a4", "#eebb45"]} /><Down id="b2" c={["#fff3cd", "#f8d472", "#e6ab33"]} /><Down id="leaf" c={["#a9c57f", "#5f8a4a"]} /></defs>
      <Lies x={42} y={55} rx={27} ry={3} />
      {[["M33 54C30 44 24 37 17 34 20 42 25 50 30 54.500Z", 0], ["M50 54C54 45 60 39 67 37 63 45 58 51 53 54.500Z", 1], ["M40 54C40 46 42 39 45 33 46 41 45 49 43 54.500Z", 2]].map(([d, i]) => <g key={i}><path d={d} fill="url(#leaf)" stroke="#456a35" strokeWidth="0.7" /><path d={["M31 53C28 45 24 39 19 36", "M52 53C55 46 60 41 65 39", "M41.800 53C42 46 43.500 40 44.800 36"][i]} {...line("#e6f0cf", 0.8)} /></g>)}
      {crocus(34, -9, 22, "a", "#5c3f9c")}
      {crocus(52, 8, 16, "b", "#a56f17")}
      <path d="M22 55C26 51.500 32 52.500 36 53.500 40 51.500 47 52 50 53.500 55 51.500 61 53 64 55 52 57.500 33 57.500 22 55Z" fill="#a9794f" stroke="#744c2c" strokeWidth="0.6" />
      <path d="M28 54.500l1.500-.5M39 55l2 .1M51 55.200l1.600-.6M57 54.800l1 .3" {...line("#dcb58c", 0.9)} />
    </g>
  );
}

function April() {
  const boot = "M-7.500-20C-3-21 3-21 7-20 7-12 6.700-5 7.200.5 10.500 2 16.500 3 17.500 8.300 17.900 10.500 17.600 12 17 13.200H-7.700C-8.600 2-8.200-9-7.500-20Z";
  const one = (x, y, k, tone, deep, sole) => (
    <g transform={`translate(${x} ${y}) scale(${k} ${Math.abs(k)})`}>
      <path d={boot} fill={`url(#${tone})`} stroke={deep} strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M-8.300 12.700H17.500C18 14.500 17.800 15.800 17.200 16.800H-7.900C-8.600 15.500-8.700 14-8.300 12.700Z" fill={sole} stroke={deep} strokeWidth="0.8" />
      <path d="M-4 16.500V14.800M0 16.500V14.800M4 16.500V14.800M8 16.500V14.800M12 16.500V14.800" {...line(deep, 0.6)} />
      <path d="M-7.900-20.300C-3-21.600 3-21.600 7.400-20.300 7.700-18.700 7.600-17.400 7.400-16.200 3-15-3-15-8-16.200-8.200-17.500-8.200-19-7.900-20.300Z" fill={sole} stroke={deep} strokeWidth="0.7" />
      <ellipse cx="-.3" cy="-20.200" rx="6.200" ry="1.300" fill={deep} opacity="0.75" />
      <path d="M-5.300-13C-6-6-6-1-5.700 7" {...line("#fff", 1.700)} opacity="0.7" />
      <path d="M10 5.500C12.500 6 14.500 7 15 9" {...line("#fff", 1.100)} opacity="0.55" />
      <g transform="translate(1.500 -4) scale(.5)"><path d={HEART} fill="#fff6ec" opacity="0.92" /></g>
    </g>
  );
  const daisy = (x, y, r) => (
    <g key={x} transform={`translate(${x} ${y})`}>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((turn) => <ellipse key={turn} cx="0" cy={-r * 0.68} rx={r * 0.3} ry={r * 0.5} fill="#fffdf6" stroke="#c9a9a0" strokeWidth="0.4" transform={`rotate(${turn})`} />)}
      <circle r={r * 0.34} fill="#f3b53a" stroke="#b27512" strokeWidth="0.4" />
    </g>
  );
  return (
    <g>
      <defs><Down id="red" x2={1} y2={0.4} c={["#ef6d82", "#d23a57", "#a71f40"]} /><Down id="sun" x2={1} y2={0.4} c={["#ffe594", "#f5bf45", "#d99523"]} /></defs>
      <Lies x={27} y={57} rx={15} /><Lies x={57} y={57.500} rx={15} />
      <path d="M57 25C57 17 54 13 52 9M60 25C61 18 64 15 67 13M58.500 25C59 17 60 12 60 7" {...line("#6f9a52", 1.200)} />
      <path d="M56.500 18C53 17 51 18 50 20 53 21 55.500 20.500 56.700 19ZM62 18C65 18.500 67 20 67.500 22 65 22.500 62.500 21 61.700 19.500Z" fill="#93b96d" stroke="#4f7a3a" strokeWidth="0.5" />
      {daisy(51.500, 8, 4.600)}{daisy(67.500, 11.500, 4.200)}{daisy(60, 5.500, 4.600)}
      {one(57, 41, 1, "sun", "#9c6410", "#fff0c4")}
      {one(28, 40.500, -1, "red", "#7d1230", "#f8b9bf")}
    </g>
  );
}

function May() {
  const tulip = (x, y, turn, tone, deep) => (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d="M-6-13C-10.500-8-9 0-3 2.500L0 0Z" fill={`url(#${tone})`} stroke={deep} strokeWidth="0.7" />
      <path d="M6-13C10.500-8 9 0 3 2.500L0 0Z" fill={`url(#${tone})`} stroke={deep} strokeWidth="0.7" />
      <path d="M0 3.500C-7.500 2-7-8 0-15.500 7-8 7.500 2 0 3.500Z" fill={`url(#${tone}2)`} stroke={deep} strokeWidth="0.85" />
      <path d="M0 1C-.4-4-.3-8 0-12M-2.600 0C-4-4-3.200-7-2-10M2.600 0C4-4 3.200-7 2-10" {...line(deep, 0.4)} opacity="0.55" />
      <path d="M-4-3C-4-6.500-2.700-9-1.300-11.300" {...line("#fff", 1)} opacity="0.7" />
    </g>
  );
  return (
    <g>
      <defs><Down id="a" c={["#ea6780", "#bd2a4a"]} /><Down id="a2" c={["#f9a3b0", "#e2556f", "#c02c4c"]} /><Down id="b" c={["#fcdc9b", "#f0b14c"]} /><Down id="b2" c={["#fff0c9", "#fbcf7c", "#eaa53f"]} /><Down id="leaf" x2={1} c={["#b4cf8b", "#6b9650"]} /></defs>
      <g transform="translate(1.500 2)" opacity="0.13"><path d="M29 17C34 32 41 45 46 57M56 16C50 32 43 45 37 57" {...line("#5a2a34", 2.600)} /></g>
      <path d="M43 46C52 42 61 33 63.500 23 53 27 44.500 35 42 46Z" fill="url(#leaf)" stroke="#456a35" strokeWidth="0.75" /><path d="M43.500 44C49 38 56 31 61.500 26" {...line("#e9f3d3", 0.8)} />
      <path d="M40 45C31 42 22 35 19 26 29 28 38 35 41 45Z" fill="url(#leaf)" stroke="#456a35" strokeWidth="0.75" /><path d="M39.500 43.500C34 38 27 32 21.500 28.500" {...line("#e9f3d3", 0.8)} />
      <path d="M29 17C34 32 41 45 48 60" {...line("#4c7638", 2.900)} /><path d="M29 17C34 32 41 45 48 60" {...line("#9dbf74", 1.500)} />
      <path d="M56 16C50 32 43 45 36 60" {...line("#4c7638", 2.900)} /><path d="M56 16C50 32 43 45 36 60" {...line("#9dbf74", 1.500)} />
      {tulip(28, 16.500, -15, "a", "#7d1230")}
      {tulip(56.500, 16, 15, "b", "#a56a14")}
      {/* the thread they're tied with */}
      <path d="M38.200 46.500C40.500 48.500 44 48.500 46.300 46.300M37.700 48.800C40.500 50.800 44.500 50.700 47.200 48.400" {...line("#8a1430", 1.900)} />
      <path d="M38.200 46.500C40.500 48.500 44 48.500 46.300 46.300M37.700 48.800C40.500 50.800 44.500 50.700 47.200 48.400" {...line("#d8415c", 1.100)} />
      <path d="M42 48.500C35 41 27.500 45 30.500 49.500 32.500 52 39 50.500 42 48.500 45 50.800 52 52.300 53.700 49.700 56.500 45.500 49 41.300 42 48.500ZM42 48.500C39 52 35.500 53.500 32.500 58.500M42 48.500C45 52 49 53 51.500 57.500" {...line("#8a1430", 2)} />
      <path d="M42 48.500C35 41 27.500 45 30.500 49.500 32.500 52 39 50.500 42 48.500 45 50.800 52 52.300 53.700 49.700 56.500 45.500 49 41.300 42 48.500ZM42 48.500C39 52 35.500 53.500 32.500 58.500M42 48.500C45 52 49 53 51.500 57.500" {...line("#d8415c", 1.200)} />
      <circle cx="42" cy="48.500" r="1.900" fill="#d8415c" stroke="#8a1430" strokeWidth="0.6" />
    </g>
  );
}

function June() {
  const seeds = [[-6, -4], [0, -5.500], [6, -4], [-8, 1], [-3, 0], [3, 0], [8, 1], [-5.500, 5.500], [0, 5], [5.500, 5.500], [-2.700, 10], [2.700, 10]];
  const berry = (x, y, k, turn) => (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
      <path d="M0 18C-7 16-13.500 7-13-1.500-12.600-8-6.500-10.500 0-9.500 6.500-10.500 12.600-8 13-1.500 13.500 7 7 16 0 18Z" fill="url(#berry)" stroke="#8a1430" strokeWidth="0.95" />
      {seeds.map(([sx, sy], i) => <g key={i} transform={`translate(${sx} ${sy}) rotate(${sx * -2})`}><ellipse cx="0" cy=".2" rx="1.050" ry="1.500" fill="#8f1433" opacity="0.65" /><ellipse rx=".75" ry="1.200" fill="#ffe08e" /></g>)}
      <path d="M-10.300-1C-10.200-4-8.500-6.300-5.500-7" {...line("#fff", 1.700)} opacity="0.75" />
      <path d="M0-10C-4-7-7-6-10.500-6.500-9-9.500-6.500-11.500-3.500-12-6-13.500-7-15.500-7-17.500-4-17-1.500-15 0-12.300 1.500-15 4-17 7-17.500 7-15.500 6-13.500 3.500-12 6.500-11.500 9-9.500 10.500-6.500 7-6 4-7 0-10Z" fill="url(#leaf)" stroke="#456a35" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M0-11C-3-9.500-5.500-8.500-8-8M0-11C3-9.500 5.500-8.500 8-8" {...line("#e6f0cf", 0.7)} />
    </g>
  );
  return (
    <g>
      <defs><Lit id="berry" c={["#fb8f97", "#e0344f", "#ab1837"]} /><Lit id="leaf" c={["#c0da95", "#83ab5d", "#5a8544"]} /></defs>
      <Lies x={29} y={56} rx={14} /><Lies x={56} y={57} rx={11} />
      <path d="M31 21C33 12 40 6 48 5.500 54 10 58 17 57.500 26" {...line("#4c7638", 2.200)} /><path d="M31 21C33 12 40 6 48 5.500 54 10 58 17 57.500 26" {...line("#a3c37b", 1.100)} />
      <path d="M48 5.500C52 1.500 59 1.500 64 4.500 61 9.500 53.500 10.500 48 5.500Z" fill="url(#leaf)" stroke="#456a35" strokeWidth="0.75" /><path d="M49.500 5.600C54 4.500 58 4.200 62 4.700" {...line("#e6f0cf", 0.7)} />
      {berry(29, 37, 1.050, 8)}
      {berry(57, 42, 0.82, -9)}
    </g>
  );
}

function July() {
  const lolly = (x, y, turn, tone, deep, more) => (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d="M-10-14C-10-24 10-24 10-14V13C10 15.500 9 16.500 6.500 16.500H-6.500C-9 16.500-10 15.500-10 13Z" fill="#5a2a34" opacity="0.13" transform="translate(1.600 2)" />
      <path d="M-2.600 15H2.600V27C2.600 30.400-2.600 30.400-2.600 27Z" fill="#eccb98" stroke="#99693a" strokeWidth="0.7" /><path d="M-.8 19V27M1 18.500V24" {...line("#c99a62", 0.5)} />
      <path d="M-2.600 16.600H2.600V19H-2.600Z" fill="#99693a" opacity="0.45" />
      <path d="M-10-14C-10-24 10-24 10-14V13C10 15.500 9 16.500 6.500 16.500H-6.500C-9 16.500-10 15.500-10 13Z" fill={`url(#${tone})`} stroke={deep} strokeWidth="0.9" />
      {more}
      <path d="M-4.300-12.500V9M4.300-12.500V9" {...line(deep, 2.600)} opacity="0.17" /><path d="M-3.300-12.500V9M5.300-12.500V9" {...line("#fff", 0.8)} opacity="0.55" />
      <path d="M-7.900-13C-7.700-17-5.700-19-3-19.900" {...line("#fff", 1.500)} opacity="0.85" />
    </g>
  );
  return (
    <g>
      <defs><Down id="pink" x2={1} c={["#fdc0c9", "#f07f95", "#d4526f"]} /><Down id="mint" x2={1} c={["#e0f3dc", "#a5d5b4", "#6fae8d"]} /></defs>
      {lolly(55, 31, 14, "mint", "#3f7c62", <g>{[[-6, -7], [1, -10], [6.500, -3], [-1, 1], [-7, 6], [5, 9], [0, 12]].map(([x, y], i) => <path key={i} d={`M${x} ${y}l1.500.4-.3 1.700-1.600-.5Z`} fill="#5b3526" />)}</g>)}
      {lolly(29, 31, -11, "pink", "#96284a", <g><path d="M-10-3C-6-.5-3-5 0-2.500S6-5.500 10-2.500V-14C10-24-10-24-10-14Z" fill="#d23a57" opacity="0.9" /><path d="M-10-3C-6-.5-3-5 0-2.500S6-5.500 10-2.500" {...line("#fbd0d8", 0.9)} /></g>)}
      <path d="M20 47.500C19.400 49 18.800 50 19.900 50.900 21 50 20.600 49 20 47.500Z" fill="#ef8197" stroke="#96284a" strokeWidth="0.45" />
    </g>
  );
}

function August() {
  const shell = (x, y, k, turn, tone, deep) => (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
      <path d="M-5 13.500C-8.500 13-8.500 17.300-5.300 17.500H5.300C8.500 17.300 8.500 13 5 13.500Z" fill={`url(#${tone})`} stroke={deep} strokeWidth="0.85" />
      <path d="M0 16C-6 13-17 5-17.500-4-15.500-7.500-13-8-11.500-7.500-11-12-7.500-14-5-13-3.500-16.500 3.500-16.500 5-13 7.500-14 11-12 11.500-7.500 13-8 15.500-7.500 17.500-4 17 5 6 13 0 16Z" fill={`url(#${tone})`} stroke={deep} strokeWidth="0.95" strokeLinejoin="round" />
      <path d="M0 15C-6 8-10.500 0-11.500-7.300M0 15C-3 6-5-3-5-12.800M0 15C3 6 5-3 5-12.800M0 15C6 8 10.500 0 11.500-7.300" {...line(deep, 0.75)} opacity="0.75" />
      <path d="M-1 13C-5 5-7.700-2-8.300-9.500M.6 12C.3 4 .1-4 .2-13.500M3 11C6 4 8-2 8.700-9.500M-3.500 12C-9 7-13 1.500-14.600-4.500" {...line("#fff", 1)} opacity="0.65" />
      <path d="M-14.500-1C-7-5.500 7-5.500 14.500-1M-10.500 5.500C-5 2 5 2 10.500 5.500" {...line(deep, 0.55)} opacity="0.35" />
    </g>
  );
  return (
    <g>
      <defs><Lit id="a" cy={0.9} cx={0.5} r={1} c={["#fff1e4", "#f9b8a5", "#ea7f78"]} /><Lit id="b" cy={0.9} cx={0.5} r={1} c={["#fffaf0", "#d8c6f2", "#ab8fdc"]} /><Lit id="pearl" c={["#fff", "#f6e6ea", "#cbb0bd"]} /><Lit id="sand" cx={0.4} cy={0.2} c={["#fdebc8", "#f0d3a0", "#dcb67b"]} /></defs>
      <path d="M8 55C16 49.500 26 51.500 34 50.500 45 48.500 60 49 76 54.500 70 60.500 18 61.500 8 55Z" fill="url(#sand)" />
      {[[15, 55.500], [23, 57.500], [36, 56.500], [47, 58], [56, 56], [66, 57], [71, 54.500], [41, 54]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={0.45 + (i % 3) * 0.12} fill="#a87a42" opacity="0.7" />)}
      <Lies x={31} y={53.500} rx={17} ry={2.200} /><Lies x={60} y={54.500} rx={12} ry={1.900} />
      {shell(59, 39, 0.76, 13, "b", "#6a4bab")}
      {shell(30, 33.500, 1.130, -9, "a", "#a8443f")}
      <circle cx="46.500" cy="54" r="3.100" fill="url(#pearl)" stroke="#a88595" strokeWidth="0.5" /><circle cx="45.500" cy="53" r=".9" fill="#fff" />
    </g>
  );
}

function September() {
  return (
    <g>
      <defs><Lit id="apple" c={["#fb9a8c", "#d93a4c", "#9c1a35"]} /><Lit id="pear" cx={0.36} cy={0.5} c={["#f7f0b0", "#d3d077", "#97a145"]} /><Down id="leaf" x2={1} c={["#b9d38f", "#648f4b"]} /></defs>
      <Lies x={29} y={57} rx={17} /><Lies x={58} y={57.500} rx={14} />
      {/* the pear */}
      <path d="M59 14C59 10 60 7 62.500 4.500" {...line("#5c3a20", 2.300)} /><path d="M59.200 13C59.300 10 60.300 7.500 62 5.700" {...line("#a87a4c", 0.8)} />
      <path d="M58.500 13C63.500 12.700 65.300 17 66 22.500 67 30 74 34 74 44 74 53 67.500 57.500 58.500 57.500S43 53 43 44C43 34 50.500 30.500 51.500 22.500 52.200 17 53.500 13.300 58.500 13Z" fill="url(#pear)" stroke="#68702a" strokeWidth="0.95" />
      {[[61, 24], [57, 31], [64, 34], [68, 42], [61, 41], [66, 49], [58, 48], [70, 47], [63, 29]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r=".5" fill="#6f7430" opacity="0.65" />)}
      <path d="M54.500 20C54.300 26 51 31 48.500 36" {...line("#fff", 1.700)} opacity="0.7" />
      {/* the apple before it */}
      <path d="M30 24C24 19 10 20 9.500 35 9 48 18 58.500 24.500 57.500 27 57 28.500 56.300 30 56.300S33 57 35.500 57.500C42 58.500 51 48 50.500 35 50 20 36 19 30 24Z" fill="#5a2a34" opacity="0.12" transform="translate(1.600 1.400)" />
      <path d="M30 24C24 19 10 20 9.500 35 9 48 18 58.500 24.500 57.500 27 57 28.500 56.300 30 56.300S33 57 35.500 57.500C42 58.500 51 48 50.500 35 50 20 36 19 30 24Z" fill="url(#apple)" stroke="#7a1430" strokeWidth="1" />
      <path d="M24 22.800C27 26.800 33 26.800 36 22.800 33.500 23.200 31.500 23 30 24 28.500 23 26.500 23.200 24 22.800Z" fill="#7a1430" opacity="0.7" />
      <path d="M30 25C30 20 29 16 26.500 13" {...line("#5c3a20", 2.300)} /><path d="M29.800 23C29.700 19.500 28.800 16.500 27.300 14.300" {...line("#a87a4c", 0.8)} />
      <path d="M30 18.500C33 11.500 40 9.500 47 11.500 44.500 18 37 21.500 30 18.500Z" fill="url(#leaf)" stroke="#456a35" strokeWidth="0.8" /><path d="M31.500 17.900C36 15.500 40 13.500 45 12.300M36 15.700L36.500 18.300M40 13.900L41.500 16.200" {...line("#eaf4d4", 0.7)} />
      <path d="M13.500 36C13.300 30 15.500 26.500 19.500 25.500" {...line("#fff", 2)} opacity="0.8" />
      {[[20, 44], [27, 34], [36, 40], [41, 32], [33, 49], [24, 51], [43, 44], [35, 30]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r=".55" fill="#ffd9a8" opacity="0.8" />)}
    </g>
  );
}

function October() {
  const pumpkin = (x, y, k, turn) => (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
      <ellipse cx="-13" cy="1" rx="8.500" ry="13" fill="url(#side)" stroke="#9a4614" strokeWidth="0.8" />
      <ellipse cx="13" cy="1" rx="8.500" ry="13" fill="url(#side)" stroke="#9a4614" strokeWidth="0.8" />
      <ellipse cx="-7" cy=".5" rx="8.500" ry="14.200" fill="url(#rib)" stroke="#9a4614" strokeWidth="0.8" />
      <ellipse cx="7" cy=".5" rx="8.500" ry="14.200" fill="url(#rib)" stroke="#9a4614" strokeWidth="0.8" />
      <ellipse cx="0" cy=".8" rx="7.300" ry="14.700" fill="url(#rib)" stroke="#9a4614" strokeWidth="0.8" />
      <path d="M-3.500-9C-4.700-3-4.500 4-3.300 9M-11.500-8C-13.500-3-13.300 4-11.500 8M-18-5C-19-1-18.500 3-17.500 6" {...line("#ffe9c0", 1.300)} opacity="0.75" />
      <path d="M-8-12C-4-14.300 4-14.300 8-12 4-10.300-4-10.300-8-12Z" fill="#9a4614" opacity="0.45" />
      <path d="M-3.500-11.700C-1.500-14-2.500-18-5-20.500-3-22.500 0-22.500 1.500-21 1.500-17 2-14 4-11.700 1.500-10.600-1.500-10.600-3.500-11.700Z" fill="url(#stem)" stroke="#4c5c26" strokeWidth="0.8" />
      <path d="M-.7-12C0-15-.6-18-2.200-20.500" {...line("#dfe5b0", 0.7)} />
    </g>
  );
  return (
    <g>
      <defs><Lit id="rib" cx={0.4} cy={0.2} c={["#ffc983", "#f0923b", "#cc6620"]} /><Lit id="side" cx={0.45} cy={0.2} c={["#f7ae5e", "#dd7a2a", "#b1521a"]} /><Down id="stem" x2={1} c={["#b7c07a", "#71803a"]} /><Down id="leaf" x2={1} c={["#c3ce82", "#7d9446"]} /></defs>
      <Lies x={30} y={56} rx={23} ry={2.800} /><Lies x={64} y={57} rx={13} />
      <path d="M31 17C38 10 46 14 47 20 48 25 53 25 54 21" {...line("#5b7030", 1.700)} /><path d="M31 17C38 10 46 14 47 20 48 25 53 25 54 21" {...line("#a9bb68", 0.8)} />
      <path d="M44 12C47 6 54 4 60 6 60 12 54 17 46.500 15.500Z" fill="url(#leaf)" stroke="#4c5c26" strokeWidth="0.75" /><path d="M46 14C50 11 54 8.500 58 7.500M50.500 10.900L51 13.700" {...line("#eef2c9", 0.7)} />
      {pumpkin(30, 40, 1.120, -3)}
      {pumpkin(64, 47, 0.68, 6)}
    </g>
  );
}

function November() {
  const mug = (x, side, tone, deep, liquid) => (
    <g transform={`translate(${x} 41)`}>
      <path d={side > 0 ? "M12-7.500C21-9.500 22.500 5 11.500 6" : "M-12-7.500C-21-9.500-22.500 5-11.500 6"} {...line(deep, 4.400)} /><path d={side > 0 ? "M12-7.500C21-9.500 22.500 5 11.500 6" : "M-12-7.500C-21-9.500-22.500 5-11.500 6"} {...line(`url(#${tone})`, 2.800)} />
      <path d="M-13-12C-13 2-12 11-9.500 14.500-6 16.500 6 16.500 9.500 14.500 12 11 13 2 13-12Z" fill={`url(#${tone})`} stroke={deep} strokeWidth="0.95" />
      <ellipse cx="0" cy="-12" rx="13" ry="3.700" fill="#fff6ea" stroke={deep} strokeWidth="0.9" /><ellipse cx="0" cy="-11.600" rx="10.900" ry="2.600" fill={liquid} />
      <ellipse cx="-3.500" cy="-11.800" rx="2.600" ry="1.100" fill="#fffaf2" stroke="#d8b7a0" strokeWidth="0.35" /><ellipse cx="2.500" cy="-11.100" rx="2.400" ry="1" fill="#ffe3e6" stroke="#d8a7a7" strokeWidth="0.35" />
      <path d="M-10.300-6C-10.200 2-9.500 8-8 11.500" {...line("#fff", 1.700)} opacity="0.75" />
      <g transform="translate(1.500 3) scale(.78)"><path d={HEART} fill="#fff6ec" stroke={deep} strokeWidth="0.5" /></g>
    </g>
  );
  return (
    <g>
      <defs><Down id="a" x2={1} y2={0.3} c={["#f08296", "#d23a57", "#a71f40"]} /><Down id="b" x2={1} y2={0.3} c={["#bdd2ee", "#7d9fcf", "#4f74aa"]} /></defs>
      <Lies x={27} y={56.500} rx={16} /><Lies x={57} y={56.500} rx={16} />
      {/* what rises from both makes one heart */}
      <path d="M41.700 25C32 19 26.500 13.500 27.500 8 28.500 3 36.500 1.500 41.700 9 47 1.500 55 3 56 8 57 13.500 51.500 19 41.700 25Z" {...line("#e9c3bf", 3.200)} opacity="0.55" />
      <path d="M41.700 25C32 19 26.500 13.500 27.500 8 28.500 3 36.500 1.500 41.700 9 47 1.500 55 3 56 8 57 13.500 51.500 19 41.700 25Z" {...line("#c98f92", 0.9)} strokeDasharray="9 2.200 14 2.800" />
      {mug(27, -1, "a", "#7d1230", "#6e3a26")}
      {mug(57, 1, "b", "#33507f", "#6e3a26")}
    </g>
  );
}

function December() {
  const ball = (x, y, r, tone, deep, more) => (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#5a2a34" opacity="0.13" cx="1.600" cy="2" />
      <circle r={r} fill={`url(#${tone})`} stroke={deep} strokeWidth="0.95" />
      {more}
      <path d={`M${-r * 0.66} ${-r * 0.1}C${-r * 0.62} ${-r * 0.5} ${-r * 0.36} ${-r * 0.7} ${-r * 0.08} ${-r * 0.74}`} {...line("#fff", 1.700)} opacity="0.85" />
      <rect x="-2.700" y={-r - 3} width="5.400" height="3.800" rx="1" fill="url(#gold)" stroke="#8a6018" strokeWidth="0.6" /><path d={`M-1-${r + 2.500}V-${r - 0.4}M1-${r + 2.500}V-${r - 0.4}`} {...line("#8a6018", 0.4)} />
      <circle cy={-r - 4.300} r="1.500" {...line("#a87420", 0.9)} />
    </g>
  );
  const needles = [];
  for (let i = 0; i < 26; i++) {
    const t = i / 25, x = 5 + t * 73, y = 13 - Math.sin(t * 2.700) * 7 + t * 4, long = 7.500 + ((i * 7) % 5) * 0.7 - t * 2;
    needles.push(<path key={`u${i}`} d={`M${x} ${y}l${(long * 0.72).toFixed(1)} ${(-long * 0.62).toFixed(1)}`} {...line(i % 3 ? "#5d8a55" : "#3f6d47", 1.500)} />, <path key={`d${i}`} d={`M${x} ${y}l${(long * 0.8).toFixed(1)} ${(long * 0.52).toFixed(1)}`} {...line(i % 3 === 1 ? "#87ad6c" : "#4d7b4c", 1.500)} />);
  }
  return (
    <g>
      <defs><Lit id="red" c={["#fb8b98", "#d23349", "#9a1735"]} /><Lit id="cream" c={["#fffdf5", "#f7dfb8", "#d9aa6c"]} /><Down id="gold" x2={1} y2={0} c={["#ffe9a8", "#e0a93c", "#a8741c"]} /></defs>
      <path d="M2 14.500C20 2 48 5 80 15" {...line("#6a4527", 2.300)} /><path d="M2 14C20 1.500 48 4.500 80 14.500" {...line("#b08258", 0.8)} />
      {needles}
      <path d="M27 6.500C27.600 14 27.300 18 27 23.500M57 9.500C57.500 18 57.300 24 57 31.500" {...line("#8a1430", 1.300)} /><path d="M27 6.500C27.600 14 27.300 18 27 23.500M57 9.500C57.500 18 57.300 24 57 31.500" {...line("#e0566e", 0.6)} />
      {ball(27, 41, 13, "red", "#7a1230", <g><path d="M-12.600 2C-7 6.500 7 6.500 12.600 2M-12.300-3.500C-7 .8 7 .8 12.300-3.500" {...line("#ffd9a0", 0.9)} /><path d="M-9 2.500l1.500-3 1.500 4 1.500-3.200 1.500 4 1.500-3.500 1.500 3.500 1.500-4 1.500 3.200 1.500-4 1.500 3" {...line("#fff1dc", 0.8)} /></g>)}
      {ball(57, 47.500, 11, "cream", "#94622a", <g transform="translate(.4 1) scale(.86)"><path d={HEART} fill="#d23a57" stroke="#8a1430" strokeWidth="0.6" /></g>)}
    </g>
  );
}

const MONTHS = [January, February, March, April, May, June, July, August, September, October, November, December];
/** `month`: 0 to 11. */
export const SeasonArt = ({ month }) => MONTHS[month]();
/** A tone of its own for each month: the pen its name is underlined with. */
export const TONES = ["#7f9fce", "#e27a90", "#9c7bd6", "#e2a93c", "#7fa85e", "#dd5468", "#6fb394", "#ee8f7c", "#a4ad4e", "#dd8238", "#b8635a", "#4f8558"];
