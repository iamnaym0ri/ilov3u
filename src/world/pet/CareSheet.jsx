// Its own sheet: how it is, everything somebody can do for it, who did what, and the few things that are only for this phone.
import { useEffect, useRef, useState } from "react";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { haptic } from "../../lib/native.js";
import { NAME_MAX, cleanName, daysWith, stateWords, tagText, whenWords } from "../../lib/pet.js";
import { wearWords } from "../../lib/petWear.js";
import PetStage from "./PetStage.jsx";
import Room from "./Room.jsx";
import Wardrobe, { WearPicture } from "./Wardrobe.jsx";
import { Needs } from "./needs.jsx";
import { IDLES } from "./live/idle.js";
import { allDone, breedWords, daysWords } from "./words.js";
import { askPet, setPetHere, useCare, usePetHere } from "./usePet.js";

export default function CareSheet(props) {
  return (
    <EditSheet open={props.open} doneOnly title={props.name} subtitle={`${breedWords(props.pet)} · ${daysWords(daysWith(props.pet, props.now))}`} onClose={props.onClose}>
      <Care {...props} />
    </EditSheet>
  );
}

function Care({ pet, cares, how, name, collar, now, partner, onClose, onFilm }) {
  const care = useCare();
  const here = usePetHere();
  const stage = useRef(null);
  const [text, setText] = useState(name);
  // What it's trying on: saved once, when it's chosen or the sheet is shut (each save goes to the other phone).
  const [trying, setTrying] = useState(null);
  const worn = useRef(null);
  worn.current = trying && trying !== collar ? trying : null;
  const wearIt = () => worn.current && care("collar", worn.current);
  useEffect(() => () => void (worn.current && care("collar", worn.current)), [care]);
  useEffect(() => setText(name), [name]);
  const life = () => stage.current?.life();
  const later = useRef(0);
  useEffect(() => () => clearInterval(later.current), []);

  const doIt = (did) => {
    const one = life();
    haptic("light");
    if (did === "fed" || did === "water") {
      const full = !care(did);
      if (did === "fed") one?.feed(full);
      else one?.water(full);
    }
    if (did === "stroked") {
      // As if a finger went over its back.
      clearInterval(later.current);
      let n = 0;
      const go = () => {
        const at = life();
        if (!at || ++n > 22) return clearInterval(later.current);
        at.stroke(at.x + Math.sin(n / 3.2) * 16, at.y - 46 * at.scale);
      };
      go();
      later.current = setInterval(go, 90);
      care("stroked");
    }
    if (did === "played") {
      if (!here.basket && !how.gone && document.querySelector(".pt-layer")) {
        onClose();
        setTimeout(() => askPet("play"), 380);
      } else if (one) {
        care("played");
        one.nook = false;
        one.run("toy", IDLES[one.cat ? "yarn" : "ball"].run(one));
      }
    }
  };
  const saveName = () => {
    const next = cleanName(text);
    if (next && next !== name) care("name", next);
    else setText(name);
  };
  const done = allDone(cares, name, partner).slice(0, 3);
  const weak = how.body === "weak" || how.body === "curled";
  const wears = trying ?? collar;
  const room = (
      <Room collar={wears}>
        <p className="pt-room__say" aria-live="polite">
          {stateWords(how, now)}
        </p>
        <PetStage ref={stage} breed={pet.breed} name={name} collar={wears} how={how} tall={168} scale={1.02} foot={20} label={`${name}, your ${breedWords(pet)}, ${stateWords(how, now)}. double tap to say hello`} onStroke={() => care("stroked")} />
      </Room>
  );
  if (trying !== null)
    return (
      <div className="pt-sheet pt-sheet--wear" ref={toTop}>
        {room}
        <Wardrobe value={trying} name={name} species={pet.species} onPick={setTrying} />
        <button type="button" className="pt-go" onClick={() => (haptic("light"), wearIt(), setTrying(null))}>
          {trying === collar ? "back" : `${name} loves it`}
        </button>
      </div>
    );
  return (
    <div className="pt-sheet">
      {room}
      <Needs how={how} name={name} onDo={doIt} off={weak ? "play" : null} />
      <p className="pt-small">
        once a day keeps {name} well. twice a day, and {name} shines.
      </p>
      {done.length > 0 && (
        <ul className="pt-did">
          {done.map((one) => (
            <li key={one.did}>
              <span>{one.words}</span>
              <span>{whenWords(one.at, now)}</span>
            </li>
          ))}
        </ul>
      )}
      {!here.basket && !weak && (
        <div className="pt-row">
          <span>on this page</span>
          <span className="pt-two" role="group" aria-label={`tell ${name}`}>
            {[["sit", "sit", true], ["come", "come", false]].map(([what, words, stays]) => (
              <button key={what} type="button" aria-pressed={Boolean(here.stays) === stays} onClick={() => (haptic("selection"), setPetHere({ stays }), askPet(what), stays ? life()?.run("sit", sitHere(life())) : null)}>
                {words}
              </button>
            ))}
          </span>
        </div>
      )}
      <button type="button" role="switch" aria-checked={Boolean(here.basket)} className="pt-row" onClick={() => (haptic("selection"), setPetHere({ basket: !here.basket }))}>
        <span>
          stay in the basket
          <small>only on this phone</small>
        </span>
        <span className={`us-switch${here.basket ? " is-on" : ""}`} aria-hidden="true" />
      </button>
      <label className="pt-row">
        <span>name</span>
        <input value={text} maxLength={NAME_MAX * 2} autoCapitalize="none" autoCorrect="off" enterKeyHint="done" onChange={(event) => setText(event.target.value)} onBlur={saveName} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} />
      </label>
      <button type="button" className="pt-row pt-row--wear" onClick={() => (haptic("light"), setTrying(collar))}>
        <span>
          collar and tag
          <small>{wearWords(collar)}</small>
        </span>
        <WearPicture wear={collar} tag={tagText(name)} width={76} tall={48} scale={1.7} lift={10} />
      </button>
      {how.where.home > 0 && (
        <button type="button" className="pt-row" onClick={onFilm}>
          <span>
            the day {name} came home
            <small>{whenWords(how.where.home, now).replace(/^on |^at .*/, (w) => (w.startsWith("at") ? "today" : ""))}</small>
          </span>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5.600v12.800c0 .8.900 1.300 1.600.900l10-6.400c.6-.4.6-1.400 0-1.800l-10-6.400c-.7-.4-1.600.100-1.600.900Z" fill="var(--primary-ink)" />
          </svg>
        </button>
      )}
    </div>
  );
}
/** The pet that tries it on is up there. */
// (Only the sheet's own page: scrollIntoView moves the hidden frame around it too, and the heading ends under the clock.)
const toTop = (node) => {
  const body = node?.closest(".edit-sheet__body");
  if (body) body.scrollTop = 0;
};
function* sitHere(l) {
  yield* l.pose("sit");
  l.watchYou();
  l.wag(0.6);
  yield 1400;
  l.wag(0);
}
