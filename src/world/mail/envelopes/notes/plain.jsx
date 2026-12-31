import { BODY, HINGE, turnedUp } from "../kit.jsx";
import { Cast, Deep, GOLD, HEART, Sheet, Tones, Wire, line, n2, range, seeded } from "./draw.jsx";

// The four sticky notes: four small paper envelopes, each folded and closed another way.

// ---------- cream: folded from one square, its deep flap held by a heart that's stuck on ----------
const FLAP = "M13 32H187C194.5 32 196 37.6 191.4 41.4C166 61 134 86 109.5 103.6C103.8 107.6 96.2 107.6 90.5 103.6C66 86 34 61 8.6 41.4C4 37.6 5.5 32 13 32Z";
const POCKET = "M6 42.5C6 37 9.6 36 13.4 39L90 94.6C96 99 104 99 110 94.6L186.6 39C190.4 36 194 37 194 42.5V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z";
/** The bottom fold, laid over the two at the sides. */
const FOOT = "M7.4 143C32 125 62 104 88 86.5C95.6 81.4 104.4 81.4 112 86.5C138 104 168 125 192.6 143L186 150H14Z";
const Hearts = ({ tone, opacity }) => (
  <g fill={tone} opacity={opacity}>
    {range(7).flatMap((r) => range(12).map((c) => <path key={`${r} ${c}`} d={HEART} transform={`translate(${14 + c * 17 + (r % 2) * 8.5} ${40 + r * 12}) rotate(${((r * 5 + c * 3) % 5) * 5 - 10}) scale(.24)`} />))}
  </g>
);
export const cream = {
  act: "flap",
  hinge: HINGE,
  Back: ({ id }) => (
    <Sheet id={id} d={BODY} fill="var(--ne-l)" lit={0} dim={0} rim={0}>
      <Hearts tone="#fff6ea" opacity=".42" />
      <Deep id={id} d={BODY} />
    </Sheet>
  ),
  Lining: ({ id }) => (
    <g transform={turnedUp()}>
      <Sheet id={id} d={FLAP} fill="var(--n2)" at={[90, 110, 110, 30]} lit={0.5} dim={0.3} rim={0}>
        <path d="M16 38.5H184L108 95.4C103.4 98.8 96.6 98.8 92 95.4Z" fill="var(--ne-l)" />
        <clipPath id={`${id}in`}><path d="M16 38.5H184L108 95.4C103.4 98.8 96.6 98.8 92 95.4Z" /></clipPath>
        <g clipPath={`url(#${id}in)`}><Hearts tone="#fff6ea" opacity=".62" /></g>
        <path d="M16 38.5H184L108 95.4C103.4 98.8 96.6 98.8 92 95.4Z" {...line(0.5)} opacity=".6" />
        <Tones id={`${id}f`} at={[0, 32, 0, 58]} stops={[[0, "var(--ne-s)", 0.34], [1, "var(--ne-s)", 0]]} />
        <path d={FLAP} fill={`url(#${id}f)`} />
      </Sheet>
    </g>
  ),
  Pocket: ({ id }) => (
    <Sheet id={id} d={POCKET} dim={0.12}>
      <Cast d={FOOT} x={0} y={-1.6} deep={0.2} />
      <Sheet id={`${id}f`} d={FOOT} at={[90, 80, 104, 150]} lit={0.75} dim={0.16} rimAt={[0, 82, 0, 140]} edge={0.8} />
    </Sheet>
  ),
  Flap: ({ id }) => (
    <>
      <Cast d={FLAP} y={2.6} deep={0.22} />
      <Sheet id={id} d={FLAP} fill="var(--n2)" at={[70, 30, 112, 112]} lit={0.7} dim={0.26} />
      <path d="M16 36.4H184" {...line(0.6)} opacity=".35" />
    </>
  ),
  closerAt: [100, 97],
  Closer: ({ id }) => (
    <g transform="translate(100 97) rotate(-5)">
      <Tones id={`${id}g`} round={[-6, -8, 30]} stops={[[0, "#f2607a"], [0.45, "var(--mat-ruby)"], [1, "#8a1330"]]} />
      <path d={HEART} transform="translate(.5 1.9) scale(2.42)" fill="var(--ne-s)" opacity=".34" />
      <path d={HEART} transform="scale(2.42)" fill="#fffaf4" stroke="var(--nl)" strokeWidth=".26" strokeLinejoin="round" />
      <path d={HEART} transform="scale(1.96)" fill={`url(#${id}g)`} />
      <path d="M-11.4-4.6C-11.6-9-8.4-11.4-5-10.4" {...line(2, "#fff")} opacity=".72" />
      <circle cx="-1.8" cy="-8.4" r="1" fill="#fff" opacity=".6" />
    </g>
  ),
  spots: { you: [100, 58, 96], stamp: [30, 118], stickers: [[166, 120], [64, 130]] },
};

