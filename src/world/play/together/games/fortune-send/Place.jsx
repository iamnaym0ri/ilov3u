// The stall the fortunes come from, as in the game alone: its awning hangs from the shelf the two of them sit on, slips are tied to the
// red line, and the cookie's plate stands on the counter. While the cookie is on its way to somebody's door it's out of the picture.
import { Awning, Tied } from "../../../games/luck/fortune/art.jsx";
import { useCounter } from "../_tables/parts.jsx";
import "./place.css";

const SLIPS = [[7, 0, -5], [16, 1, 4], [25, 2, -3], [76, 0, 5], [85, 2, -4], [94, 1, 3]];

export default function FortuneStall({ duo, state }) {
  const counter = useCounter();
  const away = (state === "play" || state === "done") && duo.view?.making;
  return (
    <div className="bo-stall" data-state={state} data-away={away || undefined}>
      <Awning />
      <div className="bo-stall__line">
        <svg viewBox="0 0 100 24" preserveAspectRatio="none">
          {[0, 1, 2].map((ply) => <path key={ply} d="M-1 1C30 25 70 25 101 1" />)}
        </svg>
        {SLIPS.map(([x, tone, turn]) => (
          <span key={x} style={{ "--x": x, "--turn": `${turn}deg` }}>
            <Tied tone={tone} />
          </span>
        ))}
      </div>
      <div className="bo-stall__top" style={counter} />
      <div className="bo-stall__front" />
    </div>
  );
}
