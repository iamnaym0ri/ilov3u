// Little original flowers the two word games share (letter garden's plots and blooms, whisper
// grid's petals and cards). Flat SVG, pastel; `tone` picks the petal colour.
export const PETAL_TONES = ["#f7a8c4", "#c9b6f2", "#ffd98a", "#ffbfa3", "#a9dcc6"];

export function Bloom({ tone = 0, center = "#ffd36e", className, style }) {
  const petal = PETAL_TONES[((tone % PETAL_TONES.length) + PETAL_TONES.length) % PETAL_TONES.length];
  return (
    <svg className={className} style={style} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cx="20" cy="10.5" rx="7.2" ry="9.4" fill={petal} transform={`rotate(${angle} 20 20)`} />
      ))}
      <circle cx="20" cy="20" r="6.2" fill={center} />
      <circle cx="18" cy="18" r="2" fill="#fff" opacity="0.55" />
    </svg>
  );
}

/** A plot's growth: 1 a sprout, 2 a bud, 3+ a small flower. */
export function Growth({ level, tone = 0, className }) {
  if (!level) return null;
  if (level >= 3) return <Bloom tone={tone} className={className} />;
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <path d="M20 37V20" stroke="#7cbf7a" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      <path d="M20 26c-7 0-11-4.5-11-10 6 0 11 3.6 11 10z" fill="#9fd79a" />
      <path d="M20 23c6.5 0 10-4 10-9-5.5 0-10 3.2-10 9z" fill="#b6e3a8" />
      {level >= 2 && <ellipse cx="20" cy="12" rx="5.4" ry="7" fill={PETAL_TONES[((tone % 5) + 5) % 5]} />}
    </svg>
  );
}

/** A single petal (whisper grid counts its turns in these). */
export function Petal({ tone = 0, className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 20 32" aria-hidden="true" focusable="false">
      <path d="M10 31C3 24 1.5 15 3.5 8 5 3.5 7.5 1 10 1s5 2.5 6.5 7C18.5 15 17 24 10 31z" fill={PETAL_TONES[((tone % 5) + 5) % 5]} />
      <path d="M10 28C8 21 8 12 10 5" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}
