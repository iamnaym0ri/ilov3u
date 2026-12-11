import { useCheckin } from "../../lib/days.js";
import { useDailyStyle } from "../../shared/DailyStyle.jsx";

// Partner A's little corner, as a small chip at the right of home's header (the wordmark sits on
// the left; in the website it floats bottom-left). It shows today's check-in at a glance (how partner A
// feels, partner A's address, partner A's social battery and since when) and opens the same check-in sheet, where
// everything else lives. Styled in WorldShell.css, because the header is the shell's.
export default function CornerWidget() {
  // On partner B's phone (readOnly) it's partner A's corner: partner B can look, never change it.
  const { current, since, open, editing, allowed, readOnly } = useDailyStyle();
  // The same cached check-in DailyStyle loads, for the battery's words.
  const mood = useCheckin("mine", { enabled: allowed });
  if (!allowed) return null;
  const level = current ? mood.data?.energyLevels?.[current.energy] : null;
  const feeling = current?.feeling;
  // Two short lines that fit the header at any width: how partner A feels on top, then partner A's battery, how
  // partner A is presenting and partner A's address (and since when, if it's from another day).
  const headline = current ? (feeling ? feeling.label : current.label).toLowerCase() : readOnly ? "not yet ♡" : "check in ♡";
  const detail = current ? [feeling ? current.label.toLowerCase() : null, current.address?.label, since].filter(Boolean).join(" · ") : readOnly ? "your partner’s little corner" : "your little corner";
  const spoken = current
    ? `${readOnly ? "your partner’s" : "your"} little corner: ${[feeling?.label, current.label, current.address?.label, level?.label, since].filter(Boolean).join(", ")}. ${readOnly ? "tap to look" : "tap to change it"}`
    : readOnly
      ? "your partner’s little corner: no check-in yet. tap to look"
      : "your little corner: how’s the world feeling? tap to check in";
  return (
    <button
      type="button"
      className="home-corner"
      onClick={open}
      aria-haspopup="dialog"
      aria-expanded={editing}
      aria-label={spoken}
      data-empty={!current || undefined}
    >
      <span className="home-corner__face" aria-hidden="true">
        {feeling?.emoji ?? (current ? <span className="home-corner__kaomoji">{current.face}</span> : "♡")}
      </span>
      <span className="home-corner__text" aria-hidden="true">
        <strong>{headline}</strong>
        <span className="home-corner__meta">
          {current && <Battery energy={current.energy} />}
          <span className="home-corner__detail">{detail}</span>
        </span>
      </span>
    </button>
  );
}

function Battery({ energy }) {
  return (
    <span className="home-corner__battery" data-energy={energy}>
      {[0, 1, 2, 3, 4].map((i) => (
        <i key={i} data-lit={i <= energy || undefined} />
      ))}
    </span>
  );
}
