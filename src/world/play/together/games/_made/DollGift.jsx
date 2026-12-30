import { DollPicture } from "../../../games/artsy/paper-doll/Doll.jsx";
import { Painted, Still } from "../../../games/_solo/paint.jsx";
import { Case, CaseDoor, CaseTie } from "./dollCase.jsx";

// A look, in a small painted wardrobe: two doors held shut by a silk ribbon round the knobs. Opening pulls the bow, the doors
// swing out and whoever's in there steps forward into the light.
const FILL = { width: "100%", height: "100%" };
export default function DollGift({ look, open }) {
  return (
    <span className="wdg" data-open={open || undefined}>
      <Still id="wdg-case" box={[0, 0, 340, 400]} width={340} style={FILL} className="wdg__case"><Case /></Still>
      <span className="wdg__in">
        {look?.look && <DollPicture look={look.look} backdrop={look.backdrop ?? "room"} box={[-30, 16, 300, 374.600]} width={256} style={FILL} label={look.text || "a look"} />}
        <i className="wdg__dark" />
      </span>
      <Door side="l" />
      <Door side="r" />
      <Painted id="wdg-tie" box={[120, 190, 100, 90]} width={100} className="wdg__tie" style={{ width: "29.412%", height: "22.500%" }}><CaseTie /></Painted>
      {look?.text && <span className="wdg__name" data-long={look.text.length > 20 || undefined}><Accents>{look.text}</Accents></span>}
    </span>
  );
}
const Door = ({ side }) => (
  <span className={`wdg__door wdg__door--${side}`} aria-hidden="true">
    <Painted id="wdg-door" box={[0, 0, 128, 318]} width={128} style={FILL}><CaseDoor /></Painted>
  </span>
);
/** The hand font has no é, and it falls out of the line: an older gift can still be called "café shift". Its accent is drawn on. */
const Accents = ({ children }) => String(children).split(/(é)/).map((part, i) => (part === "é" ? <span key={i} className="wdg__e" role="img" aria-label="é">e</span> : part));
