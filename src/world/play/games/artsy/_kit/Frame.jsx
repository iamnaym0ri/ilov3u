// The making games in the frame every solo game shares (_solo/Solo.jsx). Opened as a game for two (`gift`) the frame round it is
// the one for two, so here only the look comes along, not the header.
import { useCallback, useEffect, useRef, useState } from "react";
import Solo, { Card, Quiet } from "../../_solo/Solo.jsx";
import "./kit.css";

export function Frame({ gift, className = "", ground, game, rules, status, bests = false, best = 0, children, ...rest }) {
  if (!gift)
    return (
      <Solo game={game} className={`mk ${className}`.trim()} ground={ground} rules={rules} status={status} bests={bests} best={best} {...rest}>
        {children}
      </Solo>
    );
  return (
    <div className={`solo mk mk--two ${className}`.trim()} data-game={game} data-ground={ground}>
      <div className="solo-stage">{children}</div>
    </div>
  );
}

/** A card from the bottom with more on it than fits: a head with "done" in it, and a middle that scrolls. */
export function Sheet({ open, title, onClose, done = "done", children, className = "" }) {
  return (
    <Card open={open} onClose={onClose} label={title} className={`mk-sheet ${className}`.trim()}>
      <header className="mk-sheet__head">
        <h2>{title}</h2>
        <Quiet onClick={onClose}>{done}</Quiet>
      </header>
      <div className="mk-sheet__body">{children}</div>
    </Card>
  );
}

/** One line that says it's done ("in your gallery"), and goes again. */
export function useNote(ms = 2400) {
  const [note, setNote] = useState(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const say = useCallback(
    (text) => {
      clearTimeout(timer.current);
      setNote({ text, key: Date.now() });
      timer.current = setTimeout(() => setNote(null), ms);
    },
    [ms],
  );
  return [note, say];
}
export const Note = ({ note }) => (
  <p className="mk-note" role="status" aria-live="polite">
    {note && <span key={note.key}>{note.text}</span>}
  </p>
);

/** Stars earned, out of three. */
export const Stars = ({ n, of = 3, size = 17 }) => (
  <span className="mk-stars" role="img" aria-label={`${n} ${n === 1 ? "star" : "stars"}`}>
    {Array.from({ length: of }, (_, i) => (
      <svg key={i} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" data-on={i < n || undefined} style={{ "--i": i }}>
        <path d="M12 2.600c1 0 2.300 4.700 3.200 5.400s5.700.8 6 1.800-3.700 3.700-4 4.800 1.200 5.700.4 6.300S12.900 18.200 12 18.200s-4.800 3.300-5.600 2.700.7-5.200.4-6.300-4.300-3.800-4-4.800 5.100-1.100 6-1.800S11 2.600 12 2.600Z" />
      </svg>
    ))}
  </span>
);
