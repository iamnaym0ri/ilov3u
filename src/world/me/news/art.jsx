// What plays on the little stage, act by act: each thing a drawing of its own, so it can come on by itself (acts.jsx says when).
// Plain functions, painted once (play/games/_solo/paint.jsx). Everything is lit from above left.
import { BRASS, HEART, LILAC, Lin, n1, PAPER, Rad, RUBY, seeded, tube, WOOD } from "../drawn/workshop.jsx";

/** A painted cloth at the back and the boards in front of it. 340 x 270; what stands on the boards stands at 228 or below. */
export const CLOTH = [0, 0, 340, 270];
const Boards = ({ top = "#e2b684", low = "#b98350", line = "#7f5236", at = 206 }) => (
  <g>
    <Lin id="boards" stops={[[0, top], [1, low]]} />
    <rect y={at} width="340" height={270 - at} fill="url(#boards)" />
    {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${n1(170 + (i - 6) * 27)} ${at}L${n1(170 + (i - 6) * 41)} 270`} stroke={line} strokeOpacity=".38" strokeWidth="1" />)}
    <path d={`M0 ${at}H340`} stroke={line} strokeOpacity=".7" strokeWidth="1.300" />
    <Lin id="shade" stops={[[0, "#3a130f", 0.3], [1, "#3a130f", 0]]} />
    <rect y={at} width="340" height="14" fill="url(#shade)" />
    <Rad id="pool" stops={[[0, "#fff6d8", 0.6], [0.6, "#fff1c8", 0.26], [1, "#fff1c8", 0]]} />
    <ellipse cx="170" cy="236" rx="134" ry="25" fill="url(#pool)" />
  </g>
);

// ---------------------------------------------------------------- questions (the box and the cards themselves: play/ask/boxArt.jsx, deckArt.jsx)
/** The cloth of the question game, hung up: fine stripes, and a garland of paper hearts. */
export const StripedCloth = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="cloth" stops={[[0, "#fdf3e6"], [1, "#f6e6d4"]]} />
    <rect width="340" height="270" fill="url(#cloth)" />
    {Array.from({ length: 11 }, (_, i) => (
      <g key={i} transform={`translate(${i * 33 - 8} 0)`}>
        <rect width="2" height="206" fill="#7d8fbf" opacity=".34" /><rect x="5" width="5" height="206" fill="#7d8fbf" opacity=".24" /><rect x="13" width="2" height="206" fill="#7d8fbf" opacity=".34" />
      </g>
    ))}
    <path d="M30 52Q100 84 170 70T310 52" fill="none" stroke="#a8744f" strokeWidth="1.200" />
    {[[52, 61, -12], [84, 70.500, -6], [118, 74, 3], [152, 72, 8], [188, 67.500, 9], [222, 64.500, 5], [256, 61.500, 8], [288, 57, 12]].map(([x, y, turn], i) => (
      <g key={x} transform={`translate(${x} ${y + 8}) rotate(${turn}) scale(.72)`}>
        <path d={HEART} fill="#4a171f" opacity=".16" transform="translate(1.400 2)" />
        <path d={HEART} fill={["#dc4260", "#b49be2", "#f3a9b1", "#eab257"][i % 4]} stroke={["#7c1532", "#574089", "#a8475c", "#8a4d1c"][i % 4]} strokeWidth="1.100" />
        <path d="M-7.500-4.500A3.200 3.200 0 0 1-4.600-7" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.500" />
      </g>
    ))}
    <Boards top="#dcae80" low="#b07b4c" />
  </g>
);
export const CARD = [0, 0, 120, 156];
/** A question card's other side; its words are laid over it (acts.jsx). */
export const CardPaper = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="paper" stops={[[0, "#fffefb"], [1, "#fdf3e4"]]} />
    <rect x=".6" y=".6" width="118.800" height="154.800" rx="11" fill="url(#paper)" stroke="#8c6656" strokeWidth="1.200" />
    <rect x="6" y="6" width="108" height="144" rx="6.500" fill="none" stroke="#eab257" strokeWidth="1.300" />
  </g>
);
export const SKIES = [0, 0, 72, 72];
const SNAP = [[2, 2], [37, 2], [2, 37], [37, 37]];
/** Four little photos to choose from: a sunset, a night, a bright day, lights over the snow. Somebody has taken the night. */
export const FourSkies = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="dusk" stops={[[0, "#f6a5a0"], [0.6, "#fbc98a"], [1, "#fde7b4"]]} />
    <Lin id="dark" stops={[[0, "#2f2c62"], [1, "#6a62ab"]]} />
    <Lin id="noon" stops={[[0, "#8fc7ee"], [1, "#dff1fb"]]} />
    <Lin id="north" stops={[[0, "#1d2f4f"], [1, "#2f6a74"]]} />
    {["dusk", "dark", "noon", "north"].map((sky, i) => (
      <g key={sky} transform={`translate(${SNAP[i].join(" ")})`}>
        <rect x="1" y="1.800" width="31" height="31" rx="6" fill="#5b3a30" opacity=".14" />
        <rect width="31" height="31" rx="6" fill={`url(#${sky})`} />
        {i === 0 && <><circle cx="15.500" cy="20.500" r="6" fill="#fff3cf" /><path d="M0 21H31V25A6 6 0 0 1 25 31H6A6 6 0 0 1 0 25Z" fill="#a3577e" /><path d="M10 24.300H21M12.500 27.300H18.500" stroke="#fbd9a8" strokeWidth="1.200" /></>}
        {i === 1 && <><path d="M19.500 7.500A7.600 7.600 0 1 0 24.600 17A6.200 6.200 0 0 1 19.500 7.500Z" fill="#fdf0c4" />{[[6, 7], [10, 24], [25, 25], [26, 7]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1" fill="#fff" />)}</>}
        {i === 2 && <><circle cx="23" cy="8.500" r="4" fill="#fff0b8" /><path d="M7.500 21.500A4.300 4.300 0 0 1 8.600 13A6.200 6.200 0 0 1 20 12.800A4.500 4.500 0 0 1 22.400 21.500Z" fill="#fff" /></>}
        {i === 3 && <><path d="M3 17C8 7 12 16 17 9S26 9 28.500 4" fill="none" stroke="#8ff0bd" strokeWidth="4.200" opacity=".55" /><path d="M3 17C8 7 12 16 17 9S26 9 28.500 4" fill="none" stroke="#d5ffe6" strokeWidth="1.200" /><path d="M0 25L8 18L14 24L21 17L31 25A6 6 0 0 1 25 31H6A6 6 0 0 1 0 25Z" fill="#eaf4fb" /></>}
        <rect x=".6" y=".6" width="29.800" height="29.800" rx="5.400" fill="none" stroke={i === 1 ? RUBY.mid : "#fff"} strokeWidth={i === 1 ? 2.200 : 1.200} opacity={i === 1 ? 1 : 0.75} />
      </g>
    ))}
    <path d={HEART} transform="translate(62.500 9) scale(.5) rotate(10)" fill={RUBY.mid} stroke="#fff" strokeWidth="2.400" paintOrder="stroke" />
  </g>
);

// ---------------------------------------------------------------- the little things (the small drawings on the signs: world/first/whats.jsx)
/** An evening blue wall with small moons, so that what's light stands out. */
export const QuietCloth = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="wall" stops={[[0, "#8d7bbd"], [1, "#b9a5dc"]]} />
    <rect width="340" height="270" fill="url(#wall)" />
    {Array.from({ length: 9 }, (_, i) => Array.from({ length: 6 }, (_, k) => (
      <g key={`${i}${k}`} transform={`translate(${10 + i * 40 + (k % 2) * 20} ${44 + k * 29})`} fill="#f4ecff" opacity=".3">
        {(i + k) % 3 ? <circle r="1.700" /> : <path d={HEART} transform="scale(.36)" />}
      </g>
    )))}
    <Boards top="#dcae80" low="#b07b4c" />
    <rect y="196" width="340" height="11" fill="#fff6ea" stroke="#8f6a8f" strokeWidth="1" />
  </g>
);
export const SAYS = [0, 0, 190, 160];
/** What somebody wrote in the chat, cut out of board, on a stand. */
export const Says = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="bubble" stops={[[0, "#fffdfb"], [1, "#ffe6e4"]]} />
    <Lin id="pole" x1="0" x2="1" y2="0" stops={tube(WOOD)} />
    <ellipse cx="98" cy="153" rx="42" ry="5" fill="#3a130f" opacity=".28" />
    <rect x="89" y="92" width="11" height="56" fill="url(#pole)" stroke={WOOD.line} strokeWidth="1.200" />
    <path d="M62 153C62 147 70 145 79 145H110C119 145 127 147 127 153Z" fill={WOOD.mid} stroke={WOOD.line} strokeWidth="1.300" /><path d="M70 148.500Q94 145.500 118 148.500" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.200" />
    <path d="M32 8H162Q182 8 182 28V78Q182 98 162 98H46C40 106 30 112 17 112 23 106 25 99 24 92Q12 89 12 78V28Q12 8 32 8Z" fill="#a8475c" transform="translate(2.600 3.400)" />
    <path d="M32 8H162Q182 8 182 28V78Q182 98 162 98H46C40 106 30 112 17 112 23 106 25 99 24 92Q12 89 12 78V28Q12 8 32 8Z" fill="url(#bubble)" stroke="#a8475c" strokeWidth="1.500" />
    <path d="M17 42V30Q17 13 34 13H120" fill="none" stroke="#fff" strokeWidth="2.400" />
  </g>
);
export const KNACK = [0, 0, 56, 84];
/** A little round sign on a stick; what's on it is laid over it. */
export const Knack = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Rad id="disc" cx=".4" cy=".34" r=".8" stops={[[0, "#fffefb"], [0.7, "#fff7ec"], [1, "#f3dfc8"]]} />
    <Lin id="stick" x1="0" x2="1" y2="0" stops={tube(WOOD)} />
    <ellipse cx="29" cy="80.500" rx="10" ry="2.400" fill="#3a130f" opacity=".3" />
    <rect x="25.500" y="46" width="5" height="34" rx="1.500" fill="url(#stick)" stroke={WOOD.line} strokeWidth="1" />
    <circle cx="29.400" cy="29.600" r="26" fill="#3a130f" opacity=".2" />
    <circle cx="28" cy="28" r="26" fill="url(#disc)" stroke="#a8744f" strokeWidth="1.300" /><circle cx="28" cy="28" r="23" fill="none" stroke="#eab257" strokeWidth="1" />
  </g>
);

