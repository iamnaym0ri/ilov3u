// Our sketchbook, finely drawn. Plain art for _solo/paint.jsx: painted once into a picture (Book.jsx shows it), never per
// frame. One light, from above left. The box it's drawn in: BOX; the book itself lies in 344 x 226 of it, its fold at 172.
//
// How it's made: two boards in raspberry linen, stitched round their edge, a hollow spine between them; in it a block of
// folded sheets, sewn through the fold with one red thread that's tied in a small bow; a striped headband at the top; a
// lavender ribbon that lies between the sheets and ends in a heart; a cloth tab on a page further back; a pencil in its loop.

export const WIDE = 344;
export const HIGH = 226;
export const FOLD = 172;
/** [x, y, w, h]: with what hangs over the book's own edge (the tab, the ribbon, the pencil, the shadow). */
export const BOX = [-8, -18, 376, 280];
/** One page's picture: from the fold to its outer edge, the left one as it lies. */
export const PAGE_BOX = { left: [9, 4, 163, 212], right: [172, 4, 163, 212] };

const LIGHT = {
  case: "#c02a46", lit: "#df6076", deep: "#93172f", line: "#6d0f27", stitch: "#ffcfc9", inside: "#a51f39",
  paper: "#fffaf1", bright: "#fffefb", edge: "#f3e2cb", under: "#e2c7a8", fibre: "#c79a76", fold: "#a3584c", rim: "#c9a27f",
  tab: "#fdf1de", tabShade: "#e9cfae", tabLine: "#b28a62", ribbon: "#b497e0", ribbonLit: "#dccdf6", ribbonDeep: "#7f5fb4", ribbonLine: "#604390",
  shade: "#8a3a3a", shadeUp: 0.026,
};
const DARK = {
  case: "#9c2039", lit: "#c04a60", deep: "#6d1126", line: "#43081a", stitch: "#e2a5a6", inside: "#7d152c",
  paper: "#eadccb", bright: "#f1e6d7", edge: "#d8c3ab", under: "#b89a7e", fibre: "#9c7658", fold: "#7c3f3b", rim: "#97745a",
  tab: "#e6d5bf", tabShade: "#c4a886", tabLine: "#85633f", ribbon: "#9a7cc9", ribbonLit: "#c3aee6", ribbonDeep: "#6a4c9c", ribbonLine: "#42296d",
  shade: "#0d0206", shadeUp: 0.05,
};
export const inksOf = (dark) => (dark ? DARK : LIGHT);

