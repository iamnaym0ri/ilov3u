// Three teacups, a charm peeking out from the middle one.
export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="45" r="4" fill="#ffdc7d" stroke="#4a2f57" strokeWidth="1.6" />
      {[8, 26, 44].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i === 1 ? 22 : 28})`}>
          <path d="M1 18 4 4h8l3 14z" fill={["#ffb8d5", "#c9a8f5", "#97dcc8"][i]} stroke="#4a2f57" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M3 4h10" stroke="#4a2f57" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}