// ---------------------------------------------------------------- one: flowers
export const GardenCloth = () => {
  const r = seeded(77);
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <Lin id="sky" stops={[[0, "#bfe0f5"], [0.6, "#fdf0dc"], [1, "#ffe1cf"]]} />
      <Lin id="hedge" stops={[[0, "#9cc687"], [1, "#5f9259"]]} />
      <rect width="340" height="270" fill="url(#sky)" />
      <circle cx="82" cy="104" r="19" fill="#ffe9a6" />
      <circle cx="82" cy="104" r="28" fill="#fff3c4" opacity=".45" />
      <path d="M214 98c0-8 9-11 14-6 3-10 18-10 21 0 8-4 16 1 16 8Z" fill="#fff" opacity=".9" />
      <path d="M0 170C40 146 78 150 112 164 150 142 210 140 250 160 284 146 316 150 340 162V210H0Z" fill="#b9d8a4" />
      <path d="M0 180H340V210H0Z" fill="url(#hedge)" />
      {Array.from({ length: 46 }, (_, i) => {
        const x = i * 7.600, y = 178 + (r() - 0.5) * 7;
        return <circle key={i} cx={n1(x)} cy={n1(y)} r={n1(6 + r() * 3)} fill={["#8bbb78", "#9cc687", "#7aad6c"][Math.floor(r() * 3)]} />;
      })}
      {Array.from({ length: 34 }, (_, i) => <circle key={i} cx={n1(6 + r() * 328)} cy={n1(178 + r() * 24)} r={n1(1.400 + r() * 1.300)} fill={["#fff6ee", "#ffc3cb", "#ffe08a"][Math.floor(r() * 3)]} opacity=".9" />)}
      {Array.from({ length: 60 }, (_, i) => <path key={i} d={`M${n1(r() * 340)} ${n1(180 + r() * 24)}q2-3 4-1`} fill="none" stroke="#456f41" strokeOpacity=".35" strokeWidth="1" />)}
      <Boards />
    </g>
  );
};
export const BOX = [0, 0, 210, 58];
export const FlowerBox = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="plank" stops={[[0, WOOD.lit], [0.5, WOOD.mid], [1, WOOD.dark]]} />
    <ellipse cx="110" cy="53" rx="100" ry="5" fill="#3a130f" opacity=".25" />
    <path d="M10 8C40 2 170 2 200 8L196 18H14Z" fill="#5a3a30" />
    {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={16 + i * 7.200} cy={8.500 + (i % 3)} r="3" fill={i % 2 ? "#6d4a3c" : "#7f5a48"} />)}
    {[12, 31].map((y, i) => (
      <g key={y}>
        <path d={`M${8 + i * 1.500} ${y}H${202 - i * 1.500}L${200 - i * 1.500} ${y + 18}H${10 + i * 1.500}Z`} fill="url(#plank)" stroke={WOOD.line} strokeWidth="1.300" />
        <path d={`M12 ${y + 2.500}H198`} stroke={WOOD.glint} strokeWidth="1.300" />
        <path d={`M30 ${y + 8}C60 ${y + 6} 80 ${y + 11} 110 ${y + 8}M124 ${y + 12}C150 ${y + 9} 170 ${y + 13} 188 ${y + 10}`} fill="none" stroke={WOOD.deep} strokeOpacity=".6" strokeWidth="1" />
        {[16, 194].map((x) => <circle key={x} cx={x} cy={y + 9} r="1.500" fill={WOOD.line} />)}
      </g>
    ))}
    <g transform="translate(105 31) scale(.95)"><path d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth="1.200" /><path d="M-7.500-5C-6.500-7-4.500-7.700-3-7.300" fill="none" stroke={RUBY.glint} strokeWidth="1.700" /></g>
  </g>
);
const leaf = (d, vein, k) => (
  <g key={k}>
    <path d={d} fill="url(#leaf)" stroke="#355a35" strokeWidth="1.100" />
    <path d={vein} fill="none" stroke="#d8ebcc" strokeOpacity=".75" strokeWidth=".9" />
  </g>
);
const Green = () => <Lin id="leaf" x1="0" y1="0" x2="1" y2="1" stops={[[0, "#b4d99f"], [0.5, "#79a86b"], [1, "#4d7d49"]]} />;
/** The rose's stem with its thorns and leaves; the flower sits at 40 4. */
export const STEM = [0, 0, 80, 118];
export const Stem = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Green />
    <path d="M40 4C42 40 37 78 41 118" fill="none" stroke="#355a35" strokeWidth="6.200" />
    <path d="M40 4C42 40 37 78 41 118" fill="none" stroke="#6b9c5e" strokeWidth="4" />
    <path d="M39 6C41 40 36 78 39.800 116" fill="none" stroke="#b4d99f" strokeWidth="1.100" />
    <path d="M41.500 38 46 34.500 41.500 43ZM37.500 66 33 63 37.700 71Z" fill="#b8485c" stroke="#7c1532" strokeWidth=".7" />
    {leaf("M40 62C46 44 62 42 76 48 72 62 56 70 40 64Z", "M42 62C52 56 62 52 73 49M50 58l3-6M58 54.500l3-5M52 57l7 3M60 53.500l6 2", 1)}
    {leaf("M39 90C32 72 17 70 4 77 9 91 24 98 39 92Z", "M37 90C28 84 18 80 7 78M30 86l-4-6M21 82l-4-5M28 85l-6 4M20 81.500l-6 3", 2)}
  </g>
);
/** One petal, its foot at 0 0, opening upwards: a shell, deep where it cups, its lip rolled over into the light. */
export const PETAL = [-40, -62, 80, 70];
export const Petal = ({ ring = 0 }) => {
  const [deep, mid, lit, lip] = [["#a31d3c", "#d23a58", "#ec6a80", "#ffb9c2"], ["#8f1734", "#c42d4c", "#e2536c", "#ffa9b5"], ["#7c1230", "#b02544", "#d2405c", "#f98fa0"]][ring];
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <Rad id="petal" own cx={0} cy={4} r={62} stops={[[0, deep], [0.42, mid], [0.82, lit], [1, lit]]} />
      <Lin id="lip" x1="0" y1="0" x2="1" y2="0.5" stops={[[0, "#fff0ee"], [0.4, lip], [1, lit]]} />
      <path d="M0 5C-20 4-37-12-37-32-37-48-20-56 0-55 20-56 37-48 37-32 37-12 20 4 0 5Z" transform="translate(1.500 3)" fill="#4a0a1e" opacity=".3" />
      <path d="M0 5C-20 4-37-12-37-32-37-48-20-56 0-55 20-56 37-48 37-32 37-12 20 4 0 5Z" fill="url(#petal)" stroke="#7c1532" strokeWidth="1.100" />
      <path d="M-36.500-30C-37-47-20-55.500 0-54.500 20-55.500 37-47 36.500-30 32-40 22-46 9-46.500 3-44.500-4-45-9-46.500-22-46-32-40-36.500-30Z" fill="url(#lip)" />
      <path d="M-36.500-30C-32-40-22-46-9-46.500-4-45 3-44.500 9-46.500 22-46 32-40 36.500-30" fill="none" stroke="#7c1532" strokeOpacity=".35" strokeWidth=".9" />
      <path d="M-14-6C-20-15-24-24-26-33M14-6C20-15 24-24 26-33" fill="none" stroke="#7c1532" strokeOpacity=".16" strokeWidth=".9" />
      <path d="M-31-40C-26-47-16-51.500-5-52" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.600" />
    </g>
  );
};
/** The rose's heart: petals still wound round each other. */
export const BUD = [-24, -24, 48, 48];
export const Bud = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Rad id="bud" cx=".36" cy=".3" r=".85" stops={[[0, "#e8637a"], [0.45, "#b82a4a"], [1, "#6b0f2a"]]} />
    <circle cx="1" cy="2.500" r="21" fill="#4a0a1e" opacity=".32" />
    <path d="M-20-2C-21-14-10-22 1-21 13-21 22-11 20 2 18 14 8 21-4 20-15 18-20 8-20-2Z" fill="url(#bud)" stroke="#7c1532" strokeWidth="1.100" />
    {/* four petals wound inwards, each behind the next */}
    <path d="M-19 2C-12 13 6 15 15 4 19-1 19.500-6 18-10 21 4 12 17-3 18.500-11 18-17 11-19 2Z" fill="#d2405c" stroke="#7c1532" strokeWidth=".9" />
    <path d="M17-9C9-2-2-3-7-11-9-14-9-17-8-19.500-1-23 12-20 17-9Z" fill="#dc5069" stroke="#7c1532" strokeWidth=".9" />
    <path d="M-18-5C-13-15-7-16-6-10-6-3 0 3 8 3 2 11-9 10-14 4-17 1-18-2-18-5Z" fill="#c42d4c" stroke="#7c1532" strokeWidth=".9" />
    <path d="M-6-9C-3-15 7-14 10-6 11 0 7 5 1 4-5 3-8-3-6-9Z" fill="#a31d3c" stroke="#6b0f2a" strokeWidth=".9" />
    <path d="M-2-6C1-9 6-7 6-3 6 0 3 2 1 0-1-1 0-4 2-3.500" fill="none" stroke="#5c0a22" strokeWidth="1.800" />
    <path d="M-7-18.500C0-21.500 9-19 14-12M-17-6C-14-12.500-10-14.500-8-13.500M-17.500 5C-13 11-5 13.500 3 12.500M-4.500-10C-1.500-13.500 5-12.500 8-8" fill="none" stroke="#ffb9c2" strokeWidth="1.300" />
  </g>
);
export const TULIP = [0, 0, 64, 132];
export const Tulip = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Green />
    <Lin id="t1" x1="0" y1="0" x2="1" y2="1" stops={[[0, "#ffe9a6"], [0.5, "#f8c14f"], [1, "#dd8f33"]]} />
    <Lin id="t2" stops={[[0, "#fff0bd"], [0.5, "#fbd06a"], [1, "#e29a3a"]]} />
    <path d="M32 44C31 74 34 104 32 132" fill="none" stroke="#355a35" strokeWidth="5.600" />
    <path d="M32 44C31 74 34 104 32 132" fill="none" stroke="#7fb070" strokeWidth="3.600" />
    {leaf("M33 130C36 104 46 86 60 74 62 98 52 120 35 132Z", "M35 128C41 108 50 92 58 79", 1)}
    {leaf("M31 131C24 112 16 100 5 92 5 112 14 126 29 132Z", "M29 129C22 114 15 104 8 97", 2)}
    <path d="M12 18C10 32 14 46 32 48 50 46 54 32 52 18 47 20 44 24 42 27 40 18 36 11 32 6 28 11 24 18 22 27 20 24 17 20 12 18Z" fill="url(#t1)" stroke="#a5601f" strokeWidth="1.200" />
    <path d="M32 6C24 16 21 30 26 46 30 48.500 34 48.500 38 46 43 30 40 16 32 6Z" fill="url(#t2)" stroke="#a5601f" strokeWidth="1.100" />
    <path d="M32 14V44M28.500 22C27 30 28 38 29.500 44M35.500 22C37 30 36 38 34.500 44" fill="none" stroke="#c97a28" strokeOpacity=".5" strokeWidth=".9" />
    <path d="M15 24C15 32 17 38 21 42M28 16C25.500 21 24.500 26 24.500 31" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.600" />
  </g>
);
export const DAISY = [0, 0, 74, 118];
export const Daisy = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Green />
    <Rad id="sun" cx=".36" cy=".32" r=".8" stops={[[0, "#fff0b0"], [0.45, "#f8c14f"], [1, "#c97a28"]]} />
    <Lin id="white" stops={[[0, "#ffffff"], [1, "#e6dbee"]]} />
    <path d="M37 38C40 66 34 92 37 118" fill="none" stroke="#355a35" strokeWidth="5" />
    <path d="M37 38C40 66 34 92 37 118" fill="none" stroke="#7fb070" strokeWidth="3.200" />
    {leaf("M37 96C44 82 56 78 68 82 64 94 52 101 37 98Z", "M39 96C48 90 56 86 65 83", 1)}
    {Array.from({ length: 13 }, (_, i) => (
      <g key={i} transform={`translate(37 36) rotate(${n1((i * 360) / 13 + (i % 2) * 3)})`}>
        <path d="M0-6C-6.500-12-7.500-24-4-31-2-33.500 2-33.500 4-31 7.500-24 6.500-12 0-6Z" fill="url(#white)" stroke="#9a83ab" strokeWidth=".9" />
        <path d="M-1.500-12V-26M1.700-13V-24" stroke="#b7a4c6" strokeOpacity=".7" strokeWidth=".7" />
      </g>
    ))}
    <circle cx="37" cy="36" r="10" fill="url(#sun)" stroke="#a5601f" strokeWidth="1" />
    {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={n1(37 + Math.cos(i * 2.399) * Math.sqrt(i) * 1.850)} cy={n1(36 + Math.sin(i * 2.399) * Math.sqrt(i) * 1.850)} r=".95" fill={i % 3 ? "#d98d2e" : "#fff0b0"} />)}
  </g>
);

