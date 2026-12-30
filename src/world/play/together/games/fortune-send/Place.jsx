// The stall the fortunes come from, as in the game alone: its awning hangs from the shelf the two of them sit on, slips are tied to the
// red line, and the cookie's plate stands on the counter. While the cookie is on its way to somebody's door it's out of the picture.
import { Awning, Tied } from "../../../games/luck/fortune/art.jsx";
import "./place.css";

const SLIPS = [[7, 0, -5], [16, 1, 4], [25, 2, -3], [76, 0, 5], [85, 2, -4], [94, 1, 3]];

export default function FortuneStall({ duo, state }) {
  const away = (state === "play" || state === "done") && duo.view?.making;
  return (
    <div className="bo-stall" data-away={away || undefined}>
      <Awning />
      <div className="bo-stall__line">
        <svg viewBox="0 0 100 24" preserveAspectRatio="none">
          <path d="M-1 1C30 25 70 25 101 1" />
        </svg>
        {SLIPS.map(([x, tone, turn]) => (
          <span key={x} style={{ "--x": x, "--turn": `${turn}deg` }}>
            <Tied tone={tone} />
          </span>
        ))}
      </div>
      <div className="bo-stall__top">
        <svg viewBox="0 0 414 120" preserveAspectRatio="none">
          <path d="M-10 30C80 22 170 36 250 28S390 26 424 30M-10 84c70 8 150-4 230 2s140 2 204-4" />
        </svg>
      </div>
      <div className="bo-stall__front" />
    </div>
  );
}
