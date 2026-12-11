import { useEffect, useRef, useState } from "react";
import { API_ORIGIN } from "../../lib/api.js";
import { defaultCore } from "../../lib/core.js";

// Dev only (/world/me?lab=sticker): sends, straight through the core, a chat sticker whose `builtin`
// is an address rather than one of the app's own stickers, as a modified app could (phase 6d, QC6
// F3). The app's own send path refuses it (chatItems.js); this skips that, so the two-Simulator run
// (scripts/ios-flow.mjs, ILOV3U_FLOW_6D) can check the other phone shows the empty box and never asks
// the address for anything. The address is the throwaway server's, so its request log would show a
// fetch.
export const HOSTILE_STICKER_PATH = "/hostile-sticker.png";

export default function StickerLab() {
  const [said, setSaid] = useState("sending…");
  // One send per visit: development's StrictMode runs an effect twice.
  const sent = useRef(null);
  useEffect(() => {
    let gone = false;
    sent.current ??= defaultCore().send("chat", {
      type: "sticker",
      clientId: crypto.randomUUID(),
      sticker: { builtin: `${API_ORIGIN}${HOSTILE_STICKER_PATH}`, width: 160, height: 160 },
    });
    sent.current.then(() => !gone && setSaid("hostile sticker sent")).catch((error) => !gone && setSaid(`not sent: ${error?.message ?? error}`));
    return () => {
      gone = true;
    };
  }, []);
  return (
    <div className="app-section">
      <header className="app-section__head">
        <h1 className="app-section__title">sticker lab</h1>
      </header>
      <p className="app-section__body" style={{ padding: "0 16px" }}>
        {said}
      </p>
    </div>
  );
}
