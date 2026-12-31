// Taking one home, once: a dog or a cat, which one, its name on the collar, and it's for good. The one that's chosen comes in and
// sits there while you think of a name.
import { useState } from "react";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { haptic } from "../../lib/native.js";
import { wearText } from "../../lib/petWear.js";
import { BREED_NAMES, NAME_MAX, cleanName } from "../../lib/pet.js";
import PetStage, { PetPicture } from "./PetStage.jsx";
import Room from "./Room.jsx";
import Wardrobe from "./Wardrobe.jsx";
import { BREEDS } from "./body/breeds.js";
import { useAdopt } from "./usePet.js";
import { BREED_LINES } from "./words.js";
import { pointOut } from "../../shared/missing/missing.js";

const offered = (species) => Object.keys(BREED_NAMES[species]).filter((key) => BREEDS[key]);

export default function AdoptSheet({ taken, partner, onClose }) {
  const [open, setOpen] = useState(true);
  const [species, setSpecies] = useState("dog");
  const [breeds, setBreeds] = useState({ dog: offered("dog")[0], cat: offered("cat")[0] });
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [collar, setCollar] = useState(wearText({ colour: "ruby", band: "plain", tag: "plate" }));
  const adopt = useAdopt();
  const breed = breeds[species];
  const words = BREED_NAMES[species][breed];
  const its = cleanName(name);
  const close = () => {
    setOpen(false);
    setTimeout(onClose, 300);
  };
  const take = async () => {
    if (pointOut([!its && { at: () => document.querySelector(".pt-row input"), say: "a name" }], { so: "it comes home" })) return;
    haptic("medium");
    try {
      await adopt.mutateAsync({ species, breed, name: its, collar });
      close();
    } catch {
      /* said already (usePet.js) */
    }
  };
  return (
    <EditSheet open={open && !(taken && !adopt.isPending && !adopt.isSuccess)} doneOnly title={naming ? "what’s its name?" : "who comes home with you?"} onClose={close}>
      <div className="pt-sheet">
        <Room collar={collar}>
          <PetStage key={breed} breed={breed} name={its} collar={collar} tall={naming ? 168 : 186} scale={1.16} foot={22} enter="in" label={words} />
        </Room>
        {!naming ? (
          <>
            <div className="pt-two pt-two--wide" role="group" aria-label="a dog or a cat">
              {["dog", "cat"].map((one) => (
                <button key={one} type="button" aria-pressed={species === one} onClick={() => (haptic("selection"), setSpecies(one))}>
                  a {one}
                </button>
              ))}
            </div>
            <p className="pt-who" aria-live="polite" key={breed}>
              <b>{words}</b>
              <span>{BREED_LINES[breed]}</span>
            </p>
            <div className="pt-breeds" role="radiogroup" aria-label="which one" data-sheet-no-drag="">
              {offered(species).map((key) => (
                <button key={key} type="button" role="radio" aria-checked={breed === key} className="pt-breed" onClick={() => (haptic("selection"), setBreeds({ ...breeds, [species]: key }))}>
                  <PetPicture breed={key} width={92} tall={80} scale={0.86} turn={0.55} />
                  {BREED_NAMES[species][key]}
                </button>
              ))}
            </div>
            <button type="button" className="pt-go" onClick={() => (haptic("light"), setNaming(true))}>
              this one
            </button>
          </>
        ) : (
          <>
            <label className="pt-row">
              <span>name</span>
              <input value={name} maxLength={NAME_MAX * 2} placeholder={species === "dog" ? "biscuit" : "miso"} autoCapitalize="none" autoCorrect="off" enterKeyHint="done" onChange={(event) => setName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} />
            </label>
            <Wardrobe value={collar} name={its} species={species} onPick={setCollar} />
            <p className="pt-small">one pet for the two of you, and this is it, for good. its name and its collar can change later, but never who it is.</p>
            <button type="button" className="pt-go" disabled={adopt.isPending} onClick={take}>
              {its ? `take ${its} home` : "take them home"}
            </button>
            <button type="button" className="pt-back" onClick={() => setNaming(false)}>
              look at the others again
            </button>
          </>
        )}
      </div>
    </EditSheet>
  );
}
