import { Cast, Deep, HEART, Sheet, Tones, line, n2, range } from "./draw.jsx";

// The two one plays and learns with: the pocket game and the school slate.

/** A picture in squares: `rows` of letters, `key` the letter drawn. */
const squares = (rows, key, x, y, s) => rows.flatMap((row, r) => { const runs = []; for (let c = 0; c < row.length; c++) if (row[c] === key) { const from = c; while (row[c + 1] === key) c++; runs.push(`M${n2(x + from * s)} ${n2(y + r * s)}h${n2((c - from + 1) * s)}v${n2(s)}h${n2(-(c - from + 1) * s)}Z`); } return runs; }).join("");
const SHUT = ["#################", "##.............##", "#.##.........##.#", "#...##.....##...#", "#.....oo.oo.....#", "#....ooooooo....#", "#....ooooooo....#", "#.....ooooo.....#", "#......ooo......#", "#.......o.......#", "#...............#", "#################"];
const OPEN = [".......###.......", ".....##...##.....", "...##.oo.oo.##...", ".##..ooooooo..##.", "#....ooooooo....#", "##....ooooo....##", "#.##...ooo...##.#", "#...##..o..##...#", "#.....##.##.....#", "#.......#.......#", "#...............#", "#################"];
const LIFE = "M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1Z";
const stepped = (x, y, w, h, s) => `M${x + 2 * s} ${y}H${x + w - 2 * s}v${s}h${s}v${s}h${s}V${y + h - 2 * s}h${-s}v${s}h${-s}v${s}H${x + 2 * s}v${-s}h${-s}v${-s}h${-s}V${y + 2 * s}h${s}v${-s}h${s}Z`;
const SHELL = stepped(6, 36, 188, 110, 4), GLASS = stepped(53, 46, 94, 74, 2.6);
const Mail = ({ rows, x, y, s }) => <><path d={squares(rows, "#", x, y, s)} fill="var(--nk)" /><path d={squares(rows, "o", x, y, s)} fill="var(--nc)" /></>;
export const pixel = {
  act: "play",
  hinge: [100, 37],
  // the slot at the back of the top, where a cartridge goes in
  Back: ({ id }) => (
    <>
      <path d={stepped(16, 30, 168, 60, 3)} fill="var(--ne-s)" stroke="var(--ne-d)" strokeWidth="1.25" strokeLinejoin="miter" />
      <Tones id={`${id}b`} at={[0, 30, 0, 44]} stops={[[0, "var(--nb)"], [1, "var(--ne-s)"]]} />
      <path d="M22 30.6H178V44H22Z" fill={`url(#${id}b)`} opacity=".7" />
    </>
  ),
  Lining: ({ id }) => (
    <>
      <path d="M26 37V25h4v-4H170v4h4V37Z" fill="var(--ne-l)" stroke="var(--ne-d)" strokeWidth="1.1" />
      <Tones id={`${id}s`} at={[0, 21, 0, 37]} stops={[[0, "#fff", 0.3], [1, "var(--ne-s)", 0.5]]} />
      <path d="M26 37V25h4v-4H170v4h4V37Z" fill={`url(#${id}s)`} />
    </>
  ),
  Pocket: ({ id }) => (
    <>
      <Sheet id={id} d={SHELL} fill="var(--nb)" at={[60, 34, 120, 156]} lit={0.36} dim={0.46} rim={0.6} rimAt={[0, 36, 20, 140]} ink="var(--ne-d)">
        <path d="M6 136H194" {...line(1, "var(--ne-d)")} opacity=".4" />
      </Sheet>
      {/* the glass, sunk into the shell */}
      <path d={stepped(47, 40.6, 106, 86, 3)} fill="var(--ne-d)" opacity=".82" />
      <path d={GLASS} fill="var(--n)" />
      <Tones id={`${id}g`} at={[60, 46, 128, 122]} stops={[[0, "#fff", 0.34], [0.5, "#fff", 0], [1, "var(--nl)", 0.3]]} />
      <path d={range(24).map((i) => `M54 ${48 + i * 3}H146`).join("")} stroke="var(--na)" strokeWidth=".8" opacity=".6" />
      <path d={GLASS} fill={`url(#${id}g)`} />
      <clipPath id={`${id}v`}><path d={GLASS} /></clipPath>
      <path d={GLASS} clipPath={`url(#${id}v)`} fill="none" stroke="var(--ne-s)" strokeWidth="3" opacity=".34" transform="translate(.6 .8)" />
      {[0, 1, 2].map((i) => <path key={i} d={LIFE} transform={`translate(${60.4 + i * 12.6} 51.8) scale(1.45)`} fill={i < 2 ? "var(--nc)" : "none"} stroke="var(--nk)" strokeWidth=".6" />)}
      <path d="M128 53.8h3.6v3.6H128ZM134 53.8h3.6v3.6H134ZM131 57.4h3.6V61H131Z" fill="var(--nk)" opacity=".6" />
      {/* the cross on the left */}
      <path d="M21.4 73.4H32V84H42.6V94.6H32V105.2H21.4V94.6H10.8V84H21.4Z" transform="translate(0 2.4)" fill="var(--ne-s)" opacity=".7" />
      <Tones id={`${id}x`} at={[12, 74, 42, 106]} stops={[[0, "#5a5f7c"], [0.5, "#3a3d58"], [1, "#25273e"]]} />
      <path d="M21.4 73.4H32V84H42.6V94.6H32V105.2H21.4V94.6H10.8V84H21.4Z" fill={`url(#${id}x)`} stroke="#1c1d30" strokeWidth=".9" />
      <path d="M22.6 74.8H30.8M12 85.4H21.6" {...line(0.9, "#fff")} opacity=".5" /><path d="M26.7 77.4 28.8 80.4H24.6ZM26.7 101.2 28.8 98.2H24.6ZM14.4 89.3 17.4 87.2V91.4ZM39 89.3 36 87.2V91.4Z" fill="#fff" opacity=".3" />
      {/* its wells, the loudspeaker, the two small keys */}
      <circle cx="164" cy="98" r="8.4" fill="var(--ne-d)" opacity=".6" /><circle cx="180" cy="84" r="8.4" fill="var(--ne-d)" opacity=".6" />
      <Tones id={`${id}k`} round={[161, 93, 13]} stops={[[0, "#ffd2d0"], [0.45, "#ff8a8a"], [1, "#c94b5c"]]} />
      <circle cx="164" cy="97" r="7.2" fill={`url(#${id}k)`} stroke="#8a2c40" strokeWidth=".8" />
      <path d="M170 118 176 126M175 116 181 124M180 114 186 122" {...line(2, "var(--ne-d)")} opacity=".6" />
      <path d="M82 131.4H94M106 131.4H118" {...line(3.4, "var(--ne-d)")} opacity=".8" /><path d="M82 130.6H94M106 130.6H118" {...line(2.2, "#a6abc9")} />
      <circle cx="17" cy="48" r="2" fill="#ff8a8a" stroke="#8a2c40" strokeWidth=".6" /><circle cx="16.4" cy="47.4" r=".7" fill="#fff" />
    </>
  ),
  Flap: ({ id }) => (
    <>
      <Tones id={`${id}s`} at={[0, 28, 0, 40]} stops={[[0, "#fff", 0.4], [0.5, "#fff", 0.08], [1, "var(--ne-s)", 0.3]]} />
      <path d="M26 40V29h4v-3H170v3h4V40Z" fill="var(--ne-l)" stroke="var(--ne-d)" strokeWidth="1.1" /><path d="M26 40V29h4v-3H170v3h4V40Z" fill={`url(#${id}s)`} />
      <path d="M92 33H108" {...line(1.8, "var(--ne-d)")} opacity=".6" />
    </>
  ),
  closerAt: [100, 90],
  Closer: () => <Mail rows={SHUT} x={70.3} y={71.6} s={3.5} />,
  more: {
    opened: { z: 6, pivot: [100, 90], Part: () => <Mail rows={OPEN} x={70.3} y={71.6} s={3.5} /> },
    life: { z: 6, pivot: [90.7, 56.2], Part: () => <path d={LIFE} transform="translate(85.6 51.8) scale(1.45)" fill="var(--nc)" stroke="var(--nk)" strokeWidth=".6" /> },
    key: {
      z: 6, pivot: [180, 84],
      Part: ({ id }) => (
        <>
          <Tones id={`${id}k`} round={[177, 79, 13]} stops={[[0, "#ffd2d0"], [0.45, "#ff8a8a"], [1, "#c94b5c"]]} />
          <circle cx="180" cy="83" r="7.2" fill={`url(#${id}k)`} stroke="#8a2c40" strokeWidth=".8" /><path d="M175.6 80.6A5.4 5.4 0 0 1 178.6 78" {...line(1.2, "#fff")} opacity=".8" />
        </>
      ),
    },
  },
  room: [24, 44, 152, 92],
  spots: { you: [100, 141, 60], stamp: [28, 122], stickers: [[166, 60], [28, 62]] },
};

