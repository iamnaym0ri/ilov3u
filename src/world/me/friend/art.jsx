// "tell a friend": the window, the card on its sill, the plane it becomes, the neighbours' tree. Plain functions, painted once
// (play/games/_solo/paint.jsx). Everything is lit from above left.
import { Bow, BRASS, HEART, LILAC, Lin, n1, PAPER, Rad, RUBY, seeded, Thread, WOOD } from "../drawn/workshop.jsx";
import { Bird, House } from "../drawn/pieces.jsx";

export const VIEW = [0, 0, 340, 320];
/** Outside: an evening sky, two rows of hills, the neighbours' tree. */
export const Outside = () => {
  const r = seeded(60607);
  const crown = Array.from({ length: 30 }, () => [270 + (r() - 0.5) * 108, 74 + (r() - 0.5) * 82, 10 + r() * 8, Math.floor(r() * 3)]);
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <Lin id="sky" stops={[[0, "#8fb6e6"], [0.4, "#d6c8f0"], [0.72, "#ffd2cf"], [1, "#ffe9c9"]]} />
      <Lin id="far" stops={[[0, "#bcb2e2"], [1, "#a8c9b4"]]} />
      <Lin id="near" stops={[[0, "#a8cf94"], [1, "#6fa267"]]} />
      <Lin id="bark" x1="0" x2="1" y2="0" stops={[[0, "#a8754c"], [0.4, "#8a5a3c"], [1, "#5f3a2a"]]} />
      <rect width="340" height="320" fill="url(#sky)" />
      <circle cx="74" cy="196" r="26" fill="#fff3c4" opacity=".55" /><circle cx="74" cy="196" r="17" fill="#ffe08a" />
      <g fill="#fff">
        <path d="M34 92c0-9 10-12 15-6 4-11 20-11 23 0 9-4 18 1 18 9Z" opacity=".92" /><path d="M36 93H89C80 89 48 89 36 93Z" fill="#cdbfe8" opacity=".6" />
        <path d="M112 54c0-6 7-8 10-4 3-7 13-7 15 0 6-3 12 1 12 6Z" opacity=".8" />
        <path d="M186 118c0-6 7-8 10-4 3-7 13-7 15 0 6-3 12 1 12 6Z" opacity=".65" />
      </g>
      <path d="M0 226C50 196 92 200 134 214 180 190 236 192 340 222V320H0Z" fill="url(#far)" />
      <path d="M0 246C70 222 136 230 184 240 236 220 290 222 340 236V320H0Z" fill="url(#near)" stroke="#5d8f58" strokeOpacity=".5" strokeWidth="1" />
      {Array.from({ length: 46 }, (_, i) => <circle key={i} cx={n1(r() * 340)} cy={n1(248 + r() * 34)} r={n1(1 + r() * 1.500)} fill={["#fff6ee", "#ffb9c2", "#ffe08a"][Math.floor(r() * 3)]} />)}
      {/* the tree */}
      <g transform="translate(-16 0)">
      <path d="M288 256C294 214 290 170 294 128L306 128C306 170 306 214 316 256 306 260 296 260 288 256Z" fill="url(#bark)" stroke="#4d2c20" strokeWidth="1.200" />
      <path d="M296 186C280 178 264 172 246 172M300 150C308 136 318 128 330 122" fill="none" stroke="#4d2c20" strokeWidth="7.600" />
      <path d="M296 186C280 178 264 172 246 172M300 150C308 136 318 128 330 122" fill="none" stroke="#8a5a3c" strokeWidth="5.200" />
      <path d="M294 184C280 176.500 264 170.500 248 170.500" fill="none" stroke="#c09068" strokeWidth="1.200" />
      </g>
      {crown.map(([x, y, s, c], i) => <circle key={`d${i}`} cx={n1(x + 2)} cy={n1(y + 3)} r={n1(s + 1.500)} fill="#3f6b45" />)}
      {crown.map(([x, y, s, c], i) => <circle key={i} cx={n1(x)} cy={n1(y)} r={n1(s)} fill={["#8bbb78", "#79a86b", "#9ccb86"][c]} />)}
      {crown.slice(0, 22).map(([x, y, s], i) => <path key={i} d={`M${n1(x - s * 0.6)} ${n1(y - s * 0.2)}Q${n1(x - s * 0.3)} ${n1(y - s * 0.75)} ${n1(x + s * 0.3)} ${n1(y - s * 0.65)}`} fill="none" stroke="#d3ecc2" strokeOpacity=".8" strokeWidth="1.300" />)}
      {[[242, 60], [260, 44], [284, 58], [300, 44], [252, 88], [276, 92], [306, 82], [228, 78]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y}) scale(.26)`} d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth="2.400" />)}
    </g>
  );
};
/** The neighbours' birdhouse; `open`: its light is on, and somebody looks out. */
export const HOME = [14, 14, 106, 130];
export const Neighbours = ({ open = false }) => (
  <g>
    <House shut={!open} />
    {open && (
      <g>
        <Rad id="shine" stops={[[0, "#fff3b8", 0.75], [1, "#ffd97a", 0]]} />
        <circle cx="66" cy="83" r="36" fill="url(#shine)" />
        <g transform="translate(64 101) scale(.92)">
          <Bird c={{ line: "#8f5a17", deep: "#c07b22", dark: "#dd9a35", mid: "#f6c251", lit: "#ffe08f", glint: "#fff3c8" }} id="n" glad />
        </g>
      </g>
    )}
  </g>
);
/** The window's own frame and sill, in front of all that; the sky shows through its middle. */
export const WindowFrame = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="side" x1="0" x2="1" y2="0" stops={[[0, "#fffdf8"], [0.5, "#fbeedd"], [1, "#e2c4a4"]]} />
    <Lin id="over" stops={[[0, "#fffdf8"], [0.6, "#fbeedd"], [1, "#dcbb98"]]} />
    <Lin id="sill" stops={[[0, "#fffaf1"], [0.45, "#f8e5cc"], [1, "#d6aa7b"]]} />
    <Lin id="lace" x1="0" x2="1" y2="0" stops={[[0, "#fffdfd", 0.96], [0.6, "#fdeef0", 0.94], [1, "#f4d3d9", 0.94]]} />
    <path d="M17 17H323V272H17Z" fill="none" stroke="#4a2434" strokeOpacity=".22" strokeWidth="7" />
    <path fillRule="evenodd" d="M4 4H336V284H4ZM18 18V272H322V18Z" fill="url(#side)" stroke={WOOD.line} strokeWidth="1.300" />
    <path d="M4 4H336L322 18H18Z" fill="url(#over)" stroke={WOOD.line} strokeWidth="1.100" />
    <path d="M7 6.500H333M7 8V268" fill="none" stroke="#fff" strokeWidth="1.300" />
    {/* the curtains, tied back */}
    {[1, -1].map((way) => (
      <g key={way} transform={way > 0 ? undefined : "translate(340 0) scale(-1 1)"}>
        <path d="M10 14C40 14 62 16 78 20 74 74 50 118 26 146 34 184 40 226 38 270 28 274 18 270 10 272Z" fill="url(#lace)" stroke="#c98b98" strokeWidth="1.100" />
        <path d="M26 18C28 62 24 108 18 144M44 18C42 66 32 112 22 146M62 20C56 70 40 116 24 146M16 152C20 190 20 230 18 268M22 152C28 190 30 230 28 268" fill="none" stroke="#dc9dab" strokeOpacity=".55" strokeWidth="1.200" />
        <path d="M78 20C74 74 50 118 26 146 34 184 40 226 38 270" fill="none" stroke="#fff" strokeWidth="3.600" strokeDasharray=".1 5" />
        <g transform="translate(20 148)"><Bow s={0.72} c={LILAC} id={`tie${way}`} /></g>
      </g>
    ))}
    <path d="M4 12H336" stroke={BRASS.line} strokeWidth="6" /><path d="M4 11.500H336" stroke={BRASS.mid} strokeWidth="4" /><path d="M5 10.200H335" stroke={BRASS.glint} strokeWidth="1.100" />
    {Array.from({ length: 9 }, (_, i) => [12 + i * 8.500, 328 - i * 8.500]).flat().map((x) => <circle key={x} cx={x} cy="13" r="3.600" fill="none" stroke={BRASS.line} strokeWidth="1.600" />)}
    {/* the sill */}
    <path d="M0 274H340V312Q340 318 334 318H6Q0 318 0 312Z" fill="#3a130f" opacity=".14" transform="translate(0 2)" />
    <path d="M10 268H330L340 292H0Z" fill="url(#sill)" stroke={WOOD.line} strokeWidth="1.200" />
    <path d="M0 292H340V308Q340 312 336 312H4Q0 312 0 308Z" fill="#f1d5b2" stroke={WOOD.line} strokeWidth="1.200" />
    <path d="M3 294.500H337" stroke="#fff" strokeWidth="1.400" />
    <path d="M40 277C90 274 120 279 170 276M200 283C250 280 280 285 316 282" fill="none" stroke="#c99868" strokeOpacity=".55" strokeWidth="1" />
  </g>
);
/** What the card throws on the sill. */
export const FLOORED = [0, 0, 190, 24];
export const Floored = () => (
  <g>
    <Rad id="soft" stops={[[0, "#3a130f", 0.42], [0.6, "#3a130f", 0.2], [1, "#3a130f", 0]]} />
    <ellipse cx="98" cy="12" rx="92" ry="10" fill="url(#soft)" />
  </g>
);

/** The card's front, 180 x 236: a branch, two birds, one thread. The words are set over it (FriendSheet.jsx). */
export const CARD = [0, 0, 180, 236];
const sprig = (k, at) => (
  <g key={k} transform={at}>
    <path d="M0 0C6-2 12-7 15-14" fill="none" stroke="#6b9c5e" strokeWidth="1.500" />
    <path d="M5-2C3-8 6-12 10-13 11-8 9-4 5-2ZM10-7C14-10 19-9 21-6 17-3 13-4 10-7Z" fill="#a3cb92" stroke="#4d7d49" strokeWidth=".8" />
    <circle cx="16" cy="-16" r="2.600" fill="#ffb9c2" stroke={RUBY.line} strokeWidth=".8" />
  </g>
);
export const CardFront = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="paper" x1="0" y1="0" x2="1" y2="1" stops={[[0, "#fffefb"], [0.55, "#fff7ec"], [1, "#f4e0cb"]]} />
    <Lin id="dusk" stops={[[0, "#dfe9fb"], [0.6, "#f5e3f5"], [1, "#ffe3da"]]} />
    <Rad id="ruby" cx=".34" cy=".28" r=".85" stops={[[0, RUBY.glint], [0.25, RUBY.lit], [0.6, RUBY.mid], [1, RUBY.deep]]} />
    <Lin id="twig" stops={[[0, "#b98350"], [1, "#6f4634"]]} />
    <rect x=".8" y=".8" width="178.400" height="234.400" rx="9" fill="url(#paper)" stroke={PAPER.line} strokeWidth="1.200" />
    <rect x="7.500" y="7.500" width="165" height="221" rx="5" fill="none" stroke={RUBY.mid} strokeOpacity=".75" strokeWidth="1.200" strokeDasharray="4.500 3.200" />
    {/* the picture: an arched window of its own */}
    <path d="M20 146V84C20 42 50 20 90 20S160 42 160 84V146Z" fill="url(#dusk)" stroke={PAPER.line} strokeWidth="1.100" />
    <path d="M22.500 143V84C22.500 44 52 22.500 90 22.500" fill="none" stroke="#fff" strokeWidth="1.600" />
    <circle cx="90" cy="70" r="33" fill="#fff6d6" opacity=".9" /><circle cx="90" cy="70" r="25" fill="#ffedb8" opacity=".8" />
    <path d="M20 132C50 118 70 124 92 130 118 116 140 120 160 128V146H20Z" fill="#bcdcab" />
    {/* the branch, and who sits on it */}
    <path d="M20 118C48 112 70 117 92 113 118 109 138 112 160 104" fill="none" stroke="#4d2c20" strokeWidth="6" />
    <path d="M20 118C48 112 70 117 92 113 118 109 138 112 160 104" fill="none" stroke="url(#twig)" strokeWidth="4.200" />
    <path d="M22 116.300C48 110.600 70 115.500 92 111.500 118 107.500 138 110.300 158 103.200" fill="none" stroke="#e0b184" strokeWidth="1" />
    <path d="M36 114C34 104 30 98 26 95M146 107C149 97 153 92 156 88" fill="none" stroke="#6f4634" strokeWidth="2.200" />
    {[[27, 95, -60], [31, 103, 200], [155, 89, -40], [150, 98, 20], [90, 113, 80], [64, 115, 100], [120, 110, 70]].map(([x, y, a]) => <path key={x} transform={`translate(${x} ${y}) rotate(${a})`} d="M0 0C2-5 8-6 12-3 9 2 4 3 0 0Z" fill="#9cc687" stroke="#4d7d49" strokeWidth=".8" />)}
    {[[40, 112], [140, 108], [24, 92], [158, 86]].map(([x, y]) => (
      <g key={x} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-2.800" rx="1.900" ry="2.600" transform={`rotate(${a})`} fill="#ffd3da" stroke="#c4586c" strokeWidth=".5" />)}<circle r="1.300" fill="#f8c14f" /></g>
    ))}
    <g transform="translate(58 114.500) scale(1.420)"><Bird id="a" /></g>
    <g transform="translate(123 110.500) scale(-1.420 1.420)"><Bird c={LILAC} id="b" glad /></g>
    <Thread d="M79 87C82 100 88 104 90.500 104S99 99 102 84" w={1.500} />
    <g transform="translate(90.500 109) scale(.72)"><path d={HEART} fill="url(#ruby)" stroke={RUBY.line} strokeWidth="1.400" /><path d="M-7.500-5C-6.500-7-4.500-7.700-3-7.300" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.700" /></g>
    {sprig(1, "translate(13 223) scale(.72)")}
    {sprig(2, "translate(167 223) scale(-.72 .72)")}
    {/* the fold down the middle, hardly there */}
    <path d="M90 3V233" stroke="#8c6656" strokeOpacity=".13" strokeWidth="1.200" /><path d="M91 3V233" stroke="#fff" strokeOpacity=".6" strokeWidth=".8" />
  </g>
);
/** Half of its back, 90 wide: lilac paper with small hearts. */
export const BACK = [0, 0, 90, 236];
export const CardBack = () => (
  <g>
    <Lin id="back" x1="0" y1="0" x2="1" y2="1" stops={[[0, "#f1e8fd"], [1, "#cdb9ee"]]} />
    <path d="M9 .8H90V235.200H9Q.8 235.200 .8 227V9Q.8 .8 9 .8Z" fill="url(#back)" stroke={LILAC.line} strokeWidth="1.200" />
    {Array.from({ length: 4 }, (_, i) => Array.from({ length: 9 }, (_, k) => <path key={`${i}${k}`} transform={`translate(${14 + i * 22 + (k % 2) * 11} ${20 + k * 25}) scale(.34)`} d={HEART} fill="#fff" opacity=".85" />))}
  </g>
);
/** What it is folded into; its nose is at the right, up. */
export const PLANE = [0, 0, 132, 112];
export const Plane = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="wing" x1="0" y1="0" x2="1" y2="0.4" stops={[[0, "#f6e6d3"], [0.6, "#fffdf8"], [1, "#fff"]]} />
    <Lin id="keel" x1="0" y1="1" x2="1" y2="0" stops={[[0, "#a78bd8"], [1, "#d9cbf6"]]} />
    <Lin id="low" x1="0" y1="1" x2="1" y2="0" stops={[[0, "#e2c9b2"], [1, "#fff7ec"]]} />
    <Thread d="M48 66C34 74 26 64 16 74S8 92 14 98" w={1.600} />
    <g transform="translate(13 101) scale(.5)"><path d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth="1.800" /></g>
    <path d="M126 8 47 58 56 92 68 68Z" fill="url(#keel)" stroke={LILAC.line} strokeWidth="1.200" />
    <path d="M126 8 5 42 47 58Z" fill="url(#wing)" stroke={PAPER.line} strokeWidth="1.200" />
    <path d="M126 8 66 66 104 84Z" fill="url(#low)" stroke={PAPER.line} strokeWidth="1.200" />
    <path d="M116 13 16 42M118 13 50 54" fill="none" stroke={RUBY.mid} strokeOpacity=".6" strokeWidth="1.100" strokeDasharray="4 3" />
    <path d="M120 16 75 64M118 21 101 76" fill="none" stroke={RUBY.mid} strokeOpacity=".45" strokeWidth="1.100" strokeDasharray="4 3" />
    <path d="M124 9 9 41.500" stroke="#fff" strokeWidth="1.300" />
    <g transform="translate(56 38) rotate(-16) scale(.52 .42)"><path d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth="1.600" /></g>
  </g>
);
