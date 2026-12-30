// The colour club on its shelf (alone and for two): the heart of glass with a colour in each half, a drop on its way. (In 64 by 64.)
const HEART = "M32 58C13 44.500 4 34.500 4 23.500 4 15 10.300 9.500 17.800 9.500 24 9.500 29 13 32 18.500 35 13 40 9.500 46.200 9.500 53.700 9.500 60 15 60 23.500 60 34.500 51 44.500 32 58Z";
export default function ColourClubIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id="clb-i-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffa9c6" /><stop offset=".55" stopColor="#ee6f9d" /><stop offset="1" stopColor="#b93c74" /></linearGradient>
        <linearGradient id="clb-i-b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe08a" /><stop offset=".55" stopColor="#f5b93f" /><stop offset="1" stopColor="#bf7a1e" /></linearGradient>
        <linearGradient id="clb-i-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".5" stopColor="#d9d6f0" /><stop offset="1" stopColor="#9b92c6" /></linearGradient>
        <linearGradient id="clb-i-c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f0c999" /><stop offset="1" stopColor="#a56f40" /></linearGradient>
        <clipPath id="clb-i-in"><path d={HEART} /></clipPath>
      </defs>
      <path d="M13.500 1.800H22L21 8.500H14.500Z" fill="url(#clb-i-c)" stroke="#6b4022" strokeWidth="1" />
      <path d="M12 6.200H23.600V9.200H12ZM40.400 6.200H52V9.200H40.400Z" fill="#f3f1fd" stroke="#5d4b80" strokeWidth="1.200" />
      <path d={HEART} fill="#f7f4ff" fillOpacity=".85" />
      <g clipPath="url(#clb-i-in)">
        <path d="M0 21C8 18.500 22 18.500 32 21.500V64H0Z" fill="url(#clb-i-a)" /><path d="M32 30C42 27 56 27.500 64 30V64H32Z" fill="url(#clb-i-b)" />
        <path d="M2 21.200C9 19 23 19 32 21.800" fill="none" stroke="#ffd9e6" strokeWidth="1.700" /><path d="M32 30.200C42 27.500 55 28 63 30.300" fill="none" stroke="#fff3c4" strokeWidth="1.700" />
      </g>
      <path d="M32 19V56" stroke="#5d4b80" strokeWidth="2.800" /><path d="M32 19V56" stroke="#f6f4ff" strokeWidth="1.300" />
      <path d={HEART} fill="none" stroke="#5d4b80" strokeWidth="4.800" /><path d={HEART} fill="none" stroke="url(#clb-i-g)" strokeWidth="3" />
      <path d="M9.500 23C9.800 18.500 13 15.300 17.300 15.200M9.900 28C10.200 29.800 10.900 31.500 11.700 33" fill="none" stroke="#fff" strokeWidth="2.400" opacity=".9" /><path d="M54.500 25C54.300 31 51 36 46.500 40.500" fill="none" stroke="#fff" strokeWidth="1.500" opacity=".6" />
      <path d="M46.200 13.500C48.400 17 50 18.800 50 21A3.800 3.600 0 0 1 42.400 21C42.400 18.800 44 17 46.200 13.500Z" fill="#f5b93f" stroke="#8a5a14" strokeWidth=".9" /><path d="M44.200 20.700C44.200 19.500 44.900 18.500 45.500 17.700" fill="none" stroke="#fff" strokeWidth="1" />
    </svg>
  );
}
