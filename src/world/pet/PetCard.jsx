// The pet's card on the Us page: the corner of the room where its bed stands (home/Nook.jsx). At home it lies there and breathes;
// while it's out on the screen, or with the other one, its bed is still warm and its portrait on the wall looks as it feels. Before there's a pet this card is the way to one, and when it went looking for them it holds what it left: paw prints
// and a note. A tap opens the rest (PetSheets.jsx).
import { memo, useEffect } from "react";
import { daysWith, stateWords, whenWords } from "../../lib/pet.js";
import { bedOf } from "../../lib/petWear.js";
import Nook, { neglect, packs } from "./home/Nook.jsx";
import { skyNow } from "./home/Window.jsx";
import { Jars } from "./needs.jsx";
import { breedWords, daysWords, whereWords, whoDid } from "./words.js";
import { openPet, petHere, setPetHere, usePet, usePetHere, usePetWhere } from "./usePet.js";
import { Paw } from "./Note.jsx";
import "./pet.css";
import "./petCard.css";

const Go = () => (
  <svg className="ph-card__go" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m9 5 7 7-7 7" />
  </svg>
);

/** The card itself, from what's known: (for whoever has no pet of its own to ask, like a page that only shows one). */
export function PetCardView({ it, state, partnerName, where, hour, onOpen }) {
  const { pet, cares, how, name, collar, now = Date.now() } = it;
  const sky = skyNow(hour), look = { type: "button", className: "us-card ph-card", "data-sky": sky, "data-state": state, "aria-haspopup": "dialog", onClick: onOpen };
  if (state === "none")
    return (
      <button {...look}>
        <Nook state="none" collar={collar} bed="wicker" now={now} hour={hour} />
        <span className="ph-card__words">
          <b>someone little is missing</b>
          <span>a dog or a cat, one for you both</span>
          <em className="pt-card__pill">meet them</em>
        </span>
      </button>
    );
  const bed = bedOf(cares);
  if (state === "gone")
    return (
      <button {...look} data-dim="1" aria-label={`${name}’s bed is empty. there’s a note: gone to look for you two.`}>
        <Nook state="gone" pet={pet} how={how} name={name} collar={collar} bed={bed} now={now} hour={hour} />
        <span className="ph-card__words">
          <q>gone to look for you two.</q>
          <em className="pt-card__pill">{how.where.heard.mine ? `listening for ${partnerName}` : `call ${name}`}</em>
        </span>
      </button>
    );
  const did = whoDid(cares, name, partnerName), leaves = packs(how, now), feels = leaves ? "its bag is packed" : stateWords(how, now);
  const place = leaves ? "a cuddle and it stays" : whereWords(where, partnerName);
  return (
    <button {...look} data-dim={neglect(how) || undefined} aria-label={`${name}, your ${breedWords(pet)}. ${feels}. ${place}. ${daysWords(daysWith(pet, now))}.${did ? ` ${did.words} ${whenWords(did.at, now)}.` : ""}`}>
      <Nook state={state} pet={pet} how={how} name={name} collar={collar} bed={bed} now={now} hour={hour} />
      <span className="ph-card__words">
        <b>{name}</b>
        <strong>{feels}</strong>
        <span>{place}</span>
        <Jars how={how} cat={pet.species === "cat"} />
      </span>
      <Go />
    </button>
  );
}

export const Offer = ({ name }) => (
  <button type="button" className="ph-offer" aria-haspopup="dialog" onClick={() => openPet("how")}>
    <Paw size={15} />
    <span>how it is with {name}</span>
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 5 7 7-7 7" />
    </svg>
  </button>
);
/** How long the card offers the five small pictures (home/HowCards.jsx) to a couple that had its pet before there were any. */
const OFFERED = 7 * 86400;
/** Once, quietly, under the card; told already, or a week old, it's gone. They stay in its sheet. */
function useOffer(pet, here) {
  const told = here.seen?.how === pet?.id, since = here.seen?.howFrom, due = Boolean(pet) && !told && !(since && Date.now() / 1000 - since > OFFERED);
  useEffect(() => {
    if (due && !since) setPetHere({ seen: { ...petHere().seen, howFrom: Math.floor(Date.now() / 1000) } });
  }, [due, since]);
  return due;
}

/**
 * `where` it is right now: "bed", "out" (on this screen) or "them" (with the other one). Whoever knows says so (lib/usePetTwo.js runs
 * once, in the pet's layer); unsaid, it's what this phone knows by itself: in its bed if it's told to stay there, else out.
 */
export default memo(function PetCard({ paired, partnerName, where }) {
  const it = usePet();
  const here = usePetHere();
  const offers = useOffer(it.how?.gone ? null : it.pet, here);
  if (!it.ready || (!it.pet && !paired)) return null;
  const now = usePetWhere(), at = where ?? now;
  const state = !it.pet ? "none" : it.how.gone ? "gone" : at === "bed" ? "in" : "out";
  const card = <PetCardView it={it} state={state} partnerName={partnerName} where={at} onOpen={() => openPet(state === "none" ? "adopt" : "care")} />;
  return offers ? (
    <div>
      {card}
      <Offer name={it.name} />
    </div>
  ) : (
    card
  );
});
