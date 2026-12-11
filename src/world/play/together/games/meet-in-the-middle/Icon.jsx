export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M27 18h10M29 33.5h6" stroke="#b79ccd" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="1 4" />
      <rect x="4" y="12" width="22" height="12" rx="6" fill="#ffc9dc" stroke="#ec5f95" strokeWidth="1.8" />
      <rect x="38" y="12" width="22" height="12" rx="6" fill="#d3d5fa" stroke="#6f74d8" strokeWidth="1.8" />
      <rect x="10" y="28" width="18" height="11" rx="5.5" fill="#ffc9dc" stroke="#ec5f95" strokeWidth="1.8" />
      <rect x="36" y="28" width="18" height="11" rx="5.5" fill="#d3d5fa" stroke="#6f74d8" strokeWidth="1.8" />
      <g transform="translate(32 50)">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <ellipse key={i} cx="0" cy="-7" rx="4.6" ry="7" fill={i % 2 ? "#6f74d8" : "#ec5f95"} opacity="0.85" transform={`rotate(${i * 60})`} />
        ))}
        <circle r="4.6" fill="#fff9fd" />
      </g>
    </svg>
  );
}
