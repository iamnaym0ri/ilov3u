// The question game on the play page (round 14), right after the sketchbook: the box with the seven decks, lid up, and beside it
// the card that comes next, face up already. The card is the way in: one tap, and it's the one they answer. Whatever there is to
// say is said on it, once: theirs is in too, or it's their turn. "see all" is the box's own page (AskPage.jsx).
import { useRef } from "react";
import { questionOf, useAsk } from "../../../lib/useAsk.js";
import { useResting } from "../../../shared/resting.js";
import { useNight, useWide } from "../../sketchbook/art.jsx";
import { Painted } from "../games/_solo/paint.jsx";
import { BOX, BoxArt } from "./boxArt.jsx";
import { DECKS, asked, sizeOf, toned } from "./sets.js";
import { Go, Who, useTwo } from "./parts.jsx";
import "./ask.css";

/** What's written on the small card. */
function Lead({ question, note = null }) {
  const { set, words, a, b } = question, text = set === "tt" ? `${a} or ${b}?` : set === "wr" ? `${a}, or ${b}?` : set === "ml" ? `${words}?` : words;
  return (
    <>
      <small>{note ?? DECKS[set].lead ?? DECKS[set].name}</small>
      <strong data-size={sizeOf(text.length)}>{text}</strong>
    </>
  );
}

/** `onPlay(set)`: a sitting ("mix", "waiting", "news"). `onAll()`: the page. */
export default function AskSection({ onPlay, onAll }) {
  const root = useRef(null), wide = useWide(root), dark = useNight(), two = useTwo();
  const { ready, waiting, theirTurn, first, news, here } = useAsk();
  useResting(root);
  // One card, one piece of news: what has opened since they looked, else what waits for them, else simply the next one.
  const question = news[0]?.question ?? questionOf(first), them = two.them.short;
  const quiet = here ? [`${them} is here`, "here now"] : theirTurn ? [`waiting for ${them}`, "their turn"] : ["", ""];
  const { line, by, start, set } = news.length ? { line: `${them} answered too`, by: "answered", start: "see", set: "news" } : waiting ? { line: `${them} has answered`, start: "your turn", set: "mix" } : { line: quiet[0], by: quiet[1], start: "play", set: "mix" };
  return (
    <section className="qa-sec qa-cloth" ref={root} aria-labelledby="qa-sec-title">
      <header className="qa-sec__head">
        <h2 id="qa-sec-title">questions</h2>
        <button type="button" className="qa-all" onClick={onAll} aria-label="see all the question decks">see all<Go size={14} /></button>
      </header>
      <div className="qa-scene">
        <button type="button" className="qa-box" onClick={onAll} tabIndex={-1} aria-hidden="true">
          {wide > 0 && <Painted id={`qa-box-${dark ? "d" : "l"}`} box={BOX} width={Math.round(wide * 0.5)} now><BoxArt dark={dark} /></Painted>}
        </button>
        {!ready ? null : question ? (
          <button type="button" className="qa-out" style={toned(question.set)} onClick={() => onPlay(set)} aria-label={`${asked(question)} ${line ? `${line}. ` : ""}${start}`}>
            <span className="qa-out__paper">
              <Lead question={question} />
              <span className="qa-out__foot">
                {line && <span className="qa-out__by"><Who one={two.them} size={26} ring={false} />{by && <span>{by}</span>}</span>}
                <i className="qa-pill">{start}</i>
              </span>
            </span>
          </button>
        ) : (
          <button type="button" className="qa-out" style={toned("mix")} onClick={onAll}>
            <span className="qa-out__paper">
              <small>every single one</small>
              <strong data-size="m">you two went through the whole box. look back at what you said</strong>
              <span className="qa-out__foot"><i className="qa-pill">look back</i></span>
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
