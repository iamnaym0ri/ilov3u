// The drawn thing on the shelf at the head of each settings page: it says what the page is about before one reads it. Each is made of
// one to three pictures on one sheet (`box`; its foot, or the lowest it hangs, is the shelf's edge at the bottom), so a part can move.
import { Bow, BRASS, HEART, Hook, LILAC, Lin, n1, PAPER, Rad, RUBY, seeded, Stands, Thread, tube, WOOD } from "./workshop.jsx";

// ---------------------------------------------------------------- notifications: a brass bell on a red cord
// How it's made: cast in one, a crown with its loop, a shoulder, a waist with two turned lines, a lip that flares out thick; one looks
// a little up into it, so its dark inside and the clapper show. The cord goes through the loop, over a hook, and is tied in a bow.
const BELL = "M-7-34C-19-33-23.500-25-24.500-12-25.500 2-27 10-33 18.500-35 21.500-34.500 24.500-31.500 25.500-22 28.500-11 30 0 30S22 28.500 31.500 25.500C34.500 24.500 35 21.500 33 18.500 27 10 25.500 2 24.500-12 23.500-25 19-33 7-34Z";
export const BellHook = () => <Hook x={70} y={24} />;
export const Bell = () => (
  <g transform="translate(74 0)">
    <Lin id="body" x1="0" x2="1" y2="0" stops={tube(BRASS)} />
    <Lin id="lip" x1="0" x2="1" y2="0" stops={[[0, BRASS.dark], [0.14, BRASS.lit], [0.3, BRASS.glint], [0.5, BRASS.mid], [0.8, BRASS.deep], [1, BRASS.dark]]} />
    <Rad id="inside" cx=".5" cy=".9" r=".9" stops={[[0, "#7a4320"], [0.6, "#552813"], [1, "#3d1a0e"]]} />
    <Rad id="ball" cx=".35" cy=".3" r=".8" stops={[[0, BRASS.glint], [0.4, BRASS.mid], [1, BRASS.line]]} />
    <Lin id="fall" stops={[[0, BRASS.line, 0.34], [0.22, BRASS.line, 0], [0.7, BRASS.line, 0], [1, BRASS.line, 0.3]]} />
    <Thread d="M-1.500 24C-4 38-4.500 48-1 60M1.500 24C4.500 38 4 48 1 60" w={1.9} />
    <g transform="translate(0 100)">
      <path d={BELL} transform="translate(5 5)" fill="#4a171f" opacity=".13" />
      {/* the crown and its loop */}
      <path d="M-7-33C-7-39-4-41 0-41S7-39 7-33Z" fill="url(#body)" stroke={BRASS.line} strokeWidth="1" />
      <path d="M0-49.500a5.200 5.200 0 1 1-.01 0Z" fill="none" stroke={BRASS.line} strokeWidth="4.400" />
      <path d="M0-49.500a5.200 5.200 0 1 1-.01 0Z" fill="none" stroke={BRASS.mid} strokeWidth="2.700" />
      <path d="M-4.600-46.500A5 5 0 0 1-1-49.300" fill="none" stroke={BRASS.glint} strokeWidth="1.100" strokeLinecap="round" />
      {/* inside, the clapper, then the body over them */}
      <path d="M-31.500 24.500C-22 20 22 20 31.500 24.500 27 34.500 13 38 0 38S-27 34.500-31.500 24.500Z" fill="url(#inside)" stroke={BRASS.line} strokeWidth="1.100" />
      <path d="M-20 33.500C-12 35.800 12 35.800 20 33.500 13 37 6 37.600 0 37.600S-13 37-20 33.500Z" fill="#a9642a" opacity=".55" />
      <g className="set-clap">
        <path d="M0 22V32" stroke={BRASS.line} strokeWidth="3" />
        <circle cx="0" cy="36" r="6" fill="url(#ball)" stroke={BRASS.line} strokeWidth="1" />
      </g>
      <path d={BELL} fill="url(#body)" />
      <path d={BELL} fill="url(#fall)" />
      {/* the shoulder's light, the turned lines, the thick lip */}
      <path d="M-20.500-22C-18.500-29-13.500-32-6-32.500" fill="none" stroke={BRASS.glint} strokeWidth="1.700" strokeLinecap="round" />
      {[-21, -18.200].map((y) => <path key={y} d={`M-23.300 ${y}C-12 ${y + 3.400} 12 ${y + 3.400} 23.300 ${y}`} fill="none" stroke={BRASS.line} strokeOpacity=".62" strokeWidth=".8" />)}
      <path d="M-23.600-19.600C-12-16.200 12-16.200 23.600-19.600" fill="none" stroke={BRASS.glint} strokeOpacity=".55" strokeWidth=".9" />
      {[9.500, 12.200].map((y) => <path key={y} d={`M${-27.500 - (y - 9.500) * 0.6} ${y}C-14 ${y + 4.600} 14 ${y + 4.600} ${27.500 + (y - 9.500) * 0.6} ${y}`} fill="none" stroke={BRASS.line} strokeOpacity=".6" strokeWidth=".8" />)}
      <path d="M-33 18.500C-20 24 20 24 33 18.500 35 21.500 34.500 24.500 31.500 25.500 22 28.500 11 30 0 30S-22 28.500-31.500 25.500C-34.500 24.500-35 21.500-33 18.500Z" fill="url(#lip)" stroke={BRASS.line} strokeWidth=".8" />
      <path d="M-30.500 20.700C-20 24.600-8 25.600 3 25.700" fill="none" stroke={BRASS.glint} strokeWidth="1.200" strokeLinecap="round" opacity=".9" />
      {/* a heart cut into the waist: its upper edge in shadow, its lower edge lit */}
      <g transform="translate(1 -4.500) scale(.82)">
        <path d={HEART} fill={BRASS.dark} opacity=".6" />
        <path d={HEART} fill="none" stroke={BRASS.glint} strokeOpacity=".8" strokeWidth="1.100" transform="translate(.7 .9)" />
        <path d={HEART} fill="none" stroke={BRASS.line} strokeOpacity=".85" strokeWidth="1" />
      </g>
      <path d="M-17.500-14C-18.500-4-19.500 3-22.500 9" fill="none" stroke={BRASS.glint} strokeOpacity=".85" strokeWidth="2.600" strokeLinecap="round" />
      <path d={BELL} fill="none" stroke={BRASS.line} strokeWidth="1.200" strokeLinejoin="round" />
      <g transform="translate(0 -39)"><Bow s={1.050} /></g>
    </g>
  </g>
);

