// Placeholder mascot: a plain round buddy whose face follows `expression`. The source app's
// character art did not come over; the real mascot arrives with the companion work in phase 7.
const MOUTHS = {
  smile: "M24 38 Q32 45 40 38",
  happy: "M22 36 Q32 48 42 36",
  sparkle: "M22 36 Q32 48 42 36",
  smug: "M25 39 Q34 43 40 37",
  deadpan: "M25 40 L39 40",
  ew: "M24 41 Q32 36 40 41",
  sad: "M24 42 Q32 35 40 42",
  sleepy: "M28 40 Q32 42 36 40",
  surprised: "M30 40 a2 3 0 1 0 4 0 a2 3 0 1 0 -4 0",
};

export default function MascotMascot({ expression = "smile", size = 96, onPoke, reactionKey }) {
  const mouth = MOUTHS[expression] ?? MOUTHS.smile;
  const sleepy = expression === "sleepy";
  const face = (
    <svg className="mascot__svg" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" key={reactionKey}>
      <circle cx="32" cy="34" r="26" fill="var(--theme-soft, #efe7fb)" stroke="var(--theme-accent, #8a6bbf)" strokeWidth="2.5" />
      {sleepy ? (
        <path d="M20 30 h8 M36 30 h8" stroke="#3b3346" strokeWidth="2.5" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="24" cy="30" r="3" fill="#3b3346" />
          <circle cx="40" cy="30" r="3" fill="#3b3346" />
        </>
      )}
      <path d={mouth} fill="none" stroke="#3b3346" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
  if (!onPoke) return <span className="mascot">{face}</span>;
  return (
    <button type="button" className="mascot" onClick={onPoke} aria-label="Say hi">
      {face}
    </button>
  );
}
