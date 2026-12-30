// The shelf card's picture for "colour by number": the cup on its sheet, half still a drawing with its numbers, the brush where the paint ends.
const CUP = "M13 24H45C45 37 38.500 45 29 45S13 37 13 24Z", EAR = "M44.500 27.500C51 26 53.500 30 51.500 34 50 37 46 38 42 37.500";
const HEART = "M29 40.500C24.500 37.300 22 34.900 22 32 22 29.900 23.500 28.500 25.300 28.500 26.900 28.500 28.300 29.400 29 30.800 29.700 29.400 31.100 28.500 32.700 28.500 34.500 28.500 36 29.900 36 32 36 34.900 33.500 37.300 29 40.500Z";

export default function ByNumberIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id="cbn-i-wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f4ecfc" /><stop offset="1" stopColor="#d5c2ee" /></linearGradient>
        <linearGradient id="cbn-i-cup" x1="0" y1="0" x2="1" y2=".2"><stop offset="0" stopColor="#fbd0de" /><stop offset=".4" stopColor="#f7a3c2" /><stop offset="1" stopColor="#c95f8f" /></linearGradient>
        <linearGradient id="cbn-i-hair" x1="0" y1="0" x2="1" y2=".6"><stop offset="0" stopColor="#fbd0de" /><stop offset=".5" stopColor="#f28db2" /><stop offset="1" stopColor="#b74a7c" /></linearGradient>
        <linearGradient id="cbn-i-wood" x1="0" y1="1" x2="1" y2="1"><stop offset="0" stopColor="#f58ba0" /><stop offset=".5" stopColor="#d92f52" /><stop offset="1" stopColor="#8a1636" /></linearGradient>
        <clipPath id="cbn-i-done"><path d="M27 6C31 14 24 20 28 28S26 42 30 58H60V6Z" /></clipPath>
      </defs>
      <path d="M6.500 8H55.500V58H6.500Z" fill="#6b3f5a" opacity=".22" transform="translate(1.500 2)" />
      <path d="M6 7H55V56.500H6Z" fill="#fffdf9" stroke="#5b4569" strokeWidth="1.400" />
      <g fill="none" stroke="#5b4569" strokeWidth="1.300">
        <path d="M6 43H55" /><path d="M12 48.500C12 45.500 20 44 29 44S46 45.500 46 48.500 38 53 29 53 12 51.500 12 48.500Z" fill="#fffdf9" /><path d={CUP} fill="#fffdf9" /><path d="M13 24C13 21.500 20 20.500 29 20.500S45 21.500 45 24 38 27.500 29 27.500 13 26.500 13 24Z" fill="#fffdf9" />
      </g>
      <g fill="none" stroke="#8a7a9d" strokeWidth="1.300"><path d="M12.500 13.500 14.500 12V18" /><path d="M17.500 33C18 31.300 20.800 31.600 20.500 33.500 20.300 35 18.600 36 17.500 37.500H20.800" /></g>
      <g clipPath="url(#cbn-i-done)">
        <path d="M6.700 7.700H54.300V43H6.700Z" fill="url(#cbn-i-wall)" /><path d="M33 7.700V43M41 7.700V43M49 7.700V43" stroke="#fff" strokeWidth="2.600" opacity=".5" /><path d="M6.700 43H54.300V55.800H6.700Z" fill="#cf97ab" /><path d="M6.700 43.800H54.300" stroke="#f3cfda" strokeWidth="1.200" /><path d="M20 49.500H54M26 53.500H50" stroke="#a96a83" strokeWidth=".7" />
        <path d="M12 48.500C12 45.500 20 44 29 44S46 45.500 46 48.500 38 53 29 53 12 51.500 12 48.500Z" fill="#b79be0" stroke="#5a3f8a" strokeWidth="1.100" /><path d="M16 49.500C19 51.500 39 51.700 43 49.300" fill="none" stroke="#fff" strokeWidth=".9" opacity=".7" />
        <path d={EAR} fill="none" stroke="#8a2f5c" strokeWidth="4.600" /><path d={EAR} fill="none" stroke="#ee94b6" strokeWidth="2.700" />
        <path d={CUP} fill="url(#cbn-i-cup)" stroke="#8a2f5c" strokeWidth="1.200" /><path d="M13 24C13 21.500 20 20.500 29 20.500S45 21.500 45 24 38 27.500 29 27.500 13 26.500 13 24Z" fill="#fff4ea" stroke="#8a2f5c" strokeWidth="1.100" /><path d="M16.500 24.300C17 22.900 22 22.200 29 22.200S41.500 23 41.500 24.300 36 26.300 29 26.300 16.500 25.700 16.500 24.300Z" fill="#a8663f" /><path d="M31 23.500H38" stroke="#f3cda4" strokeWidth=".9" />
        <path d={HEART} fill="#fff6ef" stroke="#a8436f" strokeWidth=".8" />
      </g>
      <g transform="translate(18.500 -8.500) rotate(24 27 40) scale(.84)">
        <path d="M31 36C33 25 36.500 15 40 7 41.500 4 45.500 5.500 45 9 43 18 40 28.500 37 38Z" fill="url(#cbn-i-wood)" stroke="#5d0f29" strokeWidth="1.300" /><path d="M34.500 32C36 24.500 38.500 17 41.300 10.500" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="1.300" />
        <path d="M29 44.500 30.800 35.500 37.300 37.300 34.500 46Z" fill="#dfe5f2" stroke="#4c5676" strokeWidth="1.200" /><path d="M30 39.800 36 41.400" stroke="#76819f" strokeWidth=".9" />
        <path d="M29 44.200 34.600 45.900C35.500 52 31 57 25 60 24 53.500 25.500 48 29 44.200Z" fill="url(#cbn-i-hair)" stroke="#8a2f5c" strokeWidth="1.200" /><path d="M28.500 48.500C27.300 50.500 26.800 52.500 26.700 54.500" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="1.300" />
      </g>
    </svg>
  );
}