// ---------------------------------------------------------------- the first page: a brass stand for a round picture
// How it's made: a round foot, turned; a short stem with two beads; a cradle that takes the picture from below, its ends rolled into
// curls that hold on to the thread. The same stand twice, one for each of the two.
export const Stand = ({ r = 52 }) => {
  const arc = (rr, from, to) => { const p = (a) => [Math.cos(a) * rr, Math.sin(a) * rr].map((v) => Math.round(v * 100) / 100); const [a, b] = [p(from), p(to)]; return `M${a}A${rr} ${rr} 0 0 1 ${b}`; };
  const from = 0.32, to = Math.PI - 0.32, R = r + 5;
  const end = (a) => [Math.cos(a) * R, Math.sin(a) * R];
  const [rx, ry] = end(from), [lx, ly] = end(to);
  return (
    <g>
      <Rad id="under" stops={[[0, "#4a171f", 0.4], [0.6, "#4a171f", 0.2], [1, "#4a171f", 0]]} />
      <Lin id="foot" x1="0" x2="1" y2="0" stops={tube(BRASS)} />
      <Lin id="cradle" x1="0" x2="1" y2="0" stops={[[0, BRASS.mid], [0.2, BRASS.glint], [0.45, BRASS.lit], [0.75, BRASS.mid], [1, BRASS.deep]]} />
      <ellipse cx="6" cy={r + 26.500} rx="36" ry="4.500" fill="url(#under)" />
      {/* foot, stem, beads */}
      <path d={`M-27 ${r + 25}C-27 ${r + 20}-14 ${r + 20.500}-7 ${r + 15}H7C14 ${r + 20.500} 27 ${r + 20} 27 ${r + 25} 27 ${r + 27.500} 15 ${r + 28.500} 0 ${r + 28.500}S-27 ${r + 27.500}-27 ${r + 25}Z`} fill="url(#foot)" stroke={BRASS.line} strokeWidth="1.100" strokeLinejoin="round" />
      <path d={`M-25.500 ${r + 24.500}C-15 ${r + 27} 15 ${r + 27} 25.500 ${r + 24.500}`} fill="none" stroke={BRASS.line} strokeOpacity=".55" strokeWidth=".8" />
      <path d={`M-21 ${r + 22.300}C-15 ${r + 21.200}-10 ${r + 19.500}-6.500 ${r + 17}`} fill="none" stroke={BRASS.glint} strokeWidth="1.300" strokeLinecap="round" />
      <path d={`M-4.500 ${r + 5}H4.500L5.500 ${r + 16}H-5.500Z`} fill="url(#foot)" stroke={BRASS.line} strokeWidth="1" />
      <ellipse cx="0" cy={r + 12.500} rx="8.500" ry="3.800" fill="url(#foot)" stroke={BRASS.line} strokeWidth="1" />
      {/* the cradle */}
      {[[rx, ry, 1], [lx, ly, -1]].map(([x, y, way]) => (
        <g key={way} transform={`translate(${x} ${y}) scale(${way} 1)`} fill="none" strokeLinecap="round">
          <path d="M0 0c3.500-4 6-9 2.500-12-3.500-2.500-8 .5-6.500 4 .8 1.700 3 1.500 3.200-.2" stroke={BRASS.line} strokeWidth="4.600" />
          <path d="M0 0c3.500-4 6-9 2.500-12-3.500-2.500-8 .5-6.500 4 .8 1.700 3 1.500 3.200-.2" stroke={way > 0 ? BRASS.mid : BRASS.lit} strokeWidth="2.700" />
        </g>
      ))}
      <path d={arc(R, from, to)} fill="none" stroke={BRASS.line} strokeWidth="7" strokeLinecap="round" />
      <path d={arc(R, from, to)} fill="none" stroke="url(#cradle)" strokeWidth="4.800" strokeLinecap="round" />
      <path d={arc(R - 1.200, 1.750, to - 0.100)} fill="none" stroke={BRASS.glint} strokeWidth="1.100" strokeLinecap="round" opacity=".9" />
      <circle cx="0" cy={r + 7.500} r="3.600" fill={BRASS.mid} stroke={BRASS.line} strokeWidth=".9" />
      <circle cx="-1" cy={r + 6.500} r="1.100" fill={BRASS.glint} />
    </g>
  );
};
export const STAND = [-66, 0, 132, 84]; // its sheet, the middle of the picture at 0 0 (r 52)

/**
 * The rug in front of the chest, at the very end of the first page; its words lie on it.
 * How it's made: woven in rows, a red border with a row of stitches, knotted fringes at both ends.
 */
