// Opens and closes a sitting (Sitting.jsx, loaded when it's first wanted): it stays on the screen while it slides away.
import { Suspense, lazy, useEffect, useState } from "react";
import { prefersLessMotion } from "../../../shared/effects.js";

const Sitting = lazy(() => import("./Sitting.jsx"));
const AWAY = 240;

/** `set`: what's being played (sets.js, or "mix", "waiting", "news"), null when nothing is. */
export default function SittingDoor({ set, aloud, onClose }) {
  const [shown, setShown] = useState(set ? { set, aloud, n: 0 } : null);
  useEffect(() => {
    if (set) return void setShown((was) => ({ set, aloud, n: (was?.n ?? 0) + 1 }));
    const timer = setTimeout(() => setShown(null), prefersLessMotion() ? 0 : AWAY);
    return () => clearTimeout(timer);
  }, [set, aloud]);
  return shown ? <Suspense fallback={null}><Sitting key={shown.n} set={shown.set} aloud={shown.aloud} onClose={onClose} leaving={!set} /></Suspense> : null;
}
