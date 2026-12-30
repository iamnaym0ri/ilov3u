// The sitting room wall under the shelf the two of them sit on: papered with little sprigs, a picture either side. The wireless of the
// game stands on its own shelf in front of it.
import "./place.css";

export default function SittingRoom() {
  return (
    <div className="bo-room">
      <svg className="bo-room__paper">
        <defs>
          <pattern id="bo-room-sprigs" width="84" height="96" patternUnits="userSpaceOnUse">
            <g className="bo-room-stem">
              <path d="M21 40c0-7 1-12 0-19M21 33c-4 0-7-2-8-5M21 29c4 0 6-2 7-5" />
              <path d="M63 88c0-7-1-12 0-19M63 81c4 0 7-2 8-5M63 77c-4 0-6-2-7-5" />
            </g>
            <g className="bo-room-bud">
              <circle cx="21" cy="18" r="4" />
              <circle cx="63" cy="66" r="4" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bo-room-sprigs)" />
      </svg>
      <i />
      <span className="bo-room__frame bo-room__frame--a">
        <svg viewBox="0 0 84 96">
          <path className="bo-room-cord" d="M42 2 18 22M42 2l24 20" />
          <rect className="bo-room-wood" x="6" y="20" width="72" height="72" rx="5" />
          <rect className="bo-room-mat" x="15" y="29" width="54" height="54" />
          <path className="bo-room-sky" d="M20 34h44v44H20Z" />
          <circle className="bo-room-moon" cx="50" cy="47" r="7" />
          <path className="bo-room-hill" d="M20 66c10-8 18-8 26-3 7-4 13-4 18-1v16H20Z" />
        </svg>
      </span>
      <span className="bo-room__frame bo-room__frame--b">
        <svg viewBox="0 0 84 96">
          <path className="bo-room-cord" d="M42 2 22 24M42 2l20 22" />
          <ellipse className="bo-room-wood" cx="42" cy="56" rx="33" ry="37" />
          <ellipse className="bo-room-mat" cx="42" cy="56" rx="24" ry="28" />
          <path className="bo-room-leaf" d="M42 74V50M42 66c-7 0-10-4-10-9 6 0 10 3 10 9ZM42 60c6 0 9-3 9-8-5 0-9 3-9 8Z" />
          <circle className="bo-room-bloom" cx="42" cy="46" r="7" />
        </svg>
      </span>
    </div>
  );
}
