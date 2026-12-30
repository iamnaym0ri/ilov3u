// A cork wall under the shelf the two of them sit on, with a ledge for the pencil and the spare pins. The question cards are pinned to
// it. While the envelope is on its way to somebody's door it's out of the picture. Drawn in cork-art.jsx.
import { Painted, usePicture } from "../../../games/_solo/paint.jsx";
import { useShelf } from "../_tables/parts.jsx";
import { CorkArt, MemoArt, PencilArt, PhotoArt, night } from "./cork-art.jsx";
import { Pin } from "./Pin.jsx";
import "./place.css";

const FREE = { width: null, height: null }; // (place.css says how large)

export default function CorkWall({ duo, state }) {
  const away = state === "play" && duo.view?.making, dark = night();
  const cork = usePicture(`quiz:cork:${dark}`, <CorkArt dark={dark} />, [0, 0, 180, 180], 180, { soon: true });
  return (
    <div className="bo-cork" data-away={away || undefined} style={{ ...useShelf(), ...(cork && { "--bo-cork": `url("${cork}")` }) }}>
      <div className="bo-cork__wall">
        <span className="bo-cork__note bo-cork__note--a">
          <Painted id="quiz:photo" box={[0, 0, 92, 86]} width={92} className="bo-cork__sheet" style={FREE}><PhotoArt /></Painted>
          <Pin tone="gold" />
        </span>
        <span className="bo-cork__note bo-cork__note--b">
          <Painted id="quiz:memo" box={[0, 0, 78, 81]} width={78} className="bo-cork__sheet" style={FREE}><MemoArt /></Painted>
          <Pin tone="lav" />
        </span>
      </div>
      <div className="bo-cork__ledge">
        <Painted id="quiz:pencil" box={[0, 0, 120, 18]} width={104} className="bo-cork__pencil" style={FREE}><PencilArt /></Painted>
      </div>
    </div>
  );
}
