import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { EditField, EditSheet } from "../../../shared/edit/EditPencil.jsx";
import BirthdayFields from "../../../shared/edit/BirthdayFields.jsx";
import { LINE_MAX, ADDRESS_PRESETS, ADDRESS_MAX, namesKey, readCard, saveCard, shareCardInSpace } from "../../../lib/account.js";
import { birthdaysKey } from "../../../lib/birthday.js";
import { birthdayOf } from "../../../../shared/birthday.js";
import { haptic } from "../../../lib/native.js";
import MoodPicker from "./MoodPicker.jsx";
import { LockIcon, Photo } from "./Photo.jsx";
import LoveLink from "./LoveLink.jsx";
import DressUp from "./rings/DressUp.jsx";
import { ringOf } from "./rings/list.js";
import "./sheets.css";

// "your half" (B1, B2): today first (the 16 feelings, then the social battery), both saved as
// they're chosen; then the rest of this person's half, which waits for "done": the "tell <them>
// when it changes" switch, their form of address, a line and the birthday. Their picture, its ring and their name have
// a page of their own, which the sheet turns to (round 4: rings/DressUp.jsx); that keeps what it changed by itself.
// Only this person's half is here: there's no path to edit the other one.

const faceOf = (card) => ({ name: card?.name ?? "", picture: card?.picture ?? null, ring: card?.ring ?? null, nameLook: card?.nameLook ?? null });

function fieldsOf(card) {
  const birthday = card?.birthday ?? null;
  const preset = ADDRESS_PRESETS.includes(card?.address ?? "");
  return {
    address: card?.address ?? "",
    own: Boolean(card?.address) && !preset,
    line: card?.line ?? "",
    notify: card?.notify !== false,
    month: birthday ? Number(birthday.slice(0, 2)) : "",
    day: birthday ? Number(birthday.slice(3, 5)) : "",
  };
}

const same = (a, b) => ["address", "line", "notify", "month", "day"].every((key) => a[key] === b[key]);

function Switch({ checked, onChange, label, hint }) {
  return (
    <button type="button" className="us-switch-row" role="switch" aria-checked={checked} aria-label={`${label}. ${hint}`} onClick={() => onChange(!checked)}>
      <span className="us-switch-row__words" aria-hidden="true">
        <b>{label}</b>
        <span>{hint}</span>
      </span>
      <span className={`us-switch${checked ? " is-on" : ""}`} aria-hidden="true" />
    </button>
  );
}

