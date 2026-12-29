// "look twice": every little thing in the pictures, drawn for this app as SVG strings (so a whole
// scene becomes one light image). Each drawing sits around (0, 0); `RADIUS` is how far it reaches,
// which is also how close a tap must land to count. One hand drew them all: a flat colour, the same
// colour in shade on the right, one light, and a wine outline.
const INK = "#46152a";
const O = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const T = `stroke="${INK}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"`;
const W = 'fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.75"';
const LEAF = 'stroke="#23573a" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"';
/** The side away from the light: the same shape again, a breath darker, cut by its own path. */
const shade = (d) => `<path d="${d}" fill="${INK}" opacity="0.13"/>`;
/** What it stands on is a little darker under it. */
const ground = (rx, y, x = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${(rx * 0.2).toFixed(1)}" fill="${INK}" opacity="0.13"/>`;

export const COLOURS = {
  lilac: "#b797ec",
  pink: "#f68fb0",
  peach: "#ffb07a",
  butter: "#fdcf5c",
  mint: "#8acf8c",
  sky: "#82b2f3",
  cream: "#fff0d6",
  rose: "#e2456a",
  plum: "#8a55b6",
  teal: "#5cc2b2",
  coral: "#f27763",
  grey: "#b6aec0",
};

const f = (n) => n.toFixed(1);
/** A star with soft tips, as one closed line. */
const starPath = (r, inner = r * 0.52) => {
  const at = (d, a) => [Math.cos(a) * d, Math.sin(a) * d];
  let d = "";
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2, step = Math.PI / 5;
    const [x1, y1] = at(inner, a - step), [cx, cy] = at(r * 1.12, a), [x2, y2] = at(inner, a + step);
    const near = (x, y) => [x + (cx - x) * 0.74, y + (cy - y) * 0.74];
    const [ax, ay] = near(x1, y1), [bx, by] = near(x2, y2);
    d += `${i ? "L" : "M"}${f(x1)} ${f(y1)}L${f(ax)} ${f(ay)}Q${f(cx)} ${f(cy)} ${f(bx)} ${f(by)}L${f(x2)} ${f(y2)}`;
  }
  return `${d}Z`;
};
const heartPath = (s) => `M0 ${f(6.5 * s)}C${f(-9 * s)} ${f(1 * s)} ${f(-9.5 * s)} ${f(-5 * s)} ${f(-5.5 * s)} ${f(-7 * s)}C${f(-2.8 * s)} ${f(-8.2 * s)} ${f(-0.6 * s)} ${f(-6.4 * s)} 0 ${f(-4 * s)}C${f(0.6 * s)} ${f(-6.4 * s)} ${f(2.8 * s)} ${f(-8.2 * s)} ${f(5.5 * s)} ${f(-7 * s)}C${f(9.5 * s)} ${f(-5 * s)} ${f(9 * s)} ${f(1 * s)} 0 ${f(6.5 * s)}Z`;
/** `n` petals round the middle, as one closed line. */
const petals = (n, inner, outer) => {
  const half = Math.PI / n, at = (r, a) => `${f(r * Math.sin(a))} ${f(-r * Math.cos(a))}`;
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = i * half * 2;
    d += `${i ? "L" : "M"}${at(inner, a - half)}C${at(outer * 0.76, a - half * 1.15)} ${at(outer * 1.05, a - half * 0.75)} ${at(outer, a)}C${at(outer * 1.05, a + half * 0.75)} ${at(outer * 0.76, a + half * 1.15)} ${at(inner, a + half)}`;
  }
  return `${d}Z`;
};
const heartIn = (x, y, s, fill = "#fff") => `<path d="${heartPath(s)}" transform="translate(${x} ${y})" fill="${fill}"/>`;
const bloom = (x, y, r, c, n = 5) => `<g transform="translate(${x} ${y})"><path d="${petals(n, r * 0.4, r)}" fill="${c}" ${T}/><circle r="${f(r * 0.3)}" fill="#fdd569" stroke="${INK}" stroke-width="1.2"/></g>`;

