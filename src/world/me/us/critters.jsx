// The little ones who stand for the two of them (round 2): on the map between them, and wherever the app
// wants a small "you". Each person picks their own (CritterSheet.jsx); it's kept in their sealed card
// (`critter`). All drawn here, one family: a round body on two feet, the same line, two or three flat
// tones, the same face. 60 x 68, standing on y 64. What moves is grouped and named for critters.css:
// they breathe and blink, wave now and then, sleep when it's night where they are, and hop when happy.
const INK = "#46152a";
const line = { stroke: INK, strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" };
const BODY = "M30 14c14 0 20 12 20 27 0 14-7 21-20 21s-20-7-20-21c0-15 6-27 20-27Z";
const both = (node) => (
  <>
    {node}
    <g transform="translate(60 0) scale(-1 1)">{node}</g>
  </>
);

/**
 * `back` behind the body, `front` on it, `skin`, `belly`, `foot`; `face`: { y, eyes: half the distance,
 * ink?, cheeks?, mouth? }; `body`: its own outline; `floats`: no feet.
 */
const KINDS = {
  cat: {
    label: "ginger cat", skin: "#f3a95c", belly: "#ffe9c9", foot: "#f3a95c",
    back: <path className="cr__tail" d="M47 52c9 1 12-5 9-11-1.5-3-5-2-4.5 1 .5 3-2 4-5 3" fill="none" {...line} strokeWidth="5.5" stroke="#c97a30" />,
    front: <>{both(<path d="M13 25 12.5 8.5 26 16Z" fill="#f3a95c" {...line} />)}{both(<path d="M16.5 19 16 13l5 3Z" fill="#ffc9b8" />)}<path d="M30 15v5M25.5 16v3.5M34.5 16v3.5" {...line} stroke="#c97a30" strokeWidth="2.2" /></>,
    face: { y: 33, eyes: 8 }, whiskers: true,
  },
  midnight: {
    label: "midnight cat", skin: "#5a4a6b", belly: "#75638a", foot: "#5a4a6b",
    back: <path className="cr__tail" d="M47 52c9 1 12-5 9-11-1.5-3-5-2-4.5 1 .5 3-2 4-5 3" fill="none" {...line} strokeWidth="5.5" stroke="#3a2d4a" />,
    front: <>{both(<path d="M13 25 12.5 8.5 26 16Z" fill="#5a4a6b" {...line} />)}{both(<path d="M16.5 19 16 13l5 3Z" fill="#e9a3bd" />)}<path d="m30 15.5 1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8-2.1-1.9 2.8-.3Z" fill="#ffd56b" /></>,
    face: { y: 33, eyes: 8, ink: "#fff4d6" }, whiskers: true,
  },
  bunny: {
    label: "bunny", skin: "#fff6ea", belly: "#ffffff", foot: "#fff6ea",
    back: both(<g className="cr__ear"><path d="M20 20C12 14 11-3 17.5-3S26 9 25 18Z" fill="#fff6ea" {...line} /><path d="M20.5 15C16.5 10 16 2 18 1.5S22.5 9 22.5 15Z" fill="#ffc4cc" /></g>),
    front: null, face: { y: 34, eyes: 7.5, mouth: "w" },
  },
  bear: {
    label: "bear", skin: "#b9835a", belly: "#e8c39c", foot: "#b9835a",
    back: both(<><circle cx="15.5" cy="16.5" r="6" fill="#b9835a" {...line} /><circle cx="15.5" cy="16.5" r="2.7" fill="#e8c39c" /></>),
    front: <ellipse cx="30" cy="37.5" rx="7.5" ry="5.500" fill="#f3d9ba" />, face: { y: 33, eyes: 8.5, nose: true },
  },
  panda: {
    label: "panda", skin: "#fffdf9", belly: "#fffdf9", foot: "#4a3a48", arm: "#4a3a48",
    back: both(<circle cx="15" cy="16.5" r="6" fill="#4a3a48" {...line} />),
    front: both(<ellipse cx="21.5" cy="33" rx="4.8" ry="5.600" transform="rotate(24 21.5 33)" fill="#4a3a48" />),
    face: { y: 33, eyes: 8, ink: "#fffdf9", mouthInk: INK, nose: true },
  },
  fox: {
    label: "fox", skin: "#ea7a45", belly: "#fff3e2", foot: "#5b3540", arm: "#5b3540",
    back: <g className="cr__tail"><path d="M45 56c7 2 15-3 13-13-1-6-5-8-6-5-1 5-3 9-9 10Z" fill="#ea7a45" {...line} /><path d="M57.5 41c-.6-4-4.5-6-5.5-3-.3 1.7-.6 3.3-1.2 4.7 2 .8 4.5.2 6.7-1.7Z" fill="#fff3e2" /></g>,
    front: <>{both(<><path d="M12.5 27 11 6.5 26.5 16Z" fill="#ea7a45" {...line} /><path d="M14 12.5 11 6.5l5.5 3.4Z" fill="#5b3540" /></>)}<path d="M11.5 35c5-1 11 1 18.5 6 7.5-5 13.5-7 18.5-6-1 7-6 11-18.5 11S12.5 42 11.5 35Z" fill="#fff3e2" /></>,
    face: { y: 33, eyes: 8.5, nose: true, noseY: 40 },
  },
  pup: {
    label: "pup", skin: "#f6dfbf", belly: "#fffaf0", foot: "#f6dfbf",
    back: <path className="cr__tail" d="M47 53c5 0 8-3 8-7" fill="none" {...line} strokeWidth="5" stroke="#b07d4f" />,
    front: <>{<path d="M30 14c12 0 18.5 9 19.7 21-6 1-11.7-3-12.7-9-.6-4-3-9-7-12Z" fill="#c98f5c" />}{both(<path className="cr__ear" d="M17 17c-7-1-11.5 4-11 12 .3 5 6 6 8 2 2-4 4-8 6-10Z" fill="#a86f42" {...line} />)}</>,
    face: { y: 33, eyes: 8, nose: true, tongue: true },
  },
  frog: {
    label: "frog", skin: "#8cc46f", belly: "#e6f3c6", foot: "#6faa57",
    back: null, front: both(<circle cx="20" cy="15.5" r="6.2" fill="#8cc46f" {...line} />),
    face: { y: 15.5, eyes: 10, mouth: "wide", mouthY: 32, cheekY: 31 },
  },
  penguin: {
    label: "penguin", skin: "#3f4a78", belly: "#fffdf9", foot: "#f2a03d", arm: "#3f4a78",
    back: null, front: <path d="M30 22c3-4 12-4 14 5 2 12 0 28-14 30-14-2-16-18-14-30 2-9 11-9 14-5Z" fill="#fffdf9" />,
    face: { y: 32, eyes: 7, beak: "#f2a03d" }, plain: true,
  },
  duck: {
    label: "duckling", skin: "#ffd95e", belly: "#ffec9e", foot: "#f0903a",
    back: <path className="cr__ear" d="M29 15c-3-4-1-8 2-9-1 3 1 4 4 3-1 3-3 5-5 6Z" fill="#ffd95e" {...line} />, front: null,
    face: { y: 32, eyes: 8, beak: "#f0903a", wide: true },
  },
  hedgehog: {
    label: "hedgehog", skin: "#f3dcc0", belly: "#fff3e2", foot: "#d9a878",
    back: <path d="M30 6l4 5 6-3 1.5 6.5 6.5-.5-.5 6.5 6 2.5-3 5.5 5 4-4.5 4.5 3 5.5-5.5 2.5 1 6-6 .5L43 57H17l-.5-6-6-.5 1-6L6 42l3-5.5L4.5 32l5-4-3-5.5 6-2.5-.5-6.5 6.5.5L20 7.5l6 3Z" fill="#8a5d44" {...line} />,
    front: null, body: "M30 21c11 0 17 9 17 21s-6 20-17 20-17-8-17-20 6-21 17-21Z", face: { y: 36, eyes: 7, nose: true },
  },
  sheep: {
    label: "sheep", skin: "#fffaf2", belly: "#fffaf2", foot: "#6b5160", arm: "#6b5160",
    body: "M30 13c4-3 9-1 10 2 5 0 8 4 7 8 4 2 5 7 3 10 3 4 2 9-1 11 1 5-2 9-7 9-2 5-7 8-12 8s-10-3-12-8c-5 0-8-4-7-9-3-2-4-7-1-11-2-3-1-8 3-10-1-4 2-8 7-8 1-3 6-5 10-2Z",
    back: null, front: <>{both(<path className="cr__ear" d="M16 29c-5-2-9 0-9 3s5 4 9 2Z" fill="#6b5160" {...line} />)}<path d="M30 23c8 0 11 6 11 12s-4 12-11 12-11-6-11-12 3-12 11-12Z" fill="#8a6c7b" {...line} /></>,
    face: { y: 34, eyes: 5.5, ink: "#fffaf2", cheeks: "#d98f9c" }, plain: true,
  },
  koala: {
    label: "koala", skin: "#b3bac9", belly: "#e8ecf2", foot: "#9aa2b4",
    back: both(<g className="cr__ear"><path d="M19 15c-2-6-11-7-14-2s0 14 6 14c4 0 8-4 8-12Z" fill="#b3bac9" {...line} /><path d="M15.5 17c-1.5-3.5-6-3.5-7.5-.5s1 7 4 6.5 4-3 3.5-6Z" fill="#f0d3da" /></g>),
    front: null, face: { y: 32, eyes: 9, bignose: true },
  },
  axolotl: {
    label: "axolotl", skin: "#f9b8c6", belly: "#ffe3e8", foot: "#f29bb0",
    back: <><path className="cr__tail" d="M46 56c7 0 11-3 12-9-5 0-9 1-13 4Z" fill="#f29bb0" {...line} />{both(<g className="cr__ear"><path d="M15 22C9 20 6 16 5 11M12.5 27C7 26.5 3.5 24 1.5 20M12 32c-4.5 1-8 0-10.5-2" fill="none" {...line} strokeWidth="5.5" /><path d="M15 22C9 20 6 16 5 11M12.5 27C7 26.5 3.5 24 1.5 20M12 32c-4.5 1-8 0-10.5-2" fill="none" stroke="#e35d7d" strokeWidth="2.6" strokeLinecap="round" /></g>)}</>,
    front: null, face: { y: 32, eyes: 10, mouth: "wide" },
  },
  capybara: {
    label: "capybara", skin: "#b98a62", belly: "#d3aa80", foot: "#8c6242",
    back: both(<path d="M17 17c-4-3-6 0-5 4l5 1Z" fill="#a37550" {...line} />),
    front: <><path d="M20 35c0-4 4-6 10-6s10 2 10 6-3 8.5-10 8.5S20 39 20 35Z" fill="#a37550" /><g className="cr__hat"><circle cx="30" cy="9.5" r="5.6" fill="#f59a2e" {...line} /><path d="M30 4c1-2 3-3 5-2.5-.5 2-2.5 3.2-5 2.5Z" fill="#6faa57" {...line} strokeWidth="1.4" /></g></>,
    face: { y: 28, eyes: 10, calm: true, nose: true, noseY: 34, mouthY: 38 },
  },
  ghost: {
    label: "small ghost", skin: "#fbf8ff", belly: "#fbf8ff", floats: true,
    body: "M30 12c13 0 19 10 19 23v25c-3 3-5 3-7.5 0-2.500-3-5-3-7.5 0s-5.5 3-8 0-5-3-7.5 0-4.5 3-7.5 0V35c0-13 6-23 19-23Z",
    back: null, front: null, face: { y: 32, eyes: 8, mouth: "o" }, plain: true,
  },
  onigiri: {
    label: "rice ball", skin: "#fffdf7", belly: "#fffdf7", foot: "#fffdf7",
    body: "M30 12c5 0 8 4 11 10l9 19c4 9 1 17-8 18-8 1.500-16 1.500-24 0-9-1-12-9-8-18l9-19c3-6 6-10 11-10Z",
    back: null, front: <><path d="M20 45h20v16c-7 1-13 1-20 0Z" fill="#33473c" {...line} /><path d="M26 21.5h.01M35 19.5h.01M39 27h.01M22 27.5h.01" {...line} stroke="#e6d9cb" strokeWidth="2.6" /></>,
    face: { y: 34, eyes: 7.5 }, plain: true,
  },
  mushroom: {
    label: "mushroom", skin: "#fff0d9", belly: "#fff8ec", foot: "#ecd2b0",
    body: "M30 24c10 0 15 8 15 19s-5 19-15 19-15-8-15-19 5-19 15-19Z",
    back: null, front: <g className="cr__hat"><path d="M30 3C46 3 56 15 56 25c0 6-12 8-26 8S4 31 4 25C4 15 14 3 30 3Z" fill="#d6304f" {...line} /><circle cx="30" cy="13" r="4.2" fill="#fff8f3" /><circle cx="15.5" cy="21.5" r="3.2" fill="#fff8f3" /><circle cx="44.5" cy="21.5" r="3.2" fill="#fff8f3" /></g>,
    face: { y: 41, eyes: 6.5 }, plain: true,
  },
};
export const CRITTERS = Object.freeze(Object.entries(KINDS).map(([key, kind]) => ({ key, label: kind.label })));
export const isCritter = (key) => Object.hasOwn(KINDS, key ?? "");
/** Someone's own, or the one they start with (never the same as the other's). */
export const critterOf = (card, other = null, first = "cat", second = "bunny") => (isCritter(card?.critter) ? card.critter : other?.critter === first ? second : first);

function Face({ kind, mood }) {
  const f = kind.face;
  const ink = f.ink ?? INK;
  const mouthInk = f.mouthInk ?? ink;
  const my = f.mouthY ?? (f.nose ? (f.noseY ?? f.y + 4) + 3 : f.y + 5);
  const eye = (x) =>
    mood === "asleep" ? <path key={x} d={`M${x - 2.6} ${f.y}q2.6 2.6 5.2 0`} fill="none" {...line} stroke={ink} /> : mood === "happy" ? <path key={x} d={`M${x - 2.7} ${f.y + 1}q2.7-3.8 5.4 0`} fill="none" {...line} stroke={ink} strokeWidth="2.1" /> : f.calm ? <path key={x} d={`M${x - 2.4} ${f.y}h4.8`} {...line} stroke={ink} strokeWidth="2.2" /> : (
      <g key={x}>
        <circle cx={x} cy={f.y} r="2.6" fill={ink} />
        <circle cx={x + 0.9} cy={f.y - 1} r="0.9" fill={ink === INK ? "#fff" : INK} />
      </g>
    );
  return (
    <>
      <g className="cr__cheeks" fill={f.cheeks ?? "#f58a94"} opacity=".6">
        <ellipse cx={30 - f.eyes - 3.6} cy={f.cheekY ?? f.y + 4.6} rx="2.9" ry="1.9" />
        <ellipse cx={30 + f.eyes + 3.6} cy={f.cheekY ?? f.y + 4.6} rx="2.9" ry="1.9" />
      </g>
      <g className="cr__eyes">{[30 - f.eyes, 30 + f.eyes].map(eye)}</g>
      {f.bignose && <path d="M30 32c3.5 0 4.5 3 4.3 5.5-.2 2.5-1.8 4-4.3 4s-4.1-1.5-4.3-4c-.2-2.5.8-5.5 4.3-5.5Z" fill="#4e4358" />}
      {f.nose && <path d={`M27.6 ${f.noseY ?? f.y + 4}h4.8c.5 0 .6.6.3.9l-2 2c-.4.4-1 .4-1.4 0l-2-2c-.3-.3-.2-.9.3-.9Z`} fill={mouthInk} />}
      {f.beak ? (
        <path d={f.wide ? `M23.500 ${f.y + 4}c4-2.5 9-2.5 13 0-1.5 4-4 5.500-6.5 5.500s-5-1.500-6.500-5.500Z` : `M26 ${f.y + 3}c2.500-1.5 5.500-1.5 8 0-1 3-2.5 4.500-4 4.500s-3-1.500-4-4.500Z`} fill={f.beak} {...line} strokeWidth="1.5" />
      ) : f.bignose ? null : mood === "happy" ? (
        <path d={`M26.5 ${my}h7c0 3-1.5 5-3.5 5s-3.5-2-3.5-5Z`} fill="#c2314e" {...line} stroke={mouthInk} strokeWidth="1.6" />
      ) : mood === "asleep" || f.mouth === "o" ? (
        <ellipse cx="30" cy={my + 1} rx="1.7" ry="2" fill={mouthInk} />
      ) : f.mouth === "wide" ? (
        <path d={`M24 ${my}c3 3.4 9 3.4 12 0`} fill="none" {...line} stroke={mouthInk} />
      ) : (
        <path d={`M26.8 ${my}c.4 1.9 2.7 1.9 3.2 0 .5 1.9 2.8 1.9 3.2 0`} fill="none" {...line} stroke={mouthInk} strokeWidth="1.7" />
      )}
      {f.tongue && mood !== "asleep" && <path className="cr__tongue" d={`M28.6 ${my + 1.6}h2.8v2.4a1.4 1.4 0 0 1-2.8 0Z`} fill="#f2788a" />}
      {kind.whiskers && <path d={`M13 ${f.y + 3}l-5-1M13 ${f.y + 6}l-4.5 1M47 ${f.y + 3}l5-1M47 ${f.y + 6}l4.5 1`} {...line} stroke={INK} strokeWidth="1.2" opacity=".55" />}
    </>
  );
}

/**
 * `mood`: "awake" | "asleep" | "happy"; `walking`: on its way; `wave`: lifts its arm now and then; `flip`:
 * looks the other way; `still`: a picture of it (lists).
 */
export function Critter({ name, size = 60, mood = "awake", walking = false, wave = false, flip = false, still = false, className = "" }) {
  const kind = KINDS[name] ?? KINDS.cat;
  const arm = kind.arm ?? kind.skin;
  return (
    <svg className={`cr ${className}`} data-kind={name} data-mood={mood} data-walking={walking || undefined} data-wave={wave || undefined} data-still={still || undefined} data-floats={kind.floats || undefined} width={size} height={size * (72 / 64)} viewBox="-2 -6 64 72" aria-hidden="true">
      <g transform={flip ? "translate(60 0) scale(-1 1)" : undefined}>
        {!kind.floats && (
          <>
            <ellipse className="cr__foot" cx="22" cy="61.5" rx="6" ry="3.600" fill={kind.foot} {...line} />
            <ellipse className="cr__foot cr__foot--b" cx="38" cy="61.5" rx="6" ry="3.600" fill={kind.foot} {...line} />
          </>
        )}
        <g className="cr__body">
          {kind.back}
          <path d={kind.body ?? BODY} fill={kind.skin} {...line} />
          {!kind.plain && <ellipse cx="30" cy="50.5" rx="11" ry="9" fill={kind.belly} />}
          {kind.front}
          <Face kind={kind} mood={mood} />
          <path className="cr__arm" d="M13 42c-5 1-7.5 5-5.5 8 1.6 2.2 5.5 1 7.5-2Z" fill={arm} {...line} />
          <path className="cr__arm cr__arm--b" d="M47 42c5 1 7.5 5 5.5 8-1.6 2.2-5.5 1-7.5-2Z" fill={arm} {...line} />
        </g>
        {mood === "asleep" && !still && (
          <g className="cr__zzz" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M46 8h4.5L46 13h4.5" />
            <path d="M52-1h5.5L52 5h5.5" />
          </g>
        )}
      </g>
    </svg>
  );
}
