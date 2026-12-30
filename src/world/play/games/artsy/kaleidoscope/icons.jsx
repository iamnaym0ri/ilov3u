// The kaleidoscope's small drawings: what lies on the sill. 32 x 32, outlines in the plum of the picture family.
import { memo } from "react";

const LINE = "#5a3f78";
export const BrushIcon = memo(({ id }) => (
  <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    {id === "beads" ? (
      [[5.500, 21], [11.500, 14.500], [18, 16.500], [23, 22], [27, 13]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="3.300" fill="#b79bea" stroke={LINE} strokeWidth="1.700" />
          <circle cx={x - 1} cy={y - 1} r=".8" fill="#fff" />
        </g>
      ))
    ) : id === "eraser" ? (
      <>
        <path d="M5.500 20.500 16.500 8.700a2.500 2.500 0 0 1 3.600-.1l5.600 5.400a2.500 2.500 0 0 1 .1 3.600L17 26.500h-5.600z" fill="#ffd3dc" stroke={LINE} strokeWidth="2" />
        <path d="M5.500 20.500 11 14.600l9.200 8.500-3.200 3.400h-5.600z" fill="#fffdfb" stroke={LINE} strokeWidth="2" />
        <path d="M5 27.500h22" stroke={LINE} strokeWidth="2" />
      </>
    ) : (
      <>
        {id === "glow" && <path d="M5 22C11 8 19 25 27 10" stroke="#f7c9dc" strokeWidth="11" />}
        <path d="M5 22C11 8 19 25 27 10" stroke={LINE} strokeWidth={id === "glow" ? 6.400 : 7.200} />
        <path d="M5 22C11 8 19 25 27 10" stroke={id === "glow" ? "#ff9fc4" : "#b79bea"} strokeWidth={id === "glow" ? 3.200 : 4} />
        {id === "glow" && <path d="M5 22C11 8 19 25 27 10" stroke="#fff" strokeWidth="1.200" />}
      </>
    )}
  </svg>
));
export const SizeIcon = memo(({ size }) => (
  <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
    {[[6.500, 2.400], [14, 4], [24, 6]].map(([x, r], i) => (
      <circle key={x} cx={x} cy="16" r={r} fill={i === size ? "#b79bea" : "none"} stroke="currentColor" strokeOpacity={i === size ? 0.85 : 0.4} strokeWidth="1.800" />
    ))}
  </svg>
));
export const SliceIcon = memo(({ n }) => (
  <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
    {Array.from({ length: n }, (_, i) => (
      <ellipse key={i} cx="16" cy={n > 8 ? 8 : 8.600} rx={n > 8 ? 2.500 : n > 5 ? 3.400 : 4.300} ry="6.200" transform={`rotate(${(360 / n) * i} 16 16)`} fill={i % 2 ? "#f5a3bb" : "#b79bea"} stroke={LINE} strokeWidth="1.500" />
    ))}
    <circle cx="16" cy="16" r="3" fill="#f7d98a" stroke={LINE} strokeWidth="1.500" />
  </svg>
));
export const MirrorIcon = memo(({ on }) => (
  <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
    <path d="M13.500 6.500C7 7 4 14 6.500 23.500c3.500-1 5.800-4 7-6.500Z" fill="#b79bea" stroke={LINE} strokeWidth="1.800" />
    <path d="M18.500 6.500C25 7 28 14 25.500 23.500c-3.500-1-5.800-4-7-6.500Z" fill={on ? "#d9caf6" : "none"} stroke={LINE} strokeWidth="1.800" strokeOpacity={on ? 1 : 0.3} strokeDasharray={on ? undefined : "2.500 3"} />
    <path d="M16 3.500v25" stroke="#d7385a" strokeWidth="1.800" />
  </svg>
));
export const PaletteIcon = memo(({ colours }) => (
  <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true" strokeLinejoin="round">
    <path d="M4.500 13.500h23l-2 13.200a2 2 0 0 1-2 1.700h-15a2 2 0 0 1-2-1.700Z" fill="#c98f5a" stroke="#6b4329" strokeWidth="1.900" />
    <path d="M7 14c-1-5 2.500-7.500 5.500-6 1-4 6.500-4 7.500-.5 3.500-1 6 2.500 4.500 6.500Z" fill={colours[1]} stroke="#6b4329" strokeWidth="1.700" />
    <circle cx="11.500" cy="11.600" r="2.600" fill={colours[0]} />
    <circle cx="20.500" cy="11.200" r="2.600" fill={colours[2]} />
    <path d="M3.500 12.500h25a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1h-25a1 1 0 0 1-1-1v-2.500a1 1 0 0 1 1-1Z" fill="#e3b57f" stroke="#6b4329" strokeWidth="1.900" />
  </svg>
));
/** A stone of glass: three cuts, so a row of them isn't one stone six times. */
const CUTS = [
  ["M16 3.500 26.500 8.500 29 18 22 27.500H10L3 18 5.500 8.500Z", "M16 9 21.500 11.500 23 17 19.500 22H12.500L9 17 10.500 11.500Z", "M5.500 8.500 16 3.500 26.500 8.500 21.500 11.500 16 9 10.500 11.500Z"],
  ["M9.500 4.500h13l6 6v11l-6 6h-13l-6-6v-11Z", "M12 10h8l3 3v6l-3 3h-8l-3-3v-6Z", "M3.500 10.500 9.500 4.500h13l6 6L23 13l-3-3h-8l-3 3Z"],
  ["M16 3C23 3 28.500 9 28.500 16S23 29 16 29 3.500 23 3.500 16 9 3 16 3Z", "M16 9.500 21.500 13v6.500L16 23l-5.500-3.500V13Z", "M5 10.500C7 6 11 3 16 3s9 3 11 7.500L21.500 13 16 9.500 10.500 13Z"],
];
export const Gem = memo(({ colour, cut = 0, all = null }) => {
  const [round, table, light] = CUTS[all ? 2 : cut % 3];
  return (
    <svg viewBox="0 0 32 32" width="36" height="36" aria-hidden="true" strokeLinejoin="round">
      {all ? (
        <>
          <circle cx="16" cy="16" r="12.700" fill={all[0]} />
          {all.map((each, i) => (
            <path key={each} d="M16 16V3.300A12.700 12.700 0 0 1 27 9.650Z" transform={`rotate(${i * 60} 16 16)`} fill={each} />
          ))}
        </>
      ) : (
        <path d={round} fill={colour} />
      )}
      <path d={light} fill="#fff" opacity=".34" />
      <path d={table} fill="#fff" opacity=".2" />
      <path d={`${table}M16 3v6.500M16 23v5.500M4 16h5.500M22.500 16H28`} fill="none" stroke={LINE} strokeOpacity=".28" strokeWidth="1" />
      <path d={round} fill="none" stroke={LINE} strokeWidth="2" />
      <path d="M9 9.500 12.500 7" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" />
    </svg>
  );
});
export const SpinIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300M19.500 3.800v4.200h-4.200" />
    <circle cx="12" cy="12" r="1.600" fill="currentColor" />
  </svg>
);
export const SweepIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.100" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18.500 4.500 12.600 12M8.600 11l6 4.800c-.6 3-3 4.700-6.400 4.700H4.500c1.600-1.600 2-3 2.200-5.200.2-2 .8-3.300 1.900-4.300ZM8.800 20.300c1-.8 1.600-1.700 1.900-2.900" />
  </svg>
);
