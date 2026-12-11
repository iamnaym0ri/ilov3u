import { useEffect, useRef, useState } from "react";
import { defaultCore } from "../../lib/core.js";

// Dev only (/world/me?lab=keys): commits a fresh leaf for this phone at once (an MLS Update), so the
// two-Simulator run (scripts/ios-flow.mjs, ILOV3U_FLOW_PROD) has a commit the other phone can miss
// and heal from (phase 6a). Shows the space's epoch after it.
export default function KeysLab() {
  const [said, setSaid] = useState("updating keys…");
  // One commit per visit: development's StrictMode runs an effect twice, and two commits would move
  // the epoch by two.
  const update = useRef(null);
  useEffect(() => {
    let gone = false;
    update.current ??= defaultCore()
      .updateKeys()
      .then(() => defaultCore().sync({ fresh: true }));
    update.current
      .then((status) => !gone && setSaid(`keys updated · epoch ${status?.epoch ?? "?"}`))
      .catch((error) => !gone && setSaid(`keys not updated: ${error?.message ?? error}`));
    return () => {
      gone = true;
    };
  }, []);
  return (
    <div className="app-section">
      <header className="app-section__head">
        <h1 className="app-section__title">keys lab</h1>
      </header>
      <p className="app-section__body" style={{ padding: "0 16px" }}>
        {said}
      </p>
    </div>
  );
}
