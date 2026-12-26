import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { EditField, EditSheet } from "../../../shared/edit/EditPencil.jsx";
import BirthdayFields from "../../../shared/edit/BirthdayFields.jsx";
import { LINE_MAX, NAME_MAX, ADDRESS_PRESETS, ADDRESS_MAX, RINGS, namesKey, readCard, saveCard, shareCardInSpace, smallPicture } from "../../../lib/account.js";
import { birthdaysKey } from "../../../lib/birthday.js";
import { useSetToday } from "../../../lib/days.js";
import { haptic } from "../../../lib/native.js";
import { birthdayOf } from "../../../../shared/birthday.js";
import { LIMITS_ON, PLUS_ON } from "../../../../shared/limits.js";
import { openPaywall } from "../../plus/open.js";
import { usePaid } from "../../plus/usePlus.js";
import { US_FEELINGS } from "../../../../shared/feelings.js";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../../../shared/plainLetters.js";
import { FeelingMark, feelVars } from "./Feeling.jsx";
import BatteryPicker from "./BatteryPicker.jsx";
import { LockIcon, Photo } from "./Photo.jsx";
import LoveLink from "./LoveLink.jsx";
import { Picks } from "../../mail/soft.jsx";
import "./sheets.css";

// "your half" (B1, B2): today first (the 16 feelings, then the social battery), both saved as
// they're chosen; then the rest of this person's half, which waits for "done": the "tell <them>
// when it changes" switch, the name as typed, their form of address, a line, the photo ring and the birthday.
// Only this person's half is here: there's no path to edit the other one.

const RING_LABEL = { plain: "plain", crochet: "crochet", satin: "satin", gold: "gold foil" };

function fieldsOf(card) {
  const birthday = card?.birthday ?? null;
  const preset = ADDRESS_PRESETS.includes(card?.address ?? "");
  return {
    name: card?.name ?? "",
    picture: card?.picture ?? null,
    address: card?.address ?? "",
    own: Boolean(card?.address) && !preset,
    line: card?.line ?? "",
    ring: card?.ring ?? "plain",
    notify: card?.notify !== false,
    month: birthday ? Number(birthday.slice(0, 2)) : "",
    day: birthday ? Number(birthday.slice(3, 5)) : "",
  };
}

const same = (a, b) => ["name", "picture", "address", "line", "ring", "notify", "month", "day"].every((key) => a[key] === b[key]);

