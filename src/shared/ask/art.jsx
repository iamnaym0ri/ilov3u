// The things the iPhone looks after, drawn asleep while they're off and awake once they're on (AskSheet.jsx). 96 x 96,
// flat tones with one light from the upper left; their colours are their own in both schemes.

/** A sleepy face, and the one it wakes up with. `x`, `y`: its middle; `far`: from the middle to an eye. */
const Face = ({ x = 48, y = 40, far = 8, ink = "#46152a", cheek = "#f7a3a8" }) => (
  <g className="ask-art__face" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round">
    <g className="ask-art__asleep">
      <path d={`M${x - far - 4} ${y}q4 4.200 8 0M${x + far - 4} ${y}q4 4.200 8 0`} />
      <path d={`M${x - 2.4} ${y + 9}q2.400 2 4.800 0`} />
    </g>
    <g className="ask-art__awake">
      <path d={`M${x - far} ${y - 0.6}v2.400M${x + far} ${y - 0.6}v2.400`} strokeWidth="5" />
      <path d={`M${x - 5} ${y + 7}q5 6 10 0`} />
    </g>
    <path d={`M${x - far - 7} ${y + 7}h2.400M${x + far + 4.600} ${y + 7}h2.400`} stroke={cheek} strokeWidth="4.400" />
  </g>
);
const Snore = ({ x = 74, y = 20 }) => (
  <g className="ask-art__snore" fill="none" stroke="#b08ade" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={`M${x} ${y}h6l-6 7h6`} />
    <path d={`M${x + 9} ${y - 11}h7.500l-7.500 8.500h7.500`} />
  </g>
);

