// A number whose digits roll to their new value, each on its own drum (round 2): the countdown, the
// days together, the streak. Only transforms move. Whatever counts up from 0 does it once (firstTime.js).
import { useEffect, useState } from "react";
import { useFirstTime } from "./firstTime.js";
import "./Roll.css";

const DIGITS = Array.from({ length: 10 }, (_, i) => i);

function Drum({ digit, order }) {
  return (
    <span className="roll__drum" style={{ "--d": digit, "--o": order }}>
      {DIGITS.map((n) => (
        <i key={n}>{n}</i>
      ))}
    </span>
  );
}

/** `value`: a whole number; `pad`: at least this many digits; `rise`: a name; the first time it's seen it rolls up from 0. */
export default function Roll({ value, pad = 1, rise = null, group = false }) {
  const first = useFirstTime(rise);
  const [shown, setShown] = useState(first ? 0 : value);
  useEffect(() => {
    if (shown === value) return undefined;
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setShown(value)));
    return () => cancelAnimationFrame(frame);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const size = Math.max(pad, String(value).length);
  const text = String(shown).padStart(size, "0");
  return (
    <span className="roll" aria-hidden="true">
      {Array.from(text).map((digit, i) => {
        const place = size - i;
        return (
          <span key={place} className="roll__cell">
            <Drum digit={Number(digit)} order={place} />
            {group && place > 1 && (place - 1) % 3 === 0 && <span className="roll__comma">,</span>}
          </span>
        );
      })}
    </span>
  );
}
