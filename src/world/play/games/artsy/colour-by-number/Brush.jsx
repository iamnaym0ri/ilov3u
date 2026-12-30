// The painter's brush: a lacquered handle that swells and tapers, a crimped silver ferrule, sable hair with the paint on it.
import { deep, pale } from "../../_fine/lines.js";

const Brush = (props) => <svg viewBox="0 0 34 92" aria-hidden="true"><BrushArt {...props} /></svg>;
export default Brush;
/** (34 by 92, for a drawing of its own) */
export function BrushArt({ c = "#dc2f51", own = "cbn-b" }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${own}-wood`} gradientUnits="userSpaceOnUse" x1="17" y1="33" x2="25" y2="35"><stop offset="0" stopColor="#f58ba0" /><stop offset=".3" stopColor="#e23a5c" /><stop offset=".7" stopColor="#b81f43" /><stop offset="1" stopColor="#7f1231" /></linearGradient>
        <linearGradient id={`${own}-tin`} gradientUnits="userSpaceOnUse" x1="12" y1="62" x2="21" y2="64"><stop offset="0" stopColor="#8f9bb8" /><stop offset=".28" stopColor="#ffffff" /><stop offset=".55" stopColor="#c3cce0" /><stop offset=".85" stopColor="#76819f" /><stop offset="1" stopColor="#b9c3da" /></linearGradient>
        <linearGradient id={`${own}-hair`} gradientUnits="userSpaceOnUse" x1="7" y1="74" x2="18" y2="80"><stop offset="0" stopColor={pale(c, 0.5)} /><stop offset=".45" stopColor={c} /><stop offset="1" stopColor={deep(c, 0.42)} /></linearGradient>
      </defs>
      <path d="M14.200 59C15.500 50 15.800 44 18.600 32 21 21.500 24 12 25.500 5 26.600 1 31 2 30.500 6 29.500 14 27.500 23.500 25.600 33.500 23.300 45.500 21.600 51 20.400 60.500Z" fill={`url(#${own}-wood)`} stroke="#5d0f29" strokeWidth="1.100" strokeLinejoin="round" />
      <path d="M17.300 54C18.300 46 19.200 40 21 32.500 22.800 25 25 17 26.800 9.500" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.300" strokeLinecap="round" />
      <path d="M26 6.500C26.500 3.500 29.600 4 29.300 7L28.600 11.500 25 10.700Z" fill="#f3c65c" stroke="#8a5a14" strokeWidth=".7" />
      <path d="M12.500 69 14.300 57.500l6.700 1.700L18 70.500Z" fill={`url(#${own}-tin)`} stroke="#4c5676" strokeWidth="1" strokeLinejoin="round" />
      <path d="M13.900 60.200l6.700 1.600M13.500 62.600l6.600 1.600M12.900 66.600l5.800 1.400" fill="none" stroke="#5a6484" strokeWidth=".7" />
      <path d="M12.500 68.700C14.500 70 16.500 70.500 18.300 70.200 20 79 14 85 6.500 89.500 5 81 7 73 12.500 68.700Z" fill={`url(#${own}-hair)`} stroke={deep(c, 0.62)} strokeWidth="1" strokeLinejoin="round" />
      <path d="M13.300 70.500C10.500 76 8.500 82 7.300 87.500M15 71C13.500 77 11 82 8 87.500M16.800 71C16.300 77 13.500 82 9 87" fill="none" stroke={deep(c, 0.5)} strokeWidth=".6" strokeOpacity=".7" strokeLinecap="round" />
      <path d="M11.300 72.500C8.700 75.500 7.600 79 7.500 82.500" fill="none" stroke="#fff" strokeWidth="1.400" strokeOpacity=".8" strokeLinecap="round" />
    </g>
  );
}