export const RUG = [0, 0, 318, 96];
export const Rug = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Lin id="wool" stops={[[0, "#fff6e9"], [1, "#f6e2cd"]]} />
    <Lin id="border" stops={[[0, RUBY.mid], [1, RUBY.dark]]} />
    <path d="M24 12H294L306 90H12Z" transform="translate(3 4)" fill="#3a130f" opacity=".2" />
    {Array.from({ length: 13 }, (_, i) => {
      const t = i / 12, y = 13 + t * 73, xl = 24 - t * 11.500, xr = 294 + t * 11.500, d = i % 2 ? 1.500 : -1;
      return (
        <g key={i} fill="none">
          <path d={`M${n1(xl)} ${n1(y)}l-9 ${d}M${n1(xr)} ${n1(y)}l9 ${-d}`} stroke="#8f6757" strokeWidth="2.600" />
          <path d={`M${n1(xl)} ${n1(y)}l-9 ${d}M${n1(xr)} ${n1(y)}l9 ${-d}`} stroke="#fff3e2" strokeWidth="1.500" />
        </g>
      );
    })}
    <path d="M24 10H294L306 88H12Z" fill="url(#border)" stroke={RUBY.line} strokeWidth="1.200" />
    <path d="M27.500 14H290.500L300.700 84H17.300Z" fill="none" stroke="#ffd3d6" strokeWidth="1.300" strokeDasharray="4.500 3.500" opacity=".85" />
    <path d="M32 18.500H286L294.500 79.500H23.500Z" fill="url(#wool)" stroke={RUBY.line} strokeWidth=".9" />
    {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${n1(31 - i * 0.55)} ${n1(22.500 + i * 4.200)}H${n1(287 + i * 0.55)}`} stroke="#b98a68" strokeOpacity=".15" strokeWidth=".9" />)}
    {[[34.500, 62], [283.500, 62]].map(([x, y]) => ( // (small, at the rim: the version's line reaches from 45 to 273)
      <g key={x} transform={`translate(${x} ${y}) scale(.36)`}>
        <path d={HEART} fill={RUBY.lit} />
        <path d="M0-16-4-12 0-8 4-12ZM0 12-4 16 0 20 4 16Z" fill={LILAC.mid} />
      </g>
    ))}
  </g>
);

// ---------------------------------------------------------------- how it looks: a table lamp, lit once it's dark in here
// How it's made: a ceramic jar on a turned wooden foot, glazed, a red heart and two blue bands painted on it; a brass neck; over it a
// linen shade in pleats, narrower above, a braid sewn round both edges; a pull cord with a red bead.
const SHADE = "M45 16C52 19 84 19 91 16L113 66C98 73 38 73 23 66Z";
export const Lamp = ({ lit = false }) => (
  <g>
    <Lin id="linen" x1="0" x2="1" y2="0" stops={lit ? [[0, "#f3b45e"], [0.25, "#ffe6a6"], [0.5, "#fff6d6"], [0.78, "#ffdf98"], [1, "#e79a4c"]] : [[0, "#e9cfae"], [0.2, "#fff6e6"], [0.45, "#fbeacd"], [0.8, "#e8c79c"], [1, "#cfa273"]]} />
    <Rad id="bulb" cx=".5" cy=".72" r=".5" stops={[[0, "#fffbe6", lit ? 0.95 : 0], [0.5, "#ffe49a", lit ? 0.6 : 0], [1, "#ffd27a", 0]]} />
    <Rad id="jar" cx=".34" cy=".3" r=".85" stops={[[0, "#ffffff"], [0.4, "#fdf3ec"], [0.75, "#ecd6d0"], [1, "#c9a3ab"]]} />
    <Lin id="neck" x1="0" x2="1" y2="0" stops={tube(BRASS)} />
    <Lin id="turn" x1="0" x2="1" y2="0" stops={tube(WOOD)} />
    <Stands x={74} y={140} rx={34} />
    {/* foot, jar, neck */}
    <path d="M44 139C44 133.500 53 132.500 68 132.500S92 133.500 92 139C92 141.500 82 142.500 68 142.500S44 141.500 44 139Z" fill="url(#turn)" stroke={WOOD.line} strokeWidth="1" />
    <path d="M59 82H77C78 87 90 93 91.500 106 93 119 85 129 79 133.500H57C51 129 43 119 44.500 106 46 93 58 87 59 82Z" fill="url(#jar)" stroke="#96616e" strokeWidth="1.100" strokeLinejoin="round" />
    <path d="M45.500 100.500C56 105 80 105 90.500 100.500M44.600 104C56 108.500 80 108.500 91.400 104" fill="none" stroke="#6f93c6" strokeWidth="1.500" opacity=".85" />
    <path d="M48.500 122.500C58 126.500 78 126.500 87.500 122.500" fill="none" stroke="#6f93c6" strokeWidth="1.500" opacity=".85" />
    <g transform="translate(68 115.500) scale(.62)">
      <path d={HEART} fill={RUBY.mid} />
      <path d="M-7.500-5.500C-6.500-7.500-4.500-8.300-3-7.900" fill="none" stroke={RUBY.glint} strokeWidth="1.600" strokeLinecap="round" />
    </g>
    <path d="M51.500 98C52.500 93 57 90 61 87.500" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" opacity=".95" />
    <path d="M48.500 108C48.700 113 50.500 118 53 121.500" fill="none" stroke="#fff" strokeWidth="1.700" strokeLinecap="round" opacity=".8" />
    <rect x="61" y="64" width="14" height="19" rx="2" fill="url(#neck)" stroke={BRASS.line} strokeWidth="1" />
    <path d="M59 82.500H77" stroke={BRASS.line} strokeWidth="2.400" strokeLinecap="round" />
    {/* the cord */}
    <path d="M94 68V87" stroke={BRASS.line} strokeWidth="1.800" strokeDasharray="1.700 1.200" />
    <circle cx="94" cy="90.500" r="3.700" fill={RUBY.mid} stroke={RUBY.line} strokeWidth=".9" />
    <circle cx="92.900" cy="89.200" r="1.100" fill={RUBY.glint} />
    {/* the shade: inside, linen, pleats, light, braids */}
    <path d="M23 66C38 73 98 73 113 66 98 62 38 62 23 66Z" fill={lit ? "#ffdf98" : "#b98a68"} />
    <path d={SHADE} fill="url(#linen)" />
    {Array.from({ length: 19 }, (_, i) => {
      const a = (Math.PI * (i + 0.5)) / 19, c = -Math.cos(a), dip = Math.sin(a);
      const x1 = 68 + c * 23, y1 = 16 + dip * 2.200, x2 = 68 + c * 45, y2 = 66 + dip * 5.200;
      return (
        <g key={i}>
          <path d={`M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}`} stroke={lit ? "#c9702c" : "#a8754c"} strokeOpacity={n1(0.26 + (1 - dip) * 0.3)} strokeWidth=".8" />
          <path d={`M${n1(x1 + 0.9)} ${n1(y1)}L${n1(x2 + 1.500)} ${n1(y2)}`} stroke="#fffaf0" strokeOpacity={n1(0.55 * dip)} strokeWidth=".9" />
        </g>
      );
    })}
    <path d={SHADE} fill="url(#bulb)" />
    <path d={SHADE} fill="none" stroke={lit ? "#b8662a" : "#94613f"} strokeWidth="1.100" strokeLinejoin="round" />
    <ellipse cx="68" cy="16" rx="23" ry="3.200" fill={lit ? "#fff3cf" : "#9a6d52"} stroke={lit ? "#b8662a" : "#94613f"} strokeWidth="1" />
    <path d="M23.600 64.500C38 71.500 98 71.500 112.400 64.500" fill="none" stroke={RUBY.line} strokeWidth="4.200" strokeLinecap="round" />
    <path d="M23.600 64.500C38 71.500 98 71.500 112.400 64.500" fill="none" stroke={RUBY.mid} strokeWidth="2.900" strokeLinecap="round" />
    <path d="M23.600 64.200C38 71.200 98 71.200 112.400 64.200" fill="none" stroke={RUBY.lit} strokeWidth="1.200" strokeDasharray="2.200 1.500" />
    <path d="M45.300 17C52 20.200 84 20.200 90.700 17" fill="none" stroke={RUBY.line} strokeWidth="3" strokeLinecap="round" />
    <path d="M45.300 17C52 20.200 84 20.200 90.700 17" fill="none" stroke={RUBY.mid} strokeWidth="1.800" strokeLinecap="round" />
  </g>
);
export const LampGlow = () => (
  <g>
    <Rad id="glow" stops={[[0, "#ffe2a0", 0.55], [0.45, "#ffcf7d", 0.24], [1, "#ffbf60", 0]]} />
    <ellipse cx="68" cy="58" rx="92" ry="86" fill="url(#glow)" />
  </g>
);

// ---------------------------------------------------------------- the app icon: an easel; what's chosen stands on it (IconScreen lays it over)
// How it's made: two legs that meet under a peg, a third behind, a cross bar and a ledge, all planed beech; a stretched canvas on it,
// its linen folded round the edges.
const plank = (id, x1, y1, x2, y2, w) => {
  const l = Math.hypot(x2 - x1, y2 - y1), a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <g key={id} transform={`translate(${n1(x1)} ${n1(y1)}) rotate(${n1(a)})`}>
      <rect x="0" y={-w / 2} width={n1(l)} height={w} rx="1.600" fill="url(#beech)" stroke={WOOD.line} strokeWidth="1" />
      <path d={`M3 ${-w / 2 + 1.300}H${n1(l - 3)}`} stroke={WOOD.glint} strokeOpacity=".8" strokeWidth=".9" />
      <path d={`M${n1(l * 0.18)} ${w * 0.12}H${n1(l * 0.45)}M${n1(l * 0.6)} ${w * 0.2}H${n1(l * 0.85)}`} stroke={WOOD.deep} strokeOpacity=".55" strokeWidth=".6" />
    </g>
  );
};
export const Easel = () => (
  <g>
    <Lin id="beech" stops={[[0, WOOD.lit], [0.5, WOOD.mid], [1, WOOD.dark]]} />
    <Lin id="canvas" x1="0" y1="0" x2="1" y2="1" stops={[[0, "#fffdf8"], [1, "#f1e2d1"]]} />
    <Stands x={72} y={141} rx={50} ry={3.600} dark={0.26} />
    {plank("back", 68, 16, 78, 138, 6)}
    {plank("left", 64, 8, 28, 142, 7)}
    {plank("right", 72, 8, 108, 142, 7)}
    {plank("bar", 40, 112, 97, 112, 6)}
    <path d="M28 30H108V102H28Z" transform="translate(4 4)" fill="#4a171f" opacity=".16" />
    <rect x="28" y="28" width="80" height="74" rx="3" fill="url(#canvas)" stroke={PAPER.line} strokeWidth="1.100" />
    <path d="M105 30V100M31 99.500H106" stroke={PAPER.deep} strokeWidth="1.300" opacity=".7" />
    {plank("ledge", 21, 105, 115, 105, 8)}
    <circle cx="68" cy="9" r="4.500" fill={BRASS.mid} stroke={BRASS.line} strokeWidth="1" />
    <circle cx="66.600" cy="7.600" r="1.400" fill={BRASS.glint} />
  </g>
);

// ---------------------------------------------------------------- widgets: a standing picture frame with four small panes in it
// How it's made: four mitred bars with a rounded edge and a gilt line inside; a strut behind it; under the glass a phone's page in
// small: a heart to send, a jar, the sky over there, a note.
export const Frame = () => (
  <g>
    <Lin id="bar-l" x1="0" x2="1" y2="0" stops={[[0, WOOD.lit], [0.4, WOOD.mid], [1, WOOD.dark]]} />
    <Lin id="bar-t" stops={[[0, WOOD.glint], [0.4, WOOD.lit], [1, WOOD.dark]]} />
    <Lin id="bar-r" x1="0" x2="1" y2="0" stops={[[0, WOOD.deep], [0.45, WOOD.dark], [1, WOOD.mid]]} />
    <Lin id="bar-b" stops={[[0, WOOD.deep], [0.45, WOOD.mid], [1, WOOD.dark]]} />
    <Lin id="page" x1="0" y1="0" x2="0.6" y2="1" stops={[[0, "#d9cbf6"], [0.55, "#fbd3d4"], [1, "#ffe6c0"]]} />
    <Lin id="sky" stops={[[0, "#3d4583"], [1, "#8a78bd"]]} />
    <Lin id="glass" x1="0" y1="0" x2="1" y2="1" stops={[[0, "#fff", 0.55], [0.32, "#fff", 0.14], [0.34, "#fff", 0], [1, "#fff", 0]]} />
    <Stands x={72} y={138} rx={48} />
    <path d="M90 60 116 137H106L84 80Z" fill={WOOD.deep} stroke={WOOD.line} strokeWidth="1" strokeLinejoin="round" />
    <path d="M20 26H104V140H20Z" transform="translate(5 3)" fill="#4a171f" opacity=".12" />
    <path d="M18 24H106L94 36H30Z" fill="url(#bar-t)" />
    <path d="M18 24 30 36V128L18 140Z" fill="url(#bar-l)" />
    <path d="M106 24V140L94 128V36Z" fill="url(#bar-r)" />
    <path d="M18 140 30 128H94L106 140Z" fill="url(#bar-b)" />
    <path d="M18 24 30 36M106 24 94 36M18 140 30 128M106 140 94 128" stroke={WOOD.line} strokeOpacity=".7" strokeWidth=".9" />
    <path d="M22 28.500H100M22.500 30V134" stroke={WOOD.glint} strokeOpacity=".8" strokeWidth="1.100" fill="none" strokeLinecap="round" />
    <rect x="18" y="24" width="88" height="116" rx="3.500" fill="none" stroke={WOOD.line} strokeWidth="1.200" />
    <rect x="30" y="36" width="64" height="92" fill="url(#page)" stroke={BRASS.line} strokeWidth="2.600" />
    <rect x="30" y="36" width="64" height="92" fill="none" stroke={BRASS.lit} strokeWidth="1.300" />
    <path d="M32 38H92V42H36V126H32Z" fill="#4a171f" opacity=".16" />
    {[[37, 45, "#fff4f2"], [64.500, 45, "#fff9ec"], [37, 74, "url(#sky)"], [64.500, 74, "#fffdf8"]].map(([x, y, fill]) => (
      <g key={`${x}${y}`}>
        <rect x={x + 0.8} y={y + 1.600} width="23" height="24" rx="6" fill="#4a171f" opacity=".18" />
        <rect x={x} y={y} width="23" height="24" rx="6" fill={fill} stroke="#a06a78" strokeOpacity=".5" strokeWidth=".7" />
      </g>
    ))}
    <g transform="translate(48.500 57.800) scale(.72)">
      <path d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth=".9" />
      <path d="M-7.500-5C-6.500-7-4.500-7.700-3-7.300" fill="none" stroke={RUBY.glint} strokeWidth="1.600" strokeLinecap="round" />
    </g>
    <path d="M71 53H81C83 55 83.500 56.500 83.500 58.500V63C83.500 64.500 82.500 65.500 81 65.500H71C69.500 65.500 68.500 64.500 68.500 63V58.500C68.500 56.500 69 55 71 53Z" fill="#dcebfb" stroke="#5f82ae" strokeWidth=".9" />
    <path d="M70.500 50H81.500V53H70.500Z" fill={RUBY.mid} stroke={RUBY.line} strokeWidth=".8" />
    <path d="m71.500 60.500 4-1.500 1.500 4-4 1.300Z" fill="#fbd3d4" stroke="#a8475c" strokeWidth=".6" />
    <path d="m76.500 57.500 4.500.7-.7 4.300-4.500-.7Z" fill="#ffe9b0" stroke="#99591d" strokeWidth=".6" />
    <path d="M52 79.500a5.200 5.200 0 1 0 3.600 8.600 4.400 4.400 0 0 1-3.600-8.600Z" fill="#ffe7a6" />
    <path d="M42 81h.01M45 92h.01M56.500 79h.01M41.500 88.500h.01" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" />
    <path d="M69 81H82M69 85.500H83M69 90H78" stroke="#b08a80" strokeWidth="1.300" strokeLinecap="round" />
    <rect x="37" y="103" width="50.500" height="18" rx="6" fill="#fff" opacity=".5" />
    {[43, 55.300, 67.600, 80].map((x, i) => <rect key={x} x={x - 3.700} y="108" width="8" height="8" rx="2.500" fill={[RUBY.mid, "#f6c866", LILAC.mid, "#a3cb92"][i]} stroke="#7a4452" strokeOpacity=".4" strokeWidth=".6" />)}
    <path d="M30 36H94V128H30Z" fill="url(#glass)" />
  </g>
);

// ---------------------------------------------------------------- drawings: an enamel mug full of what one draws with
// How it's made: a white enamel mug, blue at its rim and handle, one chip in it; in it a round brush still red, a flat brush, a pencil
// sharpened with a knife, a lavender crayon in its paper.
export const Brushes = () => (
  <g>
    <Lin id="mug" x1="0" x2="1" y2="0" stops={[[0, "#d5bcc0"], [0.14, "#fdf6f1"], [0.34, "#ffffff"], [0.62, "#f6e8e4"], [0.88, "#d3b4ba"], [1, "#e8d3d3"]]} />
    <Lin id="lac" x1="0" x2="1" y2="0" stops={[[0, "#3f6ea8"], [0.35, "#8fbbe8"], [0.6, "#5e8fc8"], [1, "#355e93"]]} />
    <Lin id="fer" x1="0" x2="1" y2="0" stops={tube(BRASS)} />
    <Lin id="wax" x1="0" x2="1" y2="0" stops={[[0, LILAC.dark], [0.3, LILAC.glint], [0.55, LILAC.mid], [1, LILAC.deep]]} />
    <Lin id="stick" x1="0" x2="1" y2="0" stops={[[0, RUBY.dark], [0.3, RUBY.lit], [0.6, RUBY.mid], [1, RUBY.deep]]} />
    <Stands x={68} y={139} rx={42} />
    <g transform="rotate(-15 50 90)" strokeLinejoin="round">
      <path d="M46.500 44H53.500L52 92H48Z" fill="url(#lac)" stroke="#2f527f" strokeWidth=".9" />
      <path d="M45.500 32H54.500L53.700 46H46.300Z" fill="url(#fer)" stroke={BRASS.line} strokeWidth=".9" />
      <path d="M45.600 36.500H54.400M45.900 40.500H54.100" stroke={BRASS.line} strokeWidth=".7" />
      <path d="M45.500 32C42.500 24 46 15 50.500 7.500 54 14 57.500 24 54.500 32 51.500 33.500 48.500 33.500 45.500 32Z" fill={RUBY.mid} stroke={RUBY.line} strokeWidth=".9" />
      <path d="M47.500 30C46 24 48 17 50 12.500M50.500 31C50.500 25 51.500 20 51.300 15M53 30.500C54 25 53.500 21 52.500 17" fill="none" stroke={RUBY.line} strokeOpacity=".5" strokeWidth=".7" />
      <path d="M46.900 27C46.500 22 48 17.500 49.500 14" fill="none" stroke={RUBY.glint} strokeOpacity=".8" strokeWidth="1.100" strokeLinecap="round" />
    </g>
    <g transform="rotate(17 82 90)" strokeLinejoin="round">
      <path d="M76.500 38H87.500V96H76.500Z" fill="#f6c866" stroke={BRASS.line} strokeWidth=".9" />
      <path d="M76.500 38H80V96H76.500Z" fill="#ffe39b" />
      <path d="M84.500 38H87.500V96H84.500Z" fill="#d6933a" />
      <path d="M76.500 38 82 21 87.500 38C86 40 85 40 84.200 38.200 83 40 81 40 80 38.200 79 40 77.700 40 76.500 38Z" fill="#f7dfc0" stroke={BRASS.line} strokeWidth=".9" />
      <path d="M80.300 26.300 82 21 83.700 26.300C82.700 27.300 81.300 27.300 80.300 26.300Z" fill="#46152a" />
    </g>
    <g transform="rotate(2 66 90)" strokeLinejoin="round">
      <path d="M60 42H72V96H60Z" fill="url(#wax)" stroke={LILAC.line} strokeWidth=".9" />
      <path d="M61.500 42 64 28H68L70.500 42Z" fill="url(#wax)" stroke={LILAC.line} strokeWidth=".9" />
      <path d="M60 50H72V62H60Z" fill="#fffaf3" stroke={LILAC.line} strokeWidth=".7" />
      <path d="M62 54H70M62 58H68" stroke={LILAC.dark} strokeWidth=".9" />
    </g>
    <path d="M94 88C108 85 116 92 115 104 114 117 105 124 92 122" fill="none" stroke="#7d94b4" strokeWidth="8.400" />
    <path d="M94 88C108 85 116 92 115 104 114 117 105 124 92 122" fill="none" stroke="#8fbbe8" strokeWidth="6.300" />
    <path d="M95 86.500C107 84.500 113.500 91 113 102" fill="none" stroke="#e6f1fd" strokeWidth="1.500" strokeLinecap="round" />
    <path d="M34 78C46 82 86 82 98 78L95 134C94.700 139 91 141 86 141H46C41 141 37.300 139 37 134Z" fill="url(#mug)" stroke="#8a6470" strokeWidth="1.200" strokeLinejoin="round" />
    <ellipse cx="66" cy="78" rx="32" ry="4.600" fill="#6b4654" stroke="#355e93" strokeWidth="1" />
    <path d="M35 79C46 84 86 84 97 79" fill="none" stroke="#5e8fc8" strokeWidth="3.200" strokeLinecap="round" />
    <path d="M37 78.600C46 81.600 58 82 66 82" fill="none" stroke="#d9e9fb" strokeWidth="1" strokeLinecap="round" />
    <path d="M42 90 43.500 128" stroke="#fff" strokeWidth="3.400" strokeLinecap="round" opacity=".95" />
    <g transform="translate(67 111) rotate(-6) scale(1.150)">
      <path d={HEART} fill="none" stroke={RUBY.mid} strokeWidth="2.100" strokeLinejoin="round" />
      <path d="M-6 1C-2-2 2 3 6-2" fill="none" stroke={RUBY.mid} strokeWidth="1.500" strokeLinecap="round" />
    </g>
    <path d="M87 131c1.500-1 3.500-.7 4 .7.4 1.300-1.200 2.300-2.700 2-1.500-.4-2.300-1.900-1.300-2.700Z" fill="#4a3a48" opacity=".75" />
  </g>
);

// ---------------------------------------------------------------- our stats: an abacus, one colour for each of the two
// How it's made: a beech frame on two feet, three brass rods, turned beads in two colours, as many of the one as of the other.
const RODS = [44, 72, 100];
export const AbacusBack = () => (
  <g>
    <Lin id="beech" stops={[[0, WOOD.lit], [0.5, WOOD.mid], [1, WOOD.dark]]} />
    <Lin id="post" x1="0" x2="1" y2="0" stops={[[0, WOOD.lit], [0.4, WOOD.mid], [1, WOOD.deep]]} />
    <Lin id="rod" stops={[[0, BRASS.line], [0.35, BRASS.glint], [1, BRASS.deep]]} />
    <Stands x={70} y={139} rx={58} />
    <path d="M15 26H117V126H15Z" transform="translate(5 5)" fill="none" stroke="#4a171f" strokeWidth="9" opacity=".1" />
    {RODS.map((y) => <rect key={y} x="18" y={y - 1.600} width="98" height="3.200" fill="url(#rod)" stroke={BRASS.line} strokeWidth=".6" />)}
  </g>
);
export const AbacusFront = () => (
  <g strokeLinejoin="round">
    <Lin id="beech" stops={[[0, WOOD.lit], [0.5, WOOD.mid], [1, WOOD.dark]]} />
    <Lin id="post" x1="0" x2="1" y2="0" stops={[[0, WOOD.lit], [0.4, WOOD.mid], [1, WOOD.deep]]} />
    {[10, 112].map((x) => (
      <g key={x}>
        <path d={`M${x - 6} 141C${x - 6} 136 ${x - 2} 134 ${x} 133H${x + 10}C${x + 12} 134 ${x + 16} 136 ${x + 16} 141Z`} fill="url(#beech)" stroke={WOOD.line} strokeWidth="1.100" />
        <rect x={x} y="18" width="10" height="117" rx="3" fill="url(#post)" stroke={WOOD.line} strokeWidth="1.100" />
        <path d={`M${x + 2.500} 24V128`} stroke={WOOD.glint} strokeOpacity=".85" strokeWidth="1.100" strokeLinecap="round" />
        <path d={`M${x + 6.500} 32V62M${x + 7} 74V118`} stroke={WOOD.deep} strokeOpacity=".5" strokeWidth=".7" strokeLinecap="round" />
      </g>
    ))}
    {[[22, 9], [116, 9]].map(([y, h]) => (
      <g key={y}>
        <rect x="6" y={y} width="120" height={h} rx="3.500" fill="url(#beech)" stroke={WOOD.line} strokeWidth="1.100" />
        <path d={`M10 ${y + 2}H121`} stroke={WOOD.glint} strokeWidth="1.200" strokeLinecap="round" />
        <path d={`M24 ${y + 5.600}H58M72 ${y + 6}H108`} stroke={WOOD.deep} strokeOpacity=".5" strokeWidth=".7" strokeLinecap="round" />
      </g>
    ))}
    <g transform="translate(66 14) scale(.95)">
      <path d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth="1.100" />
      <path d="M-7.500-5C-6.500-7-4.500-7.700-3-7.300" fill="none" stroke={RUBY.glint} strokeWidth="1.700" strokeLinecap="round" />
    </g>
  </g>
);
export const Beads = ({ side = "l" }) => {
  const all = side === "l" ? [[0, 27, 0], [0, 38, 1], [0, 49, 0], [1, 27, 1], [2, 27, 0], [2, 38, 1]] : [[0, 105, 1], [0, 94, 0], [1, 105, 1], [1, 94, 0], [1, 83, 1], [1, 72, 0], [2, 105, 1], [2, 94, 0], [2, 83, 1]];
  return (
    <g>
      {[RUBY, LILAC].map((c, i) => <Rad key={i} id={`bead${i}`} cx=".34" cy=".28" r=".85" stops={[[0, c.glint], [0.24, c.lit], [0.56, c.mid], [1, c.deep]]} />)}
      {all.map(([rod, x, who], i) => (
        <g key={i} transform={`translate(${x} ${RODS[rod]})`}>
          <ellipse cx="1.600" cy="3" rx="6" ry="9.500" fill="#4a171f" opacity=".16" />
          <ellipse rx="5.700" ry="10" fill={`url(#bead${who})`} stroke={[RUBY, LILAC][who].line} strokeWidth=".9" />
          <path d="M-3.200-4C-2.800-6.500-1.600-7.800-.4-8" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.200" strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- the time zone: a clock on the mantel (its hands are laid over it, at the real time)
// How it's made: a round case of walnut let into a stepped base, a brass ring round the glass, an ivory face with minutes, twelve
// marks and a small heart where the maker's name would be.
export const Clock = () => (
  <g>
    <Lin id="case" x1="0" y1="0" x2="1" y2="1" stops={[[0, "#c98f63"], [0.4, "#a56a45"], [1, "#6c3d2b"]]} />
    <Lin id="step" stops={[[0, "#d79f72"], [0.3, "#a86d48"], [1, "#74432f"]]} />
    <Lin id="ring" x1="0" y1="0" x2="1" y2="1" stops={[[0, BRASS.glint], [0.3, BRASS.lit], [0.6, BRASS.mid], [1, BRASS.deep]]} />
    <Rad id="face" cx=".4" cy=".34" r=".8" stops={[[0, "#fffefa"], [0.65, "#fdf1df"], [1, "#e9d0b3"]]} />
    <Stands x={72} y={138} rx={60} />
    <path d="M66 14C98 14 114 38 114 70V122H18V70C18 38 34 14 66 14Z" transform="translate(5 3)" fill="#4a171f" opacity=".13" />
    <path d="M66 14C97 14 113 38 113 68 113 88 116 104 118 122H14C16 104 19 88 19 68 19 38 35 14 66 14Z" fill="url(#case)" stroke="#54281d" strokeWidth="1.200" strokeLinejoin="round" />
    <path d="M24.500 64C25.500 38 42 20 64 19" fill="none" stroke="#f2c9a0" strokeOpacity=".85" strokeWidth="1.700" strokeLinecap="round" />
    <path d="M22 96C22 88 24 80 24 72M27 118C27 108 28 104 28.500 98M107 116C106 106 105 102 105 94" fill="none" stroke="#54281d" strokeOpacity=".35" strokeWidth=".9" strokeLinecap="round" />
    <path d="M9 122H123C125 122 126 123.500 126 125V131H6V125C6 123.500 7 122 9 122Z" fill="url(#step)" stroke="#54281d" strokeWidth="1.100" />
    <path d="M3 131H129V138C129 140 128 141 126 141H6C4 141 3 140 3 138Z" fill="url(#step)" stroke="#54281d" strokeWidth="1.100" />
    <path d="M9 124.300H122M6 133.300H125" stroke="#f2c9a0" strokeOpacity=".7" strokeWidth="1" strokeLinecap="round" />
    <circle cx="66" cy="66" r="40" fill="url(#ring)" stroke={BRASS.line} strokeWidth="1.200" />
    <circle cx="66" cy="66" r="34.500" fill="url(#face)" stroke={BRASS.line} strokeWidth="1.100" />
    <path d="M37 58A30.500 30.500 0 0 1 82 40.500" fill="none" stroke="#8a4d1c" strokeOpacity=".16" strokeWidth="5" />
    {Array.from({ length: 60 }, (_, i) => {
      const a = (i / 60) * Math.PI * 2, big = i % 5 === 0, q = i % 15 === 0, [s, c] = [Math.sin(a), -Math.cos(a)], from = q ? 24.500 : big ? 26.500 : 30;
      return <path key={i} d={`M${n1(66 + s * from)} ${n1(66 + c * from)}L${n1(66 + s * 31.500)} ${n1(66 + c * 31.500)}`} stroke="#5a2331" strokeOpacity={big ? 0.95 : 0.4} strokeWidth={q ? 2.600 : big ? 1.700 : 0.7} strokeLinecap="round" />;
    })}
    <g transform="translate(66 82) scale(.42)"><path d={HEART} fill={RUBY.mid} /></g>
  </g>
);

// ---------------------------------------------------------------- privacy: two letters, the front one sealed with wax
// How it's made: heavy paper folded over from four sides, the top flap last; where they meet a drop of red wax, pressed with a heart while it
// was warm, its rim run out unevenly; a lavender one behind it.
export const Sealed = () => (
  <g strokeLinejoin="round">
    <Lin id="lav" x1="0" y1="0" x2="0.4" y2="1" stops={[[0, "#efe6fd"], [1, "#c5b0ec"]]} />
    <Lin id="env" x1="0" y1="0" x2="0.5" y2="1" stops={[[0, "#fffdf8"], [1, "#f3e3d2"]]} />
    <Lin id="flap" stops={[[0, "#fffefb"], [0.7, "#fbefe1"], [1, "#efdac5"]]} />
    <Rad id="wax" cx=".36" cy=".3" r=".85" stops={[[0, "#ff9aa8"], [0.28, RUBY.mid], [0.7, RUBY.dark], [1, "#84182f"]]} />
    <Stands x={70} y={139} rx={56} />
    <g transform="rotate(9 80 90)">
      <rect x="32" y="42" width="88" height="62" rx="3" fill="url(#lav)" stroke={LILAC.line} strokeWidth="1" />
      <path d="M33 43.500 76 76 119 43.500" fill="none" stroke={LILAC.line} strokeWidth=".9" />
    </g>
    <path d="M12 68H114V138H12Z" transform="translate(4 3)" fill="#4a171f" opacity=".16" />
    <rect x="10" y="66" width="104" height="74" rx="3" fill="url(#env)" stroke={PAPER.line} strokeWidth="1.200" />
    <path d="M11 139 50 101M113 139 74 101" fill="none" stroke={PAPER.line} strokeWidth=".9" />
    <path d="M11.500 139.300 50.500 101.500 62 109 73.500 101.500 112.500 139.300Z" fill="#fff" opacity=".45" />
    <path d="M10.500 68.500 58 108.500C60.500 110.500 63.500 110.500 66 108.500L113.500 68.500C113 67 112 66 111 66H13C12 66 11 67 10.500 68.500Z" transform="translate(.6 2.400)" fill="#7a4a3a" opacity=".18" />
    <path d="M10.500 68.500 58 107.500C60.500 109.500 63.500 109.500 66 107.500L113.500 68.500C113 67 112 66 111 66H13C12 66 11 67 10.500 68.500Z" fill="url(#flap)" stroke={PAPER.line} strokeWidth="1.100" />
    <path d="M15 69.500 58.500 104.500" stroke="#fff" strokeWidth="1.200" strokeLinecap="round" />
    <path d="M62 89.500C68.500 88.300 74 91.500 76.500 96.500 79.500 102.500 78 110.500 72.500 114.300 67 118.300 58 118.500 52.500 114.500 46.500 110.500 45 102.500 48.300 96.700 51 92 56 90.500 62 89.500Z" transform="translate(1.600 2.600)" fill="#4a171f" opacity=".24" />
    <path d="M62 89.500C68.500 88.300 74 91.500 76.500 96.500 79.500 102.500 78 110.500 72.500 114.300 67 118.300 58 118.500 52.500 114.500 46.500 110.500 45 102.500 48.300 96.700 51 92 56 90.500 62 89.500Z" fill="url(#wax)" stroke={RUBY.line} strokeWidth="1.100" />
    <circle cx="62.500" cy="103.500" r="10.800" fill={RUBY.dark} opacity=".55" />
    <path d="M52.700 100A10.800 10.800 0 0 1 66 93.300" fill="none" stroke={RUBY.line} strokeWidth="1.200" opacity=".8" />
    <path d="M72.300 107A10.800 10.800 0 0 1 60 114" fill="none" stroke="#ff9aa8" strokeWidth="1.200" opacity=".8" />
    <g transform="translate(62.500 104.500) scale(.68)">
      <path d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth="1.200" />
      <path d="M-7.500-5C-6.500-7-4.500-7.700-3-7.300" fill="none" stroke={RUBY.glint} strokeWidth="1.700" strokeLinecap="round" />
    </g>
    <path d="M51 96.500C52.500 94 55 92.600 57.500 92" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="1.700" strokeLinecap="round" />
  </g>
);

// ---------------------------------------------------------------- our space: a little house for two birds
// How it's made: boards nailed upright, a roof of rounded shingles in rows that lie over each other, a round door, a perch under it.
export const House = ({ shut = false }) => {
  const next = seeded(4711);
  return (
    <g strokeLinejoin="round">
      <Lin id="wall" x1="0" x2="1" y2="0" stops={[[0, "#fff8ec"], [0.5, "#f9e6cf"], [1, "#e2bf99"]]} />
      <Rad id="door" cx=".5" cy=".6" r=".6" stops={shut ? [[0, "#5b3a44"], [1, "#3d2430"]] : [[0, "#ffe6a0"], [0.6, "#f7ae55"], [1, "#a5542b"]]} />
      <Lin id="beech" stops={[[0, WOOD.lit], [0.5, WOOD.mid], [1, WOOD.dark]]} />
      <Stands x={72} y={138} rx={50} />
      <path d="M30 66H102V130H30Z" transform="translate(5 4)" fill="#4a171f" opacity=".13" />
      <path d="M30 60 66 30 102 60V130H30Z" fill="url(#wall)" stroke={WOOD.line} strokeWidth="1.200" />
      {[42, 54, 66, 78, 90].map((x, i) => <path key={x} d={`M${x} ${x < 66 ? 60 - (x - 30) * 0.8 : 60 - (102 - x) * 0.8}V129`} stroke={WOOD.deep} strokeOpacity={n1(0.3 + (i % 2) * 0.12)} strokeWidth=".8" />)}
      {[36, 48, 60, 72, 84, 96].map((x) => <circle key={x} cx={x} cy="124" r=".9" fill={WOOD.line} opacity=".55" />)}
      <path d="M30 60 66 30 102 60V70C90 62 78 52 66 42 54 52 42 62 30 70Z" fill="#7a4a3a" opacity=".2" />
      {/* the door and the light in it */}
      <circle cx="66" cy="83" r="14" fill="url(#door)" stroke={WOOD.line} strokeWidth="1.300" />
      <path d="M53.200 78A14 14 0 0 1 76 73.500" fill="none" stroke="#3d2430" strokeOpacity=".5" strokeWidth="3" />
      <circle cx="66" cy="83" r="15.800" fill="none" stroke={WOOD.mid} strokeWidth="2.600" />
      <circle cx="66" cy="83" r="17.200" fill="none" stroke={WOOD.line} strokeWidth=".9" />
      <path d="M50.500 79A16 16 0 0 1 64 67.200" fill="none" stroke={WOOD.glint} strokeWidth="1.200" strokeLinecap="round" />
      {/* the roof, from its lower edge up */}
      {[-1, 1].map((way) => (
        <g key={way} transform={`translate(66 24) scale(${way} 1)`}>
          <path d="M-1 0 49 41.500 44 49-1 12Z" fill={way < 0 ? RUBY.mid : RUBY.dark} stroke={RUBY.line} strokeWidth="1.200" />
          {[2, 1, 0].map((row) =>
            Array.from({ length: 6 }, (_, i) => {
              const t = (i + 0.15 + (row % 2) * 0.42) / 6.200, x = t * 48.500, y = t * 40.300 + 1 + row * 3.700, j = next();
              return <path key={`${row}${i}`} d={`M${n1(x)} ${n1(y)}l8.200 6.800c.3 3-2.700 6-5.700 5-2.500-.8-5-6.500-2.500-11.800Z`} fill={way < 0 ? [RUBY.mid, "#e4556f", "#d23a58"][Math.floor(j * 3)] : [RUBY.dark, "#c43450", "#ab2543"][Math.floor(j * 3)]} stroke={RUBY.line} strokeWidth=".7" />;
            }),
          )}
        </g>
      ))}
      <path d="M59 26C61 21 71 21 73 26L70 31H62Z" fill={RUBY.lit} stroke={RUBY.line} strokeWidth="1" />
      {/* the perch */}
      <rect x="22" y="129" width="88" height="11" rx="3" fill="url(#beech)" stroke={WOOD.line} strokeWidth="1.100" />
      <path d="M26 131.300H106" stroke={WOOD.glint} strokeWidth="1.200" strokeLinecap="round" />
      <path d="M40 111H92" stroke={WOOD.line} strokeWidth="4.600" strokeLinecap="round" />
      <path d="M40 110.700H92" stroke={WOOD.mid} strokeWidth="2.900" strokeLinecap="round" />
      <path d="M42 109.900H88" stroke={WOOD.glint} strokeWidth=".8" strokeLinecap="round" />
    </g>
  );
};
/** A small round bird, its feet at 0 0, looking to the right. Breast, wing, tail feathers, beak, all in one light. */
export const Bird = ({ c = RUBY, id = "b", glad = false }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Rad id={`${id}-b`} cx=".55" cy=".25" r=".95" stops={[[0, c.glint], [0.25, c.lit], [0.62, c.mid], [1, c.dark]]} />
    <Lin id={`${id}-w`} x1="1" y1="0" x2="0" y2="1" stops={[[0, c.mid], [1, c.deep]]} />
    <path d="M-1.500-1V1M2.500-1V1" stroke="#a5542b" strokeWidth="1.300" />
    <path d="M-9.500-9.500C-14.500-9-19-5.500-21.500-2.500-17.500-1.700-12.500-2-8-5Z" fill={`url(#${id}-w)`} stroke={c.line} strokeWidth=".9" />
    <path d="M-20-3.300C-16.500-5-13-6.800-9.500-7.500" stroke={c.line} strokeOpacity=".6" strokeWidth=".6" fill="none" />
    <path d="M-11-9C-10.500-16.500-4.500-19-1.500-22.500 1.500-26.500 9.500-26 10.800-20 11.500-17 11-14 9.700-10.500 8-4.500 3.500-1 -1.500-1-7-1-11.500-4-11-9Z" fill={`url(#${id}-b)`} stroke={c.line} strokeWidth="1" />
    <path d="M10.300-14C9.800-7.500 5.500-3 0-1.700 5.500-1 11-6.500 10.300-14Z" fill="#fff4e6" opacity=".55" />
    <path d="M-7.500-13.500C-3-15 1.500-12.500 1.500-8.500 0-5-6-3.500-12.500-4.500-10-7-8.500-10-7.500-13.500Z" fill={`url(#${id}-w)`} stroke={c.line} strokeWidth=".9" />
    <path d="M-9.500-6C-6-5.800-3-6.500-1-8M-8.500-8.500C-6-8.500-3.500-9.200-2-10.300" fill="none" stroke={c.glint} strokeOpacity=".6" strokeWidth=".7" />
    <path d="M10.500-20.500 15.300-18.800 10.700-16.800Z" fill="#f6b04c" stroke="#a5542b" strokeWidth=".8" />
    {glad ? <path d="M4.300-19.500C5-20.700 6.700-20.700 7.300-19.500" fill="none" stroke="#3a1322" strokeWidth="1.200" /> : <><circle cx="6" cy="-19.800" r="1.450" fill="#3a1322" /><circle cx="6.500" cy="-20.300" r=".5" fill="#fff" /></>}
    <ellipse cx="4.300" cy="-16.600" rx="1.700" ry="1" fill="#ff9aa8" opacity=".75" />
  </g>
);
const HouseBird = ({ who }) => (who ? <g transform="translate(84 110) scale(-1 1)"><Bird c={LILAC} id="l" glad /></g> : <g transform="translate(49 110)"><Bird c={RUBY} id="r" /></g>);

// ---------------------------------------------------------------- the recovery code: two old keys on a ring, on a red cord
// How it's made: each cast and filed: a bow one can hold (a heart; a ring), a collar, a round shank, a bit with its cuts.
const KeyShape = ({ c, heart, id }) => (
  <g strokeLinejoin="round">
    <Lin id={`${id}-k`} x1="0" x2="1" y2="0" stops={tube(c)} />
    <path d="M-2.700 20H2.700V64C2.700 66-2.700 66-2.700 64Z" fill={`url(#${id}-k)`} stroke={c.line} strokeWidth="1" />
    <path d="M2.700 47H12.500V51.500H9.500V54.500H12.500V60.500H2.700Z" fill={c.mid} stroke={c.line} strokeWidth="1" />
    <path d="M4 48.500H11" stroke={c.glint} strokeWidth=".9" strokeLinecap="round" />
    <path d="M-5.500 21H5.500V25H-5.500ZM-4.300 28H4.300V30.500H-4.300Z" fill={`url(#${id}-k)`} stroke={c.line} strokeWidth=".9" />
    {heart ? (
      <g>
        <path d="M0 21C-10 14-14.500 8.500-14.500 2.500A8 8 0 0 1 0-1.500 8 8 0 0 1 14.500 2.500C14.500 8.500 10 14 0 21ZM0 14.500C6 9.800 9.300 6.300 9.300 3A3.800 3.800 0 0 0 0 3.300 3.800 3.800 0 0 0-9.300 3C-9.300 6.300-6 9.800 0 14.500Z" fill={`url(#${id}-k)`} stroke={c.line} strokeWidth="1.100" fillRule="evenodd" />
        <path d="M-12.500 3C-12.700-.5-10.500-3-7.500-3" fill="none" stroke={c.glint} strokeWidth="1.300" strokeLinecap="round" />
      </g>
    ) : (
      <g>
        <path d="M0-6.500A13.500 13.500 0 1 1-.01-6.500ZM0-1.500A8.500 8.500 0 1 0 .01-1.500Z" fill={`url(#${id}-k)`} stroke={c.line} strokeWidth="1.100" fillRule="evenodd" />
        <path d="M-11 5.500C-10.500 0-7-3.700-2-4.400" fill="none" stroke={c.glint} strokeWidth="1.300" strokeLinecap="round" />
      </g>
    )}
  </g>
);
const ROSE = { line: "#7d3a45", deep: "#a85c62", dark: "#c67f80", mid: "#e2a9a2", lit: "#f7d3c9", glint: "#fff5ef" };
export const Keys = () => (
  <g>
    <g transform="translate(69 71) rotate(13)"><g transform="translate(4 3)" opacity=".13"><path d="M-14-6H14V64H-14Z" fill="none" /></g><KeyShape c={ROSE} id="b" /></g>
    <g transform="translate(66 73) rotate(-14)"><KeyShape c={BRASS} heart id="a" /></g>
    <path d="M68 55a9 9 0 1 1-.01 0Z" fill="none" stroke={BRASS.line} strokeWidth="4" />
    <path d="M68 55a9 9 0 1 1-.01 0Z" fill="none" stroke={BRASS.mid} strokeWidth="2.400" />
    <path d="M60.500 61A8.500 8.500 0 0 1 66 55.800" fill="none" stroke={BRASS.glint} strokeWidth="1.100" strokeLinecap="round" />
    <Thread d="M69 26C65.500 36 65.500 44 67 55M72 26C75 36 73.500 45 69 55" w={1.900} />
    <g transform="translate(68.300 52)"><Bow s={0.72} /></g>
  </g>
);

// ---------------------------------------------------------------- devices: a tablet and a phone, leaning on each other
export const Glass = () => (
  <g strokeLinejoin="round">
    <Lin id="edge" x1="0" x2="1" y2="0" stops={[[0, "#8d86b8"], [0.12, "#d9d4f0"], [0.3, "#6d6799"], [1, "#454070"]]} />
    <Lin id="edge2" x1="0" x2="1" y2="0" stops={[[0, "#c25a70"], [0.14, "#ffd3d6"], [0.34, "#c23a56"], [1, "#8c1b38"]]} />
    <Lin id="s1" x1="0" y1="0" x2="0.5" y2="1" stops={[[0, "#cfe0fb"], [0.5, "#c9b9ee"], [1, "#f7c3cb"]]} />
    <Lin id="s2" x1="0" y1="0" x2="0.4" y2="1" stops={[[0, "#fff1e6"], [1, "#fbc3c8"]]} />
    <Stands x={72} y={139} rx={54} />
    <g transform="rotate(-5 52 139)">
      <rect x="16" y="32" width="74" height="106" rx="8" transform="translate(5 3)" fill="#4a171f" opacity=".13" />
      <rect x="14" y="32" width="74" height="106" rx="8" fill="url(#edge)" stroke="#322f5c" strokeWidth="1.200" />
      <rect x="18.500" y="37" width="65" height="96" rx="4.500" fill="#2b2850" />
      <rect x="20" y="38.500" width="62" height="93" rx="3.500" fill="url(#s1)" />
      <path d="M28 52H56M28 60H70M28 68H62" stroke="#fff" strokeOpacity=".75" strokeWidth="2.600" strokeLinecap="round" />
      <rect x="28" y="78" width="46" height="34" rx="6" fill="#fff" opacity=".45" />
      <path d="M20 38.500H58L20 104Z" fill="#fff" opacity=".22" />
    </g>
    <g transform="rotate(7 92 139)">
      <rect x="70" y="66" width="44" height="73" rx="8" transform="translate(4 3)" fill="#4a171f" opacity=".2" />
      <rect x="70" y="66" width="44" height="73" rx="8" fill="url(#edge2)" stroke={RUBY.line} strokeWidth="1.200" />
      <rect x="73.500" y="69.500" width="37" height="66" rx="5" fill="#4a1220" />
      <rect x="74.500" y="70.500" width="35" height="64" rx="4.200" fill="url(#s2)" />
      <rect x="86" y="73" width="12" height="3.400" rx="1.700" fill="#4a1220" />
      <g transform="translate(92 101) scale(1.050)">
        <path d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth=".9" />
        <path d="M-7.500-5C-6.500-7-4.500-7.700-3-7.300" fill="none" stroke={RUBY.glint} strokeWidth="1.700" strokeLinecap="round" />
      </g>
      <path d="M82 121H102" stroke="#c98d8d" strokeWidth="2.400" strokeLinecap="round" />
      <path d="M74.500 70.500H98L74.500 116Z" fill="#fff" opacity=".3" />
    </g>
  </g>
);

// ---------------------------------------------------------------- your data: a box from an archive, its papers looking out
// How it's made: board covered in linen, a lid laid on askew, brass at the corners, a label in its holder.
export const Archive = () => (
  <g strokeLinejoin="round">
    <Lin id="linen-f" x1="0" y1="0" x2="1" y2="0.3" stops={[[0, "#e9d2b4"], [0.5, "#dcbd96"], [1, "#b98f66"]]} />
    <Lin id="linen-t" stops={[[0, "#f8e8cf"], [0.7, "#e6cba6"], [1, "#c9a378"]]} />
    <Lin id="ring" x1="0" y1="0" x2="1" y2="1" stops={[[0, BRASS.glint], [0.4, BRASS.mid], [1, BRASS.deep]]} />
    <Stands x={72} y={139} rx={58} />
    <path d="M14 78H116V139H14Z" transform="translate(4 2)" fill="#4a171f" opacity=".13" />
    <g stroke={PAPER.line} strokeWidth=".9">
      <path d="M28 50 84 44 88 82H32Z" fill="#fffaf3" />
      <path d="M38 40 98 47 94 84H34Z" fill="#fffdf9" />
      <path d="M47 52H84M46 58H88M45.500 64H74" transform="rotate(6 66 58)" stroke="#d6b9a8" strokeWidth="1.500" strokeLinecap="round" fill="none" />
      <path d="M86 52 108 56 104 84H84Z" fill={LILAC.lit} />
    </g>
    <rect x="12" y="78" width="104" height="62" rx="3" fill="url(#linen-f)" stroke={WOOD.line} strokeWidth="1.200" />
    {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M13 ${84 + i * 6.200}H115`} stroke="#fff" strokeOpacity=".16" strokeWidth=".7" />)}
    {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${18 + i * 6.300} 79V139`} stroke={WOOD.deep} strokeOpacity=".13" strokeWidth=".7" />)}
    <g transform="rotate(-5 20 78)">
      <path d="M7 70H121V86H7Z" transform="translate(1 4)" fill="#6a3c28" opacity=".24" />
      <path d="M8 66 18 60H110L120 66Z" fill="#fbefdb" stroke={WOOD.line} strokeWidth="1.100" />
      <rect x="8" y="66" width="112" height="17" rx="2.500" fill="url(#linen-t)" stroke={WOOD.line} strokeWidth="1.200" />
      <path d="M11 68.500H116" stroke="#fffaf0" strokeWidth="1.200" strokeLinecap="round" />
    </g>
    <rect x="41" y="98" width="46" height="25" rx="4" fill="url(#ring)" stroke={BRASS.line} strokeWidth="1.100" />
    <rect x="45.500" y="102" width="37" height="17" rx="2" fill="#fffaf0" stroke={BRASS.line} strokeWidth=".9" />
    <path d="M50 108H70M50 113H64" stroke="#b08a80" strokeWidth="1.500" strokeLinecap="round" />
    <g transform="translate(76 111) scale(.36)"><path d={HEART} fill={RUBY.mid} /></g>
    {[[13, 130], [115, 130]].map(([x, y], i) => <path key={x} d={i ? `M${x} ${y - 3}V${y + 9}H${x - 13}Z` : `M${x} ${y - 3}V${y + 9}H${x + 13}Z`} fill="url(#ring)" stroke={BRASS.line} strokeWidth=".9" />)}
  </g>
);

