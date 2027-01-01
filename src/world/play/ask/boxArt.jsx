// The box the question cards live in, in a 176 x 150 box: dusk blue linen over board, brass at its corners, a red heart for a clasp,
// the lid standing open behind, and seven dividers in the decks' colours with their cards between them. Painted once (see deckArt.jsx).
import { BRASS, HEART, Lin, RUBY, Rad, Stands, n1, seeded } from "../../me/drawn/workshop.jsx";
import { SET_KEYS, TONES } from "./sets.js";

export const BOX = [0, 0, 176, 150];
const LINEN = { line: "#25365f", deep: "#3a4f82", dark: "#476094", mid: "#5b76ac", lit: "#86a0cf", glint: "#d5e1f6" };

/** Woven cloth: two threads crossing, each with its own light. */
const Weave = ({ id, c = LINEN }) => (
  <pattern id={id} width="3.200" height="3.200" patternUnits="userSpaceOnUse">
    <path d="M0 .8H3.200M0 2.400H3.200" stroke={c.glint} strokeWidth=".55" opacity=".17" />
    <path d="M.8 0V3.200M2.400 0V3.200" stroke={c.line} strokeWidth=".5" opacity=".2" />
    <path d="M0 .8h1.600M1.600 2.400h1.600" stroke={c.glint} strokeWidth=".7" opacity=".2" />
  </pattern>
);

