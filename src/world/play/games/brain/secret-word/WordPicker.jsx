import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../../../../lib/api.js";
import { newKey, sealPart, tagsOf } from "../../../../../lib/gameSeal.js";
import { EditField, EditSheet } from "../../../../../shared/edit/EditPencil.jsx";
import { readStore, writeStore } from "../common/hooks.js";
import { useUs } from "../../_solo/us.jsx";
import { MAX_LENGTH, MIN_LENGTH, NOTE_MAX, addDays, isWordShape, normalizeWord, triesFor } from "./words.js";
import { answerMessages } from "../../../../../../shared/games/secretWord.js";
import { DEFAULT_TZ } from "../../../../../../shared/timeZone.js";

// The words you set for your partner, in place (phase 7a, sealed): each word's key and your note go
// to the space as a sealed item, and the server gets only the word's tags, so it can answer your
// partner's guesses (a plant for each) without ever holding a letter. The words themselves are remembered on this
// phone only (a word set on your other phone shows as such). Each of them sets the other's words,
// never their own; a day nobody set a word for has no puzzle.

const GAME = "secret-word";
const PICKS_KEY = ["write", "games", GAME];
const MINE = "ilov3u:brain:secret-word:set";
const label = (day) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: DEFAULT_TZ }).toLowerCase();
const theirResult = (play) => (!play ? "not played" : play.solved ? `found in ${play.tries}` : play.done ? "it got away" : `on try ${play.tries + 1}`);

/** A word's key (sealed with the note) and its tags: what the server is given for it. */
async function sealWord(word, note) {
  const key = newKey();
  const keyId = await sealPart(GAME, "key", { key, ...(note ? { text: note } : {}) });
  const { pos, has } = answerMessages(word);
  const [posTags, hasTags] = await Promise.all([tagsOf(key, pos), tagsOf(key, has)]);
  // The letter tags go in no particular order (sorted tags are as good as shuffled).
  return { key: keyId, pos: posTags, has: [...hasTags].sort() };
}

/** Days solved in a row, from the newest of `recent` (today counts once it's found). */
function theirStreak(recent = []) {
  const days = recent[0]?.theirs?.solved ? recent : recent.slice(1);
  let streak = 0;
  for (const day of days) {
    if (!day.theirs?.solved) break;
    streak += 1;
  }
  return streak;
}

function nextFreeDay(queue = [], today) {
  if (!today) return "";
  const taken = new Set(queue.map((item) => item.day));
  let day = today;
  while (taken.has(day)) day = addDays(day, 1);
  return day;
}

