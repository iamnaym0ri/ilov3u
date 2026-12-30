// The other phone, once: somebody lives with you two now.
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import PetStage from "./PetStage.jsx";
import Room from "./Room.jsx";
import { breedWords } from "./words.js";

export default function HelloSheet({ open, pet, name, collar, how, partner, onClose }) {
  return (
    <EditSheet open={open} doneOnly title={`${partner} brought someone home`} onClose={onClose}>
      <div className="pt-sheet">
        <Room collar={collar}>
          <PetStage breed={pet.breed} name={name} collar={collar} how={how} tall={190} scale={1.2} foot={24} enter="in" label={`${name}, a ${breedWords(pet)}`} />
        </Room>
        <p className="pt-small">
          this is {name}, your {breedWords(pet)}. you look after {name} together, for good.
        </p>
        <button type="button" className="pt-go" onClick={onClose}>
          hello, {name}
        </button>
      </div>
    </EditSheet>
  );
}
