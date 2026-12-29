// The charms of their thread (round 2), each in a 40 x 40 box hanging from its top middle: flat, two or
// three tones and one light edge, one family. `ghost`: only its outline, dotted (not there yet).
const INK = "#46152a";
const RED = "#c32344";
const DEEP = "#8f1c36";
const GOLD = "#f0b84c";
const GOLDEN = "#c9862a";
const CREAM = "#fff3dc";
const ART = {
  heart: { shape: "M20 35S5 26 5 15.5A8 8 0 0 1 20 11a8 8 0 0 1 15 4.5C35 26 20 35 20 35Z", fill: RED, more: <path d="M10.5 15a4 4 0 0 1 3.5-4" stroke="#ff9aa8" /> },
  sprout: { shape: "M20 35V21C9 22 6 15 6 9c9-1 14 4 14 12 0-9 5-15 14-14 0 9-5 14-14 14Z", fill: "#7fb37a", more: <path d="M20 35V21M9.5 12c4 1 7 4 10.5 9M31 10c-5 2-8 5-11 11" stroke="#4d7d52" /> },
  moon: { shape: "M25 7A14.500 14.5 0 1 0 34 26 12 12 0 0 1 25 7Z", fill: "#cdb8f0", more: <path d="M12 21a9 9 0 0 0 5 8" stroke="#f0e8ff" /> },
  key: { shape: "M20 5a7.500 7.5 0 0 1 2.5 14.6V35h-5v-3h-4v-4h4v-8.4A7.500 7.5 0 0 1 20 5Z", fill: GOLD, more: <circle cx="20" cy="12.5" r="2.6" fill="#fff8f3" stroke={GOLDEN} /> },
  boat: { shape: "M5 25h30l-5 8H10ZM19 6v17H8Zm3 3c5 3 9 8 10 14H22Z", fill: "#7aa7d9", more: <path d="M7 25h26" stroke="#3f6f9c" /> },
  star: { shape: "m20 5 4.4 9.4 10.3 1.3-7.6 7 2 10.2L20 27.8l-9.1 5.1 2-10.2-7.6-7 10.3-1.3Z", fill: GOLD, more: <path d="m14 18 1.5 2.5" stroke={CREAM} /> },
  house: { shape: "M5 20 20 7l15 13h-4v14H9V20Z", fill: "#e98b7b", more: <><path d="M17 34v-8h6v8Z" fill={CREAM} stroke={DEEP} /><path d="M13 20.5h3M24 20.5h3" stroke={CREAM} /></> },
  shell: { shape: "M20 34c-9-3-14-10-14-17 4-7 9-10 14-10s10 3 14 10c0 7-5 14-14 17Z", fill: "#f7c4a5", more: <path d="M20 33V9M20 33 11 12M20 33l9-21M20 33 6.5 19M20 33l13.5-14" stroke="#c9826a" /> },
  lantern: { shape: "M14 9h12l3 5v14l-3 4H14l-3-4V14Z", fill: "#e59c1f", more: <><path d="M20 26c-3 0-4-2-4-4s3-4 4-7c1 3 4 5 4 7s-1 4-4 4Z" fill="#fff0b8" stroke="none" /><path d="M12 14h16M12 28h16" stroke="#9c5f12" /></> },
  cake: { shape: "M7 21a4 4 0 0 1 4-4h18a4 4 0 0 1 4 4v12H7Z", fill: "#f7b7bf", more: <><path d="M7 23c3 3 5 3 6.5 0 2 3 4.5 3 6.5 0 2 3 4.5 3 6.5 0 1.5 3 3.5 3 6.5 0" stroke="#fff8f3" strokeWidth="2.4" /><path d="M20 17v-5" stroke={DEEP} /><path d="M20 11c-2-1.5-1.5-3.5 0-5 1.5 1.5 2 3.5 0 5Z" fill={GOLD} stroke={GOLDEN} /></> },
  ring: { shape: "M20 14a10.500 10.5 0 1 1 0 21 10.5 10.5 0 0 1 0-21Zm0 4a6.500 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z", fill: GOLD, more: <path d="m20 14-5-5 2-3.5h6L25 9Z" fill="#bfe3f2" stroke="#5d9ab5" /> },
  tree: { shape: "M18 35v-7C10 29 6 25 7 20c-3-6 2-10 6-10 2-6 12-6 14 0 5 0 9 5 6 10 1 5-3 9-11 8v7Z", fill: "#7fb37a", more: <><path d="M20 34V21M20 26l5-4" stroke="#6e4b2f" /><circle cx="14" cy="17" r="1.6" fill={RED} stroke="none" /><circle cx="26" cy="15" r="1.6" fill={RED} stroke="none" /></> },
  crown: { shape: "M7 31 5 13l8 7 7-11 7 11 8-7-2 18Z", fill: GOLD, more: <><path d="M8 27h24" stroke={GOLDEN} /><circle cx="20" cy="21.5" r="2" fill={RED} stroke="none" /></> },
  swans: { shape: "M4 29c1 4 6 5 10 5s6-2 6-6c0 4 2 6 6 6s9-1 10-5c-3 0-5-1-7-3-2-3 0-6 0-10 0-5-7-7-9-2-2-5-9-3-9 2 0 4 2 7 0 10-2 2-4 3-7 3Z", fill: "#fffdf9", more: <><path d="M14 14.5h.01M26 14.5h.01" stroke={DEEP} strokeWidth="2.4" /><path d="M20 20v8" stroke="#dcc9c0" /></> },
  umbrella: { shape: "M20 7c9 0 15 6 15.5 14-3-2.500-6-2.500-8 0-2-2-4.500-2.200-6 0v9c0 6-8 6-8 .5h3c0 2.4 2 2.3 2 0V21c-1.600-2.200-4-2-6 0-2-2.500-5-2.500-8 0C5 13 11 7 20 7Z", fill: "#e9c46a", more: <path d="M20 7V4.5M20 8c-4 3-6 7-6.5 13M20 8c4 3 6 7 6.5 13" stroke="#b9802a" /> },
  record: { shape: "M20 5.500a14.500 14.5 0 1 1 0 29 14.5 14.5 0 0 1 0-29Z", fill: "#3a2d3a", more: <><circle cx="20" cy="20" r="5" fill={RED} stroke="none" /><circle cx="20" cy="20" r="1.3" fill={CREAM} stroke="none" /><path d="M11 20a9 9 0 0 1 5-8M29 20a9 9 0 0 1-5 8" stroke="#8a7a8c" /></> },
  camera: { shape: "M6 13h7l2.500-4h9l2.500 4h7a1.500 1.5 0 0 1 1.5 1.500v15A1.500 1.5 0 0 1 34 31H6a1.500 1.5 0 0 1-1.500-1.500v-15A1.500 1.5 0 0 1 6 13Z", fill: "#7aa7d9", more: <><circle cx="20" cy="21.5" r="6" fill="#fff8f3" stroke="#2f5b86" /><circle cx="20" cy="21.5" r="2.8" fill="#2f5b86" stroke="none" /><path d="M30.5 17h.01" stroke={CREAM} strokeWidth="2.8" /></> },
  rocket: { shape: "M20 4c6 4 8 10 7.5 17l4 5v5l-6-2.500h-11L8.500 31v-5l4-5C12 14 14 8 20 4Z", fill: "#fffdf9", more: <><path d="M20 4c3 2 5 4.5 6.2 7.5H13.8C15 8.5 17 6 20 4Z" fill={RED} stroke="none" /><circle cx="20" cy="18" r="3" fill="#bfe3f2" stroke="#5d9ab5" /><path d="M17 31.5c0 3 2 3.5 3 5.5 1-2 3-2.5 3-5.5" fill={GOLD} stroke={GOLDEN} /></> },
  guitar: { shape: "M29 4l6 6-3 1.500-7.5 7.500c3 3 1 6-1.5 7.500-1 6-7 10.500-13 7S3.500 24 10 20.500c1.500-3.5 5-5 8-2.500L25.500 9.5 27 6.500Z", fill: "#d98a4e", more: <><circle cx="16" cy="24" r="3" fill="#6b3f26" stroke="none" /><path d="m16 24 14-14M10.5 27.5l3 3" stroke="#6b3f26" /></> },
  book: { shape: "M6 9c5-1.5 10-1 14 1.500C24 8 29 7.5 34 9v21c-5-1.500-10-1-14 1.500C16 29 11 28.5 6 30Z", fill: "#fff3dc", more: <><path d="M20 10.5v21M10 14c2.5-.5 4.5-.3 6.5.5M10 19c2.5-.5 4.5-.3 6.5.5M30 14c-2.5-.5-4.5-.3-6.5.5" stroke="#b98a72" /><path d="M29 8v11l-2.5-2-2.5 2V9" fill={RED} stroke="none" /></> },
  mountain: { shape: "M3 33 16 9l6 10 4-6 11 20Z", fill: "#8d9cc4", more: <path d="M16 9l5 8.5-3 2-2.5-2-3 2.5-1.5-2Z" fill="#fffdf9" stroke="none" /> },
  comet: { shape: "M25 12l2.600 5 5.600.6-4 4 1.2 5.600-5.400-2.600-5 2.800.9-5.700-4.200-3.9 5.700-.9Z", fill: GOLD, more: <path d="M4 8c5 1 9 3 12 6M5 17c3 .5 5.5 1.5 8 3.5M10 27c2-.5 3.5-.5 5.5 0" stroke="#e58a97" strokeWidth="2.2" /> },
  teapot: { shape: "M12 15c2-2 14-2 16 0 4 3 5 13 0 18H12c-3-3-4-7-3.500-10L3.500 18l2.500-1.500L10 18Zm17 3c5-1 7 1.5 6.5 5s-3.5 5-6.5 5v-3c2 0 3-1 3.200-2.500S31 20.5 29.5 21Z", fill: "#9fcbb8", more: <><path d="M13 14.5c1-3 13-3 14 0" fill="#7fb09b" stroke="#4d7d6c" /><path d="M20 10V7.5" stroke="#4d7d6c" strokeWidth="3" /><path d="M20 28s-4-2.5-4-5a2.2 2.2 0 0 1 4-1 2.2 2.2 0 0 1 4 1c0 2.5-4 5-4 5Z" fill={RED} stroke="none" /></> },
  balloon: { shape: "M20 4c8 0 12 6 12 12 0 7-6 12-9 14v5h-6v-5c-3-2-9-7-9-14C8 10 12 4 20 4Z", fill: "#e98b7b", more: <><path d="M20 4c-4 4-5 18-2 26M20 4c4 4 5 18 2 26" stroke={CREAM} /><path d="M17 31h6v4h-6Z" fill="#b07d4f" stroke="#6e4b2f" /></> },
  paw: { shape: "M20 19C26 19 32 25 31 30 30 35 24 33 20 33S10 35 9 30C8 25 14 19 20 19ZM9 13C12 12 14 16 13 19S8 22 6 19 6 14 9 13ZM31 13C34 14 36 16 34 19S28 22 27 19 28 12 31 13ZM16 5C19 6 19 11 18 14S13 15 12 12 13 4 16 5ZM24 5C27 4 29 9 28 12S23 17 22 14 21 6 24 5Z", fill: "#e9a76f", more: <path d="M14 27c1.500-2.500 3.500-4 5.500-4.200" stroke="#ffe0bf" /> },
  plane: { shape: "M4 20 36 5 28 34 19 26 14 33 13 23Z", fill: "#fffdf9", more: <><path d="M13 23 36 5 19 26 14 33Z" fill="#bfd3ea" stroke="none" /><path d="M13 23 36 5 19 26" stroke="#5f7ea6" /></> },
  diamond: { shape: "M11 7h18l7 9-16 19L4 16Z", fill: "#bfe3f2", more: <path d="M4 16h32M11 7l4 9 5 19 5-19 4-9M15 16l5-9 5 9" stroke="#5d9ab5" /> },
};
/** The beads of the small victories, each a little different, in a 18 x 18 box around its middle. */
const BEADS = {
  pearl: ["#fff6ea", <path key="a" d="M6.5 7.5a3 3 0 0 1 2-1.5" stroke="#fff" />],
  stripe: [RED, <path key="a" d="M4 7.5c3-1.5 7-1.5 10 0M4 11c3 1.5 7 1.5 10 0" stroke="#ffd9dd" />],
  dot: [GOLD, <path key="a" d="M7 7.5h.01M11 8h.01M8.8 11.3h.01" stroke="#fff8f3" strokeWidth="2.2" />],
  heart: ["#fff6ea", <path key="a" d="M9 13S5 10.7 5 8.1A2.1 2.1 0 0 1 9 7.2a2.1 2.1 0 0 1 4 .9C13 10.7 9 13 9 13Z" fill={RED} stroke="none" />],
  star: ["#8f78c9", <path key="a" d="m9 5.2 1.2 2.5 2.7.3-2 1.9.6 2.7L9 11.3l-2.5 1.3.6-2.7-2-1.9 2.7-.3Z" fill="#ffe08a" stroke="none" />],
  clover: ["#7fb37a", <path key="a" d="M9 9.2c-3-3-4.5.8-2 1.3M9 9.2c3-3 4.5.8 2 1.3M9 9.2c-2.6-3.6 2.6-3.6 0 0V13" stroke="#eaf6df" strokeWidth="1.6" />],
  pair: [RED, <g key="a" stroke="none"><path d="M9 2a7 7 0 0 1 0 14Z" fill="#b9a2ec" /></g>],
  flame: ["#ff9a2e", <path key="a" d="M9 5c.5 2 2.6 2.7 2.6 5a2.6 2.6 0 0 1-5.2 0C6.4 8.3 8.5 7.3 9 5Z" fill="#fff0b3" stroke="none" />],
};
export function Bead({ name, size = 18, ghost = false }) {
  const [fill, more] = BEADS[name] ?? BEADS.stripe;
  return (
    <svg className="bead" data-ghost={ghost || undefined} width={size} height={size} viewBox="0 0 18 18" fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ghost ? (
        <circle cx="9" cy="9" r="6.5" fill="currentColor" fillOpacity=".1" stroke="currentColor" strokeWidth="1.6" strokeDasharray=".1 3.300" />
      ) : (
        <>
          <circle cx="9" cy="9" r="7" fill={fill} />
          {more}
          <circle cx="9" cy="9" r="7" stroke={INK} strokeOpacity=".72" strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
}
export const CHARM_KEYS = Object.freeze(Object.keys(ART));

export function Charm({ name, size = 40, ghost = false, className = "" }) {
  const art = ART[name] ?? ART.star;
  return (
    <svg className={`charm ${className}`} data-ghost={ghost || undefined} width={size} height={size} viewBox="0 0 40 40" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ghost ? (
        <path d={art.shape} fill="currentColor" fillOpacity=".1" stroke="currentColor" strokeWidth="1.8" strokeDasharray=".1 4" fillRule="evenodd" />
      ) : (
        <>
          <path d={art.shape} fill="#fffdf9" stroke="#fffdf9" strokeWidth="6" />
          <path d={art.shape} fill={art.fill} stroke="#46152a" strokeOpacity=".72" strokeWidth="1.5" fillRule="evenodd" />
          {art.more}
        </>
      )}
    </svg>
  );
}

/** The small marks of the little victories, in one line weight. */
export const VICTORY = {
  talk: <path d="M5 6h14v9.5h-8L7 19v-3.5H5Z" />,
  letter: <path d="M4 6.5h16v11H4zM4.5 7l7.5 6 7.5-6" />,
  note: <path d="M6 4.5h12v11L14 19.5H6ZM14 19.5v-4h4M9 9h6M9 12.5h4" />,
  hug: <path d="M12 19S4.5 14.5 4.5 9.2A4 4 0 0 1 12 7a4 4 0 0 1 7.5 2.2C19.5 14.5 12 19 12 19Z" />,
  play: <path d="M7.5 8h9c3 0 4 3 4 6.5 0 3-2.6 3.8-4.2 1.5L15 14.5H9L7.7 16C6 18.3 3.5 17.5 3.5 14.5 3.5 11 4.5 8 7.5 8ZM8 10v3M6.5 11.5h3M15.5 11.5h.01" />,
  flame: <path d="M12 3.5c.5 3 5.5 5 5.5 10a5.5 5.5 0 0 1-11 0c0-2 1-3.5 2-4.5.3 1.3 1 2 1.8 2.4C10 8.5 10.5 5.5 12 3.5Z" />,
};
