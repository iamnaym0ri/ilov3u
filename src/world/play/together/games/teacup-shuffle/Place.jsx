// Where the tray stands: a tea table under a window, the same tea as in the game alone (its window, jug and biscuits: porcelain.jsx).
// While the cups are on their way to somebody's door it's out of the picture.
import { Still } from "../../../games/_solo/paint.jsx";
import { TeaThings } from "../../../games/luck/cups/Place.jsx";
import { WindowArt } from "../../../games/luck/cups/porcelain.jsx";
import { useCloth } from "../_tables/cloth.jsx";
import "./place.css";

const FREE = { width: null, height: null }; // (place.css says how large)

export default function TeaRoom({ duo, state }) {
  const away = state === "play" && duo.view?.making;
  const dark = document.documentElement.dataset.scheme === "dark";
  const cloth = useCloth("blue");
  return (
    <div className="bo-tearoom" data-away={away || undefined} style={cloth}>
      <div className="bo-tearoom__wall">
        <Still id={`duo:tea:window:${dark}`} box={[0, 0, 300, 214]} width={300} className="bo-tearoom__window" style={FREE}><WindowArt dark={dark} /></Still>
      </div>
      <div className="bo-tearoom__table">
        <span className="bo-tearoom__light" />
        <TeaThings />
      </div>
    </div>
  );
}
