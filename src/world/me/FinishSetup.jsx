import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { readCard, useAccount } from "../../lib/account.js";
import { coreAvailable } from "../../lib/core.js";
import { tabOf } from "../../lib/appLinks.js";

// Hidden with "later" until the app opens again.
let later = false;

/**
 * request 445 A2: "finish setting up". Whoever came in by an invite went straight to their space; what can
 * wait waited: the spare key (the recovery code) and the name and picture their person sees. A small
 * card on home and on Us until each is done, never a wall in front of the space. (Notifications are
 * asked by iOS itself, a few seconds after the space first opens: lib/pushQuestion.js.)
 */
export default function FinishSetup() {
  const navigate = useNavigate();
  const location = useLocation();
  const account = useAccount();
  const [hidden, setHidden] = useState(later);
  const tab = tabOf(location.pathname);
  if (hidden || !coreAvailable() || !account.data || (tab !== "home" && location.pathname !== "/world/me")) return null;
  const card = readCard();
  const rows = [
    ...(!account.data.hasRecovery ? [{ key: "key", label: "make your spare key", to: "/world/me/recovery" }] : []),
    ...(!card?.name && !card?.unnamed ? [{ key: "name", label: "your name and picture", to: "/world/me?open=mine" }] : []),
  ];
  if (!rows.length) return null;
  return (
    <section className="finish-setup" aria-label="finish setting up" data-testid="finish-setup">
      <svg className="finish-setup__art" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <path d="M24 41c-9.500-6.500-15-12-15-18.500A8 8 0 0 1 24 18a8 8 0 0 1 15 4.500C39 29 33.500 34.500 24 41Z" />
        <path d="M17 12.500 19 9M24 10.500V6.500M31 12.500 29 9" />
      </svg>
      <div className="finish-setup__words">
        <h2>finish setting up</h2>
        <ul>
          {rows.map((row) => (
            <li key={row.key}>
              <button type="button" onClick={() => navigate(row.to)}>
                {row.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        className="finish-setup__later"
        onClick={() => {
          later = true;
          setHidden(true);
        }}
      >
        later
      </button>
    </section>
  );
}
