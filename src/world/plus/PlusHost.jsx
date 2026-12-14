// Where the plus paywall and "welcome to plus" open (lists/83), once, in the app's shell: when someone
// taps a plus thing (openPaywall, open.js) or from settings; then, once Apple confirms, the welcome.
// Never after the intro (the intro ends at the sign-in), and never for someone who already has plus.
// PLUS_ON off: nothing here is drawn, fetched or listened for.
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useAccount, useNames } from "../../lib/account.js";
import { tellNativeLimits } from "../../lib/core.js";
import { LIMITS_ON, PLUS_ON } from "../../../shared/limits.js";
import { PAYWALL_EVENT, WELCOME_EVENT } from "./open.js";
import { usePlus, usePlusLive } from "./usePlus.js";

// Pure: with plus off the build leaves both out altogether.
const Paywall = /* @__PURE__ */ lazy(() => import("./Paywall.jsx"));
const Welcome = /* @__PURE__ */ lazy(() => import("./Welcome.jsx"));

export default function PlusHost() {
  return PLUS_ON ? <Host /> : null;
}

function Host() {
  usePlusLive();
  const plus = usePlus();
  const account = useAccount();
  const names = useNames();
  const [shown, setShown] = useState(null); // { kind: "paywall", reason } | { kind: "welcome", restore }
  const has = useRef(false);
  has.current = Boolean(plus.data.on);

  useEffect(() => {
    const open = (event) => {
      if (has.current) return;
      setShown((now) => now ?? { kind: "paywall", reason: event.detail?.reason ?? "settings" });
    };
    const welcome = (event) => setShown({ kind: "welcome", restore: event.detail?.restore !== false });
    window.addEventListener(PAYWALL_EVENT, open);
    window.addEventListener(WELCOME_EVENT, welcome);
    return () => {
      window.removeEventListener(PAYWALL_EVENT, open);
      window.removeEventListener(WELCOME_EVENT, welcome);
    };
  }, []);

  // The lock screen's own buttons keep the same limits (the candle a day).
  useEffect(() => {
    if (LIMITS_ON && !plus.isLoading) tellNativeLimits({ on: true, plus: Boolean(plus.data.on) });
  }, [plus.isLoading, plus.data.on]);

  if (!shown) return null;
  return (
    <Suspense fallback={null}>
      {shown.kind === "paywall" ? (
        <Paywall userId={account.data?.id ?? null} onClose={() => setShown(null)} onBought={({ restore }) => setShown({ kind: "welcome", restore })} />
      ) : (
        <Welcome restore={shown.restore} paired={Boolean(plus.data.paired)} me={names.myName} partner={plus.data.paired ? names.partner : null} onDone={() => setShown(null)} />
      )}
    </Suspense>
  );
}
