// Where the tray stands: a tea table under a window, the same tea as in the game alone. While the cups are on their way to somebody's
// door it's out of the picture.
import { TeaThings } from "../../../games/luck/cups/Place.jsx";
import "./place.css";

export default function TeaRoom({ duo, state }) {
  const away = state === "play" && duo.view?.making;
  return (
    <div className="bo-tearoom" data-away={away || undefined}>
      <div className="bo-tearoom__wall">
      <svg className="bo-tearoom__window" viewBox="0 0 300 150" aria-hidden="true">
        <rect className="bo-bt-frame" x="34" y="-20" width="232" height="164" rx="10" />
        <rect className="bo-bt-sky" x="46" y="-10" width="208" height="142" rx="3" />
        <circle className="bo-bt-sun" cx="208" cy="34" r="16" />
        <path className="bo-bt-cloud" d="M84 40c0-9 12-12 17-5 5-9 21-6 21 4 9 0 9 11 0 11H86c-10 0-10-10-2-10Z" />
        <path className="bo-bt-hill" d="M46 98c38-24 76-22 104-6 30-16 62-14 104 0v40H46Z" />
        <path className="bo-bt-hill bo-bt-hill--near" d="M46 116c50-14 150-14 208-2v18H46Z" />
        <path className="bo-bt-bars" d="M150-10v142M46 60h208" />
        <path className="bo-bt-bars bo-bt-bars--in" d="M150-10v142M46 60h208" />
        {[0, 1].map((side) => (
          <g key={side} transform={side ? "translate(300 0) scale(-1 1)" : undefined}>
            <path className="bo-bt-cloth" d="M26-20h66c4 40-8 70-40 84 8 22 6 46 2 76H26Z" />
            <path className="bo-bt-fold" d="M46-10c0 34-2 52-8 70M68-10c-2 30-8 48-20 66M38 78c4 20 4 38 2 58" />
            <path className="bo-bt-tie" d="M26 64c12 6 20 6 28 3" />
          </g>
        ))}
        <rect className="bo-bt-sill" x="10" y="136" width="280" height="14" rx="6" />
      </svg>
      </div>
      <div className="bo-tearoom__table">
        <TeaThings />
      </div>
    </div>
  );
}