// ---------------------------------------------------------------- privacy, terms & help: a written page with its ribbon, and the glasses to read it
export const Written = () => (
  <g strokeLinejoin="round">
    <Lin id="sheet" x1="0" y1="0" x2="0.4" y2="1" stops={[[0, "#fffefb"], [1, "#f5e6d6"]]} />
    <Lin id="roll" stops={[[0, "#fffdf8"], [0.35, "#f9ecdc"], [0.75, "#dcc0a5"], [1, "#efdcc8"]]} />
    <Rad id="wax" cx=".36" cy=".3" r=".85" stops={[[0, "#ff9aa8"], [0.28, RUBY.mid], [0.7, RUBY.dark], [1, "#84182f"]]} />
    <Lin id="sat" x1="0" x2="1" y2="0" stops={[[0, LILAC.dark], [0.4, LILAC.lit], [1, LILAC.dark]]} />
    <Stands x={70} y={139} rx={50} />
    <path d="M26 26H102V134H26Z" transform="translate(5 3)" fill="#4a171f" opacity=".12" />
    <path d="M26 26H102C101 60 103 96 102 134H26C27 96 25 60 26 26Z" fill="url(#sheet)" stroke={PAPER.line} strokeWidth="1.100" />
    <path d="M44 45H84" stroke="#8c6656" strokeWidth="2.600" strokeLinecap="round" />
    {[56, 63.500, 71, 78.500, 90, 97.500].map((y, i) => <path key={y} d={`M36 ${y}H${[92, 89, 93, 70, 91, 62][i]}`} stroke="#c9a797" strokeWidth="1.600" strokeLinecap="round" />)}
    <path d="M21 20H107C110.500 20 110.500 31 107 31H21C17.500 31 17.500 20 21 20Z" fill="url(#roll)" stroke={PAPER.line} strokeWidth="1.100" />
    <path d="M21 129H107C110.500 129 110.500 140.500 107 140.500H21C17.500 140.500 17.500 129 21 129Z" fill="url(#roll)" stroke={PAPER.line} strokeWidth="1.100" />
    <path d="M107 20C103.500 20 103.500 31 107 31M21 129C24.500 129 24.500 140.500 21 140.500" fill="none" stroke={PAPER.line} strokeWidth=".9" />
    <path d="M76 104 69 129 76.500 125.500 82 131 83 106ZM84 104 91 129 83.500 125.500" fill="url(#sat)" stroke={LILAC.line} strokeWidth=".9" />
    <path d="M80 92C86 91 91.500 95 92 101 92.500 107.500 87.500 112.500 81 112.500 74 112.500 69 108 69 101.500 69 96 73.500 92.500 80 92Z" fill="url(#wax)" stroke={RUBY.line} strokeWidth="1" />
    <g transform="translate(80.500 102.800) scale(.6)"><path d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth="1.300" /></g>
    <path d="M72.500 97C74 95 76 94.200 78 94" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.400" strokeLinecap="round" />
  </g>
);

