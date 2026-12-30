// The lilac cards: one that is turned up, and the back of the next.
export default function Icon({ size = 48 }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <g transform="rotate(9 42 32)">
        <rect x="28" y="10" width="28" height="42" rx="5" fill="#a992e0" stroke="#5f48a6" strokeWidth="2" />
        <ellipse cx="42" cy="31" rx="8" ry="10" fill="#fffaf2" stroke="#5f48a6" strokeWidth="1.5" />
        <path d="M0 9.5C-9 3.3-12-2.2-10.2-6.6-8.3-11-2.3-11.2 0-6.7 2.3-11.2 8.3-11 10.2-6.6 12-2.2 9 3.3 0 9.5z" transform="translate(42 31.5) scale(.5)" fill="#dc3d5a" />
      </g>
      <g transform="rotate(-7 21 34)">
        <rect x="7" y="13" width="28" height="42" rx="5" fill="#fffaf2" stroke="#6d4a44" strokeWidth="2" />
        <text x="21" y="33" textAnchor="middle" fontFamily="Gaegu, cursive" fontWeight="700" fontSize="20" fill="#a3324a">8</text>
        <path d="M0 9.5C-9 3.3-12-2.2-10.2-6.6-8.3-11-2.3-11.2 0-6.7 2.3-11.2 8.3-11 10.2-6.6 12-2.2 9 3.3 0 9.5z" transform="translate(21 43) scale(.62)" fill="#dc3d5a" stroke="#8c1c36" strokeWidth="1.6" />
      </g>
    </svg>
  );
}
