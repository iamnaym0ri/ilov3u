// The kinds of pin, small and flat, as they lie on the board: a strip of paper on tape, a butter note, a badge,
// something said, a list to tick, a wish, a ticket, a polaroid. Drawn here, two to four tones each.
const [PAPER, LINE, TAPE, BUTTER, GOLD, RED, KRAFT, LEAF, SKY, INK] = ["--mat-paper", "--mat-paper-edge", "--mat-satin", "--mat-butter", "--mat-gold", "--mat-ruby", "--mat-kraft", "--pin-leaf", "--pin-sky", "--mat-paper-line"].map((name) => `var(${name})`);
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
};
export const PinArt = ({ kind }) => (
  <svg className="pin-art" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    {ART[kind]}
  </svg>
);
