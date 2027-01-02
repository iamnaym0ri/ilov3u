// A card with four pictures (round 15): which one would you take, and which one would they? Two taps: my half of the heart goes to
// mine, then theirs to the one I think is theirs. Turned over, each picture has the face of the one who took it, and the card says who
// knew whom. The pictures come from our server and stay on the phone (../../../lib/askPictures.js); where one can't be had right now its
// name stands there instead, and the card works all the same.
import { useEffect, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { usePictures } from "../../../lib/askPictures.js";
import { By, Half } from "./parts.jsx";
import "./four.css";

const PLACES = [1, 2, 3, 4];

/** One of them. Loaded, decoded, and only then shown, so nothing flickers in. */
function Picture({ url, label }) {
  const [there, setThere] = useState(false), image = useRef(null);
  useEffect(() => {
    let gone = false;
    setThere(false);
    if (!url) return undefined;
    (image.current?.decode?.() ?? Promise.resolve()).then(() => gone || setThere(true), () => {});
    return () => { gone = true; };
  }, [url]);
  return (
    <span className="qa-four__pic" data-there={there || undefined}>
      <span className="qa-four__name" aria-hidden="true">{label}</span>
      {url && <img ref={image} src={url} alt="" decoding="async" draggable="false" />}
    </span>
  );
}

/**
 * The side with the question. `mine`: what was given already ({ takes, guess }) or null; `onGive({ takes, guess }, element)`. Until the
 * card turns over one may think again: a tap begins anew.
 */
export function Four({ question, two, mine = null, aloud = false, thinking = false, theirs = false, onGive }) {
  const { urls } = usePictures(question.pictures), them = two.them.short;
  const [takes, setTakes] = useState(mine?.takes ?? null);
  const [guess, setGuess] = useState(mine?.guess ?? null);
  const step = takes && !guess ? "them" : takes ? "done" : "me";
  const tap = (place, event) => {
    if (step === "them") {
      setGuess(place);
      onGive({ takes, guess: place }, event.currentTarget);
      return;
    }
    haptic("light");
    setTakes(place);
    setGuess(null);
  };
  const says = step === "me" ? "which one’s yours?" : step === "them" ? `and which would ${them} take?` : `${them}’s, you think`;
  return (
    <div className="qa-four" data-step={aloud ? undefined : step}>
      {!aloud && (
        <p className="qa-four__ask" role="status">
          <span className="qa-four__half" data-thinking={thinking || undefined} aria-hidden="true"><Half whose={step === "me" ? "me" : "them"} on={step !== "done" || theirs} key={step} /></span>
          <span key={says}>{says}</span>
        </p>
      )}
      <div className="qa-four__grid">
        {PLACES.map((place) => {
          const label = question.labels[place - 1], inside = (
            <>
              <Picture url={urls?.[place - 1]} label={label} />
              <span className="qa-four__given" aria-hidden="true">
                {takes === place && <Half whose="me" />}
                {guess === place && <Half whose="them" />}
              </span>
            </>
          );
          return aloud ? <div key={place} className="qa-four__one" role="img" aria-label={label}>{inside}</div> : (
            <button key={place} type="button" className="qa-four__one" data-mine={takes === place || undefined} data-guess={guess === place || undefined}
              aria-label={`${label}${takes === place ? ", yours" : ""}${guess === place ? `, ${them}’s, you think` : ""}`} onClick={(event) => tap(place, event)}>{inside}</button>
          );
        })}
      </div>
    </div>
  );
}

/** The side with both answers: each face on what it took, and a small mark where somebody thought wrong. */
export function FourSaid({ card, two }) {
  const { question, mine, theirs } = card, { urls } = usePictures(question.pictures), them = two.them.short;
  const both = [["me", mine], ["them", theirs]];
  return (
    <div className="qa-four" data-said="">
      <div className="qa-four__grid">
        {PLACES.map((place) => {
          const label = question.labels[place - 1], took = both.filter(([, said]) => said.takes === place);
          // (What I had guessed for them, and they for me, where it was another one.)
          const thought = [mine.guess === place && theirs.takes !== place && "you guessed", theirs.guess === place && mine.takes !== place && `${them} guessed`].filter(Boolean);
          return (
            <div key={place} className="qa-four__one" data-took={took.length || undefined} role="img" aria-label={[label, ...took.map(([who]) => (who === "me" ? "you took it" : `${them} took it`)), ...thought].join(", ")}>
              <Picture url={urls?.[place - 1]} label={label} />
              {took.length > 0 && <span className="qa-side__by">{took.map(([who]) => <By key={who} who={who} two={two} />)}</span>}
              {!took.length && thought.length > 0 && <span className="qa-four__thought">{thought.length === 2 ? "you both guessed" : thought[0]}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
