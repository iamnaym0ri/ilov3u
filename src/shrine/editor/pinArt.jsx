// The kinds of pin, small and flat, as they lie on the board: a strip of paper on tape, a butter note, a badge,
// something said, a list to tick, a wish, a ticket, a polaroid; an envelope, a calendar, coupons, a map, a scratch
// card, a photo strip, a doodle (round 3). Drawn here, two to four tones each.
const [PAPER, LINE, TAPE, BUTTER, GOLD, RED, KRAFT, LEAF, SKY, INK] = ["--mat-paper", "--mat-paper-edge", "--mat-satin", "--mat-butter", "--mat-gold", "--mat-ruby", "--mat-kraft", "--pin-leaf", "--pin-sky", "--mat-paper-line"].map((name) => `var(${name})`);
const [ROSE, LILAC, NIGHT, SILVER, STEEL, WATER] = ["--mat-satin-line", "--pin-lilac", "--pin-night", "--pin-silver", "--pin-steel", "--pin-water"].map((name) => `var(${name})`);
const words = (d, colour = INK, width = 2) => <path d={d} fill="none" stroke={colour} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
const ART = {
  reasons: (
    <g transform="rotate(-3 24 24)">
      <rect x="4" y="13" width="40" height="24" rx="3" fill={PAPER} stroke={LINE} />
      <rect x="17" y="9" width="14" height="7" rx="1.5" fill={TAPE} />
      <path d="M12.6 28.8c-3-2-4.4-3.5-4.4-5.2a2.3 2.3 0 0 1 4.4-1 2.3 2.3 0 0 1 4.4 1c0 1.7-1.4 3.2-4.4 5.2Z" fill={RED} />
      {words("M22 23h16M22 29h10")}
    </g>
  ),
  favourites: (
    <g transform="rotate(3 24 24)">
      <path d="M8 8h32v25l-7 7H8Z" fill={BUTTER} />
      <path d="M40 33h-7v7Z" fill={GOLD} opacity=".7" />
      {words("M15 17h18M15 23.5h18M15 30h9", "var(--mat-butter-line)")}
    </g>
  ),
  amazing: (
    <g>
      <path d="m17 30-4 12 6-2.5 4 5 3-13zM31 30l4 12-6-2.5-4 5-3-13z" fill={TAPE} />
      <path d="M24 5l4 3.4 5.2-.6 1.7 5 4.6 2.5-1.5 5 1.5 5-4.6 2.5-1.7 5-5.2-.6-4 3.4-4-3.4-5.2.6-1.7-5-4.6-2.5 1.5-5-1.5-5 4.6-2.5 1.7-5 5.2.6Z" fill={GOLD} />
      <circle cx="24" cy="20.3" r="9" fill={PAPER} />
      <path d="m24 14.2 1.9 3.9 4.2.6-3.1 2.9.8 4.2-3.8-2-3.8 2 .8-4.2-3.1-2.9 4.2-.6Z" fill={RED} />
    </g>
  ),
  says: (
    <g>
      <path d="M9 9h30a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H22l-8 7v-7H9a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4Z" fill={SKY} />
      <path d="M14 24.5c0-4.5 2-7 5-8l.9 1.7c-1.5.7-2.3 1.7-2.5 2.9h2.9v5.9H14Zm11.5 0c0-4.5 2-7 5-8l.9 1.7c-1.5.7-2.3 1.7-2.5 2.9h2.9v5.9h-6.3Z" fill={PAPER} />
    </g>
  ),
  cheer: (
    <g transform="rotate(-2 24 24)">
      <rect x="8" y="6" width="32" height="37" rx="3" fill={PAPER} stroke={LINE} />
      {[14, 23.5, 33].map((y, i) => (
        <g key={y}>
          <rect x="13" y={y - 3} width="6.5" height="6.5" rx="1.8" fill={i < 2 ? LEAF : "none"} stroke={i < 2 ? LEAF : INK} strokeWidth="1.4" />
          {i < 2 && words(`m${14.6} ${y + 0.4} 1.4 1.4 2.3-2.7`, PAPER, 1.4)}
          {words(`M24 ${y}h${[11, 8, 10][i]}`)}
        </g>
      ))}
    </g>
  ),
  wishlist: (
    <g>
      <path d="M35.5 6.5 22 25" stroke={GOLD} strokeWidth="5" strokeLinecap="round" opacity=".35" />
      <path d="M41 4 30.5 17" stroke={GOLD} strokeWidth="3" strokeLinecap="round" opacity=".35" />
      <path d="m17.5 17 3.8 7.7 8.5 1.2-6.2 6 1.5 8.5-7.6-4-7.6 4 1.5-8.5-6.2-6 8.5-1.2Z" fill={GOLD} stroke="var(--mat-gold-line)" strokeWidth="1.3" strokeLinejoin="round" />
    </g>
  ),
  firsts: (
    <g transform="rotate(-6 24 24)">
      <path d="M4 14h40v6.5a3.5 3.5 0 0 0 0 7V34H4v-6.5a3.5 3.5 0 0 0 0-7Z" fill={KRAFT} />
      <path d="M31 15.5v17" stroke="var(--mat-kraft-line)" strokeWidth="1.4" strokeDasharray="1.5 2.7" strokeLinecap="round" />
      {words("M11 21h13M11 27h8", "var(--mat-kraft-line)")}
      <path d="M37.7 28.4c-2.2-1.5-3.2-2.6-3.2-3.9a1.7 1.7 0 0 1 3.2-.7 1.7 1.7 0 0 1 3.2.7c0 1.3-1 2.4-3.2 3.9Z" fill={RED} />
    </g>
  ),
  photo: (
    <g transform="rotate(4 24 24)">
      <rect x="8" y="5" width="32" height="38" rx="2.5" fill={PAPER} stroke={LINE} />
      <rect x="11.5" y="8.5" width="25" height="24" rx="1" fill={SKY} />
      <circle cx="30" cy="15.5" r="3.3" fill={GOLD} />
      <path d="M11.5 27c5-6 8.5-5 12.5-1.5s8 3 12.5-.5v7.5h-25Z" fill={LEAF} />
      {words("M18 37.8h12")}
    </g>
  ),
  openwhen: (
    <g transform="rotate(-4 24 24)">
      <rect x="4.5" y="11" width="39" height="27" rx="3" fill={PAPER} stroke={LINE} />
      <path d="M5 13.2Q5.6 11 8 11h32q2.4 0 3 2.2L26 27.5q-2 1.6-4 0Z" fill={TAPE} />
      <circle cx="24" cy="27" r="6" fill={RED} />
      <path d="M24 30.3c-2.2-1.6-3.2-2.7-3.2-4a1.7 1.7 0 0 1 3.2-.7 1.7 1.7 0 0 1 3.2.7c0 1.3-1 2.4-3.2 4Z" fill={PAPER} />
    </g>
  ),
  countdown: (
    <g transform="rotate(2 24 24)">
      <path d="M10 11h30v30q0 2-2 2H12q-2 0-2-2Z" fill={LINE} />
      <path d="M8 9h32v29q0 2.5-2.5 2.5h-27Q8 40.5 8 38Z" fill={PAPER} stroke={LINE} />
      <path d="M8 16.5V10q0-3 3-3h26q3 0 3 3v6.5Z" fill={RED} />
      {words("M15 4.8v5M33 4.8v5", STEEL, 2.6)}
      {words("M16.5 24.5c1.2-2.6 5.5-2.4 5.5.6 0 2.4-2.6 4.3-5.5 7.9h6.2M30.5 22.5l-3.5 7h6M31 26v7.5", RED, 2.4)}
    </g>
  ),
  coupons: (
    <g transform="rotate(-3 24 24)">
      <rect x="5" y="7" width="8" height="34" rx="2.5" fill={LILAC} />
      {[7.5, 19, 30.5].map((y, i) => (
        <g key={y} transform={i === 1 ? "translate(3.5 .5) rotate(4 13 24)" : undefined}>
          <rect x="13.5" y={y} width="29.5" height="10" rx="2" fill={TAPE} opacity={i === 1 ? 0.65 : 1} />
          <path d={`M16 ${y + 2}v6.5`} stroke={ROSE} strokeWidth="1.4" strokeDasharray="1.2 1.8" strokeLinecap="round" />
          {words(`M20.5 ${y + 5}h${[14, 10, 16][i]}`, ROSE, 2)}
        </g>
      ))}
      {words("M9 11v4M9 33v4", PAPER, 2.2)}
    </g>
  ),
  places: (
    <g>
      <path d="M5 11.5 17 7.5l14 4 12-4v29l-12 4-14-4-12 4Z" fill={KRAFT} />
      <path d="M17 7.5l14 4v29l-14-4Z" fill="var(--mat-kraft-line)" opacity=".16" />
      {words("M5 32c8-1 10 4 17 2.5s9-8.5 21-7.5", WATER, 4)}
      <path d="M14 23.5h.01M18.5 25h.01M23 24.5h.01M27 22.5h.01M31 21.5h.01" stroke={RED} strokeWidth="2.3" strokeLinecap="round" />
      <path d="M12 20.5c-2.7-1.9-3.9-3.3-3.9-4.9a2.1 2.1 0 0 1 3.9-.9 2.1 2.1 0 0 1 3.9.9c0 1.6-1.2 3-3.9 4.9Z" fill={RED} />
      <path d="M36 20.5c-2.7-1.9-3.9-3.3-3.9-4.9a2.1 2.1 0 0 1 3.9-.9 2.1 2.1 0 0 1 3.9.9c0 1.6-1.2 3-3.9 4.9Z" fill={RED} />
    </g>
  ),
  scratch: (
    <g transform="rotate(3 24 24)">
      <rect x="7" y="6" width="34" height="36" rx="5" fill={SKY} />
      <path d="M24 37C15.5 31 11.5 26.6 11.5 21.6a6.5 6.5 0 0 1 12.5-2.7 6.5 6.5 0 0 1 12.5 2.7c0 5-4 9.4-12.5 15.4Z" fill={SILVER} />
      <path d="M15.5 22.5q4-2 8.5-.5t9-1l-.5 5q-4 2-8.5.8t-7.5.7Z" fill={PAPER} />
      {words("M18.5 24.6q3-1.3 5.5-.2t5.5-.6", RED, 1.7)}
    </g>
  ),
  strip: (
    <g transform="rotate(5 24 24)">
      <rect x="13.5" y="3" width="21" height="42" rx="2" fill={NIGHT} />
      {[5.5, 17.5, 29.5].map((y, i) => (
        <g key={y}>
          <rect x="16" y={y} width="16" height="10.5" rx="1" fill={[TAPE, SKY, BUTTER][i]} />
          <path d={`M17.5 ${y + 10.5}q3.8-5 7.5 0ZM23 ${y + 10.5}q3.8-5 7.5 0Z`} fill={PAPER} />
          <circle cx={[21.2, 21.6, 21.8][i]} cy={y + 5.2} r="2.5" fill={LILAC} />
          <circle cx={[26.8, 26.5, 26.3][i]} cy={y + 5} r="2.5" fill={RED} />
        </g>
      ))}
    </g>
  ),
  drawing: (
    <g transform="rotate(-3 24 24)">
      <path d="M8 6h32v33.5l-3.2 2-3.2-2-3.2 2-3.2-2-3.2 2-3.2-2-3.2 2-3.2-2-3.2 2-3.2-2Z" fill={PAPER} stroke={LINE} />
      {words("M13.5 31.5q3.5-6 6.5-1.5t5.5 0 3-3.5", LEAF, 2.6)}
      {words("M24.5 14c-2.4-3-6.4 0-3.6 3.2l3.6 3.7 3.5-3.9c2.6-3.2-1.4-6-3.5-3Z", RED, 2.3)}
      <path d="M36.8 42 31.8 32.5l2.9-1.5 5 9.5-.2 3.3Z" fill={GOLD} />
    </g>
  ),
};
export const PinArt = ({ kind }) => (
  <svg className="pin-art" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    {ART[kind]}
  </svg>
);
