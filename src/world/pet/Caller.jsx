// The small face of whoever calls the pet, yours or theirs: in the bubble at the edge of the screen (CallBubble.jsx) and where it
// has gone looking for them (GoneSheet.jsx). Both pictures are what the phone already holds; nothing is asked for.
import { useCard, usePartnerCard } from "../../lib/account.js";
import "./caller.css";

const text = (picture) => (typeof picture === "string" && picture ? picture : null);
/** `{ mine, theirs }`: their pictures, or null. */
export function usePictures() {
  const own = useCard();
  const theirs = usePartnerCard().data;
  return { mine: text(own?.picture), theirs: text(theirs?.picture) };
}
const initialOf = (name) => Array.from(String(name ?? "").trim())[0]?.toLowerCase() ?? "";

/** `mine`, `picture`, `name` (for the letter when there's no picture), `size` px. */
export default function Caller({ mine = false, picture, name, size = 24 }) {
  return (
    <span className="pt-caller" data-mine={mine || undefined} style={{ width: size, height: size, fontSize: size * 0.5 }} aria-hidden="true">
      {picture ? (
        <img src={picture} alt="" draggable="false" />
      ) : initialOf(name) ? (
        <b>{initialOf(name)}</b>
      ) : (
        <svg viewBox="0 0 24 24" width="62%" height="62%">
          <path d="M12 19.200C7 15.800 4.200 13 4.200 9.700 4.200 7.400 6 5.700 8.100 5.700c1.600 0 3 .900 3.900 2.300.900-1.400 2.300-2.300 3.900-2.300 2.100 0 3.900 1.700 3.900 4 0 3.300-2.800 6.100-7.800 9.500Z" fill="currentColor" />
        </svg>
      )}
    </span>
  );
}
