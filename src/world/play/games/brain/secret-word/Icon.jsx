// Shelf icon (phase 7b): a little pot with a sprout in flower, and the bee.
export default function SecretWordIcon({ size = 48 }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <path d="M24 33V15" stroke="#6fae7a" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M24 28c-5 0-8-3-9-6 4 0 8 2 9 6zM24 24c5 0 8-3 9-6-4 0-8 2-9 6z" fill="#8cc596" />
      <g transform="translate(24 12)">
        {[0, 72, 144, 216, 288].map((turn) => (
          <ellipse key={turn} cx="0" cy="-3.6" rx="2.8" ry="3.6" fill="#f28fb8" transform={`rotate(${turn})`} />
        ))}
        <circle r="2.2" fill="#ffd36e" />
      </g>
      <path d="M13 33h22l-2.5 11h-17z" fill="#e7a27f" stroke="#8d5b47" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12 31h24v4H12z" fill="#d98d6b" stroke="#8d5b47" strokeWidth="1.5" strokeLinejoin="round" />
      <g transform="translate(34 6)">
        <ellipse cx="3" cy="2" rx="2.6" ry="2" fill="#eef4ff" stroke="#6b4a78" strokeWidth="0.9" />
        <ellipse cx="6.5" cy="1.8" rx="2.3" ry="1.8" fill="#eef4ff" stroke="#6b4a78" strokeWidth="0.9" />
        <ellipse cx="5" cy="6" rx="4.4" ry="3.3" fill="#ffd36e" stroke="#6b4a78" strokeWidth="1" />
        <path d="M3.8 3.2v5.6M6.2 3.2v5.6" stroke="#6b4a78" strokeWidth="1.2" />
      </g>
    </svg>
  );
}