// ---------- butter: a wide flap and a dog-ear, like its paper; a paper clip holds it ----------
const WIDE = "M13 32H187C191 32 194 35 194 39V56C194 60 192 62.6 188 64L166 73C164 73.8 162 74 160 74H40C38 74 36 73.8 34 73L12 64C8 62.6 6 60 6 56V39C6 35 9 32 13 32Z";
const EARED = "M6 40a8 8 0 0 1 3-6C32 56 60 60 100 60S168 56 191 34a8 8 0 0 1 3 6V122L170 146H14a8 8 0 0 1-8-8Z";
const Stripes = ({ tone, opacity = 1, gap = 9, w = 3.4 }) => <path d={range(34).map((i) => `M${-60 + i * gap} 160L${60 + i * gap} 20`).join("")} {...line(w, tone)} opacity={opacity} />;
export const butter = {
  act: "clip",
  hinge: HINGE,
  Back: ({ id }) => (
    <Sheet id={id} d="M14 32H186a8 8 0 0 1 8 8V122L170 146H14a8 8 0 0 1-8-8V40a8 8 0 0 1 8-8Z" fill="var(--ne-l)" lit={0} dim={0} rim={0}>
      <Stripes tone="#fff6dc" opacity=".5" />
      <Deep id={id} d={BODY} to={70} />
    </Sheet>
  ),
  Lining: ({ id }) => (
    <g transform={turnedUp()}>
      <Sheet id={id} d={WIDE} fill="var(--n2)" at={[90, 90, 104, 30]} lit={0.5} dim={0.3} rim={0}>
        <clipPath id={`${id}in`}><path d="M14 36H186C188 36 189 37 189 39V55C189 57 188 58.4 186 59.2L164 68C162 68.8 160 69 158 69H42C40 69 38 68.8 36 68L14 59.2C12 58.4 11 57 11 55V39C11 37 12 36 14 36Z" /></clipPath>
        <g clipPath={`url(#${id}in)`}><rect y="30" width="200" height="60" fill="var(--ne-l)" /><Stripes tone="#fff6dc" opacity=".62" /></g>
        <Tones id={`${id}f`} at={[0, 32, 0, 52]} stops={[[0, "var(--ne-s)", 0.4], [1, "var(--ne-s)", 0]]} />
        <path d={WIDE} fill={`url(#${id}f)`} />
      </Sheet>
    </g>
  ),
  Pocket: ({ id }) => (
    <>
      <Sheet id={id} d={EARED} at={[60, 44, 116, 156]} lit={0.6} dim={0.18} rimAt={[0, 40, 40, 140]}>
        <path d="M26 92H128M26 105H112M26 118H120" {...line(0.8, "var(--ne-s)")} opacity=".22" />
      </Sheet>
      <path d="M170 146V131a9 9 0 0 1 9-9H194Z" transform="translate(-1.6 -1.2)" fill="var(--ne-s)" opacity=".2" />
      <Sheet id={`${id}e`} d="M170 146V131a9 9 0 0 1 9-9H194Z" fill="var(--n2)" at={[170, 122, 184, 138]} lit={0.9} dim={0.3} rim={0.4} edge={1.1} />
    </>
  ),
  Flap: ({ id }) => (
    <>
      <Cast d={WIDE} y={2.3} deep={0.2} />
      <Sheet id={id} d={WIDE} at={[78, 28, 100, 82]} lit={0.75} dim={0.2} />
      <path d="M14 36.2H186" {...line(0.6)} opacity=".35" />
      <path d="M36 68.6C38 69.4 40 69.6 42 69.6H158C160 69.6 162 69.4 164 68.6" {...line(0.6)} strokeDasharray="2.6 2.4" opacity=".6" />
    </>
  ),
  closerAt: [100, 32],
  Closer: () => (
    <g transform="translate(100 0)">
      <path d="M-5.4 34V60a5.8 5.8 0 0 0 11.6 0V29a8.4 8.4 0 0 0-16.8 0V64" fill="none" stroke="var(--ne-s)" strokeWidth="3" strokeLinecap="round" opacity=".26" transform="translate(1.6 2.4)" />
      <Wire d="M-5.4 36V59a5.8 5.8 0 0 0 11.6 0V27a8.2 8.2 0 0 0-16.4 0V65a10.6 10.6 0 0 0 21.2 0V37" w={2.5} metal={{ line: "#8f1c36", mid: "#e0506a", light: "#ffc3cb" }} />
    </g>
  ),
  spots: { you: [98, 96, 120], stamp: [28, 123], stickers: [[152, 116], [64, 124]] },
};

