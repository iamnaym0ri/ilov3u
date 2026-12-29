// Where the mending sheet lives (round 7), once, in the app's shell: a broken flame on Us or in the chat opens it, never
// anything else. It also finishes a mend that was paid for while the app closed (only where mends are sold at all).
import { lazy, Suspense, useEffect, useState } from "react";
import { useAccount } from "../../lib/account.js";
import { MENDS_FOR_SALE } from "../../../shared/limits.js";
import { MEND_EVENT } from "./open.js";
import { useSaveMend } from "./useStreak.js";

const MendSheet = /* @__PURE__ */ lazy(() => import("./MendSheet.jsx"));

export default function MendHost() {
  const [broken, setBroken] = useState(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = (event) => {
      setBroken(event.detail);
      setOpen(true);
    };
    window.addEventListener(MEND_EVENT, show);
    return () => window.removeEventListener(MEND_EVENT, show);
  }, []);
  return (
    <>
      {MENDS_FOR_SALE && <Finish />}
      {broken && (
        <Suspense fallback={null}>
          <MendSheet key={broken.days.join()} open={open} broken={broken} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}

function Finish() {
  const id = useAccount().data?.id ?? null;
  const save = useSaveMend();
  useEffect(() => {
    if (!id) return undefined;
    // Asks the store only when something is waiting, now and whenever the app comes back (a parent may have said yes).
    const finish = async () => {
      if (document.hidden) return;
      const { finishMend, mendAsked } = await import("./shop.js");
      if (!mendAsked()) return;
      const { mendStore } = await import("../../lib/purchases.js");
      await finishMend({ store: await mendStore(id), write: (days) => save(days, { paid: true }) });
    };
    const run = () => finish().catch(() => {}); // (still waiting: next time)
    run();
    document.addEventListener("visibilitychange", run);
    return () => document.removeEventListener("visibilitychange", run);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
