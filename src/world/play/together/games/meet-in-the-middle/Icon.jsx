// Two words on their threads, both running into the one pot, and the flower that grows there.
const PETAL = "M32 26C25.5 20.5 24.5 11 32 5 39.5 11 38.5 20.5 32 26Z";
export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M11 2v14c0 14 12 14 16 28M53 2v14c0 14-12 14-16 28" fill="none" stroke="#c8284a" strokeWidth="2" strokeLinecap="round" />
      <path d="M32 46V28" fill="none" stroke="#4f8a57" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M32 41c-2-5-6-6-10-5 1 5 5 7 10 5ZM32 38c2-5 6-6 10-5-1 5-5 7-10 5Z" fill="#8cc78d" stroke="#4f8a57" strokeWidth="1.3" strokeLinejoin="round" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={PETAL} transform={`translate(0 -3) rotate(${i * 45} 32 26) translate(6.4 5.2) scale(.8)`} fill={i % 2 ? "#b3a0ea" : "#f0899a"} stroke={i % 2 ? "#5f48a6" : "#a3324a"} strokeWidth="1.3" strokeLinejoin="round" />
      ))}
      <circle cx="32" cy="23" r="4.5" fill="#fffbf2" stroke="#a08355" strokeWidth="1.4" />
      <rect x="2" y="9" width="18" height="11" rx="2" fill="#fffbf2" stroke="#a08355" strokeWidth="1.6" />
      <rect x="44" y="9" width="18" height="11" rx="2" fill="#fffbf2" stroke="#a08355" strokeWidth="1.6" />
      <path d="M6 14.5h10" stroke="#b81f40" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M48 14.5h10" stroke="#5b3fa0" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M21 48h22l-2.6 12.5H23.6Z" fill="#d98557" stroke="#8a4524" strokeWidth="1.8" strokeLinejoin="round" />
      <rect x="18.5" y="44" width="27" height="6" rx="1.5" fill="#d98557" stroke="#8a4524" strokeWidth="1.8" />
    </svg>
  );
}
