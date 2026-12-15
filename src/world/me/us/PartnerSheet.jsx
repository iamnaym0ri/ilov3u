import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { defaultCore } from "../../../lib/core.js";
import { itemsKey } from "../../../lib/coreItems.js";
import { haptic } from "../../../lib/native.js";
import { tellTrouble } from "../../../lib/optimistic.js";
import { usePartnerClock } from "../../../lib/session.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { comfortFor, comfortSignal } from "../../../../shared/feelings.js";
import { SOON_DAYS, birthdayInfo } from "../../../../shared/birthday.js";
import { phoneDay } from "../../../lib/days.js";
import { TodayTag, UsObject, todaySays } from "./Feeling.jsx";
import { LockIcon, Photo } from "./Photo.jsx";
import { clockText } from "../../../../shared/phoneUnits.js";

// Their half, to read (C, K): the photo overlapping the sheet's top, their name, form of address and line,
// their large today tag, "10:41 there" when their zone differs and "birthday in 23 days" within 30
// days, then one button: the comfort signal when their feeling needs care ("send i love you"),
// else "send a <3"; and "message". The signal is the same free heart signal as everywhere, sealed
// on this phone (the server never learns which one it was).

const ICON = { width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" };
const CHIP_ICONS = {
  clock: (
    <svg {...ICON}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  ),
  cake: (
    <svg {...ICON}>
      <path d="M4.5 20.5h15v-7a2 2 0 0 0-2-2h-11a2 2 0 0 0-2 2z" />
      <path d="M4.5 15.5c1.9 1.3 3.6 1.3 5 0s3.1-1.3 5 0 3.6 1.3 5 0M12 11.5V8.5M12 6.2c-.9-.8-.9-1.9 0-3.2.9 1.3.9 2.4 0 3.2z" />
    </svg>
  ),
};

// Their time now, on this phone's clock (12 or 24 hours; shared/phoneUnits.js).
const clock = (timeZone) => clockText(new Date(), { timeZone });

export default function PartnerSheet({ open, onClose, partner, name, today, onSent }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { tz } = usePartnerClock();
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    setSent(false);
    setFailed(false);
    const onKey = (event) => event.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  useEffect(() => {
    if (!sent) return undefined;
    const timer = setTimeout(() => setSent(false), 2000);
    return () => clearTimeout(timer);
  }, [sent]);
  if (!open) return null;

  const comfort = comfortFor(today.feeling);
  const birthday = partner?.birthday ? birthdayInfo(phoneDay(), partner.birthday) : null;
  const chips = [];
  if (tz && tz !== phoneZone()) chips.push({ icon: "clock", text: `${clock(tz)} there` });
  if (birthday?.daysUntil > 0 && birthday.daysUntil <= SOON_DAYS) chips.push({ icon: "cake", text: `birthday in ${birthday.daysUntil} ${birthday.daysUntil === 1 ? "day" : "days"}` });
  if (birthday?.isBirthday) chips.push({ icon: "cake", text: "birthday today ♡" });

  // request 445 A5: "sent" at once; the core sends it behind, and says so if it didn't go.
  const send = () => {
    setFailed(false);
    haptic("success");
    setSent(true);
    onSent?.();
    defaultCore()
      .send("signal", comfortSignal(comfort))
      .then(
        () => queryClient.invalidateQueries({ queryKey: itemsKey }),
        () => {
          haptic("warning");
          setSent(false);
          setFailed(true);
          tellTrouble({ words: "that didn’t reach them", retry: send });
        },
      );
  };

  return createPortal(
    <div className="us-psheet" role="presentation" onClick={(event) => event.target === event.currentTarget && onClose?.()}>
      <div className="us-psheet__panel" role="dialog" aria-modal="true" aria-label={`${name}’s half`}>
        <span className="us-psheet__grabber" aria-hidden="true" />
        <button type="button" className="us-psheet__close" aria-label="close" onClick={() => onClose?.()}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <span className="us-psheet__photo">
          <Photo picture={partner?.picture} name={name} ring={partner?.ring} size={96} />
        </span>
        <h2 className="us-psheet__name">{name}</h2>
        {partner?.address && <p className="us-psheet__address">{partner.address}</p>}
        {partner?.line && <p className="us-psheet__line">{partner.line}</p>}
        {(today.feeling || today.battery != null) && (
          <div className="us-psheet__tag" aria-label={todaySays(today)} role="img">
            <TodayTag feeling={today.feeling} battery={today.battery} size="l" />
          </div>
        )}
        {chips.length > 0 && (
          <p className="us-psheet__chips">
            {chips.map((chip) => (
              <span key={chip.text} className="us-psheet__chip">
                {CHIP_ICONS[chip.icon]}
                {chip.text}
              </span>
            ))}
          </p>
        )}
        <div className="us-psheet__buttons">
          <button type="button" className={`us-button us-button--primary${sent ? " is-sent" : ""}`} onClick={send} disabled={sent} aria-live="polite">
            {sent ? (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.2 4.2L19 7" />
                </svg>
                <span>
                  sent <span aria-hidden="true">♡</span>
                </span>
              </>
            ) : (
              <>
                <span className="us-button__heart" aria-hidden="true">
                  <UsObject name="heart" />
                </span>
                <span>{comfort?.button ?? "send a <3"}</span>
              </>
            )}
          </button>
          <button type="button" className="us-button" onClick={() => navigate("/world/chat")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 4.5c4.7 0 8 3 8 6.8s-3.3 6.8-8 6.8c-1 0-2-.1-2.9-.4L5 19.5l1.1-3.6C4.8 14.7 4 13.1 4 11.3 4 7.5 7.3 4.5 12 4.5z" />
            </svg>
            message
          </button>
        </div>
        {failed && (
          <p className="us-quiet" role="alert">
            that didn’t send. try again?
          </p>
        )}
        <p className="us-psheet__foot">
          <LockIcon />
          <span>
            {name}’s half. only {name} can change it.
          </span>
        </p>
      </div>
    </div>,
    document.body,
  );
}
