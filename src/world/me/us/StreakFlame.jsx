// The streak, beside the settings at the top of Us (round 2): a small living flame and the days in a
// row. Lit today, it burns; while today is still open, it's a low ember waiting for either of them; at
// nothing it's only an outline. A tap says what it means, in one line. Broken lately (round 7), it's small and smoky, and
// a tap opens the mending (src/world/streak); mended by the other one, it says so once.
import { useEffect, useState } from "react";
import Roll from "../../../shared/Roll.jsx";
import { haptic } from "../../../lib/native.js";
import { MEND } from "../../streak/mends.js";
import { nowLooked, openMend } from "../../streak/open.js";
import "../../streak/streak.css";

/** Each tongue lies on a sheet of its own, one over the other: the phone moves those by itself. (Inside one drawing the whole flame would be
 * drawn anew on every frame.) */
const Sheet = ({ part, children }) => (
  <svg className={part} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    {children}
  </svg>
);

export function LivingFlame({ size = 28, state = "lit" }) {
  return (
    <span className="flame" data-state={state} style={{ width: size, height: size }} aria-hidden="true">
      {state !== "broken" && <Sheet part="flame__glow"><circle cx="16" cy="19" r="12" fill="#ffc861" /></Sheet>}
      {state === "broken" ? (
        <Sheet><g transform="scale(1.250)">
          <path className="pl-smoke" d="M15.400 13.500c-1.700-1.500 1.700-2.800.2-4.700s1.300-2.600.2-4.300" />
          <path className="pl-smoke pl-smoke--b" d="M17.800 13c1.300-1.400-1.200-2.500.1-4.100s-.8-2.400.3-3.700" />
          <path className="pl-ember" d="M16.300 14.500c.5 3 5.100 4.700 5.100 9a5.400 5.400 0 0 1-10.800 0c0-2 1-3.300 2-4.300.3 1.200.9 2 1.700 2.300-.1-2.700.4-5.100 2-7Z" />
          <path className="pl-ember--in" d="M16.200 21.800c.3 1.200 2 1.900 2 3.500a2.200 2.200 0 0 1-4.400 0c0-1.500 1.600-2 2.400-3.500Z" />
        </g></Sheet>
      ) : state === "out" ? (
        // The flame it will be, in outline (the bare wick read as a stray mark next to the settings).
        <Sheet><path d="M16.500 5c.7 4.500 7 7.300 7 14a7.500 7.500 0 0 1-15 0c0-3 1.400-5 2.900-6.600.3 1.900 1.200 3 2.500 3.600C13.500 11.500 14.200 7.900 16.500 5Z" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinejoin="round" strokeDasharray="3 2.600" /></Sheet>
      ) : (
        <>
          <Sheet part="flame__outer"><path d="M16.500 3c.8 5 8.5 8 8.5 16a9 9 0 0 1-18 0c0-3.5 1.7-5.8 3.4-7.6.4 2.2 1.5 3.5 2.9 4.2C13 10.5 13.9 6.3 16.5 3Z" fill="#e9442f" /></Sheet>
          <Sheet part="flame__mid"><path d="M16.600 10c.5 3.3 5.2 5.3 5.2 10a5.800 5.8 0 0 1-11.6 0c0-2.2 1-3.7 2.1-4.8.3 1.3.9 2.1 1.9 2.5-.2-2.9.6-5.6 2.4-7.7Z" fill="#ff9a2e" /></Sheet>
          <Sheet part="flame__core"><path d="M16.300 17.5c.4 1.8 2.9 2.7 2.9 5.2a3.200 3.2 0 0 1-6.4 0c0-2.2 2.4-2.9 3.5-5.2Z" fill="#fff0b3" /></Sheet>
          <Sheet part="flame__spark"><circle cx="11" cy="9" r="1.1" fill="#ffb03a" /></Sheet>
          <Sheet part="flame__spark flame__spark--b"><circle cx="22" cy="8" r=".9" fill="#ffb03a" /></Sheet>
        </>
      )}
    </span>
  );
}

/** `broken`, `dot`, `mended`: what useStreak (src/world/streak) says of it; without them it's the flame as it always was. */
export default function StreakFlame({ streak, today, broken = null, dot = false, mended = null, partner = null }) {
  const days = Number.isFinite(streak) ? Math.max(0, Math.floor(streak)) : 0;
  const state = broken ? "broken" : days === 0 ? "out" : today ? "lit" : "low";
  const [tip, setTip] = useState(false);
  const [told, setTold] = useState(false); // "mochi mended our streak" is up
  useEffect(() => {
    if (!mended) return undefined;
    setTold(true);
    setTip(true);
    const said = setTimeout(() => nowLooked({ mended }), 1200); // (seen, not only drawn)
    return () => clearTimeout(said);
  }, [mended]);
  useEffect(() => {
    if (!tip) return undefined;
    const close = () => (setTip(false), setTold(false));
    const away = setTimeout(close, told ? 5200 : 3600);
    document.addEventListener("pointerdown", close, true);
    document.addEventListener("scroll", close, true);
    return () => {
      clearTimeout(away);
      document.removeEventListener("pointerdown", close, true);
      document.removeEventListener("scroll", close, true);
    };
  }, [tip]); // eslint-disable-line react-hooks/exhaustive-deps
  const words = told ? MEND.theirs(partner) : broken ? MEND.broken(broken) : state === "out" ? "say something to each other today and it lights" : state === "lit" ? `${days} ${days === 1 ? "day" : "days"} in a row, both of you` : `${days} ${days === 1 ? "day" : "days"} in a row. today’s still open`;
  return (
    <span className="streak">
      <button
        type="button"
        className="streak__button"
        data-state={state}
        aria-label={words}
        aria-haspopup={broken ? "dialog" : undefined}
        onClick={() => {
          haptic("light");
          if (broken) return openMend(broken);
          setTip((on) => !on);
        }}
      >
        <LivingFlame state={state} />
        {days > 0 && (
          <b>
            <Roll value={days} rise="streak" />
          </b>
        )}
        {dot && <i className="pl-dot" aria-hidden="true" />}
      </button>
      {tip && <span className="streak__tip" role="status">{words}</span>}
    </span>
  );
}