// ---------- chalkboard: a slate in its wooden frame with an envelope chalked on it; the duster wipes the heart, the slate opens ----------
const FRAME = "M14 31H186a8 8 0 0 1 8 8V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V39a8 8 0 0 1 8-8Z";
const SLATE = "M20 42H180a3 3 0 0 1 3 3V127a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3V45a3 3 0 0 1 3-3Z";
const FOLD = "M20 42H180C184 42 185 45.6 181.6 48C158 64 132 82.4 108.6 98.4C103.4 102 96.6 102 91.4 98.4C68 82.4 42 64 18.4 48C15 45.6 16 42 20 42Z";
const UNDER = "M17 50C17 46.4 19.4 45.6 22.6 47.8C45 63 69 79.6 90 94C96 98 104 98 110 94C131 79.6 155 63 177.4 47.8C180.6 45.6 183 46.4 183 50V127a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3Z";
/** A stroke of chalk: grainy, never quite covering. */
const Chalk = ({ d, w = 1.7, tone = "#fbf8ec", ...rest }) => <g {...line()} strokeLinecap="butt" {...rest}><path d={d} stroke={tone} strokeWidth={w} opacity=".62" /><path d={d} stroke={tone} strokeWidth={w * 0.66} strokeDasharray="7 .5 3.4 .4 11 .7 5 .4" transform={`translate(${-w * 0.12} ${-w * 0.1})`} opacity=".7" /></g>;
const Grain = () => <path d="M12 36C50 34.6 90 37.4 130 35.6S176 36 189 35M12 139C40 141 74 138 108 140.4S164 138.4 188 140M9.6 50C11 72 9 96 10.6 120M190 50C188.6 74 191 98 189.4 122M13 50C12 66 14 80 13 92M187 88C188 100 186 112 187 124" {...line(0.6, "var(--ne-d)")} opacity=".45" />;
const Wood = ({ id, d, rule }) => (
  <>
    <Tones id={`${id}w`} at={[40, 30, 130, 150]} stops={[[0, "var(--ne-m)"], [0.5, "var(--na)"], [1, "var(--ne-l)"]]} />
    <path d={d} fillRule={rule} fill={`url(#${id}w)`} stroke="var(--ne-d)" strokeWidth="1.2" strokeLinejoin="round" />
  </>
);
export const chalkboard = {
  act: "wipe",
  hinge: [100, 44],
  Back: ({ id }) => (
    <>
      <Wood id={id} d={FRAME} />
      <path d={SLATE} fill="var(--n)" stroke="var(--ne-d)" strokeWidth="1.1" />
      <Deep id={id} d={SLATE} y={42} to={92} deep={0.8} />
    </>
  ),
  Lining: ({ id }) => (
    <g transform="translate(0 88) scale(1 -1)">
      <Sheet id={id} d={FOLD} fill="var(--n2)" at={[90, 104, 104, 40]} lit={0.2} dim={0.6} rim={0} ink="var(--ne-d)">
        <Chalk d="M34 50C58 66 78 80 94 91 98 93.8 102 93.8 106 91 122 80 142 66 166 50" w={1.4} opacity=".7" />
        {[[70, 56], [100, 74], [130, 56], [100, 52]].map(([x, y]) => <path key={x + y} d={HEART} transform={`translate(${x} ${y}) scale(.42 -.42)`} {...line(2.6, "var(--nc)")} opacity=".75" />)}
      </Sheet>
    </g>
  ),
  Pocket: ({ id }) => (
    <>
      <Sheet id={id} d={UNDER} at={[60, 60, 120, 140]} lit={0.16} dim={0.5} rim={0.3} ink="var(--ne-d)">
        <path d="M30 104C60 96 92 104 122 98M132 116q24 6 44-2" {...line(9, "var(--n2)")} opacity=".32" />
        <Chalk d="M23 124 82 84.6M177 124 118 84.6" opacity=".75" />
      </Sheet>
      {/* the frame over it, with the ledge */}
      <Wood id={id} rule="evenodd" d={`${FRAME}${SLATE}`} />
      <Grain />
      <path d="M7.6 33.6 17.6 43M192.4 33.6 182.4 43M7.6 143.6 17.6 129.4M192.4 143.6 182.4 129.4" {...line(0.9, "var(--ne-d)")} opacity=".8" />
      <path d="M12 32.8H186" {...line(1.1, "var(--ne-m)")} opacity=".9" />
      <path d="M14 129.6H186V134.6H14Z" fill="var(--ne-d)" opacity=".34" />
      <path d="M12 132.4H188a1.6 1.6 0 0 1 1.6 1.6V137a1.6 1.6 0 0 1-1.6 1.6H12a1.6 1.6 0 0 1-1.6-1.6V134a1.6 1.6 0 0 1 1.6-1.6Z" fill="var(--ne-m)" stroke="var(--ne-d)" strokeWidth=".9" />
      {[[30, 22, "#fffdf4", "#c9c2ae"], [56, 14, "#ffb3bd", "#c56f7e"], [74, 9, "#ffe08a", "#c79a35"]].map(([x, w, tone, dark]) => <g key={x}><rect x={x} y="127.8" width={w} height="4.8" rx="2.2" fill={tone} stroke={dark} strokeWidth=".7" /><path d={`M${x + 2} 129.3h${w - 5}`} {...line(0.8, "#fff")} opacity=".8" /></g>)}
    </>
  ),
  Flap: ({ id }) => (
    <>
      <Cast d={FOLD} y={2.4} deep={0.4} tone="#0b1a15" />
      <Sheet id={id} d={FOLD} at={[80, 40, 108, 106]} lit={0.24} dim={0.4} rim={0.45} ink="var(--ne-d)">
        <path d="M44 48q28 9 60 0" {...line(8, "var(--n2)")} opacity=".4" />
        <Chalk d="M27 48C54 66 77 82.4 95 94.6 98.4 96.8 101.6 96.8 105 94.6 123 82.4 146 66 173 48" />
      </Sheet>
    </>
  ),
  closerAt: [100, 90],
  Closer: () => (
    <g transform="translate(100 89)">
      <path d={HEART} transform="scale(2)" fill="var(--nc)" opacity=".22" />
      <path d="M-9-8 3 10M-3-11 8 5M3-10 12-1M-14-3-3 11" {...line(1.5, "var(--nc)")} opacity=".4" strokeDasharray="4 .8 2 .7" />
      <Chalk d="M0 16.8C-15.2 6.8-19.2-2.8-15.4-9.2-11.4-15.4-3.2-13.8 0-7.4 3.2-13.8 11.4-15.4 15.4-9.2 19.2-2.8 15.2 6.8 0 16.8Z" w={2.3} tone="var(--nc)" />
    </g>
  ),
  more: {
    duster: {
      z: 6.4, pivot: [150, 125],
      Part: ({ id }) => (
        <g transform="translate(150 125)">
          <Tones id={`${id}f`} at={[0, -1, 0, 8]} stops={[[0, "#fff6e6"], [1, "#d8c3a4"]]} /><Tones id={`${id}w`} at={[0, -9, 0, 0]} stops={[[0, "#e8756a"], [0.5, "#c9483f"], [1, "#963030"]]} />
          <path d="M-17 -.6H17V5.4a2 2 0 0 1-2 2H-15a2 2 0 0 1-2-2Z" fill={`url(#${id}f)`} stroke="#7a5a3a" strokeWidth=".8" />
          <path d="M-11 0V7M-5 0V7M1 0V7M7 0V7M12.6 0V7" {...line(0.5, "#a88d6a")} opacity=".7" />
          <path d="M-18-6a3 3 0 0 1 3-3H15a3 3 0 0 1 3 3V-1.6a1.4 1.4 0 0 1-1.4 1.4H-16.6A1.4 1.4 0 0 1-18-1.6Z" fill={`url(#${id}w)`} stroke="#6f2222" strokeWidth=".9" />
          <path d="M-14.6-6.8H8" {...line(1.2, "#fff")} opacity=".55" />
        </g>
      ),
    },
  },
  room: [26, 48, 148, 78],
  spots: { you: [96, 118, 76], stamp: [36, 108], stickers: [[166, 98], [150, 60]] },
};
