// A cork wall under the shelf the two of them sit on, with a ledge for the pencil and the spare pins. The question cards are pinned to
// it. While the envelope is on its way to somebody's door it's out of the picture.
import { Pin } from "./Pin.jsx";
import "./place.css";

export default function CorkWall({ duo, state }) {
  const away = state === "play" && duo.view?.making;
  return (
    <div className="bo-cork" data-away={away || undefined}>
      <div className="bo-cork__wall">
        <svg className="bo-cork__specks">
          <defs>
            <pattern id="bo-cork-specks" width="74" height="66" patternUnits="userSpaceOnUse">
              <path className="bo-cork-dark" d="M8 12l3-1M30 6l2 2M55 15l3 1M18 34l2-2M44 30l3 0M66 40l2 2M6 55l3 1M34 52l2-2M58 60l3 0" />
              <path className="bo-cork-light" d="M20 18l3 1M42 12l2-1M66 26l3 0M30 42l2 1M10 44l2-1M50 46l3 1M22 61l3-1M70 58l2 1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#bo-cork-specks)" />
        </svg>
        <span className="bo-cork__note bo-cork__note--a">
          <svg viewBox="0 0 92 84">
            <rect className="bo-cork-paper" x="2" y="2" width="88" height="80" rx="2" />
            <rect className="bo-cork-sky" x="10" y="10" width="72" height="52" />
            <path className="bo-cork-hill" d="M10 50c18-16 34-16 46-6 10-8 18-8 26-4v22H10Z" />
            <circle className="bo-cork-sun" cx="62" cy="24" r="7" />
          </svg>
          <Pin tone="gold" />
        </span>
        <span className="bo-cork__note bo-cork__note--b">
          <svg viewBox="0 0 78 78">
            <path className="bo-cork-memo" d="M3 3h72v56L58 75H3Z" />
            <path className="bo-cork-fold" d="M75 59H58v16Z" />
            <path className="bo-cork-lines" d="M14 24h44M14 36h38M14 48h26" />
          </svg>
          <Pin tone="lav" />
        </span>
      </div>
      <div className="bo-cork__ledge">
        <svg className="bo-cork__pencil" viewBox="0 0 120 18">
          <path className="bo-cork-wood" d="M14 3 2 9l12 6Z" />
          <path className="bo-cork-lead" d="M6 7 2 9l4 2Z" />
          <rect className="bo-cork-body" x="14" y="3" width="84" height="12" />
          <path className="bo-cork-shine" d="M16 7h80" />
          <rect className="bo-cork-band" x="96" y="3" width="8" height="12" />
          <rect className="bo-cork-rub" x="104" y="3" width="13" height="12" rx="4" />
        </svg>
      </div>
    </div>
  );
}