/** Each drawing: (colour, variant) => SVG markup centred on 0,0. */
export const DRAW = {
  cat: (c, v) => `
    ${ground(17, 17)}
    <path d="M9 14C18 17 22 8 17 3" fill="none" stroke="${INK}" stroke-width="6.4" stroke-linecap="round"/><path d="M9 14C18 17 22 8 17 3" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M-11 17C-14 8-11 0-6-3H6C11 0 14 8 11 17Z" fill="${c}" ${O}/>
    <path d="M-5 17C-7 9-4 4 0 4S7 9 5 17Z" fill="#fffaf2"/>
    <path d="M-13.500-19.500C-13.500-21-12-21.300-11-20.300L-6-15.800C-2.500-16.800 2.500-16.800 6-15.800L11-20.300C12-21.300 13.500-21 13.500-19.500L12.800-10C14.500-2.500 8 2 0 2S-14.500-2.500-12.800-10Z" fill="${c}" ${O}/>
    <path d="M0-16v4.500M-4-15.600l.6 3.400M4-15.600l-.6 3.400" fill="none" ${T} opacity=".55"/>
    <path d="M-5.200-8v2M5.200-8v2" fill="none" stroke="${INK}" stroke-width="2.400" stroke-linecap="round"/>
    <path d="M-2.400-3.200C-1.600-2.200-.5-2.300 0-3.200 .5-2.300 1.600-2.200 2.400-3.200" fill="none" ${T}/>
    <path d="M-9.500-3.500h2M7.500-3.500h2" stroke="#e2456a" stroke-width="2.400" stroke-linecap="round" opacity=".5"/>
    ${v === 1 ? `<path d="M0 3.500C-4-1-9.500-.5-9 3.500S-3.500 8 0 4.800C3.500 8 8.500 7.500 9 3.500S4-1 0 3.500Z" fill="#e2456a" ${T}/>` : ""}`,
  cup: (c, v) => `
    <path d="M-16 9.500H16C15 13 10 14 0 14S-15 13-16 9.500Z" fill="#fffaf2" ${O}/>
    <path d="M10-3C17.500-4 17.500 5.500 8 5" fill="none" ${O}/>
    <path d="M-11-6H11C11.500 3 8 9.500 4 9.500H-4C-8 9.500-11.500 3-11-6Z" fill="${c}" ${O}/>
    ${shade("M5-5H10C10.300 2.500 7.500 8.500 4 8.500H1C4.500 6 5.500 0 5-5Z")}
    ${heartIn(-1.5, 1.500, 0.48)}
    ${v === 1 ? `<path d="M-4-10c-3-3 3-5 0-9M4-10c-3-3 3-5 0-9" fill="none" ${T} opacity=".65"/>` : ""}`,
  plant: (c, v) => `
    ${ground(11, 19)}
    <path d="M0 3V-9" fill="none" ${LEAF}/>
    <path d="M0 0C-10 1-14.500-5-13.500-12.500-5-12.500.5-7.500 0 0Z" fill="#6fbf78" ${LEAF}/><path d="M0-3C10-2.500 14.500-9 13-16.500 4.500-16 0-10.500 0-3Z" fill="#8fd08a" ${LEAF}/>
    <path d="M-10-9.500l6 5M9.500-13l-5.500 6" fill="none" stroke="#23573a" stroke-width="1.200" stroke-linecap="round" opacity=".55"/>
    ${v === 1 ? `<path d="M0-8C-7-13-7-21 0-26 7-21 7-13 0-8Z" fill="#a9dc98" ${LEAF}/><path d="M0-10v-9" fill="none" stroke="#23573a" stroke-width="1.200" stroke-linecap="round" opacity=".55"/>` : ""}
    ${v === 2 ? `<path d="M0-6v-8" fill="none" ${LEAF}/>${bloom(0, -18, 7, "#f68fb0")}` : ""}
    <path d="M-10 5H10L7.500 17.500C7.300 18.600 6.500 19 5.500 19H-5.500C-6.500 19-7.300 18.600-7.500 17.500Z" fill="${c}" ${O}/>${shade("M4 6H9L6.800 17.500 5.500 18H1C3.500 14 4 10 4 6Z")}
    <path d="M-12 .5H12V6H-12Z" fill="${c}" ${O}/>`,
  books: (c, v) => `
    <path d="M-15.500 6H15C16.500 8.500 16.500 11.500 15 14H-15.500C-17 11.500-17 8.500-15.500 6Z" fill="${c}" ${O}/><path d="M-10.500 6V14M10 6V14" fill="none" ${T}/><path d="M-6 10H5.500" ${W}/>
    <path d="M-12.500-2H12.500C14 .5 14 3.500 12.500 6H-12.500C-14 3.500-14 .5-12.500-2Z" fill="#fff0d6" ${O}/><path d="M-8-2V6M-5-2V6" fill="none" ${T}/>
    ${v !== 1 ? `<path d="M-14.500-10H10.500C12-7.500 12-4.500 10.500-2H-14.500C-16-4.500-16-7.500-14.500-10Z" fill="#5cc2b2" ${O}/><path d="M6-10V-2" fill="none" ${T}/>${heartIn(-3.500, -5.800, 0.36)}` : ""}`,
  frame: (c, v) => `
    <path d="M-15-15C-15-17-14-18-12-18H12C14-18 15-17 15-15V15C15 17 14 18 12 18H-12C-14 18-15 17-15 15Z" fill="${c}" ${O}/>
    <path d="M-10-13H10V13H-10Z" fill="#fffaf2" ${T}/>
    ${v === 0 ? `<path d="${heartPath(1.05)}" fill="#e2456a" ${T}/>` : v === 1 ? `<path d="${starPath(8)}" fill="#fdcf5c" ${T}/>` : `<path d="M1.500-7.500C-4-7-7.500-2.500-6.500 2.500-5.500 7 .5 9 5 6.500 0 5.500-2.500.5 1.500-7.500Z" fill="#82b2f3" ${T}/>`}
    <path d="M-12.500 12v-9" fill="none" stroke="#fff" stroke-width="1.600" stroke-linecap="round" opacity=".6"/>`,
  clock: (c, v) => `
    <circle r="15" fill="${c}" ${O}/>
    <circle r="10.800" fill="#fffaf2" ${T}/>
    <path d="M0-8.400v1M8.400 0h-1M0 8.400v-1M-8.400 0h1" fill="none" stroke="${INK}" stroke-width="1.300" stroke-linecap="round" opacity=".55"/>
    <path d="M0 0${["V-6.500M0 0H4.800", "V-6.500M0 0V4.800", "H-6.500M0 0V-4.800"][v] ?? "V-6.500M0 0H4.800"}" fill="none" stroke="${INK}" stroke-width="2.200" stroke-linecap="round"/>
    <path d="M-11.800-6C-10.500-9-8.500-11-6-12.200" ${W}/>`,
  lamp: (c, v) => `
    ${v === 1 ? `<path d="M-12 1-19 21H19L12 1Z" fill="#ffe28a" opacity=".6"/>` : ""}
    <path d="M0 0V19" fill="none" stroke="${INK}" stroke-width="4.600" stroke-linecap="round"/><path d="M0 0V19" fill="none" stroke="#dcaa74" stroke-width="1.600"/>
    <path d="M-9 22C-9 18.500-5 18-0 18S9 18.500 9 22Z" fill="#dcaa74" ${O}/>
    <path d="M-7-18H7C8-18 8.800-17.300 9-16.500L14-1C14.300 0 13.800 1 12.500 1H-12.500C-13.800 1-14.300 0-14-1L-9-16.500C-8.800-17.300-8-18-7-18Z" fill="${c}" ${O}/>
    ${shade("M4-17H7.500L13 .2H4C6.500-5 6-11 4-17Z")}
    <path d="M-7-13.500-10-4" ${W}/>`,
  jar: (c, v) => `
    ${ground(11, 17)}
    <path d="M-7.500-11H7.500C10-9 11-6.500 11-3.500V12C11 15 9.500 17 6.500 17H-6.500C-9.500 17-11 15-11 12V-3.500C-11-6.500-10-9-7.500-11Z" fill="#eef6ff" ${O}/>
    ${v === 1 ? `<path d="M-9.800 3C-6 1.500-3 4.500 0 3S6 1.500 9.800 3.500V12C9.800 14.500 8.500 15.800 6.500 15.800H-6.500C-8.500 15.800-9.800 14.500-9.800 12Z" fill="${c}"/><path d="M-5 9.500h.1M1 7.500h.1M5.500 11.500h.1M-.500 12.500h.1" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>` : `<path d="M-7-2.500H7V7.500H-7Z" fill="#fff" ${T}/>${heartIn(0, 2.500, 0.42, "#e2456a")}`}
    <path d="M-8-17H8V-11H-8Z" fill="${c}" ${O}/>
    <path d="M-8-3.500v4" ${W}/>`,
  yarn: (c) => `
    ${ground(11, 11)}
    <path d="M7 8C14 9 17 13 13 15.500" fill="none" stroke="${INK}" stroke-width="4.200" stroke-linecap="round"/><path d="M7 8C14 9 17 13 13 15.500" fill="none" stroke="${c}" stroke-width="1.600" stroke-linecap="round"/>
    <circle r="11" fill="${c}" ${O}/>
    <path d="M-10-3.500C-3.500-2.500 4 4 5.500 9.300M-7-8C1-6.500 8.500 1 9.700 5M-10.500 2.500C-6 3-1.500 6.500 0 10.700M1-10.800C5.500-9 9.500-5 10.500-1" fill="none" ${T} opacity=".75"/>`,
  bow: (c) => `
    <path d="M-1 2-7.500 13-3.500 11.500-1.500 14.500 1.500 4ZM1 2 7.500 13 3.500 11.500 1.500 14.500-1.500 4Z" fill="${c}" ${T}/>
    <path d="M-1.500 0C-5-6.500-13.500-8.500-14.500-4.500-15-2-15 2-14.500 4-13 7.500-5 5-1.500 2ZM1.500 0C5-6.500 13.500-8.500 14.500-4.500 15-2 15 2 14.500 4 13 7.500 5 5 1.500 2Z" fill="${c}" ${O}/>
    <path d="M-3-2.500C-1.500-3.500 1.500-3.500 3-2.500 4 0 4 2.500 3 4.500 1.500 5.500-1.500 5.500-3 4.500-4 2.500-4 0-3-2.500Z" fill="${c}" ${O}/>`,
  star: (c) => `<path d="${starPath(10)}" fill="${c}" ${O}/><path d="M-2-4.500-3.500-1.800" ${W}/>`,
  heart: (c) => `<path d="${heartPath(1.35)}" fill="${c}" ${O}/><path d="M-8.300-3C-8.300-5-7.300-6.300-5.800-6.800" ${W}/>`,
  cloud: (c) => `
    <path d="M-17 9C-25 9-25.500-1-18-2.500-18.500-10-8.500-13.500-4-8 0-15.500 13.500-13.500 14-4 22.500-5 24 9 14.500 9Z" fill="${c}" ${O}/>
    <path d="M-20.500 4.500C-14 6.500 14 6.500 19 4.500 18.500 7 17 8 14.500 8H-17C-19 8-20.300 6.500-20.500 4.500Z" fill="${INK}" opacity=".12"/>
    <path d="M-13.500-3.500C-13-6-11-7.300-9-7.200" ${W}/>`,
  sun: (c) => `
    <path d="${Array.from({ length: 8 }, (_, i) => { const a = (Math.PI / 4) * i, at = (r, b) => `${f(r * Math.sin(b))} ${f(-r * Math.cos(b))}`; return `M${at(13.5, a - 0.16)}L${at(20.5, a)}L${at(13.5, a + 0.16)}Z`; }).join("")}" fill="#f5953f" ${T}/>
    <circle r="11" fill="${c}" ${O}/>
    <path d="M-6.500-2C-5.800-4.300-4.300-5.900-2-6.500" ${W}/>`,
  moon: (c) => `<path d="M4-14.500C-6-14-13.500-6.500-13 2.500-12.500 10.500-5 15 2.500 14 7.500 13.300 12 10.300 14 6 7 8.500-.5 5-2-1.500-3-7-.5-12 4-14.500Z" fill="${c}" ${O}/><path d="M-9.500 1.500C-9.500-3-7.500-6.300-5-8.500" ${W}/>`,
  flower: (c, v) => `
    <path d="M0 4V21" fill="none" ${LEAF}/>
    <path d="M0 18C-7 18-9.500 13.500-8.500 9.500-3 9.500 0 13 0 18ZM0 20C6 20 8.500 16.500 8 13 3 13 0 16 0 20Z" fill="#7cc77f" ${LEAF}/>
    <path d="${petals(v === 1 ? 7 : 5, 4, 12)}" fill="${c}" ${O}/>
    <circle r="3.700" fill="${v === 1 ? "#fffaf2" : "#fdcf5c"}" ${T}/>`,
  mushroom: (c, v) => `
    ${ground(9, 13)}
    <path d="M-5 0C-5 5-6 9-7.500 12.500-3 14.500 3 14.500 7.500 12.500 6 9 5 5 5 0Z" fill="#fff0d6" ${O}/>
    <path d="M-14.500 1.500C-15.500-8-8-14 0-14S15.500-8 14.500 1.500C14.300 3 13 3.500 11.500 3 4 .5-4 .5-11.500 3-13 3.500-14.300 3-14.500 1.500Z" fill="${c}" ${O}/>
    <path d="M-9-5C-7.500-7-4.500-6-4.500-4S-7.500-1.500-9-2.500-10-4-9-5ZM1.500-11C3.500-12 6-10.500 5.500-8.500S2-7 1-8.500.5-10.300 1.500-11Z" fill="#fffaf2"/>${v === 1 ? `<path d="M7-4.500C8.500-6 11.500-5 11.500-3S9-1 7.500-1.700 6-3.500 7-4.500ZM-2.500-1.800h.1" fill="#fffaf2" stroke="#fffaf2" stroke-width="1.500" stroke-linecap="round"/>` : ""}`,
  butterfly: (c) => `
    <path d="M0-1C-4-11.500-15-13-15-5-15 1-7 3.500 0 1.500ZM0-1C4-11.500 15-13 15-5 15 1 7 3.500 0 1.500Z" fill="${c}" ${O}/>
    <path d="M0 1.500C-3.500 5.500-10 11-12 6.500-13 3-7 1.500 0 1.500ZM0 1.500C3.500 5.500 10 11 12 6.500 13 3 7 1.500 0 1.500Z" fill="${c}" ${O}/>
    <path d="M-11-5.500C-9-7-6.500-5.500-6-3.500M11-5.500C9-7 6.500-5.500 6-3.500" ${W}/>
    <path d="M0-5V8" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M0-5C-1-9-2.500-10.500-4.500-11M0-5C1-9 2.500-10.500 4.500-11" fill="none" ${T}/>`,
  bird: (c) => `
    <path d="M-2 11v4M3 11v4" fill="none" ${T}/>
    <path d="M-16-3C-12-1-10-3-7-6.500-3.500-11 1-12.500 5.500-11.500 10-10.500 12-7 11.500-2.500 10.800 5.500 5 11.500-2 11.500-9 11.500-14.500 5.500-16-3Z" fill="${c}" ${O}/>
    <path d="M1 11C7 9 10.500 4 11-2 6 .5 1 5 1 11Z" fill="#fffaf2" opacity=".8"/>
    <path d="M11.300-6.500 17-4.500 11.500-2.200Z" fill="#fdcf5c" ${T}/>
    <path d="M5.500-6.500v.2" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <path d="M-9-1C-7 5-1 6 3 1.500" fill="none" ${T}/>`,
  lantern: (c) => `
    <path d="M0-21v5" ${O}/><path d="M0 15v6M-2 19.500v3M2 19.500v3" fill="none" stroke="#e2456a" stroke-width="2" stroke-linecap="round"/>
    <path d="M-6-13C-13.500-9-13.500 8-6 12H6C13.500 8 13.500-9 6-13Z" fill="${c}" ${O}/>
    <path d="M-4-12C-7-6-7 5-4 11.500H4C7 5 7-6 4-12Z" fill="#fff" opacity=".3"/>
    <path d="M-10.800-5.500C-4-3.500 4-3.500 10.800-5.500M-11.500 0C-4 2 4 2 11.500 0M-10.800 5.500C-4 7.500 4 7.500 10.800 5.500" fill="none" ${T} opacity=".5"/>
    <path d="M-6-16H6V-12.500H-6ZM-5.500 11.500H5.500V15H-5.500Z" fill="#a83250" ${T}/>`,
  cupcake: (c, v) => `
    <path d="M-10 1H10L7.500 12.500C7.300 13.500 6.500 14 5.500 14H-5.500C-6.500 14-7.300 13.500-7.500 12.500Z" fill="#fff0d6" ${O}/>
    <path d="M-5.500 3l1.300 9M0 3v9M5.500 3l-1.300 9" fill="none" ${T} opacity=".6"/>
    <path d="M-11 2.500C-15 1.500-14-4.500-9.500-4.500-10-9-4-9.500-3-7.500-2.500-12 5-11.500 5-6.500 10-7.500 11-4.500 10-3.500 14-3 14 2 11 2.500 4 4.500-4 4.500-11 2.500Z" fill="${c}" ${O}/>
    <path d="M-9.500-1.500C-6-3-2-1.500 2-3M-4-5.500C-2-6.500 1-5.500 3-6" ${W}/>
    ${v === 1 ? `<path d="M1-14C2-17 4-18 6-18" fill="none" ${T}/><circle cx="0" cy="-12" r="3.400" fill="#e2456a" ${T}/>` : `<path d="${starPath(4.8)}" transform="translate(0 -12)" fill="#fdcf5c" ${T}/>`}`,
  macaron: (c) => `
    ${ground(11, 10)}
    <path d="M-11-1.500C-12-8-6-10.500 0-10.500S12-8 11-1.500Z" fill="${c}" ${O}/>
    <path d="M-11 3.500H11C12 8 7 10 0 10S-12 8-11 3.500Z" fill="${c}" ${O}/>
    <path d="M-10.500-1.500C-12.500 0-12 3.500-10 3.500H10C12 3.500 12.500 0 10.500-1.500Z" fill="#fffaf2" ${T}/>
    <path d="M-7-5.500C-5.500-7.300-3.500-8-1.500-8" ${W}/>`,
  teapot: (c, v) => `
    ${ground(15, 14)}
    <path d="M-13-4C-23-7-24 9-12 8" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M-13-4C-23-7-24 9-12 8" fill="none" stroke="${c}" stroke-width="2.400" stroke-linecap="round"/>
    <path d="M11 7C17 5 17-3 19.500-7.500L25-9.500C24-3 21 9 12 11Z" fill="${c}" ${O}/>
    <path d="M-9-11H9C14.500-7 16-2 15 3.500 14 9.500 10 14 6 14H-6C-10 14-14 9.500-15 3.500-16-2-14.500-7-9-11Z" fill="${c}" ${O}/>
    ${shade("M6-10H9C13.500-6.500 15-2 14 3.500 13 9 9.500 13 6 13H1C8 8 9.500-2 6-10Z")}
    <path d="M-10-11C-9-16-5-17.500 0-17.500S9-16 10-11C4-9-4-9-10-11Z" fill="${c}" ${O}/><circle cy="-20" r="2.900" fill="#fdcf5c" ${T}/>
    <path d="M-11.500-1C-11.300-3.500-10.500-5.500-9-7" ${W}/>
    ${v === 1 ? heartIn(-1, 2, 0.85, "#fffaf2") : `<path d="M-6 0h.1M0 5h.1M5-1.500h.1M-5 8.500h.1M6 7.500h.1" stroke="#fffaf2" stroke-width="4" stroke-linecap="round"/>`}`,
  candle: (c, v) => `
    ${v === 1 ? "" : `<circle cy="-15" r="11" fill="#ffe28a" opacity=".45"/>`}
    <path d="M-9 13H9C10 16-10 16-9 13Z" fill="#dcaa74" ${O}/>
    <path d="M-5-6C-3-4.500 3-4.500 5-6V13H-5Z" fill="${c}" ${O}/>${shade("M1.500-5 4.200-5.600V12H1.500Z")}
    <path d="M0-5.500V-9" ${T}/>
    ${v === 1 ? `<path d="M0-11C2-13-2-15 0-18" fill="none" stroke="${INK}" stroke-width="1.400" stroke-linecap="round" opacity=".45"/>` : `<path d="M0-21C-5.500-15-4.500-9.500 0-9.500S5.500-15 0-21Z" fill="#fdb93f" stroke="#b0530f" stroke-width="1.600" stroke-linejoin="round"/><path d="M0-15.500C-2-13-1.800-11 0-11S2-13 0-15.500Z" fill="#fff3c4"/>`}`,
  balloon: (c) => `
    <path d="M0 9C-3 15 3 19 0 26" fill="none" ${T}/>
    <path d="M-2.800 10.500 0 6.500 2.800 10.500Z" fill="${c}" ${T}/>
    <path d="M0-20C8-20 12-14 12-7.500 12 .5 5 7.500 0 7.500S-12 .5-12-7.500C-12-14-8-20 0-20Z" fill="${c}" ${O}/>
    ${shade("M4-18.500C9-16.500 11-12.500 11-7.500 11-.5 5 6 1 6.500 8 0 9-10 4-18.500Z")}
    <path d="M-7.500-8.500C-7.300-11.500-6-14-4-15.200" ${W}/>`,
  can: (c) => `
    ${ground(11, 15)}
    <path d="M4 9 16.500-8" fill="none" stroke="${INK}" stroke-width="7.600" stroke-linecap="round"/><path d="M4 9 16.500-8" fill="none" stroke="${c}" stroke-width="3.800" stroke-linecap="round"/>
    <path d="M12.500-12.500 21.500-6.500 18.500-3 10-9Z" fill="${c}" ${O}/>
    <path d="M-10-7C-10-19 6-19 6-7" fill="none" stroke="${INK}" stroke-width="5.200" stroke-linecap="round"/><path d="M-10-7C-10-19 6-19 6-7" fill="none" stroke="${c}" stroke-width="1.800" stroke-linecap="round"/>
    <path d="M-13-7H8L9 12C9 14 8 15 6 15H-11C-13 15-14 14-14 12Z" fill="${c}" ${O}/>
    ${shade("M2-6H7L8 12C8 13.500 7.500 14 6 14H2C4.500 8 4 0 2-6Z")}
    <path d="M-14 1.500H8.500" ${T} opacity=".5"/>`,
  snail: (c) => `
    ${ground(15, 12)}
    <path d="M13 1 11.500-6M16 1 18.500-5" fill="none" ${T}/>
    <path d="M-17 11.500C-12 9.500-8 8-4 8H7C8.500 8 9 6.500 9 4.500 9 1 11.500-1.500 14.500-1.500S19.500 1 19 4.500C18.500 9.500 15 12 10 12H-15.500C-16.800 12-17.500 11.800-17 11.500Z" fill="#ffd9ad" ${O}/>
    <path d="M14.800 3.500v.2" stroke="${INK}" stroke-width="2.400" stroke-linecap="round"/>
    <path d="M-2-11.500C5-11.500 9-6.500 9-1.500S5 8.500-1.500 8.500-13 4.500-13-1.500-8.500-11.500-2-11.500Z" fill="${c}" ${O}/>
    <path d="M7-1C6-6-2-8-5.500-3.500-8.500.5-5 5.500-1 4 2 2.800 1.800-1.500-1-1.700" fill="none" ${T} opacity=".7"/>`,
  flag: (c) => `<path d="M-9.500-7H9.500C10-7 10.300-6.500 10-6L1 9.500C.6 10.200-.6 10.200-1 9.500L-10-6C-10.300-6.500-10-7-9.500-7Z" fill="${c}" ${O}/><path d="M-5.500-3.500H1" ${W}/>`,
  vase: (c, v) => `
    ${ground(10, 15)}
    <path d="M-2-2C-3-7-5-10-7-13M0-2V-14M2-2C4-6 6-8 8-12" fill="none" ${LEAF}/>
    ${bloom(-8, -14, 5.6, "#fffaf2")}${bloom(8, -13, 5.6, v === 1 ? "#82b2f3" : "#fdb0c4")}${bloom(0, -19, 6.2, v === 1 ? "#f68fb0" : "#fdcf5c")}
    <path d="M-5.500-4H5.500C5-1 9.500 1 9.500 7 9.500 11.500 7.500 15 4.500 15H-4.500C-7.500 15-9.500 11.500-9.500 7-9.500 1-5-1-5.500-4Z" fill="${c}" ${O}/>
    ${shade("M2-3H4.700C4.500-.5 8.500 1.500 8.500 7 8.500 11 7 14 4.500 14H1C5 10 5.500 2 2-3Z")}
    <path d="M-6 6C-6 4-5.300 2.700-4.300 1.500" ${W}/>`,
  cushion: (c) => `
    ${ground(21, 12)}
    <path d="M-21-8.500C-14-6.500 14-6.500 21-8.500 22.500-8.800 23-7.500 22.500-6.500 20 0 20 3.500 22.500 9.500 23 11 22 12 20.500 11.500 14 9.500-14 9.500-20.500 11.500-22 12-23 11-22.500 9.500-20 3.500-20 0-22.500-6.500-23-7.500-22.500-8.800-21-8.500Z" fill="${c}" ${O}/>
    <path d="M-15 5.500C-8 4.500 8 4.500 15 5.500" fill="none" ${T} opacity=".4"/><path d="M-15-3.500C-11-3-8-2.800-5-2.700" ${W}/>`,
  window: (c, v) => `
    <path d="M-30-30H30V28H-30Z" fill="${v === 1 ? "#cfe8ff" : "#4b4386"}" ${O}/>
    ${v === 1 ? `<path d="M-29 12C-18 4-6 8 4 13S22 10 29 6V27H-29Z" fill="#94cf8c"/><circle cx="12" cy="-12" r="7.500" fill="#fdcf5c" stroke="#b0530f" stroke-width="1.400"/>` : `<path d="M-29 14C-18 7-6 10 4 15S22 12 29 9V27H-29Z" fill="#332c63"/><path d="M14-22C6-21 2-13 6.500-8 10-4 17-5.500 19.500-10 14-9 10.500-14.500 14-22Z" fill="#fff0b8"/><path d="M-15-18h.1M-20-2h.1M20 0h.1M-6-24h.1" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>`}
    <path d="M0-30V28M-30-1H30" stroke="${INK}" stroke-width="6.400"/><path d="M0-30V28M-30-1H30" stroke="${c}" stroke-width="3"/>
    <path d="M-30-30H30V28H-30Z" fill="none" stroke="${INK}" stroke-width="7"/><path d="M-30-30H30V28H-30Z" fill="none" stroke="${c}" stroke-width="3.400"/>
    <path d="M-34-33C-22-30-20-14-24-2-26 4-31 8-35 9ZM34-33C22-30 20-14 24-2 26 4 31 8 35 9Z" fill="#e8708a" ${O}/>
    <path d="M-38-34H38" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M-38-34H38" stroke="#dcaa74" stroke-width="2" stroke-linecap="round"/>
    <path d="M-35 29H35V34H-35Z" fill="${c}" ${O}/>`,
  bench: (c) => `
    <path d="M-26-2H26M-22-2V12M22-2V12" fill="none" ${O}/>
    <rect x="-28" y="-8" width="56" height="7" rx="2" fill="${c}" ${O}/>
    <rect x="-26" y="-20" width="52" height="7" rx="2" fill="${c}" ${O}/>`,
};

