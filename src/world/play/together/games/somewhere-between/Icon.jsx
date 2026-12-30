// One arc of light from one colour to another, the spot in it, the ring with its heart, and a small heart under it.
export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" strokeLinecap="round">
      <defs>
        <linearGradient id="sb-i-light" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="54" y2="0">
          <stop offset="0" stopColor="#6fb4f5" />
          <stop offset=".5" stopColor="#b78df0" />
          <stop offset="1" stopColor="#ff7fa6" />
        </linearGradient>
      </defs>
      <path d="M9 48V41a23 23 0 0 1 46 0v7" stroke="#8a68b8" strokeWidth="11.200" />
      <path d="M9 48V41a23 23 0 0 1 46 0v7" stroke="url(#sb-i-light)" strokeWidth="9" />
      <path d="M41 19.850A23 23 0 0 1 53.700 33.300" stroke="#ffcf62" strokeWidth="9" strokeLinecap="butt" />
      <path d="M45.900 22.700A23 23 0 0 1 50.500 27.400" stroke="#fff0b0" strokeWidth="9" strokeLinecap="butt" />
      <path d="M7.600 38.500A24.600 24.600 0 0 1 19 20.200" stroke="#fff" strokeOpacity=".8" strokeWidth="1.800" />
      <g transform="rotate(-20 32 41)">
        <rect x="28" y="11.600" width="8" height="13" rx="2.600" stroke="#b98aa6" strokeWidth="4" />
        <rect x="28" y="11.600" width="8" height="13" rx="2.600" stroke="#fffdfd" strokeWidth="2.600" />
        <path d="M32 11.400C27.600 8.300 25.400 5.800 25.400 3.200 25.400 1.200 26.900-.200 28.700-.200 30.100-.200 31.300.600 32 1.800 32.700.600 33.900-.200 35.300-.200 37.100-.200 38.600 1.200 38.600 3.200 38.600 5.800 36.400 8.300 32 11.400Z" fill="#dc2f51" stroke="#fffdfd" strokeWidth="1.400" strokeLinejoin="round" />
      </g>
      <path d="M32 54C26.600 50.100 23.800 47 23.800 43.700 23.800 41.200 25.700 39.500 27.900 39.500 29.700 39.500 31.200 40.500 32 42 32.800 40.500 34.300 39.500 36.100 39.500 38.300 39.500 40.200 41.200 40.200 43.700 40.200 47 37.400 50.100 32 54Z" fill="#dc2f51" />
    </svg>
  );
}
