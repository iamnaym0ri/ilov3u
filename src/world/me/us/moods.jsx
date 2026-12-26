// The sixteen feelings, drawn (round 3): each is a small round someone who feels it, with what belongs to it, in parts
// that move by themselves (moods.css), so it says what it is before you've read its name. On a sheet of 46 by 46; the
// face is a disc of 31 around 20, 26. Colours are the feeling's own (--f-*, set by Feeling.jsx feelVars).
//
// The parts: `m-all` the whole body, `m-look` the face on it, then eyes, mouth, brows and what it holds.
const L = { stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" };
const F = { fill: "none", ...L };
const GLOW = "var(--f-glow)";
const TONGUE = "var(--feel-happy-glow)";
const HEART = "M0 4.2C-1.9 2.8-4.3 1.1-4.3-1.3-4.3-3.1-2.9-4.2-1.5-4-.8-3.9-.3-3.5 0-2.9.3-3.5.8-3.9 1.5-4 2.9-4.2 4.3-3.1 4.3-1.3 4.3 1.1 1.9 2.8 0 4.2Z";
const STAR = "M0-5 1.5-1.8 5-1.5 2.3.8 3.1 4.3 0 2.5-3.1 4.3-2.3.8-5-1.5-1.5-1.8Z";
const SPARK = "M0-6C.5-1.7 1.7-.5 6 0 1.7.5.5 1.7 0 6-.5 1.7-1.7.5-6 0-1.7-.5-.5-1.7 0-6Z";
const DROP = "M0-3.6C1.6-1.6 2.5-.2 2.5 1.1A2.5 2.5 0 0 1-2.5 1.1C-2.5-.2-1.6-1.6 0-3.6Z";
const CLOUD = "M-6 4.2C-9.5 4.2-9.5-.6-6.2-.8-6-4.6-1-5.5.6-2.5 3.6-4.6 7-2.2 6.2.6 9 1 8.6 4.2 5.8 4.2Z";

const At = ({ x, y, s = 1, r = 0, children }) => <g transform={`translate(${x} ${y})${r ? ` rotate(${r})` : ""}${s === 1 ? "" : ` scale(${s})`}`}>{children}</g>;
/** Its body: the disc, a shade along its foot, one light. */
const Disc = () => (
  <>
    <circle cx="20" cy="26" r="15.5" fill="var(--f-face)" />
    <path d="M5.7 31.8C8.5 38 13.8 41.5 20 41.5S31.5 38 34.3 31.8C30.5 36.2 25.7 38.3 20 38.3S9.5 36.2 5.7 31.8Z" fill={GLOW} opacity=".5" />
    <path d="M9 19.5C10.5 16.8 12.7 14.9 15.5 13.8" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" opacity=".75" />
    <circle cx="20" cy="26" r="15.5" {...F} strokeWidth="1.6" />
  </>
);
const Cheeks = ({ y = 30, o = 0.6 }) => (
  <g className="m-cheeks" fill={GLOW} opacity={o}>
    <ellipse cx="11" cy={y} rx="2.7" ry="1.7" />
    <ellipse cx="29" cy={y} rx="2.7" ry="1.7" />
  </g>
);
const Dots = ({ y = 25, r = 2, d = 6, shine = true }) => (
  <g className="m-eyes">
    {[20 - d, 20 + d].map((x) => (
      <g key={x}>
        <circle cx={x} cy={y} r={r} fill="currentColor" />
        {shine && <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.34} fill="#fff" />}
      </g>
    ))}
  </g>
);
const Arcs = ({ y = 25, up = true, w = 2.9, d = 6 }) => <path className="m-eyes" d={[20 - d, 20 + d].map((x) => `M${x - w} ${y + (up ? 1.3 : -1.1)}q${w} ${up ? -4 : 3.4} ${w * 2} 0`).join("")} {...F} strokeWidth="1.9" />;
/** A little hand, or a foot. */
const Hand = ({ c, x, y, r = 2.6 }) => <circle className={`m-hand ${c}`} cx={x} cy={y} r={r} fill="var(--f-face)" {...L} strokeWidth="1.5" />;