// ---------------------------------------------------------------- two: the wardrobe
export const DressingCloth = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <rect width="340" height="270" fill="#eee4fb" />
    {Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 30 - 4} width="15" height="210" fill="#e0d1f5" />)}
    {Array.from({ length: 12 }, (_, i) => Array.from({ length: 5 }, (_, k) => <path key={`${i}${k}`} d={`M${i * 30 + 18.500} ${66 + k * 32 + (i % 2) * 15}c-2.500-1.800-3.800-3-3.800-4.600a2 2 0 0 1 3.800-1 2 2 0 0 1 3.800 1c0 1.600-1.300 2.800-3.800 4.600Z`} fill="#d3a7d6" opacity=".55" />))}
    <Lin id="mirror" x1="0" y1="0" x2="1" y2="1" stops={[[0, "#ffffff"], [0.5, "#dcebfb"], [1, "#b8d0ee"]]} />
    <Lin id="gilt" x1="0" y1="0" x2="1" y2="1" stops={[[0, BRASS.glint], [0.4, BRASS.mid], [1, BRASS.deep]]} />
    <ellipse cx="82" cy="126" rx="31" ry="45" fill="#4a3a78" opacity=".16" transform="translate(4 4)" />
    <ellipse cx="82" cy="126" rx="31" ry="45" fill="url(#gilt)" stroke={BRASS.line} strokeWidth="1.300" />
    <ellipse cx="82" cy="126" rx="25" ry="39" fill="url(#mirror)" stroke={BRASS.line} strokeWidth="1" />
    <path d="M66 132 90 96M72 146 100 106" stroke="#fff" strokeWidth="4" opacity=".75" />
    <Boards top="#d9a87c" low="#a9744e" />
    <rect x="0" y="198" width="340" height="9" fill="#fffaf3" stroke="#9a86b8" strokeWidth="1" />
  </g>
);
export const FORM = [0, 0, 90, 176];
/** A dressmaker's form: linen over a turned shape, seams, a brass neck, one leg with three feet. */
export const DressForm = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="linen" x1="0" x2="1" y2="0" stops={[[0, "#e6cdb2"], [0.3, "#fff6e8"], [0.65, "#f3dcc0"], [1, "#c9a27c"]]} />
    <Lin id="pole" x1="0" x2="1" y2="0" stops={tube(WOOD)} />
    <Lin id="cap" x1="0" x2="1" y2="0" stops={tube(BRASS)} />
    <ellipse cx="50" cy="171" rx="34" ry="4.500" fill="#3a130f" opacity=".25" />
    <path d="M42 98H48V158H42Z" fill="url(#pole)" stroke={WOOD.line} strokeWidth="1" />
    <path d="M45 154C36 156 24 162 18 169M45 154C54 156 66 162 72 169M45 154V170" fill="none" stroke={WOOD.line} strokeWidth="6" />
    <path d="M45 154C36 156 24 162 18 169M45 154C54 156 66 162 72 169M45 154V170" fill="none" stroke={WOOD.mid} strokeWidth="3.800" />
    <path d="M38 14C38 20 34 23 26 25 18 27 16 34 19 44 22 54 27 60 27 68 26 78 21 86 21 98 30 104 60 104 69 98 69 86 64 78 63 68 63 60 68 54 71 44 74 34 72 27 64 25 56 23 52 20 52 14Z" fill="url(#linen)" stroke="#8f6244" strokeWidth="1.300" />
    <path d="M45 16V102M31 26C33 46 36 54 35 68 34 82 32 90 32 101M59 26C57 46 54 54 55 68 56 82 58 90 58 101M27 68C38 71 52 71 63 68" fill="none" stroke="#8f6244" strokeOpacity=".5" strokeWidth=".9" strokeDasharray="3 2" />
    <path d="M37 10H53V15H37Z" fill="url(#cap)" stroke={BRASS.line} strokeWidth="1" />
    <circle cx="45" cy="6" r="4.500" fill="url(#cap)" stroke={BRASS.line} strokeWidth="1" />
  </g>
);
/** Paper clothes, cut out: a white edge round them, and the tabs that hold them. `which`: 0 a party dress, 1 a raincoat, 2 the starry one. */
export const DRESS = [0, 0, 130, 136];
const SHAPES = [
  "M47 14C52 20 78 20 83 14L97 22 105 44 91 49 88 43C87 52 87 58 88 64L114 116C98 126 32 126 16 116L42 64C43 58 43 52 42 43L39 49 25 44 33 22Z",
  "M50 12C55 17 75 17 80 12L99 21 116 64 101 70 92 50C93 72 98 94 102 112 88 119 42 119 28 112 32 94 37 72 38 50L29 70 14 64 31 21Z",
  "M46 20C54 25 76 25 84 20L88 34C86 44 85 52 86 60 104 76 116 98 120 116 100 128 30 128 10 116 14 98 26 76 44 60 45 52 44 44 42 34Z",
];
export const Dress = ({ which = 0 }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="red" x1="0" y1="0" x2="1" y2="1" stops={[[0, "#f58c9c"], [0.4, "#dc4260"], [1, "#97203f"]]} />
    <Lin id="rain" x1="0" y1="0" x2="1" y2="1" stops={[[0, "#ffe9a6"], [0.45, "#f8c14f"], [1, "#d98d2e"]]} />
    <Lin id="night" stops={[[0, "#8f76c6"], [0.45, "#6a5cb0"], [1, "#3f3a86"]]} />
    <Lin id="tulle" stops={[[0, "#d9cbf6", 0.9], [1, "#b49be2", 0.5]]} />
    {/* the paper: tabs, then the white edge */}
    <path d={["M36 8H46V22H36ZM84 8H94V22H84ZM20 58 10 62 14 72 24 68ZM110 58 120 62 116 72 106 68Z", "M38 6H48V20H38ZM82 6H92V20H82ZM22 92 12 92 12 104 24 104ZM108 92 118 92 118 104 106 104Z", "M36 12H46V28H36ZM84 12H94V28H84ZM18 78 8 74 5 84 15 89ZM112 78 122 74 125 84 115 89Z"][which]} fill="#fffaf3" stroke="#b9a08d" strokeWidth=".9" />
    <path d={SHAPES[which]} transform="translate(2 3)" fill="none" stroke="#3a130f" strokeOpacity=".22" strokeWidth="8" />
    <path d={SHAPES[which]} fill="#fffdf9" stroke="#b9a08d" strokeWidth="8" />
    <path d={SHAPES[which]} fill="#fffdf9" stroke="#fffdf9" strokeWidth="6.400" />
    {which === 0 && (
      <g>
        <path d={SHAPES[0]} fill="url(#red)" stroke={RUBY.line} strokeWidth="1.200" />
        <path d="M46 68C40 86 32 104 27 119M56 70C53 88 49 106 47 122M65 70V123M74 70C77 88 81 106 83 122M84 68C90 86 98 104 103 119" fill="none" stroke="#7c1532" strokeOpacity=".45" strokeWidth="1.300" />
        <path d="M50 72C46 88 40 104 36 117M61 74C60 90 57 106 56 121M79 73C83 90 89 105 93 118" fill="none" stroke="#ffb3bf" strokeOpacity=".7" strokeWidth="1.300" />
        <path d="M17 115C22 121 27 121 31 119 36 124 43 124 47 121 53 126 60 126 65 122.500 70 126 77 126 83 121 87 124 94 124 99 119 103 121 108 121 113 115" fill="none" stroke="#fff3ee" strokeWidth="4" />
        <path d="M42 62C50 66 80 66 88 62L89 70C80 74 50 74 41 70Z" fill="#fff3ee" stroke={RUBY.line} strokeWidth="1" />
        {[[52, 34], [78, 34], [58, 50], [73, 50], [48, 92], [66, 98], [84, 90], [36, 108], [58, 112], [92, 110], [74, 84]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.300" fill="#fff3ee" />)}
        <path d="M65 67C58 60 52 61 52 66S58 72 65 67ZM65 67C72 60 78 61 78 66S72 72 65 67Z" fill={RUBY.lit} stroke={RUBY.line} strokeWidth="1" />
        <path d="M47 16C53 23 77 23 83 16" fill="none" stroke="#fff3ee" strokeWidth="3.400" />
      </g>
    )}
    {which === 1 && (
      <g>
        <path d={SHAPES[1]} fill="url(#rain)" stroke="#9a5a1c" strokeWidth="1.200" />
        <path d="M65 18V117M40 52C41 74 38 96 35 113M90 52C89 74 92 96 95 113" fill="none" stroke="#9a5a1c" strokeOpacity=".55" strokeWidth="1.200" />
        <path d="M50 12C46 22 54 28 65 24 76 28 84 22 80 12 75 17 55 17 50 12Z" fill="#ffd87a" stroke="#9a5a1c" strokeWidth="1.100" />
        {[36, 54, 72, 90].map((y) => <g key={y}><circle cx="71" cy={y} r="3.200" fill="#5c86bd" stroke="#2f527f" strokeWidth=".9" /><circle cx="70" cy={y - 1} r="1" fill="#e6f1fd" /></g>)}
        <path d="M42 82H57V97C52 100 47 100 42 97ZM76 82H91V97C86 100 81 100 76 97Z" fill="#ffd87a" stroke="#9a5a1c" strokeWidth="1.100" />
        <path d="M42 86H57M76 86H91" stroke="#9a5a1c" strokeOpacity=".6" strokeWidth="1" strokeDasharray="2.400 1.800" />
        <path d="M35 24C28 38 22 52 18 62M44 54C44 66 43 74 42 80" fill="none" stroke="#fff7d8" strokeWidth="2" strokeOpacity=".85" />
      </g>
    )}
    {which === 2 && (
      <g>
        <path d={SHAPES[2]} fill="url(#night)" stroke={LILAC.line} strokeWidth="1.200" />
        <path d="M44 62C30 78 18 98 13 114 22 121 34 124 44 123 38 104 40 82 48 64ZM86 62C100 78 112 98 117 114 108 121 96 124 86 123 92 104 90 82 82 64Z" fill="url(#tulle)" />
        <path d="M52 66C48 86 48 106 50 124M65 66V125M78 66C82 86 82 106 80 124" fill="none" stroke="#d9cbf6" strokeOpacity=".4" strokeWidth="1.100" />
        {[[28, 102, 3], [40, 88, 2.200], [56, 82, 2.600], [58, 108, 3.400], [74, 94, 2.400], [90, 84, 2.800], [100, 104, 3.200], [82, 114, 2.200], [46, 114, 2], [66, 46, 2.200], [56, 38, 1.800], [76, 36, 2]].map(([x, y, s]) => <path key={`${x}${y}`} d={`M${x} ${y - s * 1.300}L${n1(x + s * 0.35)} ${n1(y - s * 0.35)} ${n1(x + s * 1.300)} ${y} ${n1(x + s * 0.35)} ${n1(y + s * 0.35)} ${x} ${n1(y + s * 1.300)} ${n1(x - s * 0.35)} ${n1(y + s * 0.35)} ${n1(x - s * 1.300)} ${y} ${n1(x - s * 0.35)} ${n1(y - s * 0.35)}Z`} fill="#ffe7a6" />)}
        <path d="M44 58C52 62 78 62 86 58L86.500 65C78 69 52 69 43.500 65Z" fill="#f6c866" stroke="#99591d" strokeWidth="1" />
        <path d="M46 21C54 26 76 26 84 21" fill="none" stroke="#f6c866" strokeWidth="2.600" />
      </g>
    )}
  </g>
);
export const RAIL = [0, 0, 96, 150];
/** A brass rail on wheels, more to try on hanging from it. */
export const Rail = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx="50" cy="146" rx="44" ry="4" fill="#3a130f" opacity=".22" />
    <path d="M10 142V14H86V142M4 142H18M78 142H92" fill="none" stroke={BRASS.line} strokeWidth="5.600" />
    <path d="M10 142V14H86V142M4 142H18M78 142H92" fill="none" stroke={BRASS.mid} strokeWidth="3.400" />
    <path d="M9 140V13H85" fill="none" stroke={BRASS.glint} strokeWidth="1.100" />
    {[["#a3cb92", "#456f41", 24, 60], ["#f3798c", "#7c1532", 40, 76], ["#a5c9ef", "#43659a", 56, 66], ["#fbe3c8", "#8c6656", 72, 82]].map(([c, line, x, long], i) => (
      <g key={x}>
        <path d={`M${x} 14V22M${x} 22L${x - 9} 30H${x + 9}Z`} fill="none" stroke={WOOD.line} strokeWidth="1.500" />
        <path d={`M${x - 9} 29C${x - 5} 32 ${x + 5} 32 ${x + 9} 29L${x + 12} ${30 + long}C${x + 5} ${34 + long} ${x - 5} ${34 + long} ${x - 12} ${30 + long}Z`} fill={c} stroke={line} strokeWidth="1.200" />
        <path d={`M${x - 3} 38L${x - 5} ${28 + long}M${x + 4} 38L${x + 5} ${28 + long}`} stroke={line} strokeOpacity=".4" strokeWidth="1.100" />
        <path d={`M${x - 7} 35L${x - 9} ${20 + long}`} stroke="#fff" strokeOpacity=".7" strokeWidth="1.500" />
        {i % 2 === 0 && <path d={`M${x - 11} ${20 + long}H${x + 11}`} stroke="#fffaf3" strokeWidth="2.600" />}
      </g>
    ))}
    <circle cx="10" cy="145" r="3" fill="#5a3a30" /><circle cx="86" cy="145" r="3" fill="#5a3a30" />
  </g>
);

// ---------------------------------------------------------------- three: games like places, out of a book that opens
export const EveningCloth = () => {
  const r = seeded(918273);
  return (
    <g>
      <Lin id="eve" stops={[[0, "#3d4583"], [0.55, "#8a78bd"], [0.8, "#f0a9ac"], [1, "#ffd9b0"]]} />
      <rect width="340" height="270" fill="url(#eve)" />
      {Array.from({ length: 34 }, (_, i) => <circle key={i} cx={n1(r() * 340)} cy={n1(56 + r() * 74)} r={n1(0.7 + r() * 0.9)} fill="#fff3c4" opacity={n1(0.5 + r() * 0.5)} />)}
      <Boards top="#a9744e" low="#6f4634" line="#3a1c14" />
    </g>
  );
};
export const BOOK = [0, 0, 236, 54];
export const Book = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="pl" x1="0" x2="1" y2="0" stops={[[0, "#fffdf6"], [0.8, "#f6e6d0"], [1, "#d3b28e"]]} />
    <Lin id="pr" x1="0" x2="1" y2="0" stops={[[0, "#d3b28e"], [0.2, "#f9ecd9"], [1, "#fffaf0"]]} />
    <ellipse cx="122" cy="49" rx="114" ry="5" fill="#1c0a14" opacity=".35" />
    <path d="M6 44 30 8H206L230 44 226 50H10Z" fill={RUBY.dark} stroke={RUBY.line} strokeWidth="1.300" />
    {[4, 2, 0].map((y) => (
      <g key={y}>
        <path d={`M12 ${41 + y / 2}L34 ${8 + y / 2}C60 ${4 + y / 2} 96 ${4 + y / 2} 118 ${10 + y / 2}V${45 + y / 2}C92 ${37 + y / 2} 46 ${36 + y / 2} 12 ${41 + y / 2}Z`} fill="url(#pl)" stroke={PAPER.line} strokeWidth=".9" />
        <path d={`M224 ${41 + y / 2}L202 ${8 + y / 2}C176 ${4 + y / 2} 140 ${4 + y / 2} 118 ${10 + y / 2}V${45 + y / 2}C144 ${37 + y / 2} 190 ${36 + y / 2} 224 ${41 + y / 2}Z`} fill="url(#pr)" stroke={PAPER.line} strokeWidth=".9" />
      </g>
    ))}
    <path d="M28 32C50 27 86 27 106 32M130 32C150 27 186 27 208 32" fill="none" stroke="#c9a797" strokeWidth="1.300" strokeDasharray="7 3" />
  </g>
);
const edge = { stroke: "#fffaf3", strokeWidth: 2.4, strokeLinejoin: "round" }; // (cut paper: a white edge)
export const HILLS = [0, 0, 220, 122];
export const Hills = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="h1" stops={[[0, "#8b88c4"], [1, "#5d5a96"]]} />
    <Lin id="h2" stops={[[0, "#8bbb9b"], [1, "#4f8468"]]} />
    <Rad id="moon" cx=".36" cy=".32" r=".8" stops={[[0, "#fffbe0"], [0.6, "#ffe7a6"], [1, "#f0b95e"]]} />
    <circle cx="164" cy="28" r="20" fill="url(#moon)" {...edge} />
    <circle cx="158" cy="22" r="3.500" fill="#f0c878" opacity=".6" /><circle cx="170" cy="33" r="4.600" fill="#f0c878" opacity=".5" /><circle cx="172" cy="19" r="2.200" fill="#f0c878" opacity=".5" />
    <path d="M4 122C16 84 40 52 58 34 70 48 80 60 88 70 102 50 116 38 128 30 150 56 190 92 216 122Z" fill="url(#h1)" {...edge} />
    <path d="M58 34C52 40 46 48 41 55 48 52 52 58 57 53 62 58 66 52 74 54 68 47 63 40 58 34ZM128 30C121 35 114 41 108 48 116 46 121 52 127 47 133 52 138 46 146 48 140 42 134 35 128 30Z" fill="#fff" />
    <path d="M2 122C30 88 74 84 104 98 140 80 190 86 218 122Z" fill="url(#h2)" {...edge} />
    {[[28, 104, 1], [44, 98, 1.200], [176, 100, 1.300], [194, 108, 1], [158, 96, 0.9]].map(([x, y, s]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M-2 4H2V10H-2Z" fill="#6f4634" />
        <path d="M0-20 8-6H4L10 5H-10L-4-6H-8Z" fill="#2f6350" stroke="#d8ebcc" strokeWidth=".8" />
        <path d="M-1-15-5-7M-2-4-6 3" stroke="#8bbb9b" strokeWidth="1.300" />
      </g>
    ))}
  </g>
);
export const TOWER = [0, 0, 60, 116];
export const Tower = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="white" x1="0" x2="1" y2="0" stops={[[0, "#fff"], [0.6, "#f6e6e0"], [1, "#d3b0b2"]]} />
    <Lin id="bands" x1="0" x2="1" y2="0" stops={[[0, "#f3798c"], [0.5, "#dc4260"], [1, "#97203f"]]} />
    <Rad id="lamp" stops={[[0, "#fff8d0", 0.95], [0.5, "#ffe08a", 0.5], [1, "#ffe08a", 0]]} />
    <circle cx="30" cy="25" r="25" fill="url(#lamp)" />
    <path d="M20 38H40L46 112H14Z" fill="url(#white)" {...edge} />
    <path d="M18.800 52H41.200L42.500 68H17.500ZM16.300 84H43.700L45 100H15Z" fill="url(#bands)" />
    <path d="M26 112V102a4 4 0 0 1 8 0V112Z" fill="#5a3a30" />
    <path d="M20 38H40L46 112H14Z" fill="none" stroke="#8a5560" strokeWidth=".9" />
    <path d="M16 34H44V39H16Z" fill="#5d5a96" stroke="#322f5c" strokeWidth="1" />
    <path d="M22 18H38V34H22Z" fill="#ffe08a" stroke="#322f5c" strokeWidth="1.100" />
    <path d="M30 18V34M22 26H38" stroke="#322f5c" strokeWidth=".9" />
    <path d="M19 18C22 9 38 9 41 18Z" fill="#dc4260" stroke={RUBY.line} strokeWidth="1.100" />
    <path d="M30 11V5" stroke={RUBY.line} strokeWidth="1.500" /><circle cx="30" cy="4.500" r="1.800" fill={BRASS.lit} stroke={BRASS.line} strokeWidth=".7" />
  </g>
);
export const TENT = [0, 0, 84, 88];
export const Tent = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="in" stops={[[0, "#ffd97a"], [1, "#e88a4a"]]} />
    <path d="M12 38H72L76 84H8Z" fill="#fffaf3" {...edge} />
    {[0, 2, 4].map((i) => <path key={i} d={`M${12 + i * 12} 38H${24 + i * 12}L${21.600 + i * 13.600} 84H${8 + i * 13.600}Z`} fill="#b49be2" />)}
    <path d="M42 46C36 58 32 72 31 84H53C52 72 48 58 42 46Z" fill="url(#in)" stroke={LILAC.line} strokeWidth="1.100" />
    <path d="M42 8C34 22 18 30 6 34L10 42C18 45 22 40 26 42 31 45 36 40 42 42 48 45 53 40 58 42 63 45 68 41 74 42L78 34C66 30 50 22 42 8Z" fill="#8f76c6" {...edge} />
    <path d="M42 9C38 22 30 32 26 41M42 9C46 22 54 32 58 41M42 9V41" fill="none" stroke="#d9cbf6" strokeWidth="1.400" />
    <path d="M12 38H72L76 84H8Z" fill="none" stroke={LILAC.line} strokeWidth=".9" />
    <path d="M42 9V1L54 4.500 42 8" fill={RUBY.mid} stroke={RUBY.line} strokeWidth="1" />
  </g>
);
export const SEA = [0, 0, 210, 40];
export const Sea = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="sea" stops={[[0, "#a5d0ef"], [1, "#5c8fc4"]]} />
    <path d="M4 38V18C12 8 22 8 30 17 38 8 48 8 56 17 64 8 74 8 82 17 90 8 100 8 108 17 116 8 126 8 134 17 142 8 152 8 160 17 168 8 178 8 186 17 192 10 200 10 206 16V38Z" fill="url(#sea)" {...edge} />
    <path d="M12 24C18 20 24 20 30 24M62 25C68 21 74 21 80 25M116 24C122 20 128 20 134 24M166 25C172 21 178 21 184 25" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.500" />
  </g>
);
export const BOAT = [0, 0, 56, 60];
export const Boat = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="paper" x1="0" y1="0" x2="1" y2="1" stops={[[0, "#fff"], [1, "#e6d3df"]]} />
    <path d="M28 6 44 38H12Z" fill="url(#paper)" stroke="#9a6d7c" strokeWidth="1.100" />
    <path d="M28 6V38" stroke="#9a6d7c" strokeWidth=".9" />
    <path d="M28 6 44 38H28Z" fill="#c9a9bb" opacity=".45" />
    <path d="M2 34 28 40 54 34 44 54H12Z" fill="url(#paper)" stroke="#9a6d7c" strokeWidth="1.200" />
    <path d="M2 34 28 40 12 54M54 34 28 40 44 54" fill="none" stroke="#9a6d7c" strokeWidth=".8" />
    <g transform="translate(22 27) scale(.42)"><path d={HEART} fill={RUBY.mid} /></g>
  </g>
);
export const LIGHTS = [0, 0, 260, 44];
export const Lights = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M0 4C40 34 90 36 130 22 170 36 220 34 260 4" fill="none" stroke="#4a2434" strokeWidth="1.500" />
    {[[24, 19, 0], [52, 29, 1], [82, 31, 2], [112, 27, 3], [148, 27, 0], [178, 31, 1], [208, 29, 2], [236, 19, 3]].map(([x, y, c]) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        <Rad id={`g${x}`} stops={[[0, "#ffeeb0", 0.7], [1, "#ffeeb0", 0]]} />
        <circle cy="5" r="12" fill={`url(#g${x})`} />
        <path d="M-1.800-2H1.800V1H-1.800Z" fill={BRASS.dark} />
        <path d="M0 1C5 1 6.500 5 5.500 8.500 4.500 12 2 13 0 13S-4.500 12-5.500 8.500C-6.500 5-5 1 0 1Z" fill={["#f3798c", "#ffd97a", "#a5d0ef", "#c9b3f0"][c]} stroke="#4a2434" strokeWidth=".8" />
        <path d="M-2.500 4.500C-3 6-3 7.500-2.600 9" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.200" />
      </g>
    ))}
  </g>
);