/** How far each drawing reaches from its centre at scale 1. */
export const RADIUS = {
  cat: 20, cup: 14, plant: 17, books: 16, frame: 18, clock: 15, lamp: 18, jar: 14, yarn: 12, bow: 12,
  star: 9, heart: 10, cloud: 20, sun: 18, moon: 14, flower: 12, mushroom: 13, butterfly: 13, bird: 13,
  lantern: 15, cupcake: 14, macaron: 11, teapot: 20, candle: 12, balloon: 14, can: 16, snail: 13, flag: 9,
  vase: 14, cushion: 20, window: 34, bench: 26,
};

/** Drawings that look different mirrored (the others can't be "flipped" as a difference). */
export const ASYMMETRIC = new Set(["cat", "cup", "plant", "lamp", "yarn", "cloud", "moon", "bird", "teapot", "can", "snail", "window", "books"]);

/** Drawings with more than one look, and how many. */
export const VARIANTS = { cat: 2, cup: 2, plant: 3, books: 2, frame: 3, clock: 3, lamp: 2, jar: 2, flower: 2, mushroom: 2, cupcake: 2, teapot: 2, candle: 2, vase: 2, window: 2 };

export function drawItem(item) {
  const sx = item.s * (item.flip ? -1 : 1);
  const art = DRAW[item.type](COLOURS[item.colour] ?? item.colour, item.variant ?? 0);
  return `<g transform="translate(${item.x} ${item.y}) rotate(${item.r ?? 0}) scale(${sx} ${item.s})">${art}</g>`;
}
