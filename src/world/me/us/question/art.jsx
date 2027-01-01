// The daily question's own drawings: the heart in two halves that fit each other (lavender and red, as in our logo:
// this person's on the left, the partner's on the right), the pencil, a folded paper's crease.

const LEFT = "M24 11.500C30.500 19 17.500 27.500 24 40.500C23.200 40.500 4.500 29.200 4.500 15.800A10.200 10.200 0 0 1 24 11.500Z";
const RIGHT = "M24 11.500C30.500 19 17.500 27.500 24 40.500C24.800 40.500 43.500 29.200 43.500 15.800A10.200 10.200 0 0 0 24 11.500Z";

/** One half: filled once its person has answered, else only where it will be. */
const HalfHeart = ({ side, on }) => (
  <span className={`dq-half dq-half--${side}`} data-on={on || undefined}>
    <svg viewBox="0 0 48 46" aria-hidden="true" focusable="false">
      <path className="dq-half__edge" d={side === "left" ? LEFT : RIGHT} />
      <path className="dq-half__fill" d={side === "left" ? LEFT : RIGHT} />
      {side === "left" ? <path className="dq-half__shine" d="M9.600 15.600A5.400 5.400 0 0 1 13.400 10.600" /> : null}
    </svg>
  </span>
);

/** The seal that holds the folded card shut: two halves, one from each of them. */
export const Seal = ({ mine, theirs }) => (
  <span className="dq-seal" aria-hidden="true">
    <span className="dq-seal__beat">
      <HalfHeart side="left" on={mine} />
      <HalfHeart side="right" on={theirs} />
    </span>
  </span>
);

export const Pencil = () => (
  <svg className="dq-pencil" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true" focusable="false">
    <g transform="rotate(45 22 22)">
      <path d="M18.500 4.500h7v5h-7z" fill="#e98a97" />
      <path d="M18.500 9h7v3h-7z" fill="#d9c6a6" />
      <path d="M18.500 12h7v18h-7z" fill="#f2b84b" />
      <path d="M23.200 12h2.300v18h-2.300z" fill="#d9962f" />
      <path d="M18.500 30h7L22 38.500z" fill="#f7e2c3" />
      <path d="M20.700 35.300h2.600L22 38.500z" fill="#46152a" />
      <path d="M18.500 6a1.500 1.500 0 0 1 1.500-1.500h4A1.500 1.500 0 0 1 25.500 6v24L22 38.500 18.500 30Z" fill="none" stroke="#46152a" strokeWidth="1.500" strokeLinejoin="round" />
    </g>
  </svg>
);

export const Heart = ({ size = 20 }) => (
  <svg className="dq-heart" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 20.200S3.200 15 3.200 8.900A4.800 4.800 0 0 1 12 6.300a4.800 4.800 0 0 1 8.800 2.600c0 6.100-8.800 11.300-8.800 11.300Z" />
  </svg>
);
/** A box with a heart over it: into our memories, as in the question game (../../../play/ask/parts.jsx). */
export const Keep = () => (
  <svg className="dq-keep__mark" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M4.200 12.500v5.700a2 2 0 0 0 2 2h11.600a2 2 0 0 0 2-2v-5.700" />
    <path className="dq-keep__heart" d="M12 15.200S6.600 12 6.600 8.100A3 3 0 0 1 12 6.400a3 3 0 0 1 5.400 1.700c0 3.900-5.400 7.100-5.400 7.100Z" />
  </svg>
);
export const Reply = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9.500 6 4 11.500 9.500 17M4.500 11.500H14c3.600 0 6 2.400 6 6.500" />
  </svg>
);
export const Go = ({ back = false }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={back ? "M15 5.500 8.500 12 15 18.500" : "M9 5.500 15.500 12 9 18.500"} />
  </svg>
);

/** Two arrows that chase each other: another one, please. */
export const Turn = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M4.5 11A7.6 7.6 0 0 1 18 7.4L20.5 10M20.5 4.5V10H15M19.5 13A7.6 7.6 0 0 1 6 16.6L3.5 14M3.5 19.5V14H9" />
  </svg>
);
