import { Painted } from "../../../games/_solo/paint.jsx";
import { EnvelopeArt, EnvelopeBackArt, EnvelopeFlapArt, EnvelopeOpenArt, SealArt } from "./wraps.jsx";

const FREE = { width: null, height: null }; // (gift.css says how large)
const Layer = ({ id, y, h, className = "", children }) => <Painted now id={`gift:${id}`} box={[14, y, 312, h]} width={312} className={`qzg__layer ${className}`} style={{ ...FREE, top: `${y / 4}%`, height: `${h / 4}%` }}>{children}</Painted>;

// A lavender envelope with a red wax seal (wraps.jsx). Opening: the seal goes, the flap folds back and the card slides up out of it.
export default function QuizGift({ count = 1, open }) {
  return (
    <span className="qzg" data-open={open || undefined}>
      <Layer id="envelope:in" y={172} h={208}><EnvelopeBackArt /></Layer>
      <span className="qzg__back"><Layer id="envelope:open" y={58} h={126}><EnvelopeOpenArt /></Layer></span>
      <span className="qzg__card">
        <small>how well do you</small>
        <b>know me?</b>
        <i>{count === 1 ? "one question" : `${count} questions`}</i>
      </span>
      <Layer id="envelope" y={188} h={192}><EnvelopeArt /></Layer>
      <span className="qzg__flap"><Layer id="envelope:flap" y={172} h={146}><EnvelopeFlapArt /></Layer></span>
      <span className="qzg__seal"><Painted now id="gift:seal" box={[0, 0, 80, 80]} width={76} className="qzg__wax" style={FREE}><SealArt /></Painted></span>
    </span>
  );
}