export default function HalfSheet({ open, onClose, today, partnerName, partner, paired, card: given = null }) {
  const queryClient = useQueryClient();
  const [start, setStart] = useState(() => fieldsOf(given ?? readCard()));
  const [fields, setFields] = useState(start);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [offline, setOffline] = useState(false);
  const [face, setFace] = useState(() => faceOf(given ?? readCard()));
  const [dressing, setDressing] = useState(false);
  const mine = useRef(null);
  const them = partnerName || "your person";

  useEffect(() => {
    if (!open) return;
    const now = fieldsOf(readCard() ?? given);
    setStart(now);
    setFields(now);
    setFace(faceOf(readCard() ?? given));
    setDressing(false);
    setError(null);
    setOffline(typeof navigator !== "undefined" && navigator.onLine === false);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch) => setFields((was) => ({ ...was, ...patch }));

  /** Kept on this phone at once, then sent on its way. */
  const share = async () => {
    await shareCardInSpace().catch(() => setOffline(true));
    await queryClient.invalidateQueries({ queryKey: namesKey });
  };
  const keepFace = (next) => {
    saveCard({ ...(readCard() ?? {}), ...next });
    setFace(next);
    share();
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const card = readCard() ?? {};
      saveCard({
        ...card,
        skipName: !card.name, // (none yet: it's asked for where it's written)
        address: fields.address,
        line: fields.line,
        notify: fields.notify,
        birthday: fields.month && fields.day ? birthdayOf(fields.month, fields.day) : null,
      });
      await share();
      await queryClient.invalidateQueries({ queryKey: birthdaysKey });
    } finally {
      setSaving(false);
    }
  };

  const dress = () => {
    haptic("light");
    setDressing(true);
  };
  const ownAddress = fields.own;
  return (
    <EditSheet
      open={open}
      title="your half"
      variant="us"
      onClose={onClose}
      dirty={!same(fields, start)}
      saveLabel="done"
      saving={saving}
      error={error}
      onSave={save}
    >
      <div className="us-sheet">
        <div className="us-own">
          <div className="us-own__pair">
            <div className="us-own__scale" aria-hidden="true">
              <LoveLink paired={paired} />
              <span ref={mine} className="us-own__photo us-own__photo--mine">
                <Photo picture={face.picture} name={face.name || "you"} ring={face.ring} />
              </span>
              <span className="us-own__photo us-own__photo--theirs">
                {paired ? <Photo picture={partner?.picture} name={them} ring={partner?.ring} flip={Boolean(ringOf(partner?.ring)?.faces)} /> : <Photo slot />}
                <span className="us-own__badge us-own__badge--lock">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
                    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
                  </svg>
                </span>
              </span>
            </div>
            <button type="button" className="us-own__tap" tabIndex={-1} aria-hidden="true" onClick={dress} />
          </div>
          <button type="button" className="us-own__dress" onClick={dress}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M10 3.4c.8 5.1 2.6 6.9 7.7 7.7-5.1.8-6.9 2.6-7.7 7.7-.8-5.1-2.6-6.9-7.7-7.7 5.1-.8 6.9-2.6 7.7-7.7ZM18.6 14.6c.4 2.3 1.200 3.100 3.400 3.500-2.200.4-3 1.200-3.400 3.500-.4-2.300-1.200-3.100-3.400-3.500 2.200-.4 3-1.200 3.400-3.500Z" />
            </svg>
            {face.name ? "decorate your picture and name" : "add your name and picture"}
          </button>
          <p className="us-own__note">
            <LockIcon />
            <span>only you can change your half. {them}’s stays theirs.</span>
          </p>
        </div>

        <MoodPicker today={today} them={them} offline={offline} />

        <Switch checked={fields.notify} onChange={(notify) => set({ notify })} label={`tell ${them} when it changes`} hint={`a gentle note, worded on ${them}’s phone`} />

        <div className="edit-field">
          <span className="edit-field__label" id="us-address">
            pronouns
          </span>
          <div className="us-chips" role="radiogroup" aria-labelledby="us-address">
            {ADDRESS_PRESETS.map((value) => (
              <button key={value} type="button" role="radio" aria-checked={!ownAddress && fields.address === value} className="us-chip" onClick={() => set({ address: fields.address === value ? "" : value, own: false })}>
                {value}
              </button>
            ))}
            <button type="button" role="radio" aria-checked={ownAddress} className="us-chip" onClick={() => set({ own: true, address: ownAddress ? fields.address : "" })}>
              your own
            </button>
          </div>
          {ownAddress && (
            <input type="text" className="us-chips__own" aria-label="your own pronouns" value={fields.address} maxLength={ADDRESS_MAX} onChange={(event) => set({ address: event.target.value })} />
          )}
        </div>

        <EditField label="a line about you" hint="sealed on your phone; the server never sees your half">
          <input type="text" value={fields.line} maxLength={LINE_MAX} onChange={(event) => set({ line: event.target.value })} />
        </EditField>

        <EditField label="birthday" hint={`${them} gets a little reminder. the year stays yours.`}>
          <BirthdayFields month={fields.month} day={fields.day} onMonth={(month) => set({ month })} onDay={(day) => set({ day })} />
        </EditField>
      </div>
      {dressing && <DressUp from={mine} start={face} partner={partner} them={them} onKeep={keepFace} onGone={() => setDressing(false)} />}
    </EditSheet>
  );
}
