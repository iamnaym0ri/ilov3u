// A little grid of word cards, two in bloom, and a speech bubble with a heart (the whisper).
export default function Icon() {
  const cards = [];
  for (let row = 0; row < 3; row += 1) for (let col = 0; col < 3; col += 1) cards.push([8 + col * 17, 22 + row * 13.5, row * 3 + col]);
  const bloom = new Set([1, 6]);
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      {cards.map(([x, y, at]) => (
        <g key={at}>
          <rect x={x} y={y + 1.6} width="14.5" height="11" rx="3.4" fill={bloom.has(at) ? "#e9a3c0" : "#dccbe6"} />
          <rect x={x} y={y} width="14.5" height="11" rx="3.4" fill={bloom.has(at) ? "#ffdbe8" : "#fff8fd"} />
          {bloom.has(at) ? (
            <g transform={`translate(${x + 7.25} ${y + 5.5})`}>
              {[0, 72, 144, 216, 288].map((angle) => (
                <ellipse key={angle} cx="0" cy="-2.3" rx="1.6" ry="2.2" fill="#f28ab2" transform={`rotate(${angle})`} />
              ))}
              <circle r="1.4" fill="#ffd36e" />
            </g>
          ) : (
            <rect x={x + 3.2} y={y + 4.6} width="8" height="1.8" rx="0.9" fill="#c9b6d6" />
          )}
        </g>
      ))}
      <path d="M33 3h22a6 6 0 0 1 6 6v5a6 6 0 0 1-6 6H44l-5.5 4.5 1-4.5H33a6 6 0 0 1-6-6V9a6 6 0 0 1 6-6z" fill="#6f74d8" />
      <path d="M44 15.6c-3.2-2.2-5-3.9-5-5.9 0-1.4 1-2.4 2.3-2.4 1.1 0 2 .6 2.7 1.5.7-.9 1.6-1.5 2.7-1.5 1.3 0 2.3 1 2.3 2.4 0 2-1.8 3.7-5 5.9z" fill="#fff" />
    </svg>
  );
}