// ---------- white: a straight flap under a strip of tape; inside, the blue pattern of every proper envelope ----------
const STRAIGHT = "M13 32H187C191 32 194 35 194 39V67C194 71 191 74 187 74H13C9 74 6 71 6 67V39C6 35 9 32 13 32Z";
const NOTCH = "M6 48C6 45 8 44 11 44H72C78 44 80 47 82 50 86 57 92 60 100 60S114 57 118 50C120 47 122 44 128 44H189C192 44 194 45 194 48V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z";
const Weave = () => <path d={range(19).map((r) => `M0 ${30 + r * 6.4}${range(68).map((i) => `l3 ${(i + r) % 2 ? 3 : -3}`).join("")}l0 0`).join("") + range(19).map((r) => `M0 ${33.2 + r * 6.4}h1.4${range(33).map(() => "m4.6 0h1.4").join("")}`).join("")} {...line(0.9, "#fff")} opacity=".62" />;
export const TAPE = (w, h) => { const teeth = (n, dir) => range(n).map(() => `l${n2((dir * w) / n / 2)} ${-1.9 * dir}l${n2((dir * w) / n / 2)} ${1.9 * dir}`).join(""); return `M${-w / 2} 0${teeth(6, 1)}V${h}${teeth(6, -1)}Z`; };
/** A strip of patterned tape, hanging down from its upper end (0, 0). */
export const Washi = ({ id, w = 24, h = 44, tone, dots = "#fff", dark = "var(--ne-s)" }) => (
  <>
    <path d={TAPE(w, h)} transform="translate(.7 1.5)" fill={dark} opacity=".2" />
    <clipPath id={`${id}t`}><path d={TAPE(w, h)} /></clipPath>
    <Tones id={`${id}s`} at={[-w / 2, 0, w / 2, 0]} stops={[[0, "#fff", 0.42], [0.3, "#fff", 0.08], [0.75, dark, 0.02], [1, dark, 0.22]]} />
    <path d={TAPE(w, h)} fill={tone} opacity=".95" />
    <g clipPath={`url(#${id}t)`}>
      <g fill={dots} opacity=".85">{range(Math.ceil(h / 7)).flatMap((r) => range(4).map((c) => <circle key={`${r} ${c}`} cx={n2(-w / 2 + 3 + c * 7 + (r % 2) * 3.5)} cy={4 + r * 7} r="1.25" />))}</g>
      <rect x={-w / 2} y="-3" width={w} height={h + 6} fill={`url(#${id}s)`} />
    </g>
    <path d={TAPE(w, h)} {...line(0.6, dark)} opacity=".5" />
  </>
);
/** Its peeled end, rolled up: the sticky side out. Lies across, its middle at (0, 0). */
export const Curl = ({ id, w = 24, tone, dark = "var(--ne-s)" }) => (
  <>
    <Tones id={`${id}c`} at={[0, -6, 0, 6]} stops={[[0, "#fff", 0.75], [0.35, "#fff", 0.15], [0.6, dark, 0.05], [1, dark, 0.42]]} />
    <path d={`M${-w / 2 - 0.6}-5.4H${w / 2 + 0.6}a2 5.4 0 0 1 0 10.8H${-w / 2 - 0.6}a2 5.4 0 0 1 0-10.8Z`} transform="translate(.6 3)" fill={dark} opacity=".24" />
    <path d={`M${-w / 2 - 0.6}-5.4H${w / 2 + 0.6}a2 5.4 0 0 1 0 10.8H${-w / 2 - 0.6}a2 5.4 0 0 1 0-10.8Z`} fill={tone} />
    <path d={`M${-w / 2 - 0.6}-5.4H${w / 2 + 0.6}a2 5.4 0 0 1 0 10.8H${-w / 2 - 0.6}a2 5.4 0 0 1 0-10.8Z`} fill={`url(#${id}c)`} stroke={dark} strokeWidth=".7" strokeOpacity=".7" />
    <path d={`M${w / 2 + 0.6} -5.4a2 5.4 0 0 0 0 10.8M${w / 2 + 0.8}-2.6a1 2.6 0 0 0 0 5.2`} {...line(0.6, dark)} opacity=".7" />
  </>
);
export const paper = {
  act: "peel",
  hinge: HINGE,
  Back: ({ id }) => (
    <Sheet id={id} d={BODY} fill="var(--ne-l)" lit={0} dim={0} rim={0}><Weave /><Deep id={id} d={BODY} to={66} deep={0.3} /></Sheet>
  ),
  Lining: ({ id }) => (
    <g transform={turnedUp()}>
      <Sheet id={id} d={STRAIGHT} fill="var(--ne-l)" at={[90, 90, 104, 30]} lit={0} dim={0} rim={0}>
        <Weave />
        <rect x="0" y="66.4" width="200" height="9" fill="var(--n)" /><path d="M6 66.4H194" {...line(0.6)} opacity=".6" />
        <Tones id={`${id}f`} at={[0, 32, 0, 52]} stops={[[0, "var(--ne-s)", 0.42], [1, "var(--ne-s)", 0]]} />
        <path d={STRAIGHT} fill={`url(#${id}f)`} />
      </Sheet>
    </g>
  ),
  Pocket: ({ id }) => (
    <Sheet id={id} d={NOTCH} at={[70, 60, 112, 158]} lit={0.6} dim={0.2} rimAt={[0, 44, 30, 140]}>
      <path d="M26 44V146M174 44V146" {...line(0.7)} opacity=".55" />
      <Tones id={`${id}a`} at={[26, 0, 33, 0]} stops={[[0, "var(--ne-s)", 0.16], [1, "var(--ne-s)", 0]]} />
      <Tones id={`${id}b`} at={[167, 0, 174, 0]} stops={[[0, "var(--ne-s)", 0], [1, "var(--ne-s)", 0.16]]} />
      <rect x="26" y="40" width="7" height="110" fill={`url(#${id}a)`} /><rect x="167" y="40" width="7" height="110" fill={`url(#${id}b)`} />
    </Sheet>
  ),
  Flap: ({ id }) => (
    <>
      <Cast d={STRAIGHT} y={2.4} deep={0.17} />
      <Sheet id={id} d={STRAIGHT} at={[86, 28, 100, 84]} lit={0.7} dim={0.16} />
      <path d="M10 36H190" {...line(0.6)} opacity=".4" />
    </>
  ),
  closerAt: [100, 51],
  Closer: ({ id }) => <g transform="translate(100 51)"><Washi id={id} w={26} h={46} tone="#f5808f" dark="#a83a56" /></g>,
  more: { curl: { z: 6.2, pivot: [100, 97], Part: ({ id }) => <g transform="translate(100 97)"><Curl id={id} w={26} tone="#ffc3ca" dark="#a83a56" /></g> } },
  spots: { you: [106, 120, 84], stamp: [48, 116], stickers: [[162, 112], [150, 54]] },
};