// ---------------------------------------------------------------- four: a pet that answers
export const RoomCloth = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="wall" stops={[[0, "#fbe3d3"], [1, "#fff1e2"]]} />
    <rect width="340" height="270" fill="url(#wall)" />
    {Array.from({ length: 9 }, (_, i) => Array.from({ length: 4 }, (_, k) => <circle key={`${i}${k}`} cx={20 + i * 38 + (k % 2) * 19} cy={74 + k * 32} r="2.300" fill="#eab4a2" opacity=".6" />))}
    <Lin id="out" stops={[[0, "#bfe0f5"], [1, "#fdf0dc"]]} />
    <path d="M206 74H282V152H206Z" fill="#fffaf3" stroke={WOOD.line} strokeWidth="1.300" />
    <path d="M211 79H277V147H211Z" fill="url(#out)" stroke={WOOD.line} strokeWidth="1" />
    <path d="M211 134C226 122 244 124 256 132 264 126 272 126 277 129V147H211Z" fill="#a3cb92" />
    <path d="M244 79V147M211 112H277" stroke="#fffaf3" strokeWidth="4" /><path d="M242 79V147M246 79V147M211 110H277M211 114H277" stroke={WOOD.line} strokeOpacity=".5" strokeWidth=".7" />
    <path d="M200 152H288V159H200Z" fill="#fffaf3" stroke={WOOD.line} strokeWidth="1.200" />
    <path d="M204 70C202 100 204 128 200 156 208 152 214 138 214 118 216 98 222 82 230 70ZM284 70C286 100 284 128 288 156 280 152 274 138 274 118 272 98 266 82 258 70Z" fill="#f3a9b2" stroke="#a8475c" strokeWidth="1.100" />
    <path d="M196 69H292" stroke={BRASS.line} strokeWidth="4.600" /><path d="M196 68.700H292" stroke={BRASS.lit} strokeWidth="2.600" />
    <Boards />
    <ellipse cx="160" cy="238" rx="112" ry="22" fill="#b98adb" opacity=".95" /><ellipse cx="160" cy="238" rx="112" ry="22" fill="none" stroke={LILAC.line} strokeWidth="1.200" />
    <ellipse cx="160" cy="238" rx="98" ry="18" fill="#f3eaff" /><ellipse cx="160" cy="238" rx="84" ry="14.500" fill="#d9c4f5" /><ellipse cx="160" cy="238" rx="105" ry="20" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.100" strokeDasharray="5 4" />
  </g>
);
const FUR = { line: "#8a4a1e", deep: "#c9742c", mid: "#f0a552", lit: "#ffd092", white: "#fff6ea" };
export const TAIL = [0, 0, 70, 90];
export const Tail = () => (
  <g strokeLinecap="round" fill="none">
    <path d="M14 78C38 82 54 66 50 46 47 30 36 28 38 14" stroke={FUR.line} strokeWidth="19" />
    <path d="M14 78C38 82 54 66 50 46 47 30 36 28 38 14" stroke={FUR.mid} strokeWidth="16.500" />
    <path d="M43.500 35 51 31M47 49.500 55.500 48.500M43 64 50 68" stroke={FUR.deep} strokeWidth="4.600" />
    <path d="M38.500 20C38 17 38 16 38 14" stroke={FUR.white} strokeWidth="16.500" />
    <path d="M12 72C32 76 46 64 43 46" stroke={FUR.lit} strokeWidth="3" />
  </g>
);
export const BODY = [0, 0, 104, 104];
export const Body = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="fur" x1="0" y1="0" x2="1" y2="1" stops={[[0, FUR.lit], [0.45, FUR.mid], [1, FUR.deep]]} />
    <Rad id="chest" cx=".45" cy=".3" r=".8" stops={[[0, "#fff"], [1, "#f6dcc4"]]} />
    <ellipse cx="54" cy="98" rx="46" ry="5" fill="#2a0c1c" opacity=".25" />
    <path d="M52 6C34 8 24 26 18 48 10 66 6 84 12 94 18 100 86 100 92 94 98 84 94 66 86 48 80 26 70 8 52 6Z" fill="url(#fur)" stroke={FUR.line} strokeWidth="1.500" />
    <path d="M16 58 28 62M12 72 25 74M88 58 76 62M92 72 79 74" stroke={FUR.deep} strokeWidth="4.600" />
    <path d="M52 24C40 26 34 42 36 60 38 72 46 78 52 78S66 72 68 60C70 42 64 26 52 24Z" fill="url(#chest)" />
    <path d="M36 66C32 76 30 88 32 96H47C49 88 48 78 47 70M68 66C72 76 74 88 72 96H57C55 88 56 78 57 70" fill="url(#fur)" stroke={FUR.line} strokeWidth="1.300" />
    <path d="M30 94C30 88 49 88 49 94 49 100 30 100 30 94ZM55 94C55 88 74 88 74 94 74 100 55 100 55 94Z" fill={FUR.white} stroke={FUR.line} strokeWidth="1.300" />
    <path d="M36.500 92.500V96.500M42.500 92.500V96.500M61.500 92.500V96.500M67.500 92.500V96.500" stroke={FUR.line} strokeWidth="1.100" />
    <path d="M30 40C24 54 18 70 17 82" fill="none" stroke="#fff0d8" strokeWidth="2.600" strokeOpacity=".9" />
  </g>
);
export const FACE = [0, 0, 112, 100];
/** `glad`: its eyes are closed for joy. */
export const Face = ({ glad = false }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="fur" x1="0" y1="0" x2="1" y2="1" stops={[[0, FUR.lit], [0.45, FUR.mid], [1, FUR.deep]]} />
    <path d="M14 44C10 26 12 12 17 5 27 8 36 15 42 23M98 44C102 26 100 12 95 5 85 8 76 15 70 23" fill="url(#fur)" stroke={FUR.line} strokeWidth="1.500" />
    <path d="M19 32C17 22 18 16 20 12 26 15 31 19 35 24ZM93 32C95 22 94 16 92 12 86 15 81 19 77 24Z" fill="#f7b3b5" stroke="#b8656e" strokeWidth=".9" />
    <path d="M56 16C82 16 103 32 103 56 103 80 82 92 56 92S9 80 9 56C9 32 30 16 56 16Z" fill="url(#fur)" stroke={FUR.line} strokeWidth="1.500" />
    <path d="M56 18V32M45 19.500 47 30M67 19.500 65 30" stroke={FUR.deep} strokeWidth="4.600" />
    <path d="M11 52 23 55M12 64 24 64M101 52 89 55M100 64 88 64" stroke={FUR.deep} strokeWidth="3.600" />
    <path d="M56 58C44 58 34 66 34 76 34 85 44 90 56 90S78 85 78 76C78 66 68 58 56 58Z" fill={FUR.white} />
    {glad ? (
      <path d="M27 57C30 49 41 49 44 57M68 57C71 49 82 49 85 57" fill="none" stroke="#4a2434" strokeWidth="3.400" />
    ) : (
      [35.500, 76.500].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="55" rx="8.200" ry="9.600" fill="#3a1c2c" />
          <path d={`M${x - 6} 58C${x - 4} 63.500 ${x + 4} 63.500 ${x + 6} 58`} fill="none" stroke="#a5672e" strokeWidth="2.400" />
          <circle cx={x - 2.700} cy="51" r="3.200" fill="#fff" /><circle cx={x + 3} cy="58.500" r="1.500" fill="#fff" />
        </g>
      ))
    )}
    <ellipse cx="25" cy="70" rx="7" ry="4" fill="#f58c8c" opacity=".6" /><ellipse cx="87" cy="70" rx="7" ry="4" fill="#f58c8c" opacity=".6" />
    <path d="M51 66.500C53 64.500 59 64.500 61 66.500 61 69.500 58 72 56 72S51 69.500 51 66.500Z" fill="#e2697b" stroke="#8c1b38" strokeWidth="1" />
    {glad ? <path d="M47 75C49 83 63 83 65 75 60 78 52 78 47 75Z" fill="#a31d3c" stroke="#5a2331" strokeWidth="1.300" /> : <path d="M56 72V75.500C55 79.500 49 80 46.500 77M56 75.500C57 79.500 63 80 65.500 77" fill="none" stroke="#5a2331" strokeWidth="1.700" />}
    <path d="M30 74 12 71M30 79 13 81M82 74 100 71M82 79 99 81" stroke="#fff" strokeOpacity=".9" strokeWidth="1.100" />
    <path d="M20 38C25 28 35 22.500 45 21" fill="none" stroke="#fff0d8" strokeWidth="2.600" />
  </g>
);
export const HAND = [0, 0, 60, 70];
/** A finger that comes to touch. */
export const Hand = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="skin" x1="0" y1="0" x2="1" y2="1" stops={[[0, "#fbe0c9"], [1, "#e0a988"]]} />
    <path d="M10 8C14 3 20 5 22 10L30 30C34 26 40 27 42 31 46 29 51 32 51 36 55 36 58 40 57 45L53 68H28C24 58 16 50 11 45 6 40 12 34 17 38L20 40 9 16C8 13 8 10 10 8Z" fill="url(#skin)" stroke="#9a5a48" strokeWidth="1.400" />
    <path d="M30 30 33 38M42 31 44 39M51 36 52 42" stroke="#9a5a48" strokeWidth="1.300" /><path d="M12 11C13 8.500 16 8.500 17.500 11" fill="none" stroke="#fff" strokeWidth="1.600" />
  </g>
);
export const LOVE = [-14, -13, 28, 26];
export const Love = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Rad id="ruby" cx=".34" cy=".28" r=".85" stops={[[0, RUBY.glint], [0.25, RUBY.lit], [0.6, RUBY.mid], [1, RUBY.deep]]} />
    <path d={HEART} fill="url(#ruby)" stroke={RUBY.line} strokeWidth="1.200" />
    <path d="M-7.500-5C-6.500-7-4.500-7.700-3-7.300" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.800" />
  </g>
);

