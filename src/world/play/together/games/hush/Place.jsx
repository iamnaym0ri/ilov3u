// The room under the shelf the two of them sit on: papered with little moons in the evening, and once they sit down to play the light
// goes out and there's only the table, in the dark. The window, the candles and the racks are the game's own.
import "./hush.css";

export default function NightRoom({ state }) {
  const lit = state === "lobby" || state === "making";
  return (
    <div className="bo-hu-room">
      <div className="bo-hu-room__night" />
      <div className="bo-hu-room__evening" data-out={!lit || undefined}>
        <svg>
          <defs>
            <pattern id="bo-hu-moons" width="92" height="84" patternUnits="userSpaceOnUse">
              <path d="M24 14a9 9 0 1 0 9 12 7.5 7.5 0 0 1-9-12Z" />
              <path d="M70 52l1.8 4.6 4.6 1.8-4.6 1.800L70 64.800l-1.8-4.6-4.6-1.8 4.6-1.800Z" />
              <circle cx="66" cy="16" r="2" />
              <circle cx="22" cy="64" r="2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#bo-hu-moons)" />
        </svg>
      </div>
    </div>
  );
}
