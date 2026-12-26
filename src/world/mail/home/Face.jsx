// The small round picture of whoever wrote something, or their first letter on their own colour.
export default function Face({ who, mine = false, className = "" }) {
  return (
    <span className={`mail-face ${className}`.trim()} data-mine={mine || undefined} aria-hidden="true">
      {who?.picture ? <img src={who.picture} alt="" draggable="false" /> : <span>{who?.initial || "♡"}</span>}
    </span>
  );
}