// ---------------------------------------------------------------- five: this chest
export const HallCloth = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <rect width="340" height="270" fill="#fff0e6" />
    {Array.from({ length: 9 }, (_, i) => Array.from({ length: 5 }, (_, k) => <g key={`${i}${k}`} transform={`translate(${14 + i * 40 + (k % 2) * 20} ${66 + k * 32})`} fill="none" stroke="#e6a99f" strokeOpacity=".6" strokeWidth="1.300"><path d="M0 16C0 11 0 8 0 4M0 12C-3 12-5 10-5 7-2 7 0 9 0 12ZM0 9C3 9 5 7 5 4 2 4 0 6 0 9Z" /><path d="M0 2C-1.700.8-2.400 0-2.400-1A1.300 1.300 0 0 1 0-1.700 1.300 1.300 0 0 1 2.400-1C2.400 0 1.700.8 0 2Z" fill="#e6a99f" stroke="none" fillOpacity=".7" /></g>))}
    <Boards top="#e2b684" low="#c49060" />
    <rect x="0" y="196" width="340" height="11" fill="#fffaf3" stroke="#c79a6d" strokeWidth="1" />
  </g>
);
export const CHEST = [0, 0, 176, 170];
/** The chest without its drawer fronts: a top, three dark openings, two feet. */
export const ChestBody = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="wood" x1="0" x2="1" y2="0" stops={[[0, "#fff3e2"], [0.4, "#f8e5cc"], [1, "#e6c49c"]]} />
    <Lin id="top" stops={[[0, "#fff6e6"], [1, "#eccba3"]]} />
    <ellipse cx="94" cy="164" rx="82" ry="5" fill="#3a130f" opacity=".26" />
    <path d="M20 156H42L38 167H24ZM134 156H156L152 167H138Z" fill="#d6aa7b" stroke={WOOD.line} strokeWidth="1.300" />
    <rect x="10" y="14" width="156" height="144" rx="4" fill="url(#wood)" stroke={WOOD.line} strokeWidth="1.500" />
    <path d="M13 18V154" stroke="#fff" strokeOpacity=".8" strokeWidth="1.300" />
    {[22, 67, 112].map((y) => <rect key={y} x="20" y={y} width="136" height="40" rx="7" fill="#6b4030" stroke="#5a3422" strokeWidth="1.300" />)}
    {[22, 67, 112].map((y) => <path key={y} d={`M21 ${y + 7}Q21 ${y + 1} 27 ${y + 1}H149Q155 ${y + 1} 155 ${y + 7}V${y + 11}H21Z`} fill="#2a0f0c" opacity=".45" />)}
    <path d="M4 6H172V15H4Z" fill="url(#top)" stroke={WOOD.line} strokeWidth="1.400" />
    <path d="M7 8.300H169" stroke="#fff" strokeWidth="1.300" />
  </g>
);
export const FRONT = [0, 0, 144, 48];
export const DrawerFront = ({ name = 0 }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="front" stops={[[0, "#fffefb"], [1, "#fbeedd"]]} />
    <Rad id="knob" cx=".36" cy=".3" r=".8" stops={[[0, BRASS.glint], [0.4, BRASS.lit], [0.75, BRASS.mid], [1, BRASS.deep]]} />
    <rect x="3" y="4" width="138" height="41" rx="8" fill="#4a171f" opacity=".2" transform="translate(1 2.500)" />
    <rect x="3" y="3" width="138" height="41" rx="8" fill="url(#front)" stroke="#a8744f" strokeWidth="1.300" />
    <rect x="8" y="8" width="128" height="31" rx="5" fill="none" stroke="#ecd6bf" strokeWidth="1.300" />
    <rect x="42" y="13" width="60" height="21" rx="4" fill={BRASS.mid} stroke={BRASS.line} strokeWidth="1.100" />
    <rect x="47" y="16.500" width="50" height="14" rx="2" fill="#fffaf0" stroke={BRASS.line} strokeWidth=".9" />
    <path d={["M53 24C56 20 58 27 61 23S66 20 69 24 74 20 77 23.500 82 20 86 24", "M54 23.500C57 26 60 20 63 23.500S70 20 73 24 79 20 83 23", "M52 23C55 20 58 26 62 23S68 26 71 23 76 20 80 24 86 21 90 23"][name]} fill="none" stroke="#5a2331" strokeWidth="1.700" />
    {[24, 120].map((x) => <g key={x}><circle cx={x + 1.200} cy="25.500" r="5.200" fill="#4a171f" opacity=".25" /><circle cx={x} cy="23.500" r="5" fill="url(#knob)" stroke={BRASS.line} strokeWidth="1" /></g>)}
  </g>
);

