// Its own sheet: how it is, whom it follows around, everything somebody can do for it, who did what, what it wears and where it
// sleeps, and the few things that are only for this phone. Its collars, its beds and the cards that tell how it is have a page each.
import { useCallback, useEffect, useRef, useState } from "react";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { haptic } from "../../lib/native.js";
import { NAME_MAX, cleanName, daysWith, stateWords, tagText, whenWords } from "../../lib/pet.js";
import { BEDS, bedOf, wearWords } from "../../lib/petWear.js";
import PetStage from "./PetStage.jsx";
import Room from "./Room.jsx";
import Wardrobe, { WearPicture } from "./Wardrobe.jsx";
import { Needs } from "./needs.jsx";
import BedShelf from "./home/BedShelf.jsx";
import HowCards from "./home/HowCards.jsx";
import { BedPicture } from "./home/Nook.jsx";
import { Paw } from "./Note.jsx";
import { IDLES } from "./live/idle.js";
import { allDone, breedWords, closeWords, daysWords } from "./words.js";
import { askPet, petHere, setPetHere, useCare, usePetHere } from "./usePet.js";

export default function CareSheet(props) {
  return (
    <EditSheet open={props.open} doneOnly title={props.name} subtitle={`${breedWords(props.pet)} · ${daysWords(daysWith(props.pet, props.now))}`} onClose={props.onClose}>
      <Care {...props} />
    </EditSheet>
  );
}

function Care({ pet, cares, how, name, collar, now, partner, start = null, onClose, onFilm }) {
  const care = useCare();
  const here = usePetHere();
  const stage = useRef(null);
  const [text, setText] = useState(name);
  const bed = bedOf(cares);
  const [page, setPage] = useState(start); // null: the sheet itself, "wear", "bed" or "how"
  // What it's trying, a collar or a bed: saved once, when it's chosen or the sheet is shut (each save goes to the other phone).
  const [trying, setTrying] = useState(null);
  const tries = useRef(null);
  tries.current = trying && trying !== (page === "bed" ? bed : collar) ? [page === "bed" ? "bed" : "collar", trying] : null;
  const keep = useCallback(() => void (tries.current && care(...tries.current)), [care]);
  useEffect(() => keep, [keep]);
  const back = () => {
    haptic("light");
    keep();
    tries.current = null;
    setTrying(null);
    setPage(null);
  };
  const to = (next, what = null) => (haptic("light"), setTrying(what), setPage(next));
  // (Told once: its card doesn't offer it any more.)
  useEffect(() => {
    if (page === "how" && petHere().seen?.how !== pet.id) setPetHere({ seen: { ...petHere().seen, how: pet.id } });
  }, [page, pet.id]);
  useEffect(() => setText(name), [name]);
  const life = () => stage.current?.life();
  const later = useRef(0);
  useEffect(() => () => clearInterval(later.current), []);

  const weak = how.body === "weak" || how.body === "curled";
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
      // (Too tired to play: it lifts its head, and that's all it can do.)
      if (weak) return void one?.tapped();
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
  const wears = page === "wear" ? trying ?? collar : collar;
  const close = closeWords({ cares, how, name, partner, now });
  const room = (
      <Room collar={wears}>
        <p className="pt-room__say" aria-live="polite">
          {stateWords(how, now)}
        </p>
        <PetStage ref={stage} breed={pet.breed} name={name} collar={wears} how={how} tall={168} scale={1.02} foot={20} label={`${name}, your ${breedWords(pet)}, ${stateWords(how, now)}. double tap to say hello`} onStroke={() => care("stroked")} />
      </Room>
  );
  if (page === "wear")
    return (
      <div className="pt-sheet pt-sheet--wear" ref={toTop} key="wear">
        {room}
        <Wardrobe value={wears} name={name} species={pet.species} onPick={setTrying} />
        <button type="button" className="pt-go" onClick={back}>
          {wears === collar ? "back" : `${name} loves it`}
        </button>
      </div>
    );
  if (page === "bed") {
    const lies = trying ?? bed;
    return (
      <div className="pt-sheet" ref={toTop} key="bed">
        <Room collar={collar}>
          <PetStage breed={pet.breed} name={name} collar={collar} how={how} tall={186} scale={1.02} foot={20} enter="basket" bed={{ kind: lies, name: tagText(name), mess: false }} label={`${name} in ${BEDS[lies]}`} onStroke={() => care("stroked")} />
        </Room>
        <BedShelf value={lies} name={name} onPick={setTrying} />
        <p className="pt-small">the same one stands on your page, and on {partner}’s.</p>
        <button type="button" className="pt-go" onClick={back}>
          {lies === bed ? "back" : `${name} sleeps here`}
        </button>
      </div>
    );
  }
  if (page === "how")
    return (
      <div className="pt-sheet" ref={toTop} key="how">
        <HowCards breed={pet.breed} name={name} collar={collar} bed={bed} partner={partner} />
        <button type="button" className="pt-go" onClick={back}>
          back to {name}
        </button>
      </div>
    );
  return (
    <div className="pt-sheet">
      {room}
      {close && (
        <p className="ph-close">
          <svg width="17" height="16" viewBox="0 0 24 23" aria-hidden="true">
            <path d="M12 20.500S3 14.700 3 8.600A4.900 4.900 0 0 1 12 6.200a4.900 4.900 0 0 1 9 2.400c0 6.100-9 11.900-9 11.900Z" fill="#e0475b" stroke="#46152a" strokeWidth="1.800" />
          </svg>
          <span>{close}</span>
        </p>
      )}
      <Needs how={how} name={name} cat={pet.species === "cat"} onDo={doIt} resting={weak} />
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
          stay in its bed
          <small>only on this phone</small>
        </span>
        <span className={`us-switch${here.basket ? " is-on" : ""}`} aria-hidden="true" />
      </button>
      <label className="pt-row">
        <span>name</span>
        <input value={text} maxLength={NAME_MAX * 2} autoCapitalize="none" autoCorrect="off" enterKeyHint="done" onChange={(event) => setText(event.target.value)} onBlur={saveName} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} />
      </label>
      <button type="button" className="pt-row pt-row--wear" onClick={() => to("wear", collar)}>
        <span>
          collar and tag
          <small>{wearWords(collar)}</small>
        </span>
        <WearPicture wear={collar} tag={tagText(name)} width={84} tall={56} scale={1.85} lift={12} close />
      </button>
      <button type="button" className="pt-row pt-row--wear" onClick={() => to("bed", bed)}>
        <span>
          its bed
          <small>{BEDS[bed]}</small>
        </span>
        <span className="ph-row__bed">
          <BedPicture bed={bed} name={name} warm={false} scale={bed === "house" ? 0.46 : 0.66} />
        </span>
      </button>
      <button type="button" className="pt-row" onClick={() => to("how")}>
        <span>
          how it is with {name}
          <small>five small pictures</small>
        </span>
        <Paw size={22} className="ph-row__paw" />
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
