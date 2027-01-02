// The other phone, once: somebody lives with you two now. First hello, then how it is with a pet (home/HowCards.jsx).
import { useState } from "react";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { haptic } from "../../lib/native.js";
import { bedOf } from "../../lib/petWear.js";
import HowCards from "./home/HowCards.jsx";
import { FILM_KEYS } from "./home/films.js";
import PetStage from "./PetStage.jsx";
import Room from "./Room.jsx";
import { breedWords } from "./words.js";
import { petHere, setPetHere } from "./usePet.js";

export default function HelloSheet({ open, pet, name, collar, cares, how, partner, onClose }) {
  const [card, setCard] = useState(-1), last = card === FILM_KEYS.length - 1;
  const next = () => {
    haptic("light");
    if (last) return onClose();
    if (card < 0) setPetHere({ seen: { ...petHere().seen, how: pet.id } });
    setCard(card + 1);
  };
  return (
    <EditSheet open={open} doneOnly title={card < 0 ? `${partner} brought someone home` : `how it is with ${name}`} onClose={onClose}>
      <div className="pt-sheet">
        {card < 0 ? (
          <>
            <Room collar={collar}>
              <PetStage breed={pet.breed} name={name} collar={collar} how={how} tall={190} scale={1.2} foot={24} enter="in" label={`${name}, a ${breedWords(pet)}`} />
            </Room>
            <p className="pt-small">
              this is {name}, your {breedWords(pet)}. you look after {name} together, for good.
            </p>
          </>
        ) : (
          <HowCards breed={pet.breed} name={name} collar={collar} bed={bedOf(cares)} partner={partner} at={card} onAt={setCard} />
        )}
        <button type="button" className="pt-go" onClick={next}>
          {card < 0 ? `hello, ${name}` : last ? "come in" : "go on"}
        </button>
      </div>
    </EditSheet>
  );
}