/**
 * page -> its things: `parts` from back to front, each a picture; `move` names its motion (settings.css, set-go--…). A page with danger in
 * it (erasing, blocking, reporting) has none: its shelf is empty and its wall plain.
 */
export const PIECES = {
  "/world/me/notifications": { box: [0, 0, 128, 146], parts: [{ key: "bell", art: Bell, move: "swing", at: "58% 17%" }, { key: "hook", art: BellHook }] },
  "/world/me/look": { box: [0, 0, 128, 146], parts: ({ lit = false } = {}) => [...(lit ? [{ key: "glow", art: LampGlow, wide: [-26, -30, 188, 176] }] : []), { key: "lamp", art: Lamp, lit }] },
  "/world/me/icon": { box: [0, 0, 128, 146], parts: [{ key: "easel", art: Easel }] },
  "/world/me/widgets": { box: [0, 0, 128, 146], parts: [{ key: "frame", art: Frame }] },
  "/world/me/drawings": { box: [0, 0, 128, 146], parts: [{ key: "mug", art: Brushes }] },
  "/world/me/stats": { box: [0, 0, 132, 146], parts: [{ key: "rods", art: AbacusBack }, { key: "left", art: Beads, side: "l", move: "count" }, { key: "right", art: Beads, side: "r" }, { key: "frame", art: AbacusFront }] },
  "/world/me/you": { box: [0, 0, 132, 146], parts: [{ key: "clock", art: Clock }] },
  "/world/me/private": { box: [0, 0, 128, 146], parts: [{ key: "letters", art: Sealed }] },
  "/world/me/space": { box: [0, 0, 132, 146], parts: ({ shut = false } = {}) => [{ key: "house", art: House, shut }, { key: "red", art: HouseBird, who: 0, move: "hop", at: "37% 76%" }, { key: "lilac", art: HouseBird, who: 1, move: "hop2", at: "63% 76%" }] },
  "/world/me/recovery": { box: [0, 0, 128, 146], parts: [{ key: "keys", art: Keys, move: "swing", at: "55% 17%" }, { key: "hook", art: BellHook }] },
  "/world/me/devices": { box: [0, 0, 128, 146], parts: [{ key: "glass", art: Glass }] },
  "/world/me/data": { box: [0, 0, 128, 146], parts: [{ key: "box", art: Archive }] },
  "/world/me/legal": { box: [0, 0, 128, 146], parts: [{ key: "page", art: Written }] },
};
/** Pages with danger in them: plain and calm. */
export const PLAIN = new Set(["/world/me/report", "/world/me/blocked", "/world/me/delete"]);