/** `part`: only a layer of it ("lid", "well", "cards", "front", back to front; "shut": its lid while it's closed), for where it opens: me/news/acts.jsx. */
export function BoxArt({ dark = false, part = null }) {
  const has = (one) => part === null || part === one;
  const any = seeded(41), paper = dark ? "#eadccb" : "#fffaf1", under = dark ? "#d3c1ae" : "#f0dfcc";
  // the dividers, the furthest first: each a step lower and a little wider, its tab further along
  const rows = SET_KEYS.map((set, i) => {
    const t = i / 6, y = n1(47 + t * 24), half = n1(56.500 + t * 5.500), wide = 21;
    return { set, y, left: n1(88 - half), right: n1(88 + half), tab: n1(88 - half + 3 + ((i * 3) % 7) * ((half * 2 - wide - 6) / 6)), wide };
  });
  return (
    <g strokeLinejoin="round">
      <Weave id="weave" />
      <Lin id="front" x1="0" y1="0" x2="1" y2="1" stops={[[0, LINEN.lit], [0.3, LINEN.mid], [0.75, LINEN.dark], [1, LINEN.deep]]} />
      <Lin id="lid" x1="0" y1="0" x2="0.3" y2="1" stops={[[0, LINEN.mid], [1, LINEN.deep]]} />
      <Lin id="lining" x1="0" y1="0" x2="0.2" y2="1" stops={[[0, dark ? "#e7cfc6" : "#fdeae0"], [1, dark ? "#c9a59c" : "#eec9bb"]]} />
      <Lin id="brass" x1="0" x2="1" y1="0" y2="1" stops={[[0, BRASS.glint], [0.3, BRASS.lit], [0.65, BRASS.mid], [1, BRASS.deep]]} />
      <Rad id="well" cx=".5" cy="1" r="1" stops={[[0, "#22304f"], [1, "#16203a"]]} />
      {has("front") && <Stands x={91} y={140} rx={84} ry={8} dark={0.36} />}
      {/* the lid, leaning back: its board, its lining of small hearts, the ribbon that stops it */}
      {has("lid") && (
        <g>
          <path d="M22 62 28.500 10.500Q29.300 5 35 5H141Q146.700 5 147.500 10.500L154 62Z" fill="url(#lid)" stroke={LINEN.line} strokeWidth="1.400" />
          <path d="M28 62 33.500 14.500Q34 10.500 38 10.500H138Q142 10.500 142.500 14.500L148 62Z" fill="url(#lining)" stroke={LINEN.line} strokeOpacity=".55" strokeWidth=".9" />
          {[0, 1, 2, 3].map((row) => Array.from({ length: 9 - (row % 2) }, (_, i) => (
            <path key={`${row}-${i}`} d={HEART} fill="#d9667a" opacity=".42" transform={`translate(${n1(40.500 + (i + (row % 2) / 2) * 11.900)} ${n1(18.500 + row * 9.500)}) scale(.2)`} />
          )))}
          <path d="M31 16.500 26.500 60" stroke="#fff" strokeWidth="1.100" strokeLinecap="round" opacity=".35" />
          <path d="M33 62 38 15.500Q38.300 13.500 40.500 13.500H135.500" fill="none" stroke="#fff" strokeWidth=".8" opacity=".55" strokeDasharray="2.600 2.200" strokeLinecap="round" />
        </g>
      )}
      {/* the well, and what stands in it */}
      {has("well") && <path d="M17 62H159L164 86H12Z" fill="url(#well)" stroke={LINEN.line} strokeWidth="1.200" />}
      {has("cards") && (
        <g>
          {rows.map(({ set, y, left, right, tab, wide }, i) => {
            const c = TONES[set], shape = `M${left} 96V${y + 3}Q${left} ${y} ${left + 3} ${y}H${tab - 2.500}Q${tab} ${y} ${n1(tab + 0.8)} ${y - 2.500}L${n1(tab + 2.200)} ${y - 9}Q${n1(tab + 2.800)} ${y - 11.500} ${n1(tab + 5.400)} ${y - 11.500}H${n1(tab + wide - 5.400)}Q${n1(tab + wide - 2.800)} ${y - 11.500} ${n1(tab + wide - 2.200)} ${y - 9}L${n1(tab + wide - 0.8)} ${y - 2.500}Q${tab + wide} ${y} ${n1(tab + wide + 2.500)} ${y}H${right - 3}Q${right} ${y} ${right} ${y + 3}V96Z`;
            return (
              <g key={set}>
                <path d={shape} fill="#16203a" opacity=".28" transform="translate(1.200 -1)" />
                <path d={shape} fill={c.back} stroke={c.deep} strokeWidth="1" />
                <path d={`M${left + 3} ${y + 1.300}H${tab - 1.500}M${n1(tab + 5.600)} ${y - 10}H${n1(tab + wide - 6)}M${n1(tab + wide + 2)} ${y + 1.300}H${right - 4}`} stroke={c.lit} strokeWidth="1.100" strokeLinecap="round" />
                <path d={HEART} fill={paper} transform={`translate(${n1(tab + wide / 2)} ${y - 4.800}) scale(.3)`} />
                {/* its cards, not one quite level with the next */}
                {[0, 1].map((k) => {
                  const dy = n1(1.800 + k * 1 + any() * 0.9), dx = n1(any() * 2.400 - 1.200);
                  return <path key={k} d={`M${n1(left + 2.500 + dx)} 96V${n1(y + dy + 2.500)}Q${n1(left + 2.500 + dx)} ${n1(y + dy)} ${n1(left + 5 + dx)} ${n1(y + dy)}H${n1(right - 5 + dx)}Q${n1(right - 2.500 + dx)} ${n1(y + dy)} ${n1(right - 2.500 + dx)} ${n1(y + dy + 2.500)}V96Z`} fill={k ? paper : under} stroke="#8c6656" strokeOpacity=".55" strokeWidth=".55" />;
                })}
              </g>
            );
          })}
        </g>
      )}
      {/* the front board, a little narrower at its foot */}
      {has("front") && (
        <g>
          <path d="M12 84.500Q12 80.500 16 80.500H160Q164 80.500 164 84.500L160.500 134Q160.200 139 155 139H21Q15.800 139 15.500 134Z" fill="#16203a" opacity=".22" transform="translate(0 -3)" />
          <path d="M11 85Q11 81 15 81H161Q165 81 165 85L161.300 134.500Q161 140 155.500 140H20.500Q15 140 14.700 134.500Z" fill="url(#front)" stroke={LINEN.line} strokeWidth="1.500" />
          <path d="M11 85Q11 81 15 81H161Q165 81 165 85L161.300 134.500Q161 140 155.500 140H20.500Q15 140 14.700 134.500Z" fill="url(#weave)" />
          <path d="M13.500 84.500Q14 83 16 83H160.500" fill="none" stroke={LINEN.glint} strokeWidth="1.200" strokeLinecap="round" opacity=".75" />
          <path d="M17 90Q17 88 19 88H157Q159 88 159 90L156 131.500Q155.800 134 153 134H23Q20.200 134 20 131.500Z" fill="none" stroke={LINEN.glint} strokeWidth=".9" strokeDasharray="3.200 2.500" strokeLinecap="round" opacity=".62" />
          {/* brass corners */}
          {[1, -1].map((s) => (
            <g key={s} transform={s < 0 ? "translate(176 0) scale(-1 1)" : undefined}>
              <path d="M13.900 124 14.700 134.500Q15 140 20.500 140H33.500Q31.500 133 26.500 131 21.500 129 21 126.500 20 122.500 13.900 124Z" fill="url(#brass)" stroke={BRASS.line} strokeWidth=".95" />
              <circle cx="20.300" cy="134.300" r="1.250" fill={BRASS.deep} /><circle cx="19.900" cy="133.900" r=".5" fill={BRASS.glint} />
            </g>
          ))}
          {/* the clasp: a strap of the same linen from the lid, a red heart that closes on it */}
          <circle cx="88.800" cy="110.500" r="17.500" fill="#16203a" opacity=".22" />
          <circle cx="88" cy="109" r="16.500" fill="url(#brass)" stroke={BRASS.line} strokeWidth="1.100" />
          <circle cx="88" cy="109" r="13.300" fill={paper} stroke={BRASS.line} strokeWidth=".8" />
          <path d="M77.500 104.500A11.500 11.500 0 0 1 84.500 98" fill="none" stroke="#fff" strokeWidth="1.400" strokeLinecap="round" opacity=".8" />
          <g transform="translate(88 110) scale(.92)">
            <path d={HEART} fill={RUBY.deep} opacity=".35" transform="translate(.8 1.300)" />
            <path d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth="1.250" />
            <path d="M-8-4.500A3.400 3.400 0 0 1-4.800-7.400" fill="none" stroke={RUBY.glint} strokeWidth="1.700" strokeLinecap="round" />
          </g>
        </g>
      )}
      {part === "shut" && (
        <g>
          <path d="M8.500 70Q8.500 64 14.500 64H161.500Q167.500 64 167.500 70V82.500Q167.500 86 164 86H12Q8.500 86 8.500 82.500Z" fill="url(#front)" stroke={LINEN.line} strokeWidth="1.500" />
          <path d="M8.500 70Q8.500 64 14.500 64H161.500Q167.500 64 167.500 70V82.500Q167.500 86 164 86H12Q8.500 86 8.500 82.500Z" fill="url(#weave)" />
          <path d="M12 69.500Q12.500 66.200 16 66.200H161" fill="none" stroke={LINEN.glint} strokeWidth="1.300" strokeLinecap="round" opacity=".8" />
          <path d="M13 81.500H163" fill="none" stroke={LINEN.glint} strokeWidth=".9" strokeDasharray="3.200 2.500" strokeLinecap="round" opacity=".62" />
        </g>
      )}
    </g>
  );
}
