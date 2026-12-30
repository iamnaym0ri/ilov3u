// The little theatre "what's new" is shown in: its arch, its curtain, its footlights. Plain functions, painted once (paint.jsx).
import { Bow, BRASS, HEART, LILAC, Lin, n1, PAPER, Rad, RUBY, tube, WOOD } from "../drawn/workshop.jsx";

/** The whole front, 340 wide; the stage is open from 28 to 312 and from 34 to 252. */
export const ARCH = [0, 0, 340, 300];
const PILLAR = (x, flip) => (
  <g transform={flip ? `translate(${340 - x} 0) scale(-1 1)` : `translate(${x} 0)`}>
    <path d="M2 40H25V252H2Z" fill="url(#pillar)" stroke={WOOD.line} strokeWidth="1.200" />
    {[7, 12.500, 18].map((at) => <path key={at} d={`M${at} 62V232`} stroke={WOOD.deep} strokeOpacity=".5" strokeWidth="1.300" strokeLinecap="round" />)}
    {[8.400, 13.900, 19.400].map((at) => <path key={at} d={`M${at} 62V232`} stroke={WOOD.glint} strokeOpacity=".8" strokeWidth=".9" strokeLinecap="round" />)}
    <path d="M0 40H27.500L25.500 52H2Z" fill="url(#gold)" stroke={BRASS.line} strokeWidth="1.100" />
    <path d="M1 240H27V252H1Z" fill="url(#gold)" stroke={BRASS.line} strokeWidth="1.100" />
    <path d="M2 43H25M2.500 243H25" stroke={BRASS.glint} strokeWidth="1.100" />
  </g>
);
export const Arch = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="pillar" x1="0" x2="1" y2="0" stops={[[0, WOOD.lit], [0.35, WOOD.mid], [1, WOOD.dark]]} />
    <Lin id="beam" stops={[[0, WOOD.lit], [0.45, WOOD.mid], [1, WOOD.dark]]} />
    <Lin id="gold" stops={[[0, BRASS.glint], [0.25, BRASS.lit], [0.6, BRASS.mid], [1, BRASS.deep]]} />
    <Lin id="velvet" stops={[[0, "#8c1b38"], [0.45, "#c9304c"], [0.85, "#a51f3e"], [1, "#7c1532"]]} />
    <Lin id="apron" stops={[[0, "#c99868"], [0.2, "#b27f52"], [1, "#7f5236"]]} />
    {/* what the arch throws on the stage */}
    <Lin id="thrown" stops={[[0, "#5a1a2c", 0.4], [1, "#5a1a2c", 0]]} />
    <path d="M26 48H314V104H26Z" fill="url(#thrown)" />
    {/* the valance: seven swags of velvet, a gold fringe under each */}
    {Array.from({ length: 7 }, (_, i) => {
      const x = 24 + i * 41.700, w = 41.700;
      return (
        <g key={i}>
          <path d={`M${n1(x)} 36H${n1(x + w)}V50C${n1(x + w * 0.86)} ${70 + (i % 2) * 2} ${n1(x + w * 0.14)} ${70 + (i % 2) * 2} ${n1(x)} 50Z`} fill="url(#velvet)" stroke={RUBY.line} strokeWidth="1" />
          <path d={`M${n1(x + 5)} 38C${n1(x + 8)} 50 ${n1(x + 12)} 56 ${n1(x + w / 2)} 60M${n1(x + w - 5)} 38C${n1(x + w - 8)} 50 ${n1(x + w - 12)} 56 ${n1(x + w / 2)} 60M${n1(x + 13)} 38C${n1(x + 14)} 46 ${n1(x + 17)} 50 ${n1(x + w / 2)} 53`} fill="none" stroke="#7c1532" strokeOpacity=".55" strokeWidth="1.300" />
          <path d={`M${n1(x + 9)} 39C${n1(x + 11)} 48 ${n1(x + 15)} 53 ${n1(x + w / 2)} 56.500`} fill="none" stroke="#f3798c" strokeOpacity=".65" strokeWidth="1.200" />
          {Array.from({ length: 11 }, (_, k) => {
            const t = (k + 0.5) / 11, fx = x + t * w, fy = 50 + Math.sin(Math.PI * t) * 15.500;
            return <path key={k} d={`M${n1(fx)} ${n1(fy)}V${n1(fy + 6.500)}`} stroke={k % 2 ? BRASS.mid : BRASS.lit} strokeWidth="2.300" />;
          })}
          <path d={`M${n1(x)} 50C${n1(x + w * 0.14)} ${70 + (i % 2) * 2} ${n1(x + w * 0.86)} ${70 + (i % 2) * 2} ${n1(x + w)} 50`} fill="none" stroke={BRASS.line} strokeWidth="3" />
          <path d={`M${n1(x)} 50C${n1(x + w * 0.14)} ${70 + (i % 2) * 2} ${n1(x + w * 0.86)} ${70 + (i % 2) * 2} ${n1(x + w)} 50`} fill="none" stroke={BRASS.lit} strokeWidth="1.500" />
        </g>
      );
    })}
    {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={n1(24 + i * 41.700)} cy="49" r="3.600" fill={BRASS.mid} stroke={BRASS.line} strokeWidth=".9" />)}
    {PILLAR(1, false)}
    {PILLAR(1, true)}
    {/* the beam over it, a gable with a heart */}
    <path d="M116 16C130 1 150 -2 170 2 190 -2 210 1 224 16Z" transform="translate(0 2)" fill="url(#beam)" stroke={WOOD.line} strokeWidth="1.200" />
    <path d="M122 15.500C135 4 152 1.500 170 5 188 1.500 205 4 218 15.500" fill="none" stroke={BRASS.mid} strokeWidth="1.600" />
    <rect x="0" y="16" width="340" height="24" rx="4" fill="url(#beam)" stroke={WOOD.line} strokeWidth="1.200" />
    <path d="M4 18.800H336" stroke={WOOD.glint} strokeWidth="1.400" />
    <path d="M6 35.500H334" stroke={BRASS.line} strokeWidth="2.600" />
    <path d="M6 35.200H334" stroke={BRASS.lit} strokeWidth="1.300" />
    {[34, 62, 90, 250, 278, 306].map((x) => (
      <g key={x}>
        <circle cx={x} cy="27.500" r="4" fill="#fff3c4" stroke={BRASS.line} strokeWidth="1" />
        <circle cx={x - 1.200} cy="26.200" r="1.300" fill="#fff" />
      </g>
    ))}
    <path d="M110 20C118 24 126 24 134 20M230 20C222 24 214 24 206 20" fill="none" stroke={WOOD.deep} strokeWidth="1" />
    <g transform="translate(170 25)">
      <Rad id="ruby" cx=".34" cy=".28" r=".85" stops={[[0, RUBY.glint], [0.25, RUBY.lit], [0.6, RUBY.mid], [1, RUBY.deep]]} />
      <circle r="16" fill="url(#gold)" stroke={BRASS.line} strokeWidth="1.200" />
      <circle r="12.500" fill={PAPER.lit} stroke={BRASS.line} strokeWidth=".9" />
      <g transform="translate(0 .6) scale(.82)">
        <path d={HEART} fill="url(#ruby)" stroke={RUBY.line} strokeWidth="1.100" />
        <path d="M-7.500-5C-6.500-7-4.500-7.700-3-7.300" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.600" />
      </g>
    </g>
    {/* the apron, where the footlights stand */}
    <path d="M0 252H340V262H0Z" fill="#f0cf9f" stroke={WOOD.line} strokeWidth="1.200" />
    <path d="M3 254.500H337" stroke={WOOD.glint} strokeWidth="1.300" />
    <path d="M0 262H340V296Q340 300 336 300H4Q0 300 0 296Z" fill="url(#apron)" stroke={WOOD.line} strokeWidth="1.200" />
    <rect x="8" y="267.500" width="324" height="27" rx="6" fill="#fff" fillOpacity=".08" stroke="#5a3422" strokeOpacity=".6" strokeWidth="1.100" />
    <path d="M14 295.700H326" stroke={WOOD.lit} strokeOpacity=".45" strokeWidth="1" />
  </g>
);

