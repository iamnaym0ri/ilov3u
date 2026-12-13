import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { itemsKey } from "../../lib/coreItems.js";
import { namesKey, signOf } from "../../lib/account.js";
import { haptic } from "../../lib/native.js";
import { nudgeLine, openWhenFor } from "../../../shared/letters.js";
import { mailOf } from "./mailItems.js";
import { MailSheet } from "./MailSheet.jsx";
import { OpenWhenEnvelope } from "./MailHome.jsx";
import { WaxDefs } from "./art.jsx";
import { nameOf } from "./useMail.js";
import "./letters.css";

// The open-when nudge (2l): when the reader sets how they feel (the check-in, on any screen) and
// their partner left an open-when letter for exactly that ("open when you're sad"), a small sheet
// says so, with the letter's envelope and "open it". It's on this phone only, from what the phone
// already has: nothing is sent, and the server never learns the feeling or the letter. Each letter
// nudges once a day at most; the section keeps it on top as "for right now" for as long as the
// feeling stays.

/** The event the check-in sends once a feeling is saved (src/lib/days.js useSetMood). */
export const FEELING_EVENT = "ilov3u:feeling";
const SEEN_KEY = "ilov3u.openWhen.nudged";
const today = () => new Date().toLocaleDateString("en-CA");

function nudgedToday(id) {
  try {
    const seen = JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "{}");
    return seen[id] === today();
  } catch {
    return false;
  }
}
function markNudged(id) {
  try {
    const seen = JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "{}");
    sessionStorage.setItem(SEEN_KEY, JSON.stringify({ ...seen, [id]: today() }));
  } catch {
    // private mode: it may nudge again
  }
}

/** The letters a just-set feeling surfaces, from the core's items the phone already holds. */
export function surfacedBy(feeling, items = []) {
  return openWhenFor(feeling, mailOf(items).letters);
}

export default function OpenWhenNudge() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [letter, setLetter] = useState(null);
  useEffect(() => {
    const onFeeling = (event) => {
      const feeling = event.detail?.feeling ?? null;
      const found = surfacedBy(feeling, queryClient.getQueryData(itemsKey) ?? []).find((l) => !nudgedToday(l.id));
      if (!found) return;
      markNudged(found.id);
      // After the check-in's own "noted" moment.
      setTimeout(() => {
        haptic("light");
        setLetter(found);
      }, 700);
    };
    window.addEventListener(FEELING_EVENT, onFeeling);
    return () => window.removeEventListener(FEELING_EVENT, onFeeling);
  }, [queryClient]);

  if (!letter) return null;
  const name = nameOf(signOf(queryClient.getQueryData(namesKey))).toLowerCase();
  const line = nudgeLine(letter, name);
  const close = () => setLetter(null);
  return (
    <>
      <WaxDefs />
      <MailSheet
        open
        onClose={close}
        title=""
        label={line.title}
        foot={
          <>
            <button type="button" className="mail-pill mail-pill--ghost" onClick={close}>
              keep it for later
            </button>
            <button
              type="button"
              className="mail-pill mail-pill--primary"
              data-testid="nudge-open"
              onClick={() => {
                close();
                navigate(`/world/mail?letter=${encodeURIComponent(letter.id)}`);
              }}
            >
              open it ♡
            </button>
          </>
        }
      >
        <div className="nudge-card" role="status" data-testid="open-when-nudge">
          <OpenWhenEnvelope letter={letter} still surfaced />
          <h3>{line.title}</h3>
          <p>{line.body}</p>
        </div>
      </MailSheet>
    </>
  );
}
