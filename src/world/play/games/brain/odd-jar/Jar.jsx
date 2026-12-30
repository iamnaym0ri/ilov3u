// One jar on its shelf: the glass with everything on it, and its cork, which pops out when the jar is found (shelf.jsx draws both).
import { Painted } from "../../_solo/paint.jsx";
import { JarArt, JarCorkArt } from "./shelf.jsx";

const FREE = { width: null, height: null }; // (odd-jar.css says how large)
export default function Jar({ d }) {
  const id = [d.liquid, d.label, d.flip ? "flip" : "", d.ribbon, d.seal, d.dots].join("-");
  return (
    <span className="oj-jar" aria-hidden="true">
      <Painted now id={`jar:${id}`} box={[0, 0, 80, 104]} width={142} style={FREE} className="oj-glass"><JarArt d={d} /></Painted>
      <Painted now id={`jar:cork:${d.cork}`} box={[0, 0, 36, 23]} width={64} style={FREE} className="oj-cork"><JarCorkArt lines={d.cork} /></Painted>
    </span>
  );
}
