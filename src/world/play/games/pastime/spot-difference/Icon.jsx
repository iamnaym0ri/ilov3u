// The shelf card's picture for "look twice": two little prints of the same window, by day and by night, and the glass over the heart.
const Print = ({ night }) => (
  <>
    <path d="M-13-15.500H13V15.500H-13Z" fill="#fffaf0" stroke="#7a4a4a" strokeWidth="1.300" />
    <path d="M-10-12.500H10V8H-10Z" fill={night ? "#353a78" : "#a9d8f6"} />
    <path d="M-10 2.500C-5-1-1 1 3 2.500S8 2.500 10 1V8H-10Z" fill={night ? "#28285c" : "#7bbd76"} />
    {night ? <path d="M5-10.500C.8-10.300-1.800-6.600-.2-3.600 1.300-1 5-1.100 6.500-3.500 3.800-3.200 2.300-7 5-10.500Z" fill="#ffe08a" /> : <circle cx="3.500" cy="-6.500" r="3.300" fill="#ffcf52" stroke="#d98a24" strokeWidth=".7" />}
    <path d="M0-12.500V8M-10-3H10" stroke="#fff6e6" strokeWidth="1.300" />
    <path d="M-10-12.500H-5.500C-5-7-7-3-10-1.500ZM10-12.500H5.500C5-7 7-3 10-1.500Z" fill="#e0607c" stroke="#8a2340" strokeWidth=".7" />
    <path d="M-10-12.500H10V8H-10Z" fill="none" stroke="#7a4a4a" strokeWidth="1" />
  </>
);

export default function SpotIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id="lt-i-rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0ba" />
          <stop offset=".45" stopColor="#e6ac45" />
          <stop offset="1" stopColor="#96601c" />
        </linearGradient>
      </defs>
      <g transform="translate(18.500 22) rotate(-7) scale(1.120)">
        <Print />
      </g>
      <g transform="translate(44 27) rotate(6) scale(1.120)">
        <Print night />
      </g>
      <path d="M43.500 51 54.500 61" stroke="#4d1c33" strokeWidth="6.400" />
      <path d="M43.500 51 54.500 61" stroke="#a4506f" strokeWidth="4" />
      <circle cx="35" cy="43" r="11.500" fill="#fdeede" stroke="#6b4413" strokeWidth="4.600" />
      <circle cx="35" cy="43" r="11.500" fill="none" stroke="url(#lt-i-rim)" strokeWidth="2.900" />
      <path d="M35 50.500C29.800 46.800 27.200 44 27.200 41 27.200 38.600 28.900 37 31 37 32.700 37 34.200 37.900 35 39.400 35.800 37.900 37.300 37 39 37 41.100 37 42.800 38.600 42.800 41 42.800 44 40.200 46.800 35 50.500Z" fill="#e2405f" stroke="#8a1533" strokeWidth="1" />
      <path d="M29.800 40.800C29.800 39.700 30.500 39.100 31.400 39" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="1.300" />
    </svg>
  );
}