const THING = {
  microphone: (
    <>
      <path d="M17 42c0 18 13 30 31 30s31-12 31-30" fill="none" stroke="#8d5168" strokeWidth="5" strokeLinecap="round" />
      <path d="M45.500 70h5v13h-5z" fill="#8d5168" /><path d="M31 83h34a5 5 0 0 1 5 5v2H26v-2a5 5 0 0 1 5-5Z" fill="#6b3048" />
      <path d="M48 6c13 0 22 9.400 22 22v15c0 12.600-9 22-22 22s-22-9.400-22-22V28C26 15.400 35 6 48 6Z" fill="#d9536a" />
      <path d="M48 6c13 0 22 9.400 22 22H26C26 15.400 35 6 48 6Z" fill="#b22a48" />
      <path d="M30.500 18.500h35M27 25h42M42 8v19M54 8v19" stroke="#8f1c36" strokeWidth="1.800" />
      <path d="M26 27.500h44v4H26z" fill="#efb95f" /><path d="M26 27.500h16v4H26z" fill="#fbdc9c" />
      <path d="M33 14c2.400-2.800 5-4.200 8-4.800" fill="none" stroke="#f4a5b4" strokeWidth="3" strokeLinecap="round" />
      <Face y={44} cheek="#f4a5b4" />
    </>
  ),
  camera: (
    <>
      <path d="M31 22l4-8h20l4 8Z" fill="#8a72b8" /><path d="M70 17h9v6h-9z" fill="#c32344" />
      <path d="M15 22h66a7 7 0 0 1 7 7v44a7 7 0 0 1-7 7H15a7 7 0 0 1-7-7V29a7 7 0 0 1 7-7Z" fill="#b9a2dc" />
      <path d="M15 22h66a7 7 0 0 1 7 7v7H8v-7a7 7 0 0 1 7-7Z" fill="#d6c6ee" />
      <path d="M8 64h80v9a7 7 0 0 1-7 7H15a7 7 0 0 1-7-7Z" fill="#8a72b8" />
      <circle cx="45" cy="52" r="21.500" fill="#fff6e6" /><circle cx="45" cy="52" r="16" fill="#46152a" />
      <path d="M36 45c2-3 4.500-4.400 7.500-4.700" fill="none" stroke="#c7d9ee" strokeWidth="3.200" strokeLinecap="round" />
      {/* the lens is its eye, and the lid is down */}
      <g className="ask-art__asleep"><path d="M29 52a16 16 0 0 1 32 0c0 8.800-7.200 16-16 16s-16-7.200-16-16Z" fill="#cdb9e8" /><path d="M31 54q14 11 28 0" fill="none" stroke="#46152a" strokeWidth="2.800" strokeLinecap="round" /><path d="M35.500 58.500l-2 3.500M45 60.500v4M54.500 58.500l2 3.500" stroke="#46152a" strokeWidth="2.400" strokeLinecap="round" /></g>
      <path d="M74 29.500h7" stroke="#f7d78f" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  photos: (
    <>
      <path d="M35.500 11.500 85 20.300a3 3 0 0 1 2.400 3.500l-8 45a3 3 0 0 1-3.500 2.400L26.500 62.500Z" fill="#e9d6bc" />
      <path d="M12 21h54a3 3 0 0 1 3 3v58a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V24a3 3 0 0 1 3-3Z" fill="#fffaf0" />
      <path d="M69 26v56a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3v-2h54a3 3 0 0 0 3-3V22.500c1.800.400 3 1.700 3 3.500Z" fill="#ecdcc4" />
      <path d="M14.500 26.500h47v41h-47z" fill="#9fd0ee" />
      <path d="M14.500 67.500V58C22 50 30 50 38 57c8-7 16-8 23.500-3v13.500Z" fill="#7fb58c" /><path d="M14.500 67.500V63c9-4 20-3 26 4.500Z" fill="#5d9c78" />
      <path d="M38 30.500c8 0 14 5.600 14 13s-6 11-14 11-14-3.600-14-11 6-13 14-13Z" fill="#fbdc9c" />
      <Face x={38} y={41} far={6} cheek="#f0a878" />
    </>
  ),
  location: (
    <>
      <path d="m7 66 26-9 30 9 26-9v23l-26 9-30-9-26 9Z" fill="#cfe3c4" /><path d="m33 57 30 9v23l-30-9Z" fill="#a9cba0" />
      <path d="M12 77c9-6 14 2 21-2s12-9 20-4 12 6 32-2" fill="none" stroke="#fffaf0" strokeWidth="3.400" strokeDasharray="1 7" strokeLinecap="round" />
      <path d="M40 74c0-1.700 3.600-3 8-3s8 1.300 8 3-3.600 3-8 3-8-1.300-8-3Z" fill="#46152a" opacity=".25" />
      <path d="M48 73C36 58 25 47 25 32 25 18.500 35 9 48 9s23 9.500 23 23c0 15-11 26-23 41Z" fill="#c32344" />
      <path d="M48 73c-3-3.800-6-7.400-8.800-10.800C52 50 60 40 61 13.500 67.200 17.700 71 24.400 71 32c0 15-11 26-23 41Z" fill="#a81b39" />
      <path d="M32 24c1.600-4.400 4.800-7.200 9-8.200" fill="none" stroke="#f4a5b4" strokeWidth="3.200" strokeLinecap="round" />
      <Face y={32} cheek="#f28b99" ink="#fff6e6" />
    </>
  ),
  music: (
    <>
      <path d="M13 20h70a6 6 0 0 1 6 6v44a6 6 0 0 1-6 6H13a6 6 0 0 1-6-6V26a6 6 0 0 1 6-6Z" fill="#4d87bd" />
      <path d="M13 20h70a6 6 0 0 1 6 6v3a6 6 0 0 0-6-6H13a6 6 0 0 0-6 6v-3a6 6 0 0 1 6-6Z" fill="#8fbbe2" />
      <path d="M15 28h66v31H15z" fill="#fff6e6" /><path d="M15 28h66v6H15z" fill="#d9536a" />
      <path d="M26 38h44a8 8 0 0 1 0 17H26a8 8 0 0 1 0-17Z" fill="#46152a" />
      <circle cx="31" cy="46.500" r="6.500" fill="#fff6e6" /><circle cx="65" cy="46.500" r="6.500" fill="#fff6e6" />
      <g className="ask-art__asleep" fill="none" stroke="#46152a" strokeWidth="2.600" strokeLinecap="round"><path d="M27.500 46q3.500 3.400 7 0M61.500 46q3.500 3.400 7 0" /></g>
      <g className="ask-art__awake" fill="none" stroke="#46152a" strokeWidth="5" strokeLinecap="round"><path d="M31 45.600v1.600M65 45.600v1.600" /></g>
      <path d="M43 48q5 4 10 0" fill="none" stroke="#fff6e6" strokeWidth="2.600" strokeLinecap="round" />
      <path d="M27 76l4-11h34l4 11Z" fill="#386a9c" /><path d="M38 71h.1M58 71h.1" stroke="#c9dcef" strokeWidth="4.500" strokeLinecap="round" />
    </>
  ),
  notifications: (
    <>
      <path d="M40 74c0 6 3.400 10 8 10s8-4 8-10Z" fill="#c98a2e" />
      <path d="M48 7c3 0 5 2 5 5v3H43v-3c0-3 2-5 5-5Z" fill="#c98a2e" />
      <path d="M48 12c15 0 24 11 24 26v14c0 6 3 9 8 13 3 2.600 2 7-2 7H18c-4 0-5-4.400-2-7 5-4 8-7 8-13V38c0-15 9-26 24-26Z" fill="#f7ca75" />
      <path d="M16 65h64c3 2.600 2 7-2 7H18c-4 0-5-4.400-2-7Z" fill="#e0a44a" />
      <path d="M61 16c7 4.600 11 12.400 11 22v14c0 6 3 9 8 13h-9c-5-4-7-8-7-15V38c0-9-1-16-3-22Z" fill="#edb85e" />
      <path d="M31 33c.6-6 3.400-10 8-12" fill="none" stroke="#fff0cb" strokeWidth="3.600" strokeLinecap="round" />
      <Face y={42} cheek="#ee9a6a" />
    </>
  ),
  lockscreen: (
    <>
      <path d="M31 6h34a9 9 0 0 1 9 9v66a9 9 0 0 1-9 9H31a9 9 0 0 1-9-9V15a9 9 0 0 1 9-9Z" fill="#35222f" />
      <path d="M32.500 10h31a6.500 6.500 0 0 1 6.500 6.500v63a6.500 6.500 0 0 1-6.500 6.500h-31a6.500 6.500 0 0 1-6.500-6.500v-63a6.500 6.500 0 0 1 6.500-6.500Z" fill="#7a87a9" />
      <path d="M26 66c9-7 17-8 24-3s13 4 20-1v17.500a6.500 6.500 0 0 1-6.500 6.500h-31a6.500 6.500 0 0 1-6.500-6.500Z" fill="#5f6d94" />
      <path d="M42 14.500h12" stroke="#22141d" strokeWidth="4.600" strokeLinecap="round" />
      <path d="M31.500 58h33a4 4 0 0 1 4 4v11a4 4 0 0 1-4 4h-33a4 4 0 0 1-4-4V62a4 4 0 0 1 4-4Z" fill="#fff6e6" />
      <path d="M48 73.500c-4-2.800-6.500-4.800-6.500-7.400 0-3.400 4.500-4.300 6.500-1 2-3.300 6.500-2.400 6.500 1 0 2.600-2.500 4.600-6.500 7.400Z" fill="#c32344" />
      <Face y={34} ink="#fff6e6" cheek="#c9a7b8" />
    </>
  ),
};

export default function AskArt({ what, on = false, size = 92 }) {
  return (
    <svg className="ask-art" data-on={on ? "" : undefined} width={size} height={size} viewBox="0 0 96 96" aria-hidden="true">
      {THING[what] ?? THING.lockscreen}
      <Snore x={what === "photos" ? 70 : 74} y={what === "camera" ? 13 : what === "music" ? 14 : 22} />
    </svg>
  );
}
