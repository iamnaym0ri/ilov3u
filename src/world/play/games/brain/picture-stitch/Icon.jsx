// The shelf card's picture for "picture stitch": a heart of cross stitches on linen in its hoop, the needle still in the last one.
const HEART = [[1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [1, 3], [2, 3], [3, 3], [2, 4]];
const at = ([x, y]) => [15.5 + x * 6.4, 19.500 + y * 6.4];
const up = HEART.map((one) => { const [x, y] = at(one); return `M${x + 0.700} ${y + 5.700}L${x + 5.700} ${y + 0.700}`; }).join(""), down = HEART.map((one) => { const [x, y] = at(one); return `M${x + 0.700} ${y + 0.700}L${x + 5.700} ${y + 5.700}`; }).join("");
const shine = HEART.map((one) => { const [x, y] = at(one); return `M${x + 1.300} ${y + 0.700}L${x + 3.200} ${y + 2.600}`; }).join("");
const HOOP = "M31.500 8.500C46 8.500 55.500 18.500 55.500 33S46 57.500 31.500 57.500 7.500 47.500 7.500 33 17 8.500 31.500 8.500Z";

export default function StitchHoopIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id="pst-i-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f6d9b0" /><stop offset=".45" stopColor="#dca56a" /><stop offset="1" stopColor="#a8683a" /></linearGradient>
        <linearGradient id="pst-i-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff3bf" /><stop offset=".5" stopColor="#e9b548" /><stop offset="1" stopColor="#8f5d18" /></linearGradient>
        <linearGradient id="pst-i-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".5" stopColor="#dfe6f2" /><stop offset="1" stopColor="#8b98b4" /></linearGradient>
        <pattern id="pst-i-linen" width="3.200" height="3.200" patternUnits="userSpaceOnUse" x="15.500" y="19.500"><path d="M0 0H3.200V3.200H0Z" fill="#fdf6e9" /><path d="M0 .400H3.200M.400 0V3.200" stroke="#e3d1b3" strokeWidth=".6" /></pattern>
      </defs>
      <path d={HOOP} fill="#6b2c14" opacity=".22" transform="translate(1.200 2.400)" />
      <path d={HOOP} fill="url(#pst-i-linen)" stroke="#6f3d1c" strokeWidth="6.400" /><path d={HOOP} fill="none" stroke="url(#pst-i-wood)" strokeWidth="4.400" /><path d={HOOP} fill="none" stroke="#7d4824" strokeWidth=".7" opacity=".7" /><path d="M9 26C11 17 18 10.500 27 9" fill="none" stroke="#fff3dc" strokeWidth="1.100" opacity=".9" />
      <g fill="none"><path d={up} stroke="#7d1737" strokeWidth="3.100" /><path d={up} stroke="#d9486c" strokeWidth="2" /><path d={down} stroke="#7d1737" strokeWidth="3.100" /><path d={down} stroke="#ea6787" strokeWidth="2" /><path d={shine} stroke="#ffd0db" strokeWidth=".8" /></g>
      <path d="M24.500 4.500H38.500V11.500H24.500Z" fill="url(#pst-i-brass)" stroke="#4a2a0c" strokeWidth="1.200" /><path d="M31.500 5V11.500M21 7H43" stroke="#4a2a0c" strokeWidth="1.200" /><path d="M42 3.800H47V10.200H42Z" fill="url(#pst-i-brass)" stroke="#4a2a0c" strokeWidth="1.200" />
      <path d="M57.500 36C63 40 61.500 47 57 50.500 54 53 55.500 57 59.500 58.500" fill="none" stroke="#7d1737" strokeWidth="2.600" /><path d="M57.500 36C63 40 61.500 47 57 50.500 54 53 55.500 57 59.500 58.500" fill="none" stroke="#ea6787" strokeWidth="1.300" />
      <path d="M34 50.500C41 45 50.500 37.500 57 32.500 60 30.500 62 33 59.800 35.600 53 41.500 43 47 34 50.500Z" fill="url(#pst-i-steel)" stroke="#46526c" strokeWidth="1.200" /><path d="M56.300 36 59 33.700" stroke="#46526c" strokeWidth="1.400" />
    </svg>
  );
}
