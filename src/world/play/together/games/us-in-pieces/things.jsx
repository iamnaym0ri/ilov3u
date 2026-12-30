// What lies on the kitchen table: all of it drawn from above, the light from above left.

/** The cloth, through the whole screen: a quiet check with a stitched line. */
export const Cloth = () => (
  <svg className="uip-cloth" aria-hidden="true">
    <defs>
      <pattern id="uip-check" width="72" height="72" patternUnits="userSpaceOnUse">
        <path className="uip-cloth__band" d="M0 0h36v72H0z" />
        <path className="uip-cloth__band" d="M0 0h72v36H0z" />
        <path className="uip-cloth__thread" d="M42 0v72M66 0v72M0 42h72M0 66h72" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#uip-check)" />
  </svg>
);

/** The scissors, half under the print. `snip` counts: each time it grows they close twice. */
export const Scissors = ({ snip }) => (
  <svg className="uip-scissors" key={snip} data-snip={snip || undefined} viewBox="0 0 132 80" aria-hidden="true">
    <path className="uip-shade" d="M64 47 120 38 122 47 66 54ZM8 24c10-12 30-12 34 2l22 18-4 8-24-12c-14 8-34 2-28-16Zm0 40c10 12 30 12 34-2l22-14-4-6-24 8c-14-8-34-4-28 14Z" transform="translate(4 7)" />
    <g className="uip-scissors__one">
      <path className="uip-steel" d="M58 36 118 27c6 0 7 5 1 7L62 47Z" />
      <path className="uip-steel uip-steel--lit" d="M66 38.500 115 30" />
      <path className="uip-red" fillRule="evenodd" d="M68 45 44 60c-2 13-16 18-28 14C5 70 3 57 12 50c8-7 20-6 26 1l22-16ZM16 56c-6 4-4 10 3 11 8 2 16-1 17-6 0-7-13-10-20-5Z" />
    </g>
    <g className="uip-scissors__two">
      <path className="uip-steel" d="M58 44 118 53c6 0 7-5 1-7L62 33Z" />
      <path className="uip-red" fillRule="evenodd" d="M68 35 44 20C42 7 28 2 16 6 5 10 3 23 12 30c8 7 20 6 26-1l22 16ZM16 24c-6-4-4-10 3-11 8-2 16 1 17 6 0 7-13 10-20 5Z" />
    </g>
    <circle className="uip-pin" cx="63" cy="40" r="3.600" />
  </svg>
);

/** The box's lid, put down in the corner; the little print lies on it. */
export const Lid = ({ at }) => (
  <svg ref={at} className="uip-lid" viewBox="0 0 200 200" aria-hidden="true">
    <rect className="uip-lid__side" x="8" y="14" width="184" height="184" rx="20" />
    <rect className="uip-lid__top" x="8" y="6" width="184" height="184" rx="20" />
    <rect className="uip-lid__edge" x="18" y="16" width="164" height="164" rx="12" />
    <g transform="translate(-10 -60) scale(0.648)">
      <path className="uip-lid__heart" d="M196 350C146 316 126 290 126 262C126 240 142 226 161 226C176 226 189 234 196 248C203 234 216 226 231 226C250 226 266 240 266 262C266 290 246 316 196 350Z" />
      <path className="uip-lid__heart uip-lid__heart--a" d="M196 248C203 234 216 226 231 226C250 226 266 240 266 262C266 270 264 278 260 286H240C246 274 236 264 226 266C214 266 210 276 216 286H196Z" />
      <path className="uip-lid__heart uip-lid__heart--b" d="M196 350C168 331 149 314 138 298L133 286H152C147 298 156 308 166 306C178 306 182 296 176 286H196Z" />
    </g>
  </svg>
);

/** Somebody's tea, at the table's edge. */
export const Cup = () => (
  <svg className="uip-cup" viewBox="0 0 120 120" aria-hidden="true">
    <circle className="uip-shade" cx="65" cy="69" r="50" />
    <circle className="uip-china" cx="60" cy="60" r="50" />
    <circle className="uip-china uip-china--in" cx="60" cy="60" r="38" />
    <path className="uip-china" d="M31 78 16 90c-6 5 1 13 7 8l15-13Z" />
    <circle className="uip-china" cx="60" cy="58" r="30" />
    <circle className="uip-tea" cx="60" cy="58" r="24" />
    <path className="uip-tea uip-tea--lit" d="M43 52c3-7 9-11 16-12" />
    <path className="uip-tea__leaf" d="M66 72c-8-5-11-8-11-12 0-6 8-7 11-1 3-6 11-5 11 1 0 4-3 7-11 12Z" />
  </svg>
);

/** What's asked for: a photo of the two of them. */
export const PhotoDrawing = () => (
  <svg viewBox="0 0 120 100" aria-hidden="true">
    <path className="uip-ask__back" d="M22 14 98 6c5 0 8 3 8 7l5 60c0 5-3 8-7 8l-76 6c-5 0-8-2-8-7L14 23c0-5 3-8 8-9Z" />
    <rect className="uip-ask__card" x="8" y="14" width="104" height="80" rx="7" />
    <rect x="16" y="22" width="88" height="58" rx="3" fill="#cfe2ea" />
    <circle cx="87" cy="36" r="7" fill="#f6cf74" />
    <path d="M16 66c14-12 26-12 40-3s30 7 48-5v19a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3Z" fill="#a9c79c" />
    <path d="M52 68C40 60 34 54 34 46c0-6 4-10 9-10 4 0 7 2 9 6 2-4 5-6 9-6 5 0 9 4 9 10 0 8-6 14-18 22Z" fill="#e65069" stroke="#8d1f3a" strokeWidth="2.200" strokeLinejoin="round" />
  </svg>
);
