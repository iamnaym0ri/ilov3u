// The post office of doodle post on the page: stamps, the postmark, the airmail envelope, their letterbox at the gate, and the thread with
// its two pegs that holds the paper. Drawn in post-art.jsx, painted once; what moves is a part of its own.
import { Painted, PaintedIn, usePicture } from "../../../games/_solo/paint.jsx";
import { PegArt } from "../_tables/wood.jsx";
import { useFibre } from "../_tables/paper.jsx";
import { BoxArt, DeskArt, EnvelopeArt, MarkArt, StampArt, night } from "./post-art.jsx";

const FREE = { width: null, height: null }; // (doodle.css says how large)
const ENVELOPE = [0, 0, 220, 160], BOX = [0, 0, 170, 210];
const soon = { soon: true };

/** The desk and the paper for doodle.css; and the envelope's parts, ready before one opens. */
export function usePost() {
  const dark = night(), paper = useFibre();
  const desk = usePicture(`post:desk:${dark}`, <DeskArt dark={dark} />, [0, 0, 480, 252], 480, soon);
  usePicture("post:envelope:inside", <EnvelopeArt part="inside" />, ENVELOPE, 220);
  usePicture("post:envelope:lining", <EnvelopeArt part="lining" />, ENVELOPE, 220);
  usePicture("post:envelope:front", <EnvelopeArt part="front" />, ENVELOPE, 220);
  usePicture("post:envelope:flap", <EnvelopeArt part="flap" />, ENVELOPE, 220);
  return { ...paper, ...(desk && { "--post-desk": `url("${desk}")` }) };
}

/** A stamp with as many hearts as the word is worth. */
export function Stamp({ tier = "easy", hearts = 1, className = "" }) {
  return <Painted now id={`post:stamp:${tier}:${hearts}`} box={[0, 0, 56, 64]} width={68} className={`doodle-stamp ${className}`.trim()} style={FREE}><StampArt tier={tier} hearts={hearts} /></Painted>;
}

/** The postmark: a ring with a heart in it and its waves. */
export function Postmark({ className = "" }) {
  return <Painted now id="post:mark" box={[0, 0, 122, 60]} width={122} className={`doodle-mark ${className}`.trim()} style={FREE}><MarkArt /></Painted>;
}

const Piece = ({ part }) => <PaintedIn id={`post:envelope:${part}`} box={ENVELOPE}><EnvelopeArt part={part} /></PaintedIn>;
/** An airmail envelope from behind, in two layers: what lies in it stands between them (`part`: "back" with the open flap, "front", or "shut": the whole of it). */
export function Envelope({ part, className = "" }) {
  return (
    <svg className={`doodle-env doodle-env--${part} ${className}`.trim()} viewBox="0 0 220 160" aria-hidden="true">
      {part === "back" && (
        <>
          <Piece part="inside" />
          <g className="doodle-env__open"><Piece part="lining" /></g>
        </>
      )}
      {part !== "back" && (
        <>
          <Piece part="front" />
          <g className="doodle-env__shut"><Piece part="flap" /></g>
        </>
      )}
    </svg>
  );
}

/** Their letterbox: the flag is up when there's post in it. */
export function Letterbox({ name, up = false, full = false, className = "" }) {
  const dark = night(), part = (of) => <PaintedIn id={`post:box:${of}:${dark}`} box={BOX}><BoxArt part={of} dark={dark} /></PaintedIn>;
  return (
    <span className={`doodle-box ${className}`.trim()} data-up={up || undefined} data-full={full || undefined} aria-hidden="true">
      <svg viewBox="0 0 170 210">
        {part("post")}
        <g className="doodle-box__letter">{part("letter")}</g>
        {part("box")}
        <g className="doodle-box__flag">{part("flag")}</g>
      </svg>
      <b>{name}</b>
    </span>
  );
}

export const Peg = () => <Painted now id={`duo:peg:${night()}`} box={[0, 0, 16, 34]} width={16} className="doodle-peg" style={FREE}><PegArt dark={night()} /></Painted>;
/** The thread from side to side, and the pegs that hold a paper's edge on it (`pegs`: how many). */
export function Pegs({ pegs = 2 }) {
  return (
    <span className="doodle-pegs" aria-hidden="true">
      <svg className="doodle-pegs__thread" viewBox="0 0 100 20" preserveAspectRatio="none">
        <path d="M0 3Q50 15 100 3" />
        <path className="doodle-pegs__twist" d="M0 3Q50 15 100 3" />
      </svg>
      {Array.from({ length: pegs }, (_, i) => (
        <Peg key={i} />
      ))}
    </span>
  );
}
