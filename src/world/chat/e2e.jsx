// The sheet the header's E2E tag opens (NOTIFICATIONS.md §3.2): who can read this chat, what the
// server still sees, and the safety code. The chat runs on the core (ENCRYPTION.md; phase 5a), so
// the tag and this sheet show wherever the chat does (§3 ship gate).
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { coreStateKey } from "../../lib/account.js";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import LegalSheet from "../legal/LegalSheet.jsx";
import { usePagesPublished } from "../../lib/sitePages.js";
import Sheet from "./theme/Sheet.jsx";
import "./e2e.css";

/** The copy, word for word (NOTIFICATIONS.md §3.2); `{name}` is their display name. */
export const E2E_COPY = {
  title: "end-to-end encrypted",
  lead: "everything you send in this chat is locked on your phone before it leaves. only your phones and {name}'s have the keys to open it.",
  line2: "not us, not our servers, not Apple's push service, not anyone in between. they only ever carry locked boxes.",
  seeHeading: "what we can still see",
  // lists/100 (the legal audit's small fixes): the moves in games and the phone's internet address too.
  seeBody: "that you two are paired, which devices you use, when something is sent and roughly how big it is, the moves in your games, and your phone's internet address. never what it says or shows.",
  knowHeading: "good to know",
  bullets: [
    "GIFs come from Klipy: it sees your GIF search and which GIF loads, never your account.",
    "song links are looked up from Apple, Spotify, YouTube or SoundCloud, straight from your phone.",
    "screenshots can't be locked. and if you ever report something, you choose what to share with us.",
  ],
  check: "check it's really {name}",
  checked: "checked ✓",
  unchecked: "not checked yet",
  compare: "compare safety codes",
  how: "how it works",
  done: "done",
};

export const fill = (text, name) => text.replaceAll("{name}", name);

/** The empty-chat promise card's copy, word for word (NOTIFICATIONS.md §4). */
export const PROMISE_COPY = {
  title: "just you two in here ♡",
  bullets: [
    "what you write, snap and record here opens only on your phones and {name}'s",
    "not us, not our servers, not anyone in between. we can't read it",
    // lists/100: "recovery code", the name used everywhere else (the legal audit's small fixes).
    "the keys live on your phones. your backup opens only with your recovery code",
  ],
  how: "how it works",
};

/**
 * The empty-chat promise card (§4): shown before the first message, centred and calm, with the
 * lock, a title, three short bullets and one quiet link that opens the E2E sheet (§3.2). The chat
 * runs on the core, so the §4 ship gate is met wherever the chat shows.
 */
export function PromiseCard({ name }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="chat-promise" aria-labelledby="chat-promise-title">
      <svg className="chat-promise__lock" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4.5" y="10.5" width="15" height="10.5" rx="3.2" />
        <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
        <circle cx="12" cy="15.6" r="1.3" />
      </svg>
      <h2 id="chat-promise-title">{PROMISE_COPY.title}</h2>
      <ul>
        {PROMISE_COPY.bullets.map((line) => (
          <li key={line}>{fill(line, name)}</li>
        ))}
      </ul>
      <button type="button" className="chat-promise__how" onClick={() => setOpen(true)}>
        {PROMISE_COPY.how}
      </button>
      {open && <E2ESheet name={name} onClose={() => setOpen(false)} />}
    </section>
  );
}

export default function E2ESheet({ name, onClose }) {
  const status = useQuery({
    queryKey: coreStateKey,
    enabled: coreAvailable(),
    meta: { persist: false, kinds: [] },
    queryFn: () => defaultCore().status(),
  });
  const verified = Boolean(status.data?.verified);
  // "how it works" opens the privacy policy at section 2 (§3.2), read in the app (lists/100 B).
  const [policy, setPolicy] = useState(false);
  const pages = usePagesPublished();
  return (
    <Sheet title={E2E_COPY.title} onClose={onClose} className="e2e-sheet">
      <div className="e2e-sheet__body">
        <p className="e2e-sheet__lead">{fill(E2E_COPY.lead, name)}</p>
        <p>{E2E_COPY.line2}</p>
        <h3>{E2E_COPY.seeHeading}</h3>
        <p>{E2E_COPY.seeBody}</p>
        <h3>{E2E_COPY.knowHeading}</h3>
        <ul>
          {E2E_COPY.bullets.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <div className="e2e-sheet__check">
          <span>
            {fill(E2E_COPY.check, name)}
            <small data-checked={verified || undefined}>{status.isPending ? "" : verified ? E2E_COPY.checked : E2E_COPY.unchecked}</small>
          </span>
          <Link className="e2e-sheet__compare" to="/world/me/safety">
            {E2E_COPY.compare}
          </Link>
        </div>
        <div className="e2e-sheet__links">
          {/* #276: never a page that isn't published yet; then the policy opens here, at section 2. */}
          {pages.privacy && (
            <button type="button" onClick={() => setPolicy(true)}>
              {E2E_COPY.how}
            </button>
          )}
          <button type="button" onClick={onClose}>
            {E2E_COPY.done}
          </button>
        </div>
      </div>
      <LegalSheet name={policy ? "privacy" : null} section={2} onClose={() => setPolicy(false)} />
    </Sheet>
  );
}
