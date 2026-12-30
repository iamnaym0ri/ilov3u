// Folded monsters' place: the table from above, covered with a big sheet of paper, and the two of them have been scribbling on it with
// wax crayons. In the evening it's the same sheet by lamplight. Drawn in fold-art.jsx; everything lies flat on it (Game.jsx).
import { Still } from "../../../games/_solo/paint.jsx";
import { SheetArt, night } from "./fold-art.jsx";
import "./fold.css";

export default function Place() {
  const dark = night();
  return <Still id={`fold:sheet:${dark}`} box={[0, 0, 414, 896]} width={414} className="fold-place" style={{ width: null, height: null }}><SheetArt dark={dark} /></Still>;
}
