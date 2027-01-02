// Everything of the pet that opens over a page: caring for it, taking one home, the hello on the other phone, its note, and the film
// of the day it came home. Mounted once (companions/CompanionHost.jsx); opened with openPet() (usePet.js).
import { Suspense, lazy, useEffect, useState } from "react";
import { useCard, usePartnerCard } from "../../lib/account.js";
import { coveredNow } from "../companions/engine/cover.js";
import CareSheet from "./CareSheet.jsx";
import GoneSheet from "./GoneSheet.jsx";
import HelloSheet from "./HelloSheet.jsx";
import { askPet, leavingKey, petHere, setPetHere } from "./usePet.js";
import { tagText } from "../../lib/pet.js";
import { bedOf } from "../../lib/petWear.js";
import { setBedTall } from "./live/places.js";
import { setHome } from "./live/things.js";
import "./pet.css";
import "./petCard.css";

const AdoptSheet = lazy(() => import("./AdoptSheet.jsx"));
const Reunion = lazy(() => import("./Reunion.jsx"));

/** After this long the day it came home is only told in its card. */
const FILM_DAYS = 21;

export default function PetSheets({ pet, cares, how, name, collar, now, open, onOpen }) {
  const partner = usePartnerCard().data?.name ?? "your person";
  const me = useCard()?.name ?? "you";
  const close = () => onOpen(null);
  const home = how?.where.home ?? 0;
  const [hello, setHello] = useState(false);

  // What this phone hasn't seen yet waits until nothing else is open.
  useEffect(() => {
    if (!pet) return undefined;
    const kept = petHere().seen ?? {};
    if (pet.mine && kept.hello !== pet.id) setPetHere({ seen: { ...kept, hello: pet.id } });
    /** (Asked again each time: while it waited, the same thing may have been seen.) */
    const next = () => {
      const seen = petHere().seen ?? {};
      if (home && seen.home !== home && Date.now() / 1000 - home < FILM_DAYS * 86400) return "film";
      // A week without anyone: how it packs its bag and goes is seen once, by itself (GoneSheet.jsx).
      if (how.gone && !how.where.heard.mine && seen.left !== leavingKey(how)) return "care";
      return seen.hello === pet.id ? null : "hello";
    };
    if (!next()) return undefined;
    const look = () => {
      if (document.hidden || coveredNow(null) || document.activeElement?.matches?.("input, textarea")) return;
      clearInterval(timer);
      const what = next();
      if (what === "hello") {
        setPetHere({ seen: { ...petHere().seen, hello: pet.id } });
        setHello(true);
      } else if (what) onOpen(what);
    };
    const timer = setInterval(look, 500);
    return () => clearInterval(timer);
  }, [pet, home, how?.gone]); // eslint-disable-line react-hooks/exhaustive-deps

  // (Said hello: now it comes over, wherever it is.)
  const met = () => (setHello(false), setTimeout(askPet, 480, "come"));
  const gone = Boolean(how?.gone);
  // The bed that stands on the page is the one they chose (live/things.js draws it).
  const bed = pet ? bedOf(cares) : null;
  useEffect(() => void (bed && (setHome(bed, tagText(name)), setBedTall(bed))), [bed, name]);
  const its = { pet, cares, how, name, collar, now, partner, me };
  return (
    <>
      {pet && <CareSheet {...its} start={open === "how" ? "how" : null} open={(open === "care" || open === "how") && !gone} onClose={close} onFilm={() => onOpen("film")} />}
      {pet && <GoneSheet {...its} open={(open === "care" || open === "how") && gone} onClose={close} />}
      {pet && <HelloSheet {...its} open={hello} onClose={met} />}
      <Suspense fallback={null}>
        {open === "adopt" && <AdoptSheet taken={Boolean(pet)} partner={partner} onClose={close} />}
        {open === "film" && pet && home > 0 && (
          <Reunion
            {...its}
            home={home}
            onEnd={() => {
              setPetHere({ seen: { ...petHere().seen, home } });
              close();
            }}
          />
        )}
      </Suspense>
    </>
  );
}
