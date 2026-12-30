// "privacy & lock" (round 8): in three lines what stays between the two of them, then what locks it on this person's phones.
import { useState } from "react";
import { useNames } from "../../lib/account.js";
import { coreAvailable } from "../../lib/core.js";
import { useSession } from "../../lib/session.js";
import { LockedNotifications, PageRows } from "./AccountScreens.jsx";
import { MeIcon, Note, Screen } from "./parts.jsx";
import "./settings.css";

export default function PrivacyScreen() {
  const [note, setNote] = useState(null);
  const session = useSession().data;
  const inSpace = Boolean(session?.space?.id) && !session?.space?.readOnly;
  const { partner } = useNames();
  // (Only what the privacy policy says too, sections 2, 3 and "the short version".)
  const lines = [
    ["heart", "pink", "only you two can open it", `messages, photos, notes, letters, drawings and answers are sealed on your phone. only your phones and ${partner}’s have the keys.`],
    ["box", "sky", "we can’t read it either", "our server passes the sealed boxes on. it sees a few plain things, like when something was sent and the moves in your games, never what you wrote."],
    ["shield", "mint", "no ads, no selling, no tracking", "if one of you reports something, we read what was picked for it, and nothing else."],
  ];
  return (
    <Screen title="privacy & lock">
      <ul className="app-card set-three">
        {lines.map(([icon, tone, title, words]) => (
          <li key={title}>
            <span className="app-row__icon me-tile" data-tone={tone}>
              <MeIcon name={icon} />
            </span>
            <p>
              <b>{title}</b>
              {words}
            </p>
          </li>
        ))}
      </ul>
      <PageRows links={[{ name: "privacy", label: "read all of it" }]} />
      {coreAvailable() && inSpace && <LockedNotifications onNote={setNote} />}
      <Note>{note}</Note>
    </Screen>
  );
}
