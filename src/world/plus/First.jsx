// The paywall the first time, by itself (firstOffer.js says where and why), and "it's yours" if they take it. Over the first run, before
// there's an app around it: PlusHost.jsx, where it opens from then on, isn't there yet.
import { useEffect, useState } from "react";
import { usePlus, usePlusLive } from "./usePlus.js";
import { askStore } from "./plans.js";
import Paywall from "./Paywall.jsx";
import Welcome from "./Welcome.jsx";

const OUT_MS = 180;

/** Everything it needs before it may open: this file, its picture, and the store's own plans. */
export const lookAhead = askStore;

export default function First({ userId, ahead }) {
  const [shown, setShown] = useState("paywall"); // "paywall", "welcome", null
  const [leaving, setLeaving] = useState(false);
  const [restored, setRestored] = useState(false);
  usePlusLive();
  const plus = usePlus();
  const leave = () => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(() => setShown(null), OUT_MS);
  };
  // A parent said yes, or it was bought on their other phone, while this was open.
  const on = Boolean(plus.data.on);
  useEffect(() => {
    if (on) setShown((page) => (page === "paywall" ? "welcome" : page));
  }, [on]);
  if (shown === "paywall")
    return (
      <Paywall
        userId={userId}
        about={{ reason: "first" }}
        ahead={ahead}
        leaving={leaving}
        onClose={leave}
        onFree={leave}
        onBought={({ restore }) => {
          setRestored(Boolean(restore));
          setShown("welcome");
        }}
      />
    );
  return shown === "welcome" ? <Welcome restore={restored} paired={false} leaving={leaving} onDone={leave} /> : null;
}
