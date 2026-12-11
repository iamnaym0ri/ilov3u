import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { useNotes } from "../../lib/notes.js";
import { useShrine } from "../../lib/shrine.js";
import { namesKey, readCard, saveCard, shareCardInSpace, useNames } from "../../lib/account.js";
import { birthdaysKey, useBirthdayWords } from "../../lib/birthday.js";
import BirthdayFields from "../../shared/edit/BirthdayFields.jsx";
import { birthdayOf } from "../../../shared/birthday.js";
import { useDailyStyle } from "../../shared/DailyStyle.jsx";
import { EditPencil, EditField, EditSheet } from "../../shared/edit/EditPencil.jsx";
import { MeIcon } from "./parts.jsx";
import { useCheckin, useSaveSpaceValue, useSpaceValues, phoneDay } from "../../lib/days.js";
import { TOGETHER, clearedBody, togetherBody } from "./widgetValues.js";
import { daysBetween } from "../../../shared/time.js";
import { DEFAULT_TZ } from "../../../shared/timeZone.js";

// The top of the me tab: this person's little world at a glance (server/routes/meSection.js `glance`:
// the sticker count), with a pencil for the day they count from, which either of them sets. Their
// name, picture and birthday are their own sealed profile item's (phase 4c; the birthday since 5d,
// lib/birthday.js): the card greets a birthday from the items, on this phone.
// Since phase 5c "our day" is the space's sealed `together` item (4b's, the Con widget's too), read
// and saved on the phone (lib/days.js), and the partner's check-in shows under this person's own.

export const glanceKey = ["me", "glance"];

export function useGlance() {
  return useQuery({ queryKey: glanceKey, queryFn: () => api("/me/glance"), staleTime: 30_000, refetchOnWindowFocus: true });
}

const plural = (n, one, many = `${one}s`) => (n === 1 ? one : many);

// The card says hello instead of repeating the name already in the tab's title.
function greeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: DEFAULT_TZ }).format(now));
  if (hour < 5) return "still up, lovely?";
  if (hour < 12) return "morning, lovely";
  if (hour < 18) return "hi, lovely";
  return "evening, lovely";
}

function Avatar({ url, name }) {
  return (
    <span className="me-profile__avatar" aria-hidden="true">
      {url ? (
        <img src={url} alt="" width="68" height="68" />
      ) : (
        <span className="me-profile__monogram">{name.slice(0, 1).toLowerCase()}</span>
      )}
      <svg className="me-profile__bloom" viewBox="0 0 24 24" width="22" height="22">
        <path d="M12 9.6a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8zM12 9.6c-1.2-2.2-.6-4.6 0-5.4.6.8 1.2 3.2 0 5.4zM14.4 12c2.2-1.2 4.6-.6 5.4 0-.8.6-3.2 1.2-5.4 0zM12 14.4c1.2 2.2.6 4.6 0 5.4-.6-.8-1.2-3.2 0-5.4zM9.6 12c-2.2 1.2-4.6.6-5.4 0 .8-.6 3.2-1.2 5.4 0z" />
      </svg>
    </span>
  );
}

function Stat({ to, value, label }) {
  return (
    <Link className="me-stat" to={to}>
      <strong>{value ?? "·"}</strong>
      <span>{label}</span>
    </Link>
  );
}

/** This person's birthday (month and day, or none): saved on their card and sent as their profile item. */
function BirthdaySheet({ open, onClose, birthday }) {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState("");
  const [day, setDay] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (!open) return;
    setMonth(birthday ? Number(birthday.slice(0, 2)) : "");
    setDay(birthday ? Number(birthday.slice(3, 5)) : "");
    setError(null);
  }, [open, birthday]);
  const chosen = month && day ? birthdayOf(month, day) : null;
  const save = async (value) => {
    setSaving(true);
    setError(null);
    try {
      const card = readCard();
      if (!card) throw new Error("Your card isn’t set up on this phone yet.");
      saveCard({ ...card, birthday: value });
      await shareCardInSpace();
      await queryClient.invalidateQueries({ queryKey: birthdaysKey });
      await queryClient.invalidateQueries({ queryKey: namesKey });
      onClose();
    } catch (problem) {
      setError(problem?.message ?? "That didn’t save. Try again?");
    } finally {
      setSaving(false);
    }
  };
  return (
    <EditSheet
      open={open}
      title="your birthday"
      subtitle="your partner’s phone remembers it, and both of you get a little hello on the day"
      onClose={onClose}
      dirty={chosen !== (birthday ?? null)}
      saveDisabled={!chosen}
      saving={saving}
      error={error}
      onSave={() => save(chosen)}
      onDelete={birthday ? () => save(null) : undefined}
      deleteLabel="Take my birthday off"
    >
      <EditField label="the month and the day" hint="no year. sealed on this phone, like everything else.">
        <BirthdayFields month={month} day={day} onMonth={setMonth} onDay={setDay} />
      </EditField>
    </EditSheet>
  );
}

