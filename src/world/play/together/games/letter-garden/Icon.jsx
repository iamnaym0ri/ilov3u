// Letter garden's tile: the wooden box of earth, four letter tiles, a vine drawn through l-o-v-e, a flower at its end.
const TILES = [
  [9, 9, "l"],
  [33, 9, "o"],
  [9, 33, "v"],
  [33, 33, "e"],
];
export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <rect x="2.500" y="5" width="59" height="56" rx="10" fill="#b9814f" stroke="#7a4a2b" strokeWidth="2.200" />
      <rect x="2.500" y="2.500" width="59" height="55" rx="10" fill="#e0b184" stroke="#7a4a2b" strokeWidth="2.200" />
      <rect x="6.500" y="6.500" width="51" height="47" rx="6.500" fill="#8d6046" stroke="#7a4a2b" strokeWidth="1.800" />
      {TILES.map(([x, y, letter]) => (
        <g key={letter}>
          <rect x={x} y={y - 0.500} width="22" height="20.500" rx="6" fill="#dcc29d" stroke="#5b3725" strokeWidth="1.800" />
          <rect x={x + 0.900} y={y + 0.400} width="20.200" height="16.800" rx="5.200" fill="#fff9ec" />
        </g>
      ))}
      <path d="M20 17.500H44L20 41.500H42" fill="none" stroke="#2f6b41" strokeWidth="6" />
      <path d="M20 17.500H44L20 41.500H42" fill="none" stroke="#7cc478" strokeWidth="3.200" />
      {TILES.map(([x, y, letter]) => (
        <g key={letter}>
          <circle cx={x + 11} cy={y + 8.500} r="7.200" fill="#d8f2cf" stroke="#2f6b41" strokeWidth="1.700" />
          <text x={x + 11} y={y + 12.600} textAnchor="middle" fontSize="12.500" fontWeight="800" fill="#23603a" fontFamily="'M PLUS Rounded 1c', 'Arial Rounded MT Bold', sans-serif">
            {letter}
          </text>
        </g>
      ))}
      <g transform="translate(54.500 31)" stroke="#a63c66" strokeWidth="1.500">
        {[0, 72, 144, 216, 288].map((turn) => (
          <path key={turn} d="M0 0C-3.500-2-4.500-6-2.600-8 -1.400-9.300 1.400-9.300 2.600-8 4.500-6 3.500-2 0 0Z" fill="#f7a8c4" transform={`rotate(${turn})`} />
        ))}
        <circle r="2.900" fill="#ffd35e" stroke="#9a6a1c" />
      </g>
    </svg>
  );
}