// ---------------------------------------------------------------- six: day and night
export const DayCloth = ({ night = false }) => {
  const r = seeded(5150);
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <Lin id="wall" stops={night ? [[0, "#3a2433"], [1, "#4a2f3c"]] : [[0, "#fdebdc"], [1, "#fff5ea"]]} />
      <Lin id="sky" stops={night ? [[0, "#232a5c"], [1, "#6a5fa8"]] : [[0, "#a9d6f2"], [1, "#fdf0dc"]]} />
      <rect width="340" height="270" fill="url(#wall)" />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${i * 30 + 6} 0V206`} stroke={night ? "#5a3b49" : "#f6d9c6"} strokeWidth="7" opacity=".7" />)}
      <rect x="56" y="72" width="118" height="112" rx="4" fill={night ? "#8d6350" : "#fffaf3"} stroke={night ? "#2a1412" : WOOD.line} strokeWidth="1.400" />
      <rect x="64" y="80" width="102" height="96" fill="url(#sky)" stroke={night ? "#2a1412" : WOOD.line} strokeWidth="1.100" />
      {night ? (
        <g>
          {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={n1(68 + r() * 94)} cy={n1(84 + r() * 60)} r={n1(0.7 + r())} fill="#ffeec2" />)}
          <path d="M136 92a13 13 0 1 0 11 19 11 11 0 0 1-11-19Z" fill="#ffe7a6" stroke="#d9a24a" strokeWidth=".9" />
        </g>
      ) : (
        <g>
          <circle cx="140" cy="104" r="12" fill="#ffd66e" /><circle cx="140" cy="104" r="18" fill="#fff3c4" opacity=".5" />
          <path d="M74 108c0-7 8-9 12-5 3-8 15-8 17 0 7-3 13 1 13 7Z" fill="#fff" opacity=".95" />
        </g>
      )}
      <path d="M64 158C80 144 104 146 120 156 136 146 154 148 166 154V176H64Z" fill={night ? "#3d5a52" : "#a3cb92"} />
      <path d="M115 80V176M64 128H166" stroke={night ? "#8d6350" : "#fffaf3"} strokeWidth="5" />
      <path d="M112.500 80V125.500H64M117.500 80V125.500H166M112.500 176V130.500H64M117.500 176V130.500H166" fill="none" stroke={night ? "#2a1412" : WOOD.line} strokeOpacity=".5" strokeWidth=".8" />
      <path d="M50 184H180V192H50Z" fill={night ? "#8d6350" : "#fffaf3"} stroke={night ? "#2a1412" : WOOD.line} strokeWidth="1.300" />
      <Boards {...(night ? { top: "#6f4a3d", low: "#4a2c26", line: "#1c0a0a" } : {})} />
    </g>
  );
};
export const TABLE = [0, 0, 104, 74];
export const Table = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="t" stops={[[0, WOOD.glint], [0.4, WOOD.lit], [1, WOOD.mid]]} />
    <Lin id="leg" x1="0" x2="1" y2="0" stops={tube(WOOD)} />
    <ellipse cx="56" cy="69" rx="46" ry="4.500" fill="#1c0a0a" opacity=".3" />
    <path d="M14 14H24L21 69H16ZM80 14H90L88 69H83Z" fill="url(#leg)" stroke={WOOD.line} strokeWidth="1.200" />
    <path d="M10 13H94V26H10Z" fill={WOOD.mid} stroke={WOOD.line} strokeWidth="1.200" />
    <circle cx="52" cy="19.500" r="2.800" fill={BRASS.lit} stroke={BRASS.line} strokeWidth=".9" />
    <path d="M3 4H101V13H3Z" fill="url(#t)" stroke={WOOD.line} strokeWidth="1.300" /><path d="M6 6.300H98" stroke="#fff" strokeOpacity=".8" strokeWidth="1.200" />
  </g>
);