/** Half a curtain, closed, 156 wide: folds of velvet, heavier below, a gold hem. The other half is this one, mirrored. */
export const DRAPE = [0, 0, 156, 222];
export const Drape = () => (
  <g strokeLinecap="round">
    <Lin id="cloth" stops={[[0, "#6e1230"], [0.25, "#a51f3e"], [1, "#b82a4a"]]} />
    <Lin id="fold" x1="0" x2="1" y2="0" stops={[[0, "#5c0e28", 0.75], [0.24, "#d8405c", 0.55], [0.42, "#ff8c9c", 0.5], [0.6, "#c9304c", 0.2], [1, "#5c0e28", 0.7]]} />
    <Lin id="hem" stops={[[0, BRASS.lit], [0.5, BRASS.mid], [1, BRASS.deep]]} />
    <path d="M0 0H156V214C150 219 144 219 138 214 131 220 124 220 117 214 110 220 103 220 96 214 89 220 82 220 75 214 68 220 61 220 54 214 47 220 40 220 33 214 26 220 19 220 12 214 8 218 4 218 0 215Z" fill="url(#cloth)" />
    {Array.from({ length: 8 }, (_, i) => {
      const x = i * 20.500 - 6;
      return <path key={i} d={`M${n1(x + 3)} 0H${n1(x + 17)}C${n1(x + 18)} 90 ${n1(x + 21)} 160 ${n1(x + 21.500)} 216H${n1(x)}C${n1(x + 1)} 150 ${n1(x + 3)} 90 ${n1(x + 3)} 0Z`} fill="url(#fold)" />;
    })}
    <path d="M0 201H156V213C150 218 144 218 138 213 131 219 124 219 117 213 110 219 103 219 96 213 89 219 82 219 75 213 68 219 61 219 54 213 47 219 40 219 33 213 26 219 19 219 12 213 8 217 4 217 0 214Z" fill="url(#hem)" stroke={BRASS.line} strokeWidth="1" />
    {Array.from({ length: 26 }, (_, i) => <path key={i} d={`M${2 + i * 6.100} 203V212`} stroke={BRASS.line} strokeOpacity=".45" strokeWidth="1.100" />)}
    <path d="M0 203H156" stroke={BRASS.glint} strokeWidth="1.100" />
  </g>
);

