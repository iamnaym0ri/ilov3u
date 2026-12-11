/**
 * Big hand-lettered lines end in a small round ♡ (the hand font draws a large, thin one): pass the
 * text, and a trailing " ♡" is set in the UI font instead.
 */
export default function Soft({ children }) {
  if (typeof children !== "string" || !children.endsWith(" ♡")) return children;
  return (
    <>
      {children.slice(0, -2)}
      <span className="live-heart" aria-hidden="true">
        {" ♡"}
      </span>
    </>
  );
}