/** The day they count from (or clearing it): either of them sets it, as their own `together` item. */
function TogetherSheet({ open, onClose, since }) {
  const [day, setDay] = useState(since ?? "");
  useEffect(() => {
    if (open) setDay(since ?? "");
  }, [open, since]);
  const save = useSaveSpaceValue(TOGETHER);
  const today = phoneDay();
  return (
    <EditSheet
      open={open}
      title="our day"
      subtitle="their card counts the days of you two from it"
      onClose={onClose}
      dirty={(day || null) !== (since ?? null)}
      saveDisabled={!togetherBody(day) || day > today}
      saving={save.isPending}
      error={save.error?.message ?? null}
      onSave={() => save.mutateAsync(togetherBody(day))}
      onDelete={since ? () => save.mutateAsync(clearedBody()) : undefined}
      deleteLabel="Take the count off their card"
    >
      <EditField label="the day it all started" hint="either of you can set it. sealed on this phone, like everything else.">
        <input type="date" value={day} max={today} onChange={(event) => setDay(event.target.value)} />
      </EditField>
    </EditSheet>
  );
}

export default function ProfileCard() {
  const glance = useGlance();
  const { current, open: openCorner, allowed } = useDailyStyle();
  const [editing, setEditing] = useState(false);
  const [editingBirthday, setEditingBirthday] = useState(false);
  const birthday = useBirthdayWords();
  const navigate = useNavigate();
  const data = glance.data;
  // Letters, notes and doodles are sealed items: the phone counts them (the server's glance can't).
  const mail = useNotes().data?.counts ?? {};
  const doodles = useShrine().shrine.gallery.filter((pin) => pin.mine).length;
  const counts = { ...(data?.counts ?? {}), letters: mail.letters, notes: mail.notes, doodles };
  // Their own name and picture from their card (the sealed profile item's, phase 4c).
  const { myName } = useNames();
  const name = myName ?? "you";
  const picture = readCard()?.picture ?? null;
  // "… days of us" counts the first day as day 1 (the source's glance).
  const since = useSpaceValues().data?.together?.since ?? null;
  const together = since && since <= phoneDay() ? { since, days: daysBetween(since, phoneDay()) + 1 } : null;
  const theirs = useCheckin("theirs", { enabled: allowed }).data?.current ?? null;

  return (
    <section className="app-card me-profile" aria-label="Your little world">
      <div className="me-profile__top">
        <Avatar url={picture} name={name} />
        <div className="me-profile__who">
          <span className="me-profile__tag">your little world</span>
          <h2 className="me-profile__name">{birthday.greeting ?? greeting()}</h2>
          {allowed && (
            <button type="button" className="me-profile__feeling" onClick={openCorner}>
              <span className="me-profile__feeling-face" aria-hidden="true">
                {current?.feeling?.emoji ?? <MeIcon name="heart" size={14} />}
              </span>
              <span>{current ? `${current.label.toLowerCase()} · ${current.feeling?.label?.toLowerCase() ?? "feeling it out"}` : "how are you feeling?"}</span>
            </button>
          )}
          {allowed && theirs && (
            <p className="me-profile__theirs">
              <span aria-hidden="true">{theirs.feeling?.emoji ?? "♡"}</span> they’re {theirs.feeling?.label?.toLowerCase() ?? "feeling it out"} · {theirs.label.toLowerCase()}
              {theirs.setDay && theirs.setDay !== phoneDay() ? ` · their ${new Date(`${theirs.setDay}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}` : " today"}
            </p>
          )}
        </div>
      </div>

      <div className="me-profile__stats">
        <Stat to="/world/mail" value={counts.letters} label={plural(counts.letters, "letter")} />
        <Stat to="/world/mail" value={counts.notes} label={plural(counts.notes, "note")} />
        <Stat to="/world/play" value={counts.doodles} label={plural(counts.doodles, "doodle")} />
        <Stat to="/world/play" value={counts.stickers} label={plural(counts.stickers, "sticker")} />
      </div>

      <div className="me-profile__ribbon">
        {together ? (
          <span className="me-profile__days">
            <span aria-hidden="true">✿</span> {together.days.toLocaleString("en-GB")} days of us
          </span>
        ) : birthday.line ? null : (
          <span className="me-profile__days me-profile__days--unset">count the days of you two?</span>
        )}
        {birthday.line && <span className="me-profile__birthday">{birthday.line}</span>}
        <EditPencil compact label="our day" onClick={() => setEditing(true)} />
        <EditPencil compact label="your birthday" onClick={() => setEditingBirthday(true)} />
      </div>
      <TogetherSheet open={editing} onClose={() => setEditing(false)} since={together?.since ?? null} />
      <BirthdaySheet open={editingBirthday} onClose={() => setEditingBirthday(false)} birthday={birthday.birthdays.mine} />
    </section>
  );
}