/** Always the same luck for the same seed. */
export function luck(seed) {
  let n = seed >>> 0 || 1;
  return () => {
    n = (Math.imul(n ^ (n >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
  };
}
const r1 = (n) => Math.round(n * 100) / 100;

/** A sheet's outline, `i` sheets down in the block: each lies a little further out and lower than the one on it. */
function sheetPath(side, i = 0, off = 0) {
  const m = side === "left" ? (x) => r1(x) : (x) => r1(WIDE - x);
  const [out, up, down] = [12 - i * 0.62 - off, 9.4 + i * 0.25, 206.6 + i * 1.18];
  return `M${m(172)} ${r1(16.5 + i * 0.3)}C${m(161)} ${r1(9.4 + i * 0.2)} ${m(143)} ${r1(6.4 + i * 0.2)} ${m(118)} ${r1(6.8 + i * 0.2)}C${m(84)} ${r1(7.3 + i * 0.2)} ${m(48)} ${r1(8.6 + i * 0.2)} ${m(out + 3)} ${r1(up)}Q${m(out)} ${r1(up)} ${m(out)} ${r1(up + 3)}L${m(out - 0.3)} ${r1(down - 3)}Q${m(out - 0.3)} ${r1(down)} ${m(out + 2.8)} ${r1(down)}C${m(48)} ${r1(205.4 + i * 1.18)} ${m(84)} ${r1(203.8 + i * 1.18)} ${m(118)} ${r1(203.4 + i * 1.18)}C${m(143)} ${r1(203 + i * 1.18)} ${m(161)} ${r1(206.6 + i * 1.1)} ${m(172)} ${r1(213.4 + i * 0.7)}Z`;
}

const round = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;

// ---------------------------------------------------------------- the paper
/** One open page, with its light and its tooth. */
export function PageArt({ side = "left", dark = false }) {
  const c = inksOf(dark), left = side === "left", path = sheetPath(side), any = luck(left ? 11 : 29);
  const at = left ? { x1: 172, x2: 9 } : { x1: 172, x2: 335 };
  const flat = { gradientUnits: "userSpaceOnUse", y1: 0, y2: 0, ...at };
  return (
    <g>
      <defs>
        <clipPath id={`page-${side}`}><path d={path} /></clipPath>
        <linearGradient id={`fold-${side}`} {...flat}>
          {(left
            ? [[0, 0.62], [0.035, 0.4], [0.09, 0.2], [0.17, 0.085], [0.27, 0.02], [0.36, 0]]
            : [[0, 0.5], [0.02, 0.26], [0.05, 0.1], [0.1, 0.03], [0.16, 0]]
          ).map(([o, a]) => <stop key={o} offset={o} stopColor={c.fold} stopOpacity={a} />)}
        </linearGradient>
        <linearGradient id={`hump-${side}`} {...flat}>
          {(left ? [[0.2, 0], [0.42, 0.9], [0.7, 0]] : [[0.05, 0], [0.17, 1], [0.4, 0]]).map(([o, a]) => <stop key={o} offset={o} stopColor={c.bright} stopOpacity={a} />)}
        </linearGradient>
        <linearGradient id={`far-${side}`} {...flat}>
          <stop offset={left ? 0.82 : 0.5} stopColor={c.fold} stopOpacity="0" />
          <stop offset="1" stopColor={c.fold} stopOpacity={left ? 0.05 : 0.12} />
        </linearGradient>
        <linearGradient id={`low-${side}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0.72" stopColor={c.fold} stopOpacity="0" /><stop offset="1" stopColor={c.fold} stopOpacity="0.07" /></linearGradient>
      </defs>
      <path d={path} fill={c.paper} />
      <g clipPath={`url(#page-${side})`}>
        <path d={path} fill={`url(#hump-${side})`} />
        <path d={path} fill={`url(#far-${side})`} />
        <path d={path} fill={`url(#low-${side})`} />
        {/* the tooth of the paper: short fibres, hardly there */}
        <path
          d={Array.from({ length: 210 }, () => {
            const x = (left ? 12 : 174) + any() * 158, y = 8 + any() * 200, a = any() * 6.28, l = 0.7 + any() * 1.9;
            return `M${r1(x)} ${r1(y)}q${r1(Math.cos(a) * l * 0.5 + any() - 0.5)} ${r1(Math.sin(a) * l * 0.5)} ${r1(Math.cos(a) * l)} ${r1(Math.sin(a) * l)}`;
          }).join("")}
          fill="none" stroke={c.fibre} strokeWidth="0.3" strokeLinecap="round" opacity="0.2"
        />
        <path d={path} fill={`url(#fold-${side})`} />
      </g>
      {/* its edge: lit above and at the light's side, warm below */}
      <path d={path} fill="none" stroke={c.rim} strokeWidth="0.55" opacity="0.75" />
      <path d={left ? "M14 10.300C48 9.300 84 8 118 7.500C142 7.100 158 9.800 169 15.500" : "M330 10.300C296 9.300 260 8 226 7.500C202 7.100 186 9.800 175 15.500"} fill="none" stroke="#fff" strokeWidth="0.8" opacity="0.85" />
    </g>
  );
}

// ---------------------------------------------------------------- the book under the pages
export function BookBase({ dark = false }) {
  const c = inksOf(dark), any = luck(7);
  const board = round(0, 0, WIDE, 222, 8.5);
  const dash = Array.from({ length: 18 }, (_, i) => (i % 2 ? 2.1 + any() * 0.7 : 3.5 + any() * 1)).map(r1).join(" ");
  return (
    <g>
      <defs>
        <linearGradient id="linen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={c.lit} stopOpacity="0.75" /><stop offset="0.3" stopColor={c.lit} stopOpacity="0.12" /><stop offset="0.6" stopColor={c.deep} stopOpacity="0" /><stop offset="1" stopColor={c.deep} stopOpacity="0.75" /></linearGradient>
        <linearGradient id="spine" x1="0" x2="1"><stop offset="0" stopColor={c.line} stopOpacity="0.55" /><stop offset="0.16" stopColor={c.line} stopOpacity="0" /><stop offset="0.38" stopColor={c.lit} stopOpacity="0.5" /><stop offset="0.8" stopColor={c.line} stopOpacity="0.1" /><stop offset="1" stopColor={c.line} stopOpacity="0.6" /></linearGradient>
        <pattern id="weave" width="2.3" height="2.3" patternUnits="userSpaceOnUse">
          <path d="M0 .55H1.150M1.150 1.700H2.300" stroke={c.lit} strokeWidth="0.62" />
          <path d="M.55 1.150V2.300M1.700 0V1.150" stroke={c.deep} strokeWidth="0.55" />
        </pattern>
        <clipPath id="board"><path d={board} /></clipPath>
        <clipPath id="lefthalf"><path d="M-8 -18H172V262H-8Z" /></clipPath>
        <clipPath id="righthalf"><path d="M172 -18H368V262H172Z" /></clipPath>
      </defs>

      {/* its shadow on the cloth, softer the further out */}
      {Array.from({ length: 15 }, (_, i) => 10.5 - i * 0.7).map((k) => <path key={k} d={round(r1(4 - k * 0.55), r1(9 - k * 0.5), r1(WIDE - 1 + k * 1.05), r1(221 + k * 1.6), r1(9 + k))} fill={c.shade} opacity={c.shadeUp} />)}

      {/* the boards: their thickness below, the cloth over them, its weave, its light */}
      <path d={round(0.4, 4, WIDE - 0.4, 222, 9)} fill={c.line} />
      <path d={round(0.2, 2.6, WIDE - 0.4, 222, 9)} fill={c.deep} />
      <path d={board} fill={c.case} />
      <g clipPath="url(#board)">
        <path d={board} fill="url(#weave)" opacity="0.5" />
        <path
          d={Array.from({ length: 90 }, () => {
            const flat = any() > 0.5, x = any() * 344, y = any() * 222, l = 4 + any() * 9;
            return flat ? `M${r1(x)} ${r1(y)}h${r1(l)}` : `M${r1(x)} ${r1(y)}v${r1(l)}`;
          }).join("")}
          stroke={c.lit} strokeWidth="0.5" opacity="0.5"
        />
        <path d={board} fill="url(#linen)" />
        <path d="M155 -2H189V224H155Z" fill="url(#spine)" />
      </g>
      <path d="M2.200 214V8.500Q2.200 1.500 8.700 1.500H335" fill="none" stroke="#ffb9bd" strokeWidth="0.9" strokeLinecap="round" opacity={dark ? 0.35 : 0.75} />
      <path d={board} fill="none" stroke={c.line} strokeWidth="0.7" opacity="0.8" />
      {/* the stitches round the edge, each in its own little dent */}
      <path d={round(3.9, 4.300, WIDE - 7.8, 214.4, 5.5)} fill="none" stroke={c.line} strokeWidth="1.150" strokeDasharray={dash} opacity="0.65" />
      <path d={round(3.6, 3.900, WIDE - 7.8, 214.4, 5.5)} fill="none" stroke={c.stitch} strokeWidth="0.95" strokeDasharray={dash} strokeLinecap="round" />

      {/* the headband, a striped cord at the head of the spine */}
      <path d="M156 8Q172 17 188 8L188 16H156Z" fill={c.line} />
      <path d="M158 9.300Q172 17.600 186 9.300" fill="none" stroke={c.tab} strokeWidth="3.4" />
      <path d="M160.200 8.800l1.500 3.500M164 10.500l1.300 3.700M168.100 11.900l.8 3.900M172.300 12.300l.1 3.900M176.700 11.700l-.6 3.800M180.800 10.200l-1.200 3.600M184.400 8.500l-1.600 3.300" stroke={c.case} strokeWidth="1.500" />

      {/* a cloth tab on a page further back, folded over its edge */}
      <TabArt c={c} />

      {/* the block of pages, sheet under sheet */}
      {[4.200, 3, 1.800].map((d) => ["left", "right"].map((side) => <path key={side + d} d={sheetPath(side, side === "left" ? 7 : 6)} transform={`translate(${d * 0.7} ${d})`} fill={c.line} opacity="0.2" clipPath="url(#board)" />))}
      {["left", "right"].map((side) => (
        <g key={side} clipPath={`url(#${side}half)`}>
          {Array.from({ length: side === "left" ? 7 : 6 }, (_, k) => (side === "left" ? 7 : 6) - k).map((i) => (
            <g key={i}>
              <path d={sheetPath(side, i, (any() - 0.5) * 0.5)} fill={i % 2 ? c.edge : c.paper} />
              <path d={sheetPath(side, i, (any() - 0.5) * 0.3)} fill="none" stroke={c.under} strokeWidth="0.42" opacity={0.95} />
            </g>
          ))}
        </g>
      ))}
      <path d="M172 212L160 209.500Q168 214 172 222Q176 214 184 209.500Z" fill={c.fold} opacity="0.5" />

      <Ribbon c={c} />
      <PencilInLoop c={c} />
    </g>
  );
}

function TabArt({ c }) {
  return (
    <g>
      <path d="M263 10V-7.500Q263 -12 267.500 -12H303Q307.500 -12 307.500 -7.500V10Z" fill={c.shade} opacity="0.16" transform="translate(1.600 1.800)" />
      <path d="M263 10V-7.500Q263 -12 267.500 -12H303Q307.500 -12 307.500 -7.500V10Z" fill={c.tab} />
      <path d="M263 3H307.500V10H263Z" fill={c.tabShade} opacity="0.55" />
      <path d="M263.600 -7Q263.600 -11.300 268 -11.300H303" fill="none" stroke="#fff" strokeWidth="1" opacity="0.8" />
      <path d="M263 10V-7.500Q263 -12 267.500 -12H303Q307.500 -12 307.500 -7.500V10" fill="none" stroke={c.tabLine} strokeWidth="0.6" />
      <path d="M265.500 6V-6.600Q265.500 -9.600 268.500 -9.600H302Q305 -9.600 305 -6.600V6" fill="none" stroke={c.case} strokeWidth="0.75" strokeDasharray="2.100 1.500 1.800 1.600" strokeLinecap="round" opacity="0.85" />
    </g>
  );
}

function Ribbon({ c }) {
  const left = "M168.600 212C168.600 215.500 168.500 217.500 168 220C167 225 162.300 224.500 160.600 229.800", right = "M175.400 212C175.400 215.500 175.500 218 175.200 220.500C174.300 228.500 169 227.500 167.500 231.500";
  const all = "M168.600 212C168.600 215.500 168.500 217.500 168 220C167 225 162.300 224.500 160.600 229.800L167.500 231.500C169 227.500 174.300 228.500 175.200 220.500C175.500 218 175.400 215.500 175.400 212Z";
  const heart = "M160.300 252.700c-5.400-3.300-8.600-5.900-7.900-9.300.6-2.500 4-3.200 6.900.1 3.500-2.700 6.700-1.400 6.700 1.200.1 3.300-2.500 5.200-5.700 8Z";
  return (
    <g>
      <defs>
        <linearGradient id="satin" x1="0" x2="1"><stop offset="0" stopColor={c.ribbonLit} /><stop offset="0.35" stopColor={c.ribbon} /><stop offset="0.6" stopColor={c.ribbonLit} /><stop offset="1" stopColor={c.ribbonDeep} /></linearGradient>
        <linearGradient id="satin2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c.ribbonDeep} stopOpacity="0.85" /><stop offset="0.32" stopColor={c.ribbonDeep} stopOpacity="0" /><stop offset="0.52" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.72" stopColor={c.ribbonDeep} stopOpacity="0.1" /><stop offset="1" stopColor={c.ribbonDeep} stopOpacity="0.45" /></linearGradient>
      </defs>
      <path d={all} fill={c.shade} opacity="0.2" transform="translate(1.500 2)" />
      <path d={all} fill="url(#satin)" />
      <path d={all} fill="url(#satin2)" />
      <path d={left} fill="none" stroke={c.ribbonLine} strokeWidth="0.55" />
      <path d={right} fill="none" stroke={c.ribbonLine} strokeWidth="0.55" />
      <path d="M170 213.500C170 216.500 169.900 218.500 169.500 220.300C168.300 226 163.500 226 162.300 230M174 213.500C174 216.500 174.100 218.500 173.800 220.300C172.800 227 167.500 226.500 166.100 230.900" fill="none" stroke="#fff" strokeWidth="0.35" strokeDasharray="0.9 0.9" opacity="0.7" />
      {/* the little heart it ends in, enamel, with its ring */}
      <g transform="translate(3 -10.300)">
        <circle cx="161" cy="241.600" r="1.900" fill="none" stroke="#c98a2e" strokeWidth="1.100" />
        <path d={heart} fill={c.shade} opacity="0.25" transform="translate(1.300 1.500)" />
        <path d={heart} fill="#d42c4c" stroke="#8a1430" strokeWidth="0.6" />
        <path d="M160.300 251.600c-4-2.600-6.900-4.800-6.700-7.500 1.600 3 4.400 4.900 7.400 5.700 2-.8 3.700-2.400 4.300-4.500.1 2.600-2.300 4.300-5 6.300Z" fill="#8f1433" opacity="0.45" />
        <path d="M154.700 243.800c.5-1.300 1.900-1.500 3-.8" fill="none" stroke="#ffd6d8" strokeWidth="1" strokeLinecap="round" />
      </g>
    </g>
  );
}

/** The pencil: six-sided, so three sides show; cedar where it's sharpened, a gold ring pressed twice, a worn rubber. */
function PencilInLoop({ c }) {
  return (
    <g>
      <defs>
        <linearGradient id="ring" x1="0" x2="1"><stop offset="0" stopColor="#b97722" /><stop offset="0.25" stopColor="#ffe9ae" /><stop offset="0.5" stopColor="#eeb550" /><stop offset="1" stopColor="#9a5a17" /></linearGradient>
        <linearGradient id="wood" x1="0" x2="1"><stop offset="0" stopColor="#f0cfa0" /><stop offset="0.35" stopColor="#fde8c6" /><stop offset="1" stopColor="#c8935a" /></linearGradient>
        <linearGradient id="rub" x1="0" x2="1"><stop offset="0" stopColor="#ee9c9c" /><stop offset="0.3" stopColor="#fcc9c4" /><stop offset="1" stopColor="#c96b74" /></linearGradient>
      </defs>
      <path d="M345 66L350.500 47L356 66V186Q356 192 350.500 192T345 186Z" fill={c.shade} opacity="0.13" transform="translate(5 5)" />
      <path d="M345 66L350.500 47L356 66V186Q356 192 350.500 192T345 186Z" fill={c.shade} opacity="0.2" transform="translate(2.600 2.600)" />
      {/* the wood, scalloped where the paint ends */}
      <path d="M345.300 68L349.400 49.500Q350.400 46.500 351.400 49.500L355.700 68L355 72H346Z" fill="url(#wood)" stroke="#8d5a2b" strokeWidth="0.45" />
      <path d="M347.500 66L349.700 55M351.300 67L350.900 56M353.600 66.500L352 57.500" stroke="#c08a50" strokeWidth="0.35" opacity="0.8" />
      <path d="M348.500 53.600L349.500 49.300Q350.400 46.300 351.300 49.300L352.400 53.600Q350.400 55 348.500 53.600Z" fill="#c32344" stroke="#7a1330" strokeWidth="0.4" />
      <path d="M349.400 52.400L350 49.600" stroke="#ff9fae" strokeWidth="0.6" strokeLinecap="round" />
      {/* its three painted sides */}
      <path d="M345 67.500Q346.500 65.300 348 67.700V176H345Z" fill="#86bfe0" />
      <path d="M348 67.700Q350.500 64.200 353 67.700V176H348Z" fill="#5a9ccb" />
      <path d="M353 67.700Q354.600 65.300 356 67.500V176H353Z" fill="#34699a" />
      <path d="M346.200 72V170" stroke="#d6eefb" strokeWidth="0.8" strokeLinecap="round" opacity="0.9" />
      <path d="M345 67.500V176M356 67.500V176" stroke="#234a73" strokeWidth="0.5" />
      <path d="M350.500 146l.1 0M350.500 150.500v14" stroke="#ffe3a0" strokeWidth="1.100" strokeLinecap="round" opacity="0.9" />
      <path d="M350.500 147.800c-1.600-1-2-1.900-1.600-2.500.4-.5 1.100-.4 1.600.2.500-.6 1.200-.7 1.600-.2.4.6 0 1.500-1.600 2.500Z" fill="#ffe3a0" />
      <path d="M344.600 176H356.400V184H344.600Z" fill="url(#ring)" stroke="#8a4f14" strokeWidth="0.45" />
      <path d="M344.600 178.200H356.400M344.600 181.800H356.400" stroke="#8a4f14" strokeWidth="0.55" opacity="0.7" />
      <path d="M344.600 179H356.400M344.600 182.600H356.400" stroke="#fff3cd" strokeWidth="0.4" opacity="0.8" />
      <path d="M345.200 184H355.800V188.500Q355.600 192.300 350.300 191.600Q345.200 191.900 345.200 188.300Z" fill="url(#rub)" stroke="#a24a56" strokeWidth="0.45" />
      {/* the loop, elastic, sewn to the board */}
      <path d="M333 103H357.200Q358.800 103 358.800 104.600V116.400Q358.800 118 357.200 118H333Z" fill={c.shade} opacity="0.24" transform="translate(.8 1.900)" />
      <path d="M332 102H356.600Q358.200 102 358.200 103.600V115.400Q358.200 117 356.600 117H332Q331 117 331 116V103Q331 102 332 102Z" fill={c.deep} />
      <path d="M344.500 102H350V117H344.500Z" fill={c.lit} opacity="0.75" />
      <path d="M353.500 102H356.600Q358.200 102 358.200 103.600V115.400Q358.200 117 356.600 117H353.500Z" fill={c.line} opacity="0.5" />
      <path d="M331.500 104.200H358M331.500 106.400H358M331.500 108.600H358M331.500 110.800H358M331.500 113H358M331.500 115H358" stroke={c.line} strokeWidth="0.5" opacity="0.5" />
      <path d="M332 102H356.600Q358.200 102 358.200 103.600V115.400Q358.200 117 356.600 117H332Q331 117 331 116V103Q331 102 332 102Z" fill="none" stroke={c.line} strokeWidth="0.55" />
      <path d="M333.500 104.800L338.500 114.200M338.500 104.800L333.500 114.200" stroke={c.stitch} strokeWidth="0.95" strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------- the thread
/** What holds the two pages together: one red thread through the fold, tied. 40 x 200 round the fold. */
export const THREAD_BOX = [152, 14, 40, 200];
export function ThreadArt({ dark = false }) {
  const c = inksOf(dark), red = dark ? "#c02743" : "#d02a49", deep = "#7f1230", lit = "#ff8f9d";
  const thread = (d, w = 1.700) => (
    <g key={d}>
      <path d={d} fill="none" stroke={c.fold} strokeWidth={w + 0.5} strokeLinecap="round" opacity="0.35" transform="translate(.9 1.200)" />
      <path d={d} fill="none" stroke={deep} strokeWidth={w + 0.35} strokeLinecap="round" />
      <path d={d} fill="none" stroke={red} strokeWidth={w - 0.15} strokeLinecap="round" />
      <path d={d} fill="none" stroke={lit} strokeWidth="0.5" strokeDasharray="0.9 1.300" transform="translate(-.3 -.15)" />
    </g>
  );
  const hole = (y) => <ellipse key={y} cx="172" cy={y} rx="1.500" ry="1.900" fill={deep} opacity="0.75" />;
  return (
    <g>
      {[38, 66, 160, 190].map(hole)}
      {thread("M172 38.500C171.600 47 172.400 57 172 65.500")}
      {thread("M172 160.500C172.400 169 171.600 181 172 189.500")}
      {thread("M172 104C171.700 107 172 110 172 112.500")}
      {hole(103)}
      {/* the bow: two loops and two ends, a knot over them */}
      {thread("M171 113.500C166 121.500 160.500 130 158 129C156.300 128.200 160 121 171 113.800", 1.350)}
      {thread("M173 113.500C178.500 120 185.500 126.500 187.400 124.600C188.700 122.900 183 117.200 173 113", 1.350)}
      {thread("M171.200 114.500C169 123 171 131 167 139", 1.250)}
      {thread("M172.800 114.500C174.500 121 174.300 129 178.300 134.500", 1.250)}
      {thread("M171.500 112C162.500 104.500 156.300 105 156.800 107.800C157.500 110.600 164 112.500 171.500 113", 1.350)}
      {thread("M172.500 112C180 102.800 186.500 102 187 104.700C187.300 107.800 180.500 111.500 172.500 113", 1.350)}
      <ellipse cx="172" cy="112.800" rx="2.500" ry="2.200" fill={red} stroke={deep} strokeWidth="0.5" />
      <path d="M170.700 112c.7-.7 1.700-.8 2.500-.4" fill="none" stroke={lit} strokeWidth="0.6" strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------- the corner that lifts
/**
 * The lower corner of the right page, rolled up: the page's back in a soft roll, the light along it, its shadow on the page
 * and on the fresh one beneath, where a small heart waits. 48 x 48, its own corner at 48, 48.
 */
export function CurlArt({ dark = false, mark = "fresh" }) {
  const c = inksOf(dark);
  return (
    <g>
      <defs>
        <linearGradient id="roll" gradientUnits="userSpaceOnUse" x1="17" y1="17" x2="35" y2="35"><stop offset="0" stopColor={c.under} /><stop offset="0.14" stopColor={c.edge} /><stop offset="0.42" stopColor={c.bright} /><stop offset="0.66" stopColor={c.edge} /><stop offset="1" stopColor={c.under} /></linearGradient>
        <linearGradient id="fresh" gradientUnits="userSpaceOnUse" x1="24" y1="24" x2="46" y2="46"><stop offset="0" stopColor={c.fold} stopOpacity="0.6" /><stop offset="0.35" stopColor={c.fold} stopOpacity="0.18" /><stop offset="0.8" stopColor={c.fold} stopOpacity="0" /></linearGradient>
      </defs>
      {/* its shadow on the page it belongs to */}
      <path d="M48 -3C38 5 9 34 -3 48L6 48C13 36 36 13 48 6Z" fill={c.fold} opacity="0.1" />
      <path d="M48 0C37 8 11 34 0 48L8 48C15 36 36 15 48 8Z" fill={c.fold} opacity="0.13" />
      {/* the fresh page beneath */}
      <path d="M48 2L2 48H46Q48 48 48 46Z" fill={c.bright} />
      <path d="M48 2L2 48H46Q48 48 48 46Z" fill="url(#fresh)" />
      <path d={mark === "fresh" ? "M39.300 33.800V44.200M34.100 39H44.500" : "M36.800 33.400L42.400 38.900L36.800 44.400"} fill="none" stroke={mark === "fresh" ? "#c32344" : "#6e2338"} strokeWidth="2.900" strokeLinecap="round" strokeLinejoin="round" />
      {/* the roll itself */}
      <path d="M48 2C42 6.500 33.500 12 22.500 14.500C18 15.500 14.500 17.500 13.800 22C12.300 33 7.500 41 2 48C13 41.500 21 35 27.500 28C34.500 20.500 41.500 12 48 2Z" fill="url(#roll)" />
      <path d="M48 2C42 6.500 33.500 12 22.500 14.500C18 15.500 14.500 17.500 13.800 22C12.300 33 7.500 41 2 48" fill="none" stroke={c.rim} strokeWidth="0.7" />
      <path d="M46 4.500C38 11 30 14.500 23 16.300C19 17.300 16 19 15.500 22.500C14.500 30 11 37.500 7 43" fill="none" stroke="#fff" strokeWidth="1" opacity="0.75" />
      <path d="M48 2C41.500 12 34.500 20.500 27.500 28C21 35 13 41.500 2 48" fill="none" stroke={c.rim} strokeWidth="0.6" opacity="0.9" />
    </g>
  );
}

// ---------------------------------------------------------------- a page as it turns
/** The light on a page while it's lifted: it bends, so it's dark by the fold, lit along its back and dark again at its edge. */
export function BendArt({ side = "left" }) {
  const left = side === "left", at = left ? { x1: 172, x2: 9 } : { x1: 172, x2: 335 };
  const stops = left ? [[0, "#7d3a3a", 0.62], [0.3, "#9a5148", 0.34], [0.62, "#a86a58", 0.14], [0.86, "#8f4a45", 0.3], [1, "#7d3a3a", 0.46]] : [[0, "#7d3a3a", 0.5], [0.22, "#a86a58", 0.16], [0.5, "#fffefb", 0.35], [0.8, "#a86a58", 0.1], [1, "#8f4a45", 0.3]];
  return (
    <g>
      <defs><linearGradient id="bend" gradientUnits="userSpaceOnUse" y1="0" y2="0" {...at}>{stops.map(([o, tone, a]) => <stop key={o} offset={o} stopColor={tone} stopOpacity={a} />)}</linearGradient></defs>
      <path d={sheetPath(side)} fill="url(#bend)" />
    </g>
  );
}
/** The shadow it throws on the page beneath, softer towards its edge. */
export function CastArt({ side = "left" }) {
  const at = side === "left" ? { x1: 172, x2: 9 } : { x1: 172, x2: 335 };
  return (
    <g>
      <defs><linearGradient id="cast" gradientUnits="userSpaceOnUse" y1="0" y2="0" {...at}>{[[0, 0.5], [0.55, 0.36], [0.82, 0.22], [1, 0]].map(([o, a]) => <stop key={o} offset={o} stopColor="#7a3238" stopOpacity={a} />)}</linearGradient></defs>
      <path d={sheetPath(side)} fill="url(#cast)" />
    </g>
  );
}
