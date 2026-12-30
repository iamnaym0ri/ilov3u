// Two plates, and a red thread from the heart on one to the heart on the other.
const HEART = "M0 5C-5 1.7-6.5-.6-6.5-3.2-6.5-5.3-4.9-6.9-3-6.9-1.7-6.9-.6-6.2 0-5.1.6-6.2 1.7-6.9 3-6.900c1.9 0 3.5 1.6 3.5 3.700C6.5-.6 5 1.7 0 5Z";
export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <g stroke="#9a6b2f" strokeWidth="2">
        <circle cx="42" cy="22" r="18" fill="#f6dfae" />
        <circle cx="42" cy="22" r="13.5" fill="#fffdf8" strokeWidth="1.4" />
      </g>
      <circle cx="37" cy="15" r="3.6" fill="#8cc08a" />
      <circle cx="49" cy="17" r="3.4" fill="#f3b84e" />
      <path d="M46 31l4-6 3 6.500Z" fill="#7fa3dc" />
      <g stroke="#ab2440" strokeWidth="2">
        <circle cx="22" cy="42" r="18" fill="#ffd3d2" />
        <circle cx="22" cy="42" r="13.5" fill="#fffdf8" strokeWidth="1.4" />
      </g>
      <circle cx="15" cy="37" r="3.4" fill="#8b74d2" />
      <circle cx="16" cy="48" r="3.2" fill="#f0956a" />
      <path d="M26 49l3.5-5.5 3 6Z" fill="#8cc08a" />
      <path d="M25 38C30 37 34 32 39 26" fill="none" stroke="#c8284a" strokeWidth="2.2" strokeLinecap="round" />
      <g fill="#e0475f" stroke="#8e1f38" strokeWidth="1.3" strokeLinejoin="round">
        <path d={HEART} transform="translate(24.5 38.5)" />
        <path d={HEART} transform="translate(39.5 25.5) scale(.9)" />
      </g>
    </svg>
  );
}
