// Meeting it, not filling in a form: they sit there side by side, each one alive. Whoever you stop at gets up and says hello, looks
// where your finger goes and lets itself be stroked. Then its name, then its collar, then it's home, and five small cards tell how it
// is with a pet (home/HowCards.jsx).
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { still } from "../../shared/edit/motion.js";
import { haptic } from "../../lib/native.js";
import { collarOf, wearText } from "../../lib/petWear.js";
import { BREED_NAMES, NAME_MAX, cleanName } from "../../lib/pet.js";
import PetStage from "./PetStage.jsx";
import Room from "./Room.jsx";
import Shelf from "./home/Shelf.jsx";
import Window, { skyNow } from "./home/Window.jsx";
import Wardrobe from "./Wardrobe.jsx";
import HowCards from "./home/HowCards.jsx";
import { FILM_KEYS } from "./home/films.js";
import { BREEDS } from "./body/breeds.js";
import { petHere, setPetHere, useAdopt, usePet } from "./usePet.js";
import { BREED_LINES } from "./words.js";
import { pointOut } from "../../shared/missing/missing.js";

const offered = (species) => Object.keys(BREED_NAMES[species]).filter((key) => BREEDS[key]);
/** What each has on when you meet it, so that no two look alike. */
const WEARS = ["ruby.plain", "sky.gingham", "leaf.daisies", "honey.scarf", "plum.hearts", "mint.knit", "rose.bow"];
const NAMES = { dog: ["biscuit", "waffle", "teddy", "pepper"], cat: ["miso", "olive", "pumpkin", "luna"] };
/** How much room each has, px. */
const WIDE = 180;

