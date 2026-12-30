// Two numbers laid down in order by candlelight, nobody says a word: partner A's (a heart) and partner B's (a star).
export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="2" y="3" width="60" height="58" rx="15" fill="#37304f" stroke="#1f1a33" strokeWidth="2" />
      <ellipse cx="32" cy="37" rx="28" ry="22" fill="#574259" />
      <ellipse cx="32" cy="39" rx="20" ry="16" fill="#8c6257" />
      <path d="M15 8a7 7 0 1 0 6 9 5 5 0 0 1-6-9z" fill="#ffe9bd" />
      <circle cx="51" cy="12" r="1.4" fill="#fff6dd" />
      <circle cx="44" cy="19" r="1" fill="#fff6dd" />
      <path d="M29 19h6v9h-6Z" fill="#fff1d8" stroke="#7d4f3c" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M32 18c-3-2-5-4-5-6 0-1 1-3 3-3 1 0 2 1 2 1s1-1 2-1c2 0 3 2 3 3 0 2-2 4-5 6Z" fill="#ff8d7c" stroke="#b5403f" strokeWidth="1.2" strokeLinejoin="round" />
      <g transform="rotate(-9 21 43)">
        <rect x="10" y="28" width="22" height="29" rx="4" fill="#fffaf0" stroke="#a3324a" strokeWidth="1.8" />
        <text x="21" y="48" textAnchor="middle" fontFamily="Gaegu, cursive" fontWeight="700" fontSize="17" fill="#b81f40">12</text>
      </g>
      <g transform="rotate(7 43 43)">
        <rect x="33" y="28" width="22" height="29" rx="4" fill="#fffaf0" stroke="#5f48a6" strokeWidth="1.8" />
        <text x="44" y="48" textAnchor="middle" fontFamily="Gaegu, cursive" fontWeight="700" fontSize="17" fill="#5b3fa0">27</text>
      </g>
    </svg>
  );
}
