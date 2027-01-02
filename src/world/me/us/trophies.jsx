// The trophies of the little victories (round 6; here since round 15, for the shelf at the end of the road, the flags along it and the
// sheet of one of them).
import { Num, heartAt } from "./stopParts.jsx";

const INK = "#46152a";
const line = { stroke: INK, strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };
const thin = { ...line, strokeWidth: 1.3 };
/** Each stands on 0 0. `s`: how many steps of it are won. */
export const WON = {
  talk: ({ s }) => (
    <>
      <path d="M-17-37C-17-43 17-43 17-37V-17C17-12 9-11 2-11L-6-3-6-11C-12-11-17-12-17-17Z" fill="#a9c8ee" {...line} />
      <path d="M11-41C15-40.500 17-39 17-37V-17C17-12 9-11 2-11 9-16 13-28 11-41Z" fill="#7aa7d9" />
      <path d="M-17-37C-17-43 17-43 17-37V-17C17-12 9-11 2-11L-6-3-6-11C-12-11-17-12-17-17Z" fill="none" {...line} />
      <path d={heartAt(0, -26.500, 1.25)} fill="#fffaf2" {...thin} />
      <path d="M-12.500-34C-11-36.500-8-37-6-37" fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" />
      {s > 1 && <path d="M12-24C12-28 27-28 27-24V-14C27-11 24-10.500 22-10.500L23-5 17-10.500C13-10.500 12-12 12-14Z" fill="#ffd3da" {...line} />}
      {s > 1 && <path d="M17-17.500h.01M20-17.500h.01M23-17.500h.01" stroke={INK} strokeWidth="2.200" strokeLinecap="round" />}
    </>
  ),
  letter: ({ s }) => (
    <>
      {s > 1 && <path d="M-15-32 9-41 22-14-3-4Z" fill="#cbbcf0" {...line} />}
      {s > 2 && <path d="M15-33-9-42-21-15 4-5Z" fill="#f7ca75" {...line} />}
      <path d="M-20-31H20V-4H-20Z" fill="#fffaf2" {...line} />
      <path d="M-20-4-5-19M20-4 5-19" fill="none" {...thin} />
      <path d="M-20-31 0-13 20-31Z" fill="#ffe9d9" {...line} />
      <path d={heartAt(0, -17, 1.05)} fill="#d6304f" {...thin} />
    </>
  ),
  // A crane, folded from a note.
  note: ({ s }) => (
    <>
      <path d="M-3-12-25-33-9-31Z" fill="#f4a5b4" {...line} />
      <path d="M1-12 3-44-13-27Z" fill="#ffd3da" {...line} />
      <path d="M1-12 3-44 14-24Z" fill="#f4738b" {...line} />
      <path d="M6-13 26-33 24-38 29-31 11-7Z" fill="#ffd3da" {...line} />
      <path d="M-11-18 13-20 5-3-3-4Z" fill="#fffaf2" {...line} />
      <path d="M1-12 5-3M-11-18 5-3" fill="none" {...thin} />
      {s > 1 && <path d={heartAt(-19, -11, 0.72)} fill="#d6304f" {...thin} />}
    </>
  ),
  // A heart somebody holds with both arms.
  hug: ({ s }) => (
    <>
      <path d={heartAt(0, -22, 3.45)} fill="#e0405e" {...line} />
      <path d="M-19-30C-18-36-14-38-10-37" fill="none" stroke="#ff9aa8" strokeWidth="3" strokeLinecap="round" />
      <path d="M-7-26h.01M7-26h.01" stroke={INK} strokeWidth="3.200" strokeLinecap="round" />
      <path d="M-2.500-22.500q2.500 2.400 5 0" fill="none" {...thin} strokeWidth="1.700" />
      <path d="M-25-16C-20-9-12-9-6-12M25-16C20-9 12-9 6-12" fill="none" stroke={INK} strokeWidth="8.600" strokeLinecap="round" />
      <path d="M-25-16C-20-9-12-9-6-12M25-16C20-9 12-9 6-12" fill="none" stroke="#f0c79a" strokeWidth="5.200" strokeLinecap="round" />
      {s > 1 && <path d={`${heartAt(-23, -40, 0.6)}${heartAt(24, -37, 0.72)}`} fill="#f4a5b4" {...thin} />}
    </>
  ),
  // A small machine from an arcade.
  play: ({ s }) => (
    <>
      <path d="M-14-2V-40C-14-46 14-46 14-40V-24L19-17V-2Z" fill="#8f78c9" {...line} />
      <path d="M14-24 19-17V-2H12V-20Z" fill="#6c569f" />
      <path d="M-10-37C-10-40 10-40 10-37V-25H-10Z" fill="#3a2d4f" {...thin} />
      <path d={heartAt(0, -31, 0.75)} fill="#ff8fa3" />
      <path d="M-14-20H17L19-15H-14Z" fill="#f7ca75" {...line} />
      <path d="M-7-17V-25" {...line} strokeWidth="2.200" />
      <path d="M-7-25h.01" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M-7-25h.01" stroke="#e0405e" strokeWidth="3.600" strokeLinecap="round" />
      <path d="M4-17.500h.01M10-17.500h.01" stroke="#c32344" strokeWidth="3.600" strokeLinecap="round" />
      {s > 1 && <path d="M-22-2V-13H-14M-22-13C-22-17-14-17-14-13" fill="#7fb37a" {...thin} />}
    </>
  ),
  flame: ({ s }) => (
    <>
      <path d="M0-46C2-38 14-33 14-20 14-10 7-7 0-7S-14-10-14-20C-14-26-11-30-8-33-7-29-5-27-3-26-6-34-3-41 0-46Z" fill="#ff9a2e" {...line} />
      <path d="M0-29C1-24 7-22 7-16 7-11 3-9 0-9S-7-11-7-16C-7-21-1-23 0-29Z" fill="#fff0b3" />
      <path d="M-17-10H17C16-3 10 0 5 0H-5C-10 0-16-3-17-10Z" fill={s > 2 ? "#f0b84c" : "#c98f5c"} {...line} />
      <path d="M-12-6C-10-3-7-2-4-2" fill="none" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" opacity=".6" />
    </>
  ),
  // A day on the calendar with both their answers on it (round 15).
  answer: ({ s }) => (
    <>
      <path d="M-20-40H16A3 3 0 0 1 19-37V-8A3 3 0 0 1 16-5H-20A3 3 0 0 1-23-8V-37A3 3 0 0 1-20-40Z" fill="#fffaf2" {...line} />
      <path d="M-20-40H16A3 3 0 0 1 19-37V-31H-23V-37A3 3 0 0 1-20-40Z" fill="#e0405e" {...line} />
      <path d="M-13-44V-37M9-44V-37" {...line} strokeWidth="2.600" />
      <path d="M-15-26H-3C-1-26 0-25 0-23V-19C0-17-1-16-3-16H-8L-12-12V-16H-15C-17-16-18-17-18-19V-23C-18-25-17-26-15-26Z" fill="#a9c8ee" {...thin} />
      <path d="M5-20H21C23-20 24-19 24-17V-12C24-10 23-9 21-9H18L14-4V-9H5C3-9 2-10 2-12V-17C2-19 3-20 5-20Z" fill="#ffd3da" {...thin} />
      <path d={heartAt(13, -14.500, 0.62)} fill="#d6304f" />
      {s > 1 && <path d={heartAt(-9, -21, 0.62)} fill="#fffaf2" />}
    </>
  ),
  // Question cards, fanned.
  cards: ({ s }) => (
    <>
      <path d="M-25-36-8-42-1-9-17-4Z" fill="#cbbcf0" {...line} />
      {s > 1 && <path d="M25-36 8-42 1-9 17-4Z" fill="#a9d3a0" {...line} />}
      <path d="M-11-43H11A3 3 0 0 1 14-40V-7A3 3 0 0 1 11-4H-11A3 3 0 0 1-14-7V-40A3 3 0 0 1-11-43Z" fill="#fffaf2" {...line} />
      <path d="M-9.500-39H9.500V-8H-9.500Z" fill="none" stroke="#f4a5b4" strokeWidth="1.400" strokeLinejoin="round" />
      <path d="M-4.500-28C-4.500-34 4.500-34 4.500-28.500 4.500-25 0-25-.2-20.500" fill="none" stroke="#d6304f" strokeWidth="3.200" strokeLinecap="round" />
      <path d={heartAt(0, -14, 0.5)} fill="#d6304f" />
    </>
  ),
  // The pet's own bowl, full, with a paw on it.
  paw: ({ s }) => (
    <>
      <path d="M-17-21C-15-30-8-33 0-33S15-30 17-21Z" fill="#c98f5c" {...line} />
      <path d="M-9-27h.01M-1-29h.01M7-27h.01M-4-24h.01M4-24h.01" stroke="#f0c79a" strokeWidth="3.600" strokeLinecap="round" />
      <path d="M-20-21H20L25-5C25-3 24-2 22-2H-22C-24-2-25-3-25-5Z" fill="#e0405e" {...line} />
      <path d="M17-19 21.500-4H13C15-9 16-14 17-19Z" fill="#a81e3b" opacity=".6" />
      <path d="M0-12C3.500-12 6.500-9 6-6.500S2.500-5.500 0-5.500-5.500-4-6-6.500-3.500-12 0-12Z" fill="#fffaf2" />
      <path d="M-6.500-12.500h.01M-2.300-15.800h.01M2.300-15.800h.01M6.500-12.500h.01" stroke="#fffaf2" strokeWidth="3.800" strokeLinecap="round" />
      {s > 1 && <path d={heartAt(0, -41, 0.95)} fill="#f4738b" {...thin} />}
    </>
  ),
};
const FEET = [["#c98f5c", "#a3714a"], ["#e6e0ee", "#b9adc9"], ["#f7ca75", "#d99a35"], ["#f4a5b4", "#d6637c"], ["#d6304f", "#a81e3b"]];
/** One trophy. `level`: how many steps are won (0: only its shape, dotted). `n`: the number on its foot. */
export function Trophy({ icon, level, n }) {
  const One = WON[icon];
  const [foot, deep] = FEET[Math.min(FEET.length, Math.max(1, level)) - 1];
  return (
    <svg viewBox="-34 -52 68 68" aria-hidden="true" focusable="false" data-none={!level || undefined}>
      {level > 2 && (
        <g fill="none" strokeLinecap="round">
          <path d="M-12 1C-32-6-35-28-24-43M12 1C32-6 35-28 24-43" stroke="#5a9f66" strokeWidth="1.800" />
          {[[-22, -5, 40], [-28, -14, 62], [-30, -24, 84], [-28, -34, 106]].map(([x, y, turn]) => <g key={y}><path d="M0 0C3-4 8-4 11-1 8 3 3 3 0 0Z" fill="#7fb37a" stroke={INK} strokeWidth="1" transform={`translate(${x} ${y}) rotate(${turn + 80})`} /><path d="M0 0C3-4 8-4 11-1 8 3 3 3 0 0Z" fill="#7fb37a" stroke={INK} strokeWidth="1" transform={`translate(${-x} ${y}) scale(-1 1) rotate(${turn + 80})`} /></g>)}
        </g>
      )}
      <g transform={level > 2 ? "translate(0 1) scale(.86)" : "translate(0 1)"} data-top="">
        <One s={Math.max(1, level)} />
      </g>
      <path d="M-20 1H20L22 14H-22Z" fill={foot} {...line} />
      <path d="M13 1H20L22 14H14Z" fill={deep} opacity=".55" />
      <Num text={String(n)} x={0} y={12} h={8.600} most={36} fill={level === 5 ? "#fffaf2" : INK} />
    </svg>
  );
}