/** All of one kind in a long room. `value`: who is in front. */
function Meet({ species, value, onPick }) {
  const all = offered(species), at = Math.max(0, all.indexOf(value));
  const row = useRef(null), here = useRef(at);
  // (Whoever was near once stays; the others come when you get there.)
  const [near, setNear] = useState(() => new Set([at - 1, at, at + 1]));
  const see = (i) => setNear((was) => (was.has(i - 1) && was.has(i) && was.has(i + 1) ? was : new Set([...was, i - 1, i, i + 1])));
  useLayoutEffect(() => void (row.current.scrollLeft = here.current * WIDE), []);
  const moved = () => {
    const i = Math.max(0, Math.min(all.length - 1, Math.round(row.current.scrollLeft / WIDE)));
    if (i === here.current) return;
    here.current = i;
    haptic("selection");
    see(i);
    onPick(all[i]);
  };
  const go = (i) => (see(i), row.current.scrollTo({ left: i * WIDE, behavior: still() ? "instant" : "smooth" }));
  return (
    <div className="ph-meet">
      <i className="ph-paper" aria-hidden="true" />
      <i className="ph-floor" aria-hidden="true" />
      <i className="ph-board" aria-hidden="true" />
      <div className="ph-meet__row" ref={row} onScroll={moved} role="group" aria-label={`the ${species}s, side by side`} data-sheet-no-drag="">
        {all.map((breed, i) => {
          const wears = WEARS[i % WEARS.length], c = collarOf(wears), name = BREED_NAMES[species][breed];
          return (
            <div key={breed} className="ph-meet__one" aria-current={i === at || undefined}>
              {i % 2 === 0 ? <Window sky={skyNow()} className="ph-meet__win" /> : <Shelf i={i} className="ph-meet__win" />}
              <svg className="ph-meet__rug" viewBox="0 0 200 34" width="164" height="30" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <ellipse cx="100" cy="18.500" rx="94" ry="14.500" fill={c.deep} />
                <ellipse cx="100" cy="17" rx="94" ry="14" fill={c.band} />
                <ellipse cx="100" cy="17" rx="82" ry="11" fill="none" stroke={c.light} strokeWidth="1.900" strokeDasharray="6 4.400" />
                <ellipse cx="100" cy="17" rx="68" ry="8.400" fill={c.light} opacity=".45" />
              </svg>
              {near.has(i) ? (
                <PetStage met={i === at} breed={breed} collar={wears} tall={226} scale={1.34} foot={27} label={i === at ? `${name}. ${BREED_LINES[breed]}. double tap to say hello` : undefined} />
              ) : null}
              {i !== at && <button type="button" className="ph-meet__go" aria-label={`meet the ${name}`} onClick={() => go(i)} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdoptSheet({ taken, partner, onClose }) {
  const [open, setOpen] = useState(true);
  const [species, setSpecies] = useState("dog");
  const [breeds, setBreeds] = useState({ dog: offered("dog")[0], cat: offered("cat")[0] });
  const [step, setStep] = useState("who"); // "who" | "name" | "collar" | "how"
  const [name, setName] = useState("");
  const [card, setCard] = useState(0);
  const [collar, setCollar] = useState(wearText({ colour: "ruby", band: "plain", tag: "plate" }));
  const adopt = useAdopt();
  const { pet } = usePet();
  const breed = breeds[species], words = BREED_NAMES[species][breed], its = cleanName(name);
  const top = useRef(null);
  const close = () => {
    setOpen(false);
    setTimeout(onClose, 300);
  };
  const go = (next) => {
    setStep(next);
    const body = top.current?.closest(".edit-sheet__body");
    if (body) body.scrollTop = 0;
  };
  // (Told once: its card doesn't offer it any more.)
  useEffect(() => {
    if (step === "how" && pet) setPetHere({ seen: { ...petHere().seen, how: pet.id } });
  }, [step, pet]);
  const named = () => {
    if (pointOut([!its && { at: () => top.current?.querySelector(".pt-row input"), say: "a name" }], { so: "it’s on its tag" })) return;
    haptic("light");
    go("collar");
  };
  const take = async () => {
    haptic("medium");
    try {
      // (null: the other one was quicker, and theirs is here already.)
      if ((await adopt.mutateAsync({ species, breed, name: its, collar })) === null) close();
      else go("how");
    } catch {
      /* said already (usePet.js) */
    }
  };
  const last = card === FILM_KEYS.length - 1;
  // Until it's home the bar does what the big button does: on to the next, and at the end it comes along. (It said "Done", and that
  // only closed: whoever tapped it went without a pet. `false`: the sheet stays, its next page is there.)
  const bar = {
    who: { saveLabel: "Next", onSave: () => (haptic("light"), go("name")) },
    name: { saveLabel: "Next", onSave: named },
    collar: { saveLabel: "Done", onSave: () => take().then(() => false), saving: adopt.isPending },
  }[step];
  const title = { who: "who comes home?", name: "what’s its name?", collar: `something for ${its}`, how: `${its} is home` }[step];
  return (
    <EditSheet open={open && !(taken && !adopt.isPending && !adopt.isSuccess)} doneOnly={step === "how"} title={title} onClose={close} {...bar}>
      <div className="pt-sheet" ref={top}>
        {step === "who" && (
          <>
            <div className="pt-two pt-two--wide" role="group" aria-label="a dog or a cat">
              {["dog", "cat"].map((one) => (
                <button key={one} type="button" aria-pressed={species === one} onClick={() => (haptic("selection"), setSpecies(one))}>
                  a {one}
                </button>
              ))}
            </div>
            <Meet key={species} species={species} value={breed} onPick={(key) => setBreeds((was) => ({ ...was, [species]: key }))} />
            <p className="pt-who" aria-live="polite" key={breed}>
              <b>{words}</b>
              <span>{BREED_LINES[breed]}</span>
            </p>
            <button type="button" className="pt-go" onClick={() => (haptic("light"), go("name"))}>
              this one
            </button>
          </>
        )}
        {(step === "name" || step === "collar") && (
          <Room collar={collar}>
            <PetStage breed={breed} name={its} collar={collar} tall={176} scale={1.16} foot={22} enter="in" label={its || words} />
          </Room>
        )}
        {step === "name" && (
          <>
            <label className="pt-row">
              <span>name</span>
              <input value={name} maxLength={NAME_MAX * 2} placeholder={NAMES[species][0]} autoCapitalize="none" autoCorrect="off" enterKeyHint="done" onChange={(event) => setName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} />
            </label>
            <div className="ph-names" role="group" aria-label="a few ideas">
              {NAMES[species].map((one) => (
                <button key={one} type="button" onClick={() => (haptic("selection"), setName(one))}>
                  {one}
                </button>
              ))}
            </div>
            <p className="pt-small">its name and its collar can change later, but never who it is.</p>
            <button type="button" className="pt-go" onClick={named}>
              {its ? `hello, ${its}` : "that’s its name"}
            </button>
            <button type="button" className="pt-back" onClick={() => go("who")}>
              look at the others again
            </button>
          </>
        )}
        {step === "collar" && (
          <>
            <Wardrobe value={collar} name={its} species={species} onPick={setCollar} />
            <button type="button" className="pt-go pt-go--stays" disabled={adopt.isPending} onClick={take}>
              take {its} home
            </button>
            <button type="button" className="pt-back" onClick={() => go("name")}>
              another name
            </button>
          </>
        )}
        {step === "how" && (
          <>
            <HowCards breed={breed} name={its} collar={collar} partner={partner} at={card} onAt={setCard} />
            <button type="button" className="pt-go" onClick={() => (haptic("light"), last ? close() : setCard(card + 1))}>
              {last ? `hello, ${its}` : "go on"}
            </button>
          </>
        )}
      </div>
    </EditSheet>
  );
}
