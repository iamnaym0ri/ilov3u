// A little garden bed: four plots spelling "love", a sprout and a flower growing from their corners.
export default function Icon() {
  const plots = [
    [7, 9, "l"],
    [33, 9, "o"],
    [7, 35, "v"],
    [33, 35, "e"],
  ];
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="2" y="3" width="60" height="58" rx="16" fill="#d9efd2" />
      {plots.map(([x, y, letter]) => (
        <g key={letter}>
          <rect x={x} y={y + 2.4} width="24" height="22" rx="7.5" fill="#ecd3bd" />
          <rect x={x} y={y} width="24" height="22" rx="7.5" fill={letter === "o" || letter === "v" ? "#ffdbe8" : "#fff8ef"} />
          <text x={x + 12} y={y + 16.6} textAnchor="middle" fontSize="16" fontWeight="800" fill={letter === "o" || letter === "v" ? "#a3305f" : "#5b3f55"} fontFamily="'M PLUS Rounded 1c', 'Arial Rounded MT Bold', sans-serif">
            {letter}
          </text>
        </g>
      ))}
      <path d="M27 8.5V4" stroke="#7cbf7a" strokeWidth="2" strokeLinecap="round" />
      <path d="M27 6.5c-3.4 0-5.2-2-5.2-4.6 2.9 0 5.2 1.7 5.2 4.6z" fill="#9fd79a" />
      <path d="M27 5.6c3 0 4.7-1.8 4.7-4.2-2.6 0-4.7 1.5-4.7 4.2z" fill="#b6e3a8" />
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cx="55" cy="33.2" rx="3.4" ry="4.4" fill="#f7a8c4" transform={`rotate(${angle} 55 37.5)`} />
      ))}
      <circle cx="55" cy="37.5" r="3" fill="#ffd36e" />
    </svg>
  );
}
