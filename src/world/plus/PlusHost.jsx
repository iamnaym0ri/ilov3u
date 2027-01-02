// Where the plus paywall and "it's yours" open (lists/83), once, in the app's shell: when somebody wants to keep a plus
// thing (gate.jsx) or from settings; then, once the store says yes, the welcome, and straight back to that thing, put on.
// Never by itself (the one time it does, before there's an app, is First.jsx), and never for somebody who has plus. PLUS_ON off: nothing here is drawn, fetched or listened for.
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useAccount, useNames } from "../../lib/account.js";
import { tellNativeLimits } from "../../lib/core.js";
import { LIMITS_ON, PLUS_ON } from "../../../shared/limits.js";
import { isWaiting, keepWaiting } from "./kept.js";
import { PAYWALL_EVENT, WELCOME_EVENT } from "./open.js";
import PlusNote from "./PlusNote.jsx";
import { usePlus, usePlusLive } from "./usePlus.js";

// Pure: with plus off the build leaves both out altogether.
const Paywall = /* @__PURE__ */ lazy(() => import("./Paywall.jsx"));
const Welcome = /* @__PURE__ */ lazy(() => import("./Welcome.jsx"));
const OUT_MS = 180;

export default function PlusHost() {
  return PLUS_ON ? <Host /> : null;
}

function Host() {
  usePlusLive();
  const plus = usePlus();
  const account = useAccount();
  const names = useNames();
  const [shown, setShown] = useState(null); // { kind: "paywall" | "welcome", about, restore, from }
  const [leaving, setLeaving] = useState(false);
  const on = Boolean(plus.data.on);
  const has = useRef(on);
  has.current = on;
  const now = useRef(shown);
  now.current = shown;

  /** The page folds away, and only then does what it was for happen. */
  const leave = (then) => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(() => {
      setLeaving(false);
      setShown(null);
      then?.();
    }, OUT_MS);
  };

  useEffect(() => {
    const open = (event) => {
      const about = event.detail ?? {};
      // Plus came on in the meantime (their partner bought it a second ago): it's simply kept.
      if (has.current) return void about.kept?.();
      if (now.current) return void about.shut?.(); // one at a time
      now.current = { kind: "paywall", about };
      setShown(now.current);
    };
    const welcome = (event) => setShown({ kind: "welcome", about: {}, restore: event.detail?.restore !== false });
    window.addEventListener(PAYWALL_EVENT, open);
    window.addEventListener(WELCOME_EVENT, welcome);
    return () => {
      window.removeEventListener(PAYWALL_EVENT, open);
      window.removeEventListener(WELCOME_EVENT, welcome);
    };
  }, []);

  // Plus came on by itself: their partner bought it while this page was open, or a parent said yes at last. An open
  // paywall turns into the welcome; "ask to buy" is told once, wherever they are.
  const was = useRef(null);
  useEffect(() => {
    if (plus.unknown) return;
    const before = was.current;
    was.current = on;
    if (!on || before !== false) return;
    if (now.current?.kind === "paywall") setShown((page) => ({ ...page, kind: "welcome", from: plus.data.by === "partner" ? "partner" : "me" }));
    else if (plus.data.by === "me" && isWaiting()) setShown({ kind: "welcome", about: {}, from: "me" });
    keepWaiting(false);
  }, [on, plus.unknown]); // eslint-disable-line react-hooks/exhaustive-deps

  // The lock screen's own buttons keep the same limits (the candle a day).
  useEffect(() => {
    if (LIMITS_ON && !plus.isLoading && !plus.unknown) tellNativeLimits({ on: true, plus: on });
  }, [plus.isLoading, plus.unknown, on]);

  if (!shown) return <PlusNote plus={plus} partner={names.partner} />;
  const about = shown.about ?? {};
  return (
    <Suspense fallback={null}>
      {shown.kind === "paywall" ? (
        <Paywall
          userId={account.data?.id ?? null}
          about={about}
          leaving={leaving}
          onClose={() => leave(about.shut)}
          onFree={() => leave(about.free?.act ?? about.shut)}
          onBought={({ restore }) => setShown({ kind: "welcome", about, restore, from: "me" })}
        />
      ) : (
        <Welcome
          restore={Boolean(shown.restore)}
          from={shown.from === "partner" ? names.partner : null}
          paired={plus.data.paired !== false}
          thing={about.name && about.kept ? { name: about.name, art: about.art } : null}
          leaving={leaving}
          onDone={() => leave(about.kept)}
        />
      )}
    </Suspense>
  );
}
