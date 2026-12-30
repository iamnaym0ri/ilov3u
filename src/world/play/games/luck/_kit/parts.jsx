import { useEffect } from "react";
import { restoreAudioSession, unlockAudio } from "./sound.js";
import Solo from "../../_solo/Solo.jsx";
import "./kit.css";
import { phoneZone } from "../../../../../../shared/timeZone.js";

// What the luck shelf's games share beyond the kit all solo games have (_solo).

/** A luck game in the kit's frame (_solo/Solo.jsx). `steps`: how it goes, line by line. Its own sounds wake with the first touch. */
export function LuckGame({ steps, children, ...rest }) {
  useEffect(() => restoreAudioSession, []);
  return (
    <Solo
      onPointerDownCapture={unlockAudio}
      rules={
        <ul>
          {steps.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      }
      {...rest}
    >
      {children}
    </Solo>
  );
}

/**
 * "tomorrow" in words partner A would use: how long until midnight on this phone. The server's day
 * is the person's own zone (routes/gamesLuck.js), which is this phone's.
 */
export function untilTomorrow(now = new Date(), timeZone = phoneZone()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === "hour").value);
  const minute = Number(parts.find((p) => p.type === "minute").value);
  const left = (24 * 60) - (hour * 60 + minute);
  if (left <= 60) return `in ${Math.max(1, left)} min`;
  return `in ${Math.round(left / 60)} h`;
}
