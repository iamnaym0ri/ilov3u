// What it leaves behind: a note in its own scrawl, and its small paw prints on the way out.
const PAW = "M6 12.600c-2.300 0-3.600-1.300-3.600-2.900C2.400 7.900 4 6.700 6 6.700s3.600 1.200 3.600 3c0 1.600-1.300 2.900-3.600 2.900ZM2 6.200C1 6.200.4 5.300.5 4.200c.1-1 .8-1.700 1.600-1.600.9.100 1.500 1 1.400 2.100-.1 1-.7 1.600-1.500 1.500ZM4.600 4c-.9 0-1.400-.9-1.300-2C3.400.9 4 .2 4.800.300c.8.100 1.300.9 1.200 2C5.900 3.300 5.400 4 4.600 4ZM7.500 4c-.8 0-1.300-.7-1.400-1.700C6 1.200 6.500.4 7.300.3c.8-.1 1.400.6 1.500 1.700.1 1.100-.4 2-1.300 2ZM10 6.200c-.8.100-1.400-.5-1.500-1.500-.1-1.100.5-2 1.400-2.100.8-.1 1.500.6 1.600 1.600.1 1.100-.5 2-1.500 2Z";
export const Paw = ({ size = 12, style, className = "" }) => (
  <svg className={className} style={style} width={size} height={size * 1.08} viewBox="0 0 12 13" aria-hidden="true" focusable="false">
    <path d={PAW} fill="currentColor" />
  </svg>
);
/** Away from the basket, left and right in turn, smaller with every step. */
export const Prints = ({ n = 6 }) => (
  <span className="pt-prints" aria-hidden="true">
    {Array.from({ length: n }, (_, k) => (
      <Paw key={k} size={10 - k * 0.7} style={{ left: 8 + k * 14, bottom: (k % 2 ? 9 : 1) + k * 1.2, transform: "rotate(74deg)", opacity: 0.62 - k * 0.08 }} />
    ))}
  </span>
);

/** The note itself: a leaf torn from somewhere, written with a paw. Its words are always these. */
export default function Note({ fresh = false }) {
  return (
    <div className="pt-note" data-fresh={fresh || undefined}>
      <svg className="pt-note__leaf" viewBox="0 0 230 132" aria-hidden="true" focusable="false" preserveAspectRatio="none">
        <path d="M6 9C40 5 84 8 122 6s70-2 101 1c2 26-1 50 1 78-1 14 0 26-2 38-14-3-22 3-34 1s-20-4-32-1-24 4-36 1-22-3-34 1-24 1-36-1-28 3-42-1C4 94 8 66 6 44 5 32 7 20 6 9Z" />
        <path d="M20 40h190M20 70h190M20 100h132" />
      </svg>
      <p>
        <span>gone to look</span> <span>for you two.</span>
      </p>
      <Paw size={30} className="pt-note__paw" />
    </div>
  );
}