/** A footlight: a shell of brass with its candle behind it. */
export const LAMP = [0, 0, 30, 30];
export const Footlight = ({ lit = false }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Rad id="glow" stops={[[0, "#fff3b8", lit ? 0.95 : 0], [0.4, "#ffd97a", lit ? 0.5 : 0], [1, "#ffc95a", 0]]} />
    <Lin id="shell" x1="0" y1="0" x2="1" y2="1" stops={tube(BRASS)} />
    <circle cx="15" cy="13" r="15" fill="url(#glow)" />
    {lit && <path d="M15 3.500C17.800 7.500 18.500 10 17.300 12.500H12.700C11.500 10 12.200 7.500 15 3.500Z" fill="#fff8d8" stroke="#f0a83c" strokeWidth=".9" />}
    <path d="M5.500 23C5 15 9 11.500 15 11.500S25 15 24.500 23Z" fill="url(#shell)" stroke={BRASS.line} strokeWidth="1.100" />
    <path d="M10 22.500C10 18 11.500 15 13 13M15 22.500V12.500M20 22.500C20 18 18.500 15 17 13" fill="none" stroke={BRASS.line} strokeOpacity=".6" strokeWidth=".9" />
    <path d="M7.500 19C8 16 9.500 14.300 11.500 13.500" fill="none" stroke={BRASS.glint} strokeWidth="1.200" />
    <path d="M4 23H26V26.500H4Z" fill={BRASS.dark} stroke={BRASS.line} strokeWidth="1" />
  </g>
);

/** The card that says it's over. */
export const SIGN = [0, 0, 168, 60];
export const Sign = () => (
  <g strokeLinejoin="round">
    <Lin id="card" stops={[[0, "#fffdf8"], [1, "#f6e6d3"]]} />
    <path d="M14 14H154L162 34 154 54H14L6 34Z" transform="translate(2 3)" fill="#3a0a1c" opacity=".35" />
    <path d="M14 14H154L162 34 154 54H14L6 34Z" fill="url(#card)" stroke={PAPER.line} strokeWidth="1.200" />
    <path d="M17 17.500H151L158 34 151 50.500H17L10 34Z" fill="none" stroke={RUBY.mid} strokeOpacity=".6" strokeWidth="1.100" strokeDasharray="3.500 2.800" />
    <g transform="translate(84 13)"><Bow s={0.8} c={LILAC} tails={false} /></g>
  </g>
);
