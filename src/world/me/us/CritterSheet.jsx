// "who are you on the map?" (round 2): everyone who can walk there, alive. A tap is the choice: it's kept
// in this person's own sealed card and their partner sees it at once. The one that's taken by the partner
// says so, but two of a kind may walk together.
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { namesKey, readCard, saveCard, shareCardInSpace } from "../../../lib/account.js";
import { haptic } from "../../../lib/native.js";
import Sheet from "../../chat/theme/Sheet.jsx";
import { CRITTERS, Critter, critterOf } from "./critters.jsx";
import "./critters.css";

export default function CritterSheet({ open, onClose, card, partner, partnerName }) {
  const queryClient = useQueryClient();
  const [mine, setMine] = useState(() => critterOf(card, partner));
  useEffect(() => {
    if (open) setMine(critterOf(readCard(), partner));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!open) return null;
  const theirs = critterOf(partner, card, "bunny", "cat");
  const choose = (key) => {
    if (key === mine) return;
    haptic("light");
    setMine(key);
    const now = readCard() ?? {};
    saveCard({ ...now, critter: key, skipName: !now.name });
    // Shown here at once; it goes to them behind (again with the next catch-up, when offline).
    shareCardInSpace()
      .catch(() => {})
      .finally(() => queryClient.invalidateQueries({ queryKey: namesKey }));
  };
  return (
    <Sheet title="who are you on the map?" onClose={onClose} className="crit-sheet">
      <div className="crit-stage" aria-hidden="true">
        <span className="crit-stage__hill" />
        <Critter key={mine} name={mine} size={104} mood="happy" className="crit-stage__me" />
        <Critter name={theirs} size={78} flip className="crit-stage__them" />
      </div>
      <div className="crit-grid" role="radiogroup" aria-label="who you are">
        {CRITTERS.map((c) => (
          <button key={c.key} type="button" role="radio" aria-checked={c.key === mine} aria-label={`${c.label}${c.key === theirs ? `, ${partnerName} has this one` : ""}`} onClick={() => choose(c.key)}>
            <Critter name={c.key} size={62} still={c.key !== mine} />
            <span>{c.key === theirs ? partnerName : c.label}</span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
