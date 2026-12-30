// Little original flowers the two word games share (letter garden's plots and blooms, whisper
// grid's petals and cards). Flat SVG, soft colours, each with the deep tone of its own as an outline; `tone` picks the petals' colour.
export const PETAL_TONES = ["#f7a8c4", "#c9b6f2", "#ffd98a", "#ffbfa3", "#a9dcc6"];
const DEEP = ["#a63c66", "#6a4fa8", "#a8762a", "#b3583a", "#3f8a6c"];
const nth = (list, tone) => list[((tone % list.length) + list.length) % list.length];

export function Bloom({ tone = 0, center = "#ffd36e", className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 40 40" aria-hidden="true" focusable="false" stroke={nth(DEEP, tone)} strokeWidth="2.200" strokeLinejoin="round">
      {[0, 72, 144, 216, 288].map((angle) => (
        <path key={angle} d="M20 20C14.500 16.500 11.800 9.500 14.500 5c1.600-2.600 4.300-2.200 5.500 0 1.200-2.200 3.900-2.600 5.500 0C28.200 9.500 25.500 16.500 20 20Z" fill={nth(PETAL_TONES, tone)} transform={`rotate(${angle} 20 21)`} />
      ))}
      <circle cx="20" cy="21" r="5.200" fill={center} stroke="#9a6a1c" />
      <path d="M17.600 20c.5-1.200 1.400-1.900 2.600-2" fill="none" stroke="#fff6d8" strokeWidth="1.700" strokeLinecap="round" />
    </svg>
  );
}

/** A plot's growth: 1 a sprout, 2 a bud, 3+ a small flower. */
export function Growth({ level, tone = 0, className, style }) {
  if (!level) return null;
  if (level >= 3) return <Bloom tone={tone} className={className} style={style} />;
  return (
    <svg className={className} style={style} viewBox="0 0 40 40" aria-hidden="true" focusable="false" stroke="#3d7a45" strokeWidth="2.200" strokeLinejoin="round" strokeLinecap="round">
      <path d="M20 37.500V19" strokeWidth="3" fill="none" />
      <path d="M20 27c-7.500.5-12-4-12.500-10.500C14.500 16 19.500 20 20 27Z" fill="#8fce8a" />
      <path d="M20 24c7 .4 11.300-3.700 11.700-9.700C25 14 20.500 17.600 20 24Z" fill="#b1e2a3" />
      {level >= 2 && <path d="M20 19.500c-4.600 0-6.800-3.200-6.300-7.200.4-3.600 3-6.700 6.300-9 3.300 2.300 5.900 5.400 6.300 9 .5 4-1.700 7.200-6.300 7.200Z" fill={nth(PETAL_TONES, tone)} stroke={nth(DEEP, tone)} />}
    </svg>
  );
}

/** A single petal (whisper grid counts its turns in these). */
export function Petal({ tone = 0, className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 20 32" aria-hidden="true" focusable="false" strokeLinejoin="round" strokeLinecap="round">
      <path d="M10 30.500C3.500 23.500 2 15 3.800 8.400 5.200 4 7.500 1.600 10 1.600s4.800 2.400 6.200 6.800C18 15 16.500 23.500 10 30.500z" fill={nth(PETAL_TONES, tone)} stroke={nth(DEEP, tone)} strokeWidth="1.900" />
      <path d="M8.300 21C7 16.500 7 11.500 8.300 7" stroke="#fff" strokeOpacity="0.65" strokeWidth="1.700" fill="none" />
    </svg>
  );
}
