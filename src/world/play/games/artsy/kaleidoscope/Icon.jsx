// The kaleidoscope on its shelf: the brass ring with its ruby, a flower of glass in the dark. (In 64 by 64.)
const PETAL = "M32 30.500C26.500 25.500 26.300 18.500 32 12.500 37.700 18.500 37.500 25.500 32 30.500Z";
export default function KaleidoscopeIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id="kal-i-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3c0" /><stop offset=".35" stopColor="#f0be52" /><stop offset=".75" stopColor="#b97f22" /><stop offset="1" stopColor="#e9b548" /></linearGradient>
        <radialGradient id="kal-i-night" cx=".5" cy=".45" r=".6"><stop offset="0" stopColor="#6a48b8" /><stop offset=".55" stopColor="#2c1759" /><stop offset="1" stopColor="#12072c" /></radialGradient>
        <linearGradient id="kal-i-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c98d5e" /><stop offset="1" stopColor="#7d4a2a" /></linearGradient>
        <linearGradient id="kal-i-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffc3d8" /><stop offset="1" stopColor="#e2578c" /></linearGradient>
        <linearGradient id="kal-i-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e3d2ff" /><stop offset="1" stopColor="#9468dc" /></linearGradient>
        <linearGradient id="kal-i-red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff9fb4" /><stop offset=".5" stopColor="#e8305a" /><stop offset="1" stopColor="#8a0f38" /></linearGradient>
      </defs>
      <path d="M6 40C9 50 18 56.500 25 57.500V60H16.500Q14 60 14 63H50Q50 60 47.500 60H39V57.500C46 56.500 55 50 58 40L54.500 38.500C51 47 42 53 32 53S13 47 9.500 38.500Z" fill="url(#kal-i-wood)" stroke="#4f2a17" strokeWidth="1.300" />
      <circle cx="32" cy="31" r="25.500" fill="none" stroke="#4a290a" strokeWidth="8.400" /><circle cx="32" cy="31" r="25.500" fill="none" stroke="url(#kal-i-brass)" strokeWidth="6.200" />
      <circle cx="32" cy="31" r="27.600" fill="none" stroke="#7a4a12" strokeWidth="1.700" strokeDasharray="1 1.170" strokeLinecap="butt" opacity=".75" /><path d="M9.500 25A24 24 0 0 1 24 9" fill="none" stroke="#fff" strokeWidth="1.700" opacity=".85" />
      <circle cx="32" cy="31" r="21.600" fill="url(#kal-i-night)" stroke="#3a1d08" strokeWidth=".9" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <g key={i} transform={`rotate(${i * 45} 32 31)`}>
          <circle cx="37.200" cy="14.600" r="1.150" fill="#ffd98a" />
          <path d={PETAL} transform="translate(0 -1.500)" fill={`url(#kal-i-${i % 2 ? "b" : "a"})`} fillOpacity=".9" stroke="#fff" strokeOpacity=".75" strokeWidth=".7" />
        </g>
      ))}
      <circle cx="32" cy="31" r="3.100" fill="#ffd76e" stroke="#8a5a14" strokeWidth=".8" /><circle cx="31.100" cy="30.100" r=".9" fill="#fff" />
      <path d="M13.500 25A20 20 0 0 1 24 13.300" fill="none" stroke="#fff" strokeWidth="2.200" opacity=".28" />
      <path d="M32 11C27.500 7.800 25.500 5.700 25.500 3.300 25.500 1.600 26.900.5 28.500.5 30.100.5 31.400 1.300 32 2.600 32.600 1.300 33.900.5 35.500.5 37.100.5 38.500 1.600 38.500 3.300 38.500 5.700 36.500 7.800 32 11Z" transform="translate(0 .7)" fill="url(#kal-i-red)" stroke="#4a290a" strokeWidth="1.200" /><path d="M28 4.300Q28.200 3 29.400 2.800" fill="none" stroke="#fff" strokeWidth="1" />
    </svg>
  );
}