// ---------- brown: the office kind, wound shut with string round two paper buttons ----------
const TRAPEZE = "M13 32H187C191 32 194 34.6 194 38C194 40 193.4 41.4 192 42.8L158 78.4C156.6 80 154.8 80.6 152.6 80.6H47.4C45.2 80.6 43.4 80 42 78.4L8 42.8C6.6 41.4 6 40 6 38C6 34.6 9 32 13 32Z";
const LIPPED = "M6 43C6 40 8.6 40 11 42.4L42 74C44 76 46 76.6 49 76.6H151C154 76.6 156 76 158 74L189 42.4C191.4 40 194 40 194 43V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z";
const FLECKS = (() => { const next = seeded(91); return range(90).map(() => { const x = next() * 190 + 5, y = next() * 114 + 32, a = next() * 6.3, l = 1 + next() * 2.4; return `M${n2(x)} ${n2(y)}q${n2(Math.cos(a) * l * 0.5 + 0.5)} ${n2(Math.sin(a) * l * 0.5 - 0.4)} ${n2(Math.cos(a) * l)} ${n2(Math.sin(a) * l)}`; }); })();
const Fibres = () => <><path d={FLECKS.filter((_, i) => i % 3).join("")} {...line(0.55, "var(--ne-s)")} opacity=".34" /><path d={FLECKS.filter((_, i) => i % 3 === 0).join("")} {...line(0.6, "var(--ne-h)")} opacity=".7" /></>;
const Button = ({ id, y }) => (
  <g transform={`translate(100 ${y})`}>
    <Tones id={`${id}b`} round={[-4, -5, 18]} stops={[[0, "#e8707a"], [0.5, "#c23a4c"], [1, "#8f2036"]]} />
    <circle cx=".7" cy="2.2" r="11" fill="var(--ne-s)" opacity=".3" />
    <circle r="10.6" fill={`url(#${id}b)`} stroke="#7c1a2c" strokeWidth=".9" />
    <circle r="8.2" {...line(0.6, "#fff")} opacity=".35" />
    <circle r="2.8" fill={GOLD.mid} stroke={GOLD.line} strokeWidth=".7" /><path d="M-1.4-.8A1.7 1.7 0 0 1 .4-1.7" {...line(0.7, GOLD.light)} />
  </g>
);
/** String of two colours, twisted: a red and a white strand. */
const Twine = ({ d, w = 2.2 }) => <g {...line()}><path d={d} stroke="#7c1a2c" strokeWidth={w + 0.9} opacity=".8" /><path d={d} stroke="#fff6e8" strokeWidth={w} /><path d={d} stroke="#c9364c" strokeWidth={w} strokeDasharray="2.2 2.6" strokeLinecap="butt" /></g>;
export const kraft = {
  act: "unwind",
  hinge: HINGE,
  Back: ({ id }) => <Sheet id={id} d={BODY} fill="var(--na)" lit={0} dim={0} rim={0}><Fibres /><Deep id={id} d={BODY} to={80} /></Sheet>,
  Lining: ({ id }) => (
    <g transform={turnedUp()}>
      <Sheet id={id} d={TRAPEZE} fill="var(--n2)" at={[90, 96, 104, 30]} lit={0.4} dim={0.36} rim={0}>
        <Fibres />
        <path d="M46 76.4H154" {...line(3, "var(--na)")} opacity=".6" />
        <circle cx="100" cy="66" r="4.4" fill="var(--na)" stroke="var(--nl)" strokeWidth=".7" /><circle cx="100" cy="66" r="1.8" fill={GOLD.mid} stroke={GOLD.line} strokeWidth=".6" />
      </Sheet>
    </g>
  ),
  Pocket: ({ id }) => (
    <>
      <Sheet id={id} d={LIPPED} at={[70, 50, 116, 158]} lit={0.5} dim={0.26} rimAt={[0, 44, 30, 140]}>
        <Fibres />
        <path d="M15 128V136.6C15 138 16 139 17.4 139H182.6C184 139 185 138 185 136.6V128" {...line(0.7)} strokeDasharray="3 2.6" opacity=".6" />
      </Sheet>
      <Button id={id} y={108} />
    </>
  ),
  Flap: ({ id }) => (
    <>
      <Cast d={TRAPEZE} y={2.4} deep={0.24} />
      <Sheet id={id} d={TRAPEZE} at={[78, 28, 104, 90]} lit={0.6} dim={0.2}><Fibres /></Sheet>
      <path d="M14 36.4H186" {...line(0.6)} opacity=".4" />
      <Button id={id} y={64} />
    </>
  ),
  closerAt: [100, 108],
  Closer: () => (
    <>
      <path d="M92 59C84 74 116 92 109 113 105 121 94 120 91 112 85 94 116 76 108.4 58.6" fill="none" stroke="var(--ne-s)" strokeWidth="3" opacity=".25" transform="translate(1 2)" />
      <Twine d="M91.6 60C86 76 115 92 109.4 112.6 106 121 94 121 90.6 112.6 85 92 114 76 108.4 60 105 51.6 95 51.6 91.6 60Z" />
      <Twine d="M109.6 111C117 117 116 128 125 131 133 133.4 138 128 146 131" />
      <circle cx="146" cy="131" r="2.7" fill="#c9364c" stroke="#7c1a2c" strokeWidth=".7" />
      <path d="M148.6 130.4 153 130M148.4 131.8 152.6 133.4" {...line(1, "#c9364c")} />
    </>
  ),
  spots: { you: [80, 134, 70], stamp: [32, 104], stickers: [[166, 108], [68, 104]] },
};
