// The pet's card on the Us page: its basket. Out on the page the basket is empty; on a phone where it stays in ("stay in its
// basket") it lies there and breathes. Before there's a pet this card is the way to one, and when it went looking for them it holds
// what it left: paw prints and a note. A tap opens the rest (PetSheets.jsx).
import { memo } from "react";
import { stateWords, daysWith, whenWords } from "../../lib/pet.js";
import PetStage from "./PetStage.jsx";
import { BASKET_BACK, BASKET_FRONT, BALL } from "./live/things.js";
import { NeedBars } from "./needs.jsx";
import { Prints } from "./Note.jsx";
import { breedWords, daysWords, whoDid } from "./words.js";
import { openPet, usePet, usePetHere } from "./usePet.js";
import "./pet.css";
import "./petCard.css";

const Art = ({ w, h, art, className }) => <svg className={className} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: art }} />;
/** An empty basket, its ball beside it. */
export const EmptyBasket = ({ ball = true }) => (
  <span className="pt-basket" aria-hidden="true">
    <Art w={96} h={36} art={BASKET_BACK} className="pt-basket__back" />
    <Art w={96} h={37} art={BASKET_FRONT} className="pt-basket__front" />
    {ball && <Art w={26} h={26} art={BALL} className="pt-basket__ball" />}
  </span>
);

const Go = () => (
  <svg className="pt-card__go" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m9 5 7 7-7 7" />
  </svg>
);

export default memo(function PetCard({ paired, partnerName }) {
  const it = usePet();
  const here = usePetHere();
  if (!it.ready) return null;
  if (!it.pet)
    return !paired ? null : (
      <button type="button" className="us-card pt-card" onClick={() => openPet("adopt")} aria-haspopup="dialog">
        <span className="pt-card__nook">
          <EmptyBasket />
        </span>
        <span className="pt-card__words">
          <b>someone little is missing</b>
          <span>a dog or a cat, for you both</span>
          <em className="pt-card__pill">take someone home</em>
        </span>
      </button>
    );
  const { pet, cares, how, name, collar, now } = it;
  if (how.gone)
    return (
      <button type="button" className="us-card pt-card pt-card--gone" onClick={() => openPet("care")} aria-haspopup="dialog" aria-label={`${name}’s basket is empty. there’s a note: gone to look for you two.`}>
        <span className="pt-card__nook">
          <EmptyBasket ball={false} />
          <Prints n={5} />
        </span>
        <span className="pt-card__words">
          <q>gone to look for you two.</q>
          <em className="pt-card__pill">{how.where.heard.mine ? `listening for ${partnerName}` : `call ${name}`}</em>
        </span>
      </button>
    );
  const did = whoDid(cares, name, partnerName);
  const state = stateWords(how, now);
  return (
    <button type="button" className="us-card pt-card" onClick={() => openPet("care")} aria-haspopup="dialog" aria-label={`${name}, your ${breedWords(pet)}. ${daysWords(daysWith(pet, now))}. ${state}.${did ? ` ${did.words} ${whenWords(did.at, now)}.` : ""}`}>
      <span className="pt-card__nook">{here.basket ? <PetStage breed={pet.breed} name={name} collar={collar} how={how} tall={96} scale={0.72} foot={12} enter="basket" /> : <EmptyBasket />}</span>
      <span className="pt-card__words">
        <b>{name}</b>
        <span>
          {breedWords(pet)} · {daysWords(daysWith(pet, now))}
        </span>
        <NeedBars how={how} small />
        <span className="pt-card__state">{did ? `${did.words} ${whenWords(did.at, now)}` : state}</span>
      </span>
      <Go />
    </button>
  );
});