const MOODS = {
  happy: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <Arcs />
          <Cheeks y={29.6} />
          <path className="m-mouth" d="M14.7 29.8C16.3 31 23.7 31 25.3 29.8 25 33.7 23 35.7 20 35.7S15 33.7 14.7 29.8Z" fill="currentColor" {...L} strokeWidth="1.3" />
          <path d="M17.2 34.4C18.3 33.1 21.7 33.1 22.8 34.4 21.3 35.6 18.7 35.6 17.2 34.4Z" fill={TONGUE} />
        </g>
      </g>
      <At x={36.5} y={10}><path className="m-a" d={SPARK} fill={GLOW} {...L} strokeWidth="1.2" /></At>
      <At x={42.5} y={18} s={0.5}><path className="m-b" d={SPARK} fill={GLOW} {...L} strokeWidth="1.8" /></At>
    </>
  ),
  loved: (
    <>
      <At x={34} y={13.5}><path className="m-a" d={HEART} fill={GLOW} {...L} strokeWidth="1.3" /></At>
      <At x={40} y={19} s={0.62}><path className="m-b" d={HEART} fill={GLOW} {...L} strokeWidth="1.9" /></At>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <At x={13.8} y={25} s={0.86}><path className="m-eye" d={HEART} fill="#d6304f" {...L} strokeWidth="1.3" /></At>
          <At x={26.2} y={25} s={0.86}><path className="m-eye" d={HEART} fill="#d6304f" {...L} strokeWidth="1.3" /></At>
          <Cheeks y={31} o={0.5} />
          <path className="m-mouth" d="M15.6 31.2Q20 35.6 24.4 31.2" {...F} />
        </g>
      </g>
    </>
  ),
  excited: (
    <>
      <g className="m-all">
        <Hand c="m-l" x={3.4} y={27} />
        <Hand c="m-r" x={36.6} y={27} />
        <Disc />
        <g className="m-look">
          <Dots y={24} r={2.7} d={5.8} />
          <path d="M11.7 17.8q2.4-1.7 4.5-.5M23.8 17.3q2.1-1.2 4.5.5" {...F} strokeWidth="1.5" />
          <path className="m-mouth" d="M13.6 29.4H26.4C26.1 34.5 23.8 37 20 37S13.9 34.5 13.6 29.4Z" fill="currentColor" {...L} strokeWidth="1.3" />
          <path d="M16.7 35.4C18 33.3 22 33.3 23.3 35.4 21.4 37 18.6 37 16.7 35.4Z" fill={TONGUE} />
        </g>
      </g>
      <At x={36.5} y={8.5}><path className="m-a" d={STAR} fill={GLOW} {...L} strokeWidth="1.2" /></At>
      <At x={4.5} y={9.5} s={0.62}><path className="m-b" d={STAR} fill={GLOW} {...L} strokeWidth="1.8" /></At>
    </>
  ),
  silly: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <path className="m-eyes" d="M11 26.2q3-4.2 6 0" {...F} strokeWidth="1.9" />
          <circle cx="26" cy="24.3" r="3.7" fill="#fff" {...L} strokeWidth="1.3" />
          <circle className="m-pupil" cx="26.6" cy="24.8" r="1.7" fill="currentColor" />
          <path d="M23 18.8q2.8-2 5.6-.6" {...F} strokeWidth="1.5" />
          <Cheeks y={30.6} o={0.5} />
          <path className="m-mouth" d="M14 30.3Q20 34.6 26 30.3" {...F} />
          <g className="m-tongue">
            <path d="M18.8 32.3 24.6 31.5C25.3 35.2 24.7 37.6 22.3 37.9 19.9 38.2 19 35.9 18.8 32.3Z" fill={TONGUE} {...L} strokeWidth="1.3" />
            <path d="M21.7 32.6l.4 2.5" {...F} strokeWidth="1.1" />
          </g>
        </g>
      </g>
      <g className="m-a"><rect x="32.5" y="8" width="5" height="3" rx="1" transform="rotate(-24 35 9.5)" fill="var(--feel-excited-glow)" {...L} strokeWidth="1.1" /></g>
      <g className="m-b"><circle cx="41" cy="14.5" r="1.9" fill="var(--feel-busy-glow)" {...L} strokeWidth="1.1" /></g>
      <g className="m-c"><path d="M5.5 9.5l2-3.5 2.4 3.2Z" fill="var(--feel-happy-glow)" {...L} strokeWidth="1.1" /></g>
    </>
  ),
  cosy: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <Arcs y={23} up={false} />
          <Cheeks y={27} />
          <path className="m-mouth" d="M17.4 27.4Q20 29.6 22.6 27.4" {...F} strokeWidth="1.5" />
        </g>
        <g className="m-blanket">
          <path d="M3.6 30.5C9 27.5 14 31.5 20 30.6S31.5 27.7 36.4 30.5C37 37.5 30.5 42.3 20 42.3S3 37.5 3.6 30.5Z" fill={GLOW} {...L} strokeWidth="1.6" />
          <path d="M8 35.5l2 2 2-2M16 35.8l2 2 2-2M24 35.5l2 2 2-2M32 34l1.5 1.5" {...F} strokeWidth="1.3" opacity=".6" />
        </g>
      </g>
      <g className="m-mug">
        <path d="M32.5 13.5H41.5V17C41.5 19.5 40 21 37.8 21H36.2C34 21 32.5 19.5 32.5 17Z" fill="#fffaf2" {...L} strokeWidth="1.3" />
        <path d="M41.5 14.7h1c2.4 0 2.4 3.8 0 3.8h-1.1" {...F} strokeWidth="1.3" />
      </g>
      <path className="m-a" d="M35.3 11c-1.2-1.5 1.2-2.5 0-4.2" {...F} strokeWidth="1.4" />
      <path className="m-b" d="M38.7 11c-1.2-1.5 1.2-2.5 0-4.2" {...F} strokeWidth="1.4" />
    </>
  ),
  peaceful: (
    <>
      <ellipse className="m-shade" cx="20" cy="43.5" rx="9" ry="1.5" fill="currentColor" opacity=".18" />
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <Arcs y={25} up={false} w={3.3} d={6.4} />
          <Cheeks y={30} o={0.45} />
          <path className="m-mouth" d="M17 31.8Q20 34.3 23 31.8" {...F} />
        </g>
      </g>
      <g className="m-a">
        <path d="M32.5 17C32 10.5 35.5 6 42.5 5 43 12 39.5 16.8 32.5 17Z" fill={GLOW} {...L} strokeWidth="1.3" />
        <path d="M32.5 17 38.8 9.8" {...F} strokeWidth="1.2" />
      </g>
    </>
  ),
  sleepy: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <Arcs y={27} up={false} />
          <g className="m-wide"><Dots y={26.5} r={2.3} /></g>
          <Cheeks y={31} o={0.4} />
          <ellipse className="m-mouth" cx="20" cy="33.3" rx="1.9" ry="2.2" fill="currentColor" />
        </g>
        <g className="m-cap">
          <path d="M6 19.5C7 9.5 17.5 3.5 27 8 32 10.3 35.5 15 36 21.5 32 19 29 16 26.5 13.5 29.5 15.5 32 18 34 20.5 26 15.5 14 15.5 6 19.5Z" fill={GLOW} {...L} strokeWidth="1.5" />
          <path d="M5 21C4 17.8 5.8 16.6 8 16 15 13.6 25 13.6 32 16 34.2 16.7 36 18 35 21 34.3 22.6 32.6 22.2 31 21.6 24 19.2 16 19.2 9 21.6 7.4 22.2 5.7 22.6 5 21Z" fill="#fffaf2" {...L} strokeWidth="1.5" />
          <circle className="m-pom" cx="37" cy="22.5" r="2.8" fill="#fffaf2" {...L} strokeWidth="1.4" />
        </g>
      </g>
      <path className="m-a" d="M34 9.5h4.2L34 14h4.2" {...F} strokeWidth="1.6" />
      <path className="m-b" d="M39.5 3h3.3L39.5 6.7h3.3" {...F} strokeWidth="1.4" />
    </>
  ),
  busy: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <Dots y={24.5} r={1.9} shine={false} />
          <path className="m-brows" d="M11.2 20.4 16 19.3M24 19.3l4.8 1.1" {...F} />
          <path className="m-mouth" d="M17 30H22.5" {...F} />
          <path d="M20.7 30.1h2.9v1.2a1.45 1.45 0 0 1-2.9 0Z" fill={TONGUE} {...L} strokeWidth="1.1" />
        </g>
        <path d="M9.5 35.5H30.5L33 42H7Z" fill="#fffaf2" {...L} strokeWidth="1.5" />
        <path d="M12.5 38h.01M16 38h.01M24 38h.01M27.5 38h.01M14 40h12" {...F} strokeWidth="1.2" opacity=".6" />
        <Hand c="m-l" x={14.5} y={36.5} r={2.5} />
        <Hand c="m-r" x={25.5} y={36.5} r={2.5} />
      </g>
      <circle cx="37" cy="11.5" r="6" fill="#fffaf2" {...L} strokeWidth="1.4" />
      <path d="M37 11.5l2.2 1.3" {...F} strokeWidth="1.4" />
      <path className="m-a" d="M37 11.5V7.6" {...F} strokeWidth="1.4" />
    </>
  ),
  meh: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          {[14, 26].map((x) => (
            <g key={x}>
              <path d={`M${x - 3.4} 24.2H${x + 3.4}C${x + 3.4} 29.2 ${x - 3.4} 29.2 ${x - 3.4} 24.2Z`} fill="#fff" />
              <circle className="m-pupil" cx={x} cy="25.7" r="1.7" fill="currentColor" />
              <path d={`M${x - 3.9} 24.2H${x + 3.9}`} {...F} />
            </g>
          ))}
          <path className="m-mouth" d="M15.5 32.8C18 32 21.5 33.6 24.5 32.6" {...F} />
        </g>
      </g>
      <g className="m-a"><path d="M33.5 13.5c1.3-2 2.7-2 4 0s2.7 2 4 0" {...F} strokeWidth="1.7" /></g>
    </>
  ),
  missing_you: (
    <>
      <path d="M29.5 14.5C32 13 33 11.5 33.6 9.6" {...F} strokeWidth="1.3" strokeDasharray=".2 2.6" opacity=".75" />
      <At x={37} y={7.5} s={0.9}><path className="m-a" d={HEART} fill={GLOW} {...L} strokeWidth="1.4" /></At>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <g className="m-eyes">
            {[14, 26].map((x) => (
              <g key={x}>
                <circle cx={x} cy="25.2" r="2.7" fill="currentColor" />
                <circle cx={x + 0.9} cy="24.1" r=".95" fill="#fff" />
                <circle cx={x - 0.9} cy="26.3" r=".5" fill="#fff" />
              </g>
            ))}
          </g>
          <path className="m-brows" d="M10.6 20 15 18.4M29.4 20 25 18.4" {...F} strokeWidth="1.5" />
          <Cheeks y={30.4} o={0.5} />
          <path className="m-mouth" d="M17.3 33.2Q20 31.6 22.7 33.2" {...F} />
        </g>
      </g>
    </>
  ),
  lonely: (
    <>
      <At x={37} y={9.5}><path className="m-a" d={STAR} fill={GLOW} {...L} strokeWidth="1.2" /></At>
      <path className="m-b" d="M30.5 3.5v2.4M29.3 4.7h2.4" {...F} strokeWidth="1.2" />
      <ellipse cx="20" cy="43" rx="12" ry="1.4" fill="currentColor" opacity=".16" />
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <Dots y={26.5} r={2} d={5.8} />
          <path d="M11.5 22 15.3 21M28.5 22l-3.8-1" {...F} strokeWidth="1.5" />
          <path className="m-mouth" d="M17.5 34Q20 32.7 22.5 34" {...F} />
        </g>
      </g>
    </>
  ),
  sad: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <path className="m-brows" d="M10.4 21.3 15.2 19.2M29.6 21.3 24.8 19.2" {...F} />
          <Dots y={25.8} r={2.1} />
          <path className="m-mouth" d="M15.3 34.7Q20 30.2 24.7 34.7" {...F} />
          <g className="m-tear"><At x={27} y={30.2} s={0.86}><path d={DROP} fill="#9cc7ee" {...L} strokeWidth="1.2" /></At></g>
        </g>
      </g>
      <g className="m-cloud"><At x={35.5} y={7.5} s={0.95}><path d={CLOUD} fill="#f4f7fc" {...L} strokeWidth="1.4" /></At></g>
      <path className="m-a" d="M32 14.5l-.8 2.4" {...F} strokeWidth="1.5" />
      <path className="m-b" d="M36.5 14.5l-.8 2.4" {...F} strokeWidth="1.5" />
      <path className="m-c" d="M41 14.5l-.8 2.4" {...F} strokeWidth="1.5" />
    </>
  ),
  stressed: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <path className="m-eyes" d="M11.5 22.4 16 24.8 11.5 27.2M28.5 22.4 24 24.8 28.5 27.2" {...F} strokeWidth="1.9" />
          <path className="m-mouth" d="M13.8 33.2q1.55-2.2 3.1 0t3.1 0 3.1 0 3.1 0" {...F} />
          <Cheeks y={30.4} o={0.45} />
        </g>
      </g>
      <g className="m-a"><path d="M37.2 11.3a1.2 1.2 0 1 1 1.1-1.3 2.6 2.6 0 0 1-2.8 2.7 3.9 3.9 0 0 1-3.7-4.1 5.2 5.2 0 0 1 5.4-5.1 6.3 6.3 0 0 1 6 5.6" {...F} strokeWidth="1.5" /></g>
      <path className="m-b" d="M5 12.5l-2.5-2.5M8.5 9.5 7.3 6.2M2.8 16.8l-2.6-.8" {...F} strokeWidth="1.5" />
    </>
  ),
  anxious: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          {[13.8, 26.2].map((x) => (
            <g key={x}>
              <circle cx={x} cy="24.3" r="3.5" fill="#fff" {...L} strokeWidth="1.4" />
              <circle className="m-pupil" cx={x} cy="24.3" r="1.25" fill="currentColor" />
            </g>
          ))}
          <path className="m-brows" d="M10.2 18.7Q13 16.6 16.3 18M29.8 18.7Q27 16.6 23.7 18" {...F} strokeWidth="1.5" />
          <path className="m-mouth" d="M16.2 31.8q1-1.4 1.95 0t1.95 0 1.95 0 1.95 0" {...F} strokeWidth="1.5" />
        </g>
        <Hand c="m-l" x={14.8} y={36.5} r={2.5} />
        <Hand c="m-r" x={25.2} y={36.5} r={2.5} />
      </g>
      <g className="m-a"><At x={36} y={13} s={0.9}><path d={DROP} fill="#9cc7ee" {...L} strokeWidth="1.3" /></At></g>
      <path className="m-b" d="M1.5 21.5q-1.3 4 0 8M38.5 21.5q1.3 4 0 8" {...F} strokeWidth="1.5" />
    </>
  ),
  grumpy: (
    <>
      <path d="M12.5 40.5C8.5 40.5 7.5 45 11 45H15.5C18 45 18 41.5 15.5 40.7Z" fill={GLOW} {...L} strokeWidth="1.5" />
      <g className="m-foot"><path d="M25 40.5C22 41 21.5 45 24.5 45H30.5C34 45 33.5 41 30 40.5Z" fill={GLOW} {...L} strokeWidth="1.5" /></g>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <path className="m-brows" d="M10 19.2 16.3 22M30 19.2 23.7 22" {...F} strokeWidth="2.2" />
          <Dots y={25.7} r={2} shine={false} />
          <path className="m-mouth" d="M15.7 33.5C17.5 31.3 22.5 31.3 24.3 33.5" {...F} strokeWidth="1.9" />
          <Cheeks y={30.6} o={0.5} />
        </g>
      </g>
      <g className="m-cloud"><At x={35.5} y={8} s={0.95}><path d={CLOUD} fill="#8a7f96" {...L} strokeWidth="1.4" /></At></g>
      <path className="m-a" d="M37 13 34.5 16.5H37.5L35.2 20.5" fill="none" stroke="#f0b43c" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  sick: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <path className="m-eyes" d="M10.8 25.2Q13.8 27.8 16.8 25.2M23.2 25.2Q26.2 27.8 29.2 25.2" {...F} strokeWidth="1.9" />
          <path d="M11 21.5l4-1.5M29 21.5l-4-1.5" {...F} strokeWidth="1.4" />
          <Cheeks y={30} o={0.7} />
          <path className="m-mouth" d="M16.5 32.8q1-1.3 2-.2t1.8.1" {...F} strokeWidth="1.5" />
          <g className="m-stick">
            <path d="M20.5 32.7 32.5 36.5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <path d="M20.5 32.7 32.5 36.5" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
            <circle cx="33" cy="36.7" r="2.2" fill="#d6304f" {...L} strokeWidth="1.3" />
          </g>
        </g>
        <g className="m-ice">
          <path d="M10.5 15.5C7.5 9.5 13 6 20 6S32.5 9.5 29.5 15.5C24 12.8 16 12.8 10.5 15.5Z" fill="#bfe0f2" {...L} strokeWidth="1.5" />
          <path d="M17.5 6C17.5 3 22.5 3 22.5 6" fill="#fffaf2" {...L} strokeWidth="1.5" />
          <path d="M14 11h3v2.5M21.5 9.5h3V12" {...F} strokeWidth="1.2" stroke="#fff" />
        </g>
      </g>
      <path className="m-a" d="M36 10c1.2-1.5-1.2-2.5 0-4.2" {...F} strokeWidth="1.5" />
      <path className="m-b" d="M40.5 13c1.2-1.5-1.2-2.5 0-4.2" {...F} strokeWidth="1.5" />
    </>
  ),
};
export const hasMood = (feeling) => Object.hasOwn(MOODS, feeling ?? "");

/**
 * `size`: how wide its disc is. `life`: "full" lives it out; "soft" only stirs once in a while (lists); "still" is a
 * picture. `bare`: the disc alone, without what's round it (very small ones). `i`: its place in a list, so they take turns.
 */
export function Mood({ feeling, size = 34, life = "full", bare = false, i = 0 }) {
  if (!hasMood(feeling)) return null;
  const s = size / 32.6; // points to a unit of the drawing
  const [x, y, w, h] = bare ? [3.7, 9.7, 32.6, 32.6] : [0, 0, 46, 46];
  return (
    <svg
      className={`us-face mood${bare ? " mood--bare" : ""}`}
      data-mood={feeling}
      data-life={life}
      width={Math.round(w * s * 10) / 10}
      height={Math.round(h * s * 10) / 10}
      viewBox={`${x} ${y} ${w} ${h}`}
      style={{ color: "var(--f-line)", "--i": i }}
      aria-hidden="true"
      focusable="false"
    >
      {MOODS[feeling]}
    </svg>
  );
}