/** `fresh`: open on an empty word right away (the list comes after it). */
export default function WordPicker({ open, fresh = false, onClose, loadDictionary }) {
  const client = useQueryClient();
  const them = useUs().them.name ?? "your partner";
  const view = useQuery({ queryKey: PICKS_KEY, queryFn: () => api(`/write/games/${GAME}`), enabled: open });
  const [form, setForm] = useState(null); // null = the list; { id?, word, day, note, known } = adding or changing one
  const [known, setKnown] = useState(null);
  const [mine, setMine] = useState(() => readStore(MINE, {}));
  useEffect(() => {
    loadDictionary().then(setKnown, () => {});
  }, [loadDictionary]);

  const remember = (id, entry) => {
    const next = { ...readStore(MINE, {}) };
    if (entry) next[id] = entry;
    else delete next[id];
    writeStore(MINE, next);
    setMine(next);
  };
  const done = () => {
    client.invalidateQueries({ queryKey: PICKS_KEY });
    client.invalidateQueries({ queryKey: ["games", GAME] });
  };
  const save = useMutation({
    mutationFn: async ({ id, word, day, note, changed }) => {
      const sealed = changed ? await sealWord(word, note) : {};
      const body = { day, ...sealed };
      const saved = id ? await api(`/write/games/${GAME}/${id}`, { method: "PATCH", body }) : await api(`/write/games/${GAME}`, { method: "POST", body });
      if (changed) remember(saved.id, { word, note });
      return saved;
    },
    onSuccess: done,
  });
  const remove = useMutation({
    mutationFn: async (id) => {
      await api(`/write/games/${GAME}/${id}`, { method: "DELETE" });
      remember(id, null);
    },
    onSuccess: done,
  });

  const data = view.data;
  const word = normalizeWord(form?.word);
  const note = (form?.note ?? "").trim();
  // A word set on another phone can move to another day as it is, or be replaced by a new word.
  const changed = Boolean(form) && (!form.id || word !== form.known?.word || note !== (form.known?.note ?? ""));
  // A word the guess dictionary doesn't have couldn't be typed on their phone, so it can't be set.
  const startNew = (day) => setForm({ word: "", day: day ?? nextFreeDay(data?.queue, data?.today), note: "", known: null });

  const begun = useRef(!fresh);
  useEffect(() => {
    if (begun.current || !data) return;
    begun.current = true;
    startNew();
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  const played = data?.recent?.filter((item) => item.set && item.theirs) ?? [];

  if (form) {
    const editingToday = form.day === data?.today;
    return (
      <EditSheet
        open={open}
        title={form.id ? "change this word" : `a word for ${them}`}
        subtitle={form.day ? label(form.day) : undefined}
        onClose={() => setForm(null)}
        needs={[
          !(changed ? isWordShape(word) && (!known || known.has(word)) : true) && { at: () => document.querySelector(".sw-picker-word"), say: !word ? "a word" : isWordShape(word) ? "a word they can guess" : `${MIN_LENGTH} to ${MAX_LENGTH} letters` },
          !form.day && { at: () => document.querySelector(".sw-picker-day"), say: "its day" },
        ]}
        so="it’s planted"
        dirty={Boolean(form.word || form.note)}
        onSave={async () => {
          await save.mutateAsync({ id: form.id, word, day: form.day, note, changed });
          setForm(null);
          return false; // back to the list, the sheet stays open
        }}
        onDelete={
          form.id
            ? async () => {
                await remove.mutateAsync(form.id);
                setForm(null);
                return false;
              }
            : undefined
        }
        deleteLabel="Remove this word"
      >
        <EditField
          label="the word"
          hint={
            form.id && !form.known && !form.word
              ? "set on your other phone. type a word to replace it, or just move its day."
              : isWordShape(word) && known && !known.has(word)
                ? `that one isn’t in the dictionary, so ${them} couldn’t guess it`
                : isWordShape(word)
                  ? `${word.length} letters, so ${them} gets ${triesFor(word.length)} tries. only your two phones ever see it`
                  : `${MIN_LENGTH} to ${MAX_LENGTH} letters, a to z`
          }
        >
          <input
            className="sw-picker-word"
            value={form.word}
            maxLength={MAX_LENGTH}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            inputMode="text"
            enterKeyHint="next"
            onChange={(event) => setForm({ ...form, word: event.target.value.replace(/[^a-zA-Z]/g, "").toLowerCase() })}
          />
        </EditField>
        <EditField label="the day" hint={editingToday ? `once ${them} has started, today’s word stays as it is` : undefined}>
          <input className="sw-picker-day" type="date" value={form.day} min={data?.today} onChange={(event) => setForm({ ...form, day: event.target.value })} />
        </EditField>
        <EditField label="a little note, if you like" hint={`${them} sees it once the word is found. ${form.note.length}/${NOTE_MAX}`}>
          <textarea rows={3} maxLength={NOTE_MAX} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
        </EditField>
      </EditSheet>
    );
  }

  return (
    <EditSheet open={open} title={`${them}’s words`} subtitle={theirStreak(data?.recent) > 1 ? `${theirStreak(data.recent)} days in a row` : undefined} onClose={onClose}>
      {view.isPending ? (
        <p className="sw-picker-note">opening the word box…</p>
      ) : view.isError ? (
        <p className="sw-picker-note">the words couldn’t load. try again in a moment.</p>
      ) : (
        <div className="sw-picker">
          <button type="button" className="sw-picker-add" onClick={() => startNew()}>
            pick a word
          </button>
          <section>
            <h3>coming up</h3>
            {data.queue.length === 0 ? (
              <p className="sw-picker-note">nothing planted yet</p>
            ) : (
              <ul className="sw-picker-list">
                {data.queue.map((item) => {
                  const kept = mine[item.id] ?? null;
                  return (
                    <li key={item.id}>
                      <button type="button" onClick={() => setForm({ id: item.id, word: kept?.word ?? "", day: item.day, note: kept?.note ?? "", known: kept })}>
                        <span className="sw-picker-day">{item.day === data.today ? "today" : label(item.day)}</span>
                        <b>{kept?.word ?? "•••"}</b>
                        {kept?.note ? <small>“{kept.note}”</small> : !kept && <small>set on your other phone</small>}
                        <span className="sw-picker-go" aria-hidden="true">›</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          {played.length > 0 && (
          <section>
            <h3>how it went</h3>
            <ul className="sw-picker-list sw-picker-list--past">
              {played.map((item) => (
                <li key={item.day}>
                  <div>
                    <span className="sw-picker-day">{item.day === data.today ? "today" : label(item.day)}</span>
                    <b>{mine[item.id]?.word ?? "•••"}</b>
                    <small>{theirResult(item.theirs)}</small>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          )}
        </div>
      )}
    </EditSheet>
  );
}