/** The sixteen, four by four, and one ring that goes to the chosen one, in that feeling's own colour. */
function Tiles({ chosen, onChoose }) {
  const at = US_FEELINGS.findIndex((feeling) => feeling.key === chosen);
  const last = useRef(0);
  if (at >= 0) last.current = at;
  return (
    <div className="us-tiles" role="group" aria-label="how are you feeling?">
      <span className="us-tiles__ring" data-none={at < 0 || undefined} aria-hidden="true" style={{ ...feelVars(US_FEELINGS[last.current].key), "--col": last.current % 4, "--row": Math.floor(last.current / 4) }} />
      {US_FEELINGS.map((feeling, i) => {
        const on = chosen === feeling.key;
        return (
          <button
            key={feeling.key}
            type="button"
            className={`us-tile${on ? " is-on" : ""}`}
            style={feelVars(feeling.key)}
            aria-pressed={on}
            onClick={() => onChoose(on ? null : feeling.key)}
          >
            <span className="us-tile__face" aria-hidden="true">
              <FeelingMark feeling={feeling.key} size={36} life={on ? "full" : "soft"} i={i} />
            </span>
            <span className="us-tile__label">{feeling.label}</span>
          </button>
        );
      })}
    </div>
  );
}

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
  const paid = usePaid();
  const queryClient = useQueryClient();
  const setToday = useSetToday();
  const [start, setStart] = useState(() => fieldsOf(given ?? readCard()));
  const [fields, setFields] = useState(start);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  // lists/71: the name is a design field: fancy letters come out (the hint says where styles live).
  const [fancy, setFancy] = useState(false);
  const [offline, setOffline] = useState(false);
  const file = useRef(null);
  const them = partnerName || "your person";

  useEffect(() => {
    if (!open) return;
    const now = fieldsOf(readCard() ?? given);
    setStart(now);
    setFields(now);
    setError(null);
    setOffline(typeof navigator !== "undefined" && navigator.onLine === false);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch) => setFields((was) => ({ ...was, ...patch }));
  const choose = (patch) => {
    haptic("selection");
    setToday.mutate(patch);
  };

  const pick = async (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    const small = await smallPicture(chosen).catch(() => null);
    if (small) set({ picture: small });
    else setError("That picture didn’t work. Try another?");
  };

  const save = async () => {
    const name = fields.name.trim();
    if (!name) throw new Error("A name, please.");
    setSaving(true);
    setError(null);
    try {
      const card = readCard() ?? {};
      saveCard({
        ...card,
        name,
        picture: fields.picture,
        address: fields.address,
        line: fields.line,
        ring: fields.ring,
        notify: fields.notify,
        birthday: fields.month && fields.day ? birthdayOf(fields.month, fields.day) : null,
      });
      await shareCardInSpace().catch(() => setOffline(true));
      await queryClient.invalidateQueries({ queryKey: namesKey });
      await queryClient.invalidateQueries({ queryKey: birthdaysKey });
    } finally {
      setSaving(false);
    }
  };

  const ownAddress = fields.own;
  return (
    <EditSheet
      open={open}
      title="your half"
      variant="us"
      onClose={onClose}
      dirty={!same(fields, start)}
      saveDisabled={!fields.name.trim()}
      saveLabel="done"
      saving={saving}
      error={error}
      onSave={save}
    >
      <div className="us-sheet">
        <div className="us-own">
          <div className="us-own__pair" aria-hidden="true">
            <div className="us-own__scale">
              <LoveLink paired={paired} />
              <span className="us-own__photo us-own__photo--mine">
                <Photo picture={fields.picture} name={fields.name || "you"} ring={fields.ring === "plain" ? null : fields.ring} />
              </span>
              <span className="us-own__photo us-own__photo--theirs">
                {paired ? <Photo picture={partner?.picture} name={them} ring={partner?.ring} /> : <Photo slot />}
                <span className="us-own__badge us-own__badge--lock">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
                    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
                  </svg>
                </span>
              </span>
            </div>
          </div>
          <button type="button" className="us-own__badge us-own__badge--camera" aria-label="change your photo" onClick={() => file.current?.click()}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z" />
              <circle cx="12" cy="13.2" r="3.3" />
            </svg>
          </button>
          <input ref={file} type="file" accept="image/*" hidden onChange={pick} />
          <p className="us-own__note">
            <LockIcon />
            <span>only you can change your half. {them}’s stays theirs.</span>
          </p>
        </div>

        <section className="us-field">
          <p className="us-field__label">
            <span>how are you feeling?</span>
            <span className="us-field__aside">resets at midnight</span>
          </p>
          <Tiles chosen={today.feeling} onChoose={(feeling) => choose({ feeling })} />
        </section>

        <section className="us-field">
          <p className="us-field__label">
            <span>social battery</span>
            <span className="us-field__aside">drag across</span>
          </p>
          <BatteryPicker value={today.battery ?? 0} onChange={(battery) => setToday.mutate({ battery })} />
        </section>
        {(setToday.isError || offline) && <p className="us-quiet">saved on this phone. it reaches {them} when you’re back online.</p>}

        <Switch checked={fields.notify} onChange={(notify) => set({ notify })} label={`tell ${them} when it changes`} hint={`a gentle note, worded on ${them}’s phone`} />

        <EditField label="your name" hint={fancy ? FANCY_HINT : `${them} sees it exactly as you type it · ${fields.name.length}/${NAME_MAX}`}>
          <input
            type="text"
            value={fields.name}
            maxLength={NAME_MAX}
            autoComplete="nickname"
            onChange={(event) => {
              const raw = event.target.value;
              if (hadFancyLetters(raw)) setFancy(true);
              set({ name: hadFancyLetters(raw) ? plainLetters(raw) : raw });
            }}
          />
        </EditField>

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

        <div className="edit-field">
          <span className="edit-field__label">photo ring</span>
          <Picks
            label="photo ring"
            value={fields.ring}
            onChange={(ring) => (LIMITS_ON && !paid && ring !== "plain" ? openPaywall("ring") : set({ ring }))}
            options={RINGS.map((ring) => [ring, PLUS_ON && ring !== "plain" ? `${RING_LABEL[ring]} · plus` : RING_LABEL[ring], <Photo key={ring} picture={fields.picture} name={fields.name || "you"} ring={ring === "plain" ? null : ring} size={52} />])}
          />
        </div>

        <EditField label="birthday" hint={`${them} gets a little reminder. the year stays yours.`}>
          <BirthdayFields month={fields.month} day={fields.day} onMonth={(month) => set({ month })} onDay={(day) => set({ day })} />
        </EditField>
      </div>
    </EditSheet>
  );
}
