// The data behind the app's notes & letters section (MailSection.jsx), the same on both phones.
// Since phase 4a the notes, letters and jar notes are sealed items through the core: this reads
// them from lib/coreItems.js (one query for the section, the tab bar, the badge and the widgets)
// and shapes them as the screens always drew them (mailItems.js). Writing, changing, deleting,
// reacting and opening go through the core too; the server only learns the item's id, author,
// size and `visibleAt`, and for a jar note that it's a jar note.
import { useCallback, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { dropMailItem, editMailItem, jarKey, newMailItem, useCoreItems, useMailOverlay, useRefreshItems } from "../../lib/coreItems.js";
import { caughtUpWithin, comeBack, useComingBack } from "../../lib/comeBack.js";
import { fromStore } from "../../lib/fromStore.js";
import { keyOf } from "../../lib/optimistic.js";
import { useOpenNote, useReactToNote } from "../../lib/notes.js";
import { useSession } from "../../lib/session.js";
import { readCard, signOf, useNames } from "../../lib/account.js";
import { usePartnerClock } from "../../lib/session.js";
import { surpriseTime } from "../../../shared/surprise.js";
import { sendAtFor } from "../../../shared/quietHours.js";
import { countLimits } from "../../../shared/limits.js";
import { cleanFeelings } from "../../../shared/jar.js";
import { FEELINGS } from "../../../shared/moods.js";
import { letterBody, noteColourOf } from "../../../shared/letters.js";
import { sendFile } from "../../lib/media.js";
import { jarNoteOf, localDay, mailOf } from "./mailItems.js";

const PARTNER = "your partner";
/** A signature as a name: "your partner" until one is set. */
export const nameOf = (signature, fallback = PARTNER) => String(signature ?? "").replace(/\s*<3\s*$/, "").trim() || fallback;
/** Letters announce themselves as items now; no note points at a letter any more. */
export const letterIdOf = () => null;

export const mascotKey = ["me", "mascot-letter"];
export { jarKey };

/** The mascot's own letter (app content, the same for everyone). */
export function useMascotLetter() {
  return useQuery({ queryKey: mascotKey, queryFn: () => api("/me/mascot-letter"), staleTime: Infinity });
}

/**
 * Everything the section shows, in one shape on both phones: the letters and notes the partner
 * sent (`letters`, `notes`), and the ones this person sent (`written`, `sent`, `upcoming`), each
 * with the partner's marks (opened, reacted), which only the partner changes. `available` is
 * false without the core (the website, for now).
 */
export function useMail() {
  const session = useSession();
  const items = useCoreItems();
  // How each of them signs: their sealed profile items (phase 4c).
  const names = useNames();
  const mascot = useMascotLetter();
  // Something a link names that this phone hasn't got yet: one catch-up, then the store again.
  const queryClient = useQueryClient();
  const comingBack = useComingBack();
  const [asking, setAsking] = useState(false);
  const again = useCallback(async () => {
    setAsking(true);
    if (!caughtUpWithin(5_000)) await comeBack(queryClient);
    await Promise.all([items.refetch(), names.refetch()]).catch(() => {});
    setAsking(false);
  }, [queryClient, items.refetch, names.refetch]);
  const view = useMemo(() => mailOf(items.data ?? []), [items.data]);
  const limits = useMemo(() => countLimits(items.data ?? []), [items.data]);
  return {
    available: items.available,
    pending: !session.data || (items.available && items.isPending),
    fetching: comingBack || asking,
    error: items.isError,
    refetch: again,
    signature: nameOf(names.signature),
    mySignature: nameOf(names.mySignature, "you"),
    letters: view.letters,
    written: view.written,
    mascot: mascot.data?.mascot ?? null,
    notes: view.notes,
    announcements: [],
    sent: view.sent,
    upcoming: view.upcoming,
    jarWritten: view.jarWritten,
    unread: view.unread,
    limits,
  };
}

/** Opening a letter to me: an opened mark (the writer sees it was read). */
export const useOpenLetter = useOpenNote;
/** A heart or emoji on a letter to me. */
export const useReactToLetter = useReactToNote;

// ---------- the jar (this person's own, filled by their partner) ----------

/**
 * This person's jar at a glance: `{ total, fresh, pulled, daily, last, next }`, `next` being the
 * note a pull would bring (`{ note, fresh, revisited }`, drawn ahead so a tap shows it at once).
 * One cache entry for the tab bar's badge, home's glance and the section; worked out on the phone
 * from the core's items (the draw happens here, never on the server).
 */
export function useJarSummary({ enabled = true, feeling = null, energy = 2 } = {}) {
  const signature = nameOf(useNames().signature);
  return useQuery({
    queryKey: [...jarKey, feeling, energy, signature],
    enabled: enabled && coreAvailable(),
    // A jar note joins at its morning, and "fresh today" ends with the day.
    ...fromStore(["jar", "opened"], { byTime: true }),
    queryFn: async () => {
      const core = defaultCore();
      const [summary, peek] = await Promise.all([core.jarSummary(localDay()), core.jarPeek({ feeling, energy })]);
      const item = peek && (await core.open(peek.noteId).catch(() => null));
      return { ...summary, next: item ? { note: jarNoteOf(item, signature), fresh: peek.fresh, revisited: peek.revisited } : null };
    },
    placeholderData: (previous) => previous,
  });
}

// ---------- writing ----------

/** After sending or changing something: what this person sees of it, from the core again. */
export const useRefreshMail = useRefreshItems;

const at = (iso) => (iso ? new Date(iso) : null);

/**
 * A little note: now, at a time, or "surprise me": a moment in the space's notification hours in the
 * partner's zone, picked on this phone (phase 4c, shared/surprise.js). A timed one is moved past the
 * partner's quiet hours here too (phase 5a, shared/quietHours.js): the server never moves a time,
 * and never knows it's a surprise. Resolves with `{ note: { id, sendAt } }`.
 */
export function useSendNote() {
  const o = useMailOverlay();
  const clock = usePartnerClock();
  return useMutation({
    // request 445 A5: in their notes at once; the core sends it behind (the same note twice is one).
    mutationFn: async ({ kind = "note", title, body, colour = null, when = { mode: "now" } }) => {
      const picked = when.mode === "at" ? at(when.at) : when.mode === "surprise" ? surpriseTime(clock.hours, new Date(), Math.random, clock.tz) : null;
      const sendAt = sendAtFor(picked, clock);
      const content = { kind, title, text: body, ...(colour ? { colour: noteColourOf(colour) } : {}) };
      const id = await o.act({
        what: "note",
        key: keyOf("note", content),
        failWords: "the note didn’t send",
        apply: newMailItem("note", content, { visibleAt: sendAt }),
        work: () => defaultCore().send("note", content, sendAt ? { visibleAt: sendAt } : {}),
      });
      return { note: { id, sendAt: (sendAt ?? new Date()).toISOString() } };
    },
  });
}

/** Deletes one of this person's notes (on its way, or read): for both, from the server too. */
export function useCancelNote() {
  const o = useMailOverlay();
  return useMutation({ mutationFn: (id) => o.act({ what: "note-down", key: `remove:${id}`, apply: dropMailItem(id), work: (real) => defaultCore().delete(real(id)) }) });
}
export const useDeleteNote = useCancelNote;

/** The letters this person wrote, with their whole words (for changing one). */
export function useMyLetters(enabled = true) {
  const items = useCoreItems({ enabled });
  const data = useMemo(() => (items.data ? mailOf(items.data).written : undefined), [items.data]);
  return { ...items, data };
}

/**
 * Seals a new letter (or changes one): `unlockAt` keeps it sealed until then (MailWrite: 00:00 on its
 * day in the receiver's zone). It carries how its writer signs, inside the sealed body (phase 4c),
 * and (2l) its paper, wax seal, handwriting, open-when topic and add-ins (shared/letters.js
 * letterBody; a photo or voice note is its own sealed upload, named as `media:<id>`).
 */
export function useSaveLetter() {
  const o = useMailOverlay();
  return useMutation({
    // request 445 A5: sealed at once on this phone's screens; the core sends it behind.
    mutationFn: async ({ id, unlockAt = null, signature = signOf(readCard()), ...draft }) => {
      const content = letterBody({ ...draft, signature });
      const visibleAt = unlockAt && Date.parse(unlockAt) > Date.now() ? new Date(unlockAt) : null;
      if (id) {
        // A date taken away (or already past) opens it now.
        await o.act({ what: "letter-edit", key: `edit:${id}:${keyOf("letter", content)}`, apply: editMailItem(id, content, { visibleAt }), work: (real) => defaultCore().edit(real(id), content, { visibleAt: visibleAt ?? 0 }) });
        return { id };
      }
      const made = await o.act({
        what: "letter",
        key: keyOf("letter", content),
        failWords: "the letter didn’t send",
        apply: newMailItem("letter", content, { visibleAt }),
        work: () => defaultCore().send("letter", content, visibleAt ? { visibleAt } : {}),
      });
      return { id: made };
    },
  });
}

/** A letter's sealed uploads (its photo and voice note), as item ids. */
const addinMedia = (body) => [body?.addins?.photo, body?.addins?.voice?.media].map((ref) => (typeof ref === "string" && ref.startsWith("media:") ? ref.slice(6) : null)).filter(Boolean);

/** Deletes one of this person's letters, and (2l) the photo and voice note sealed with it. */
export function useDeleteLetter() {
  const o = useMailOverlay();
  return useMutation({
    mutationFn: (id) =>
      o.act({
        what: "letter-down",
        key: `remove:${id}`,
        apply: dropMailItem(id),
        work: async (real) => {
          const core = defaultCore();
          const item = await core.open(real(id)).catch(() => null);
          await core.delete(real(id));
          for (const media of addinMedia(item?.body)) await core.delete(media).catch(() => {});
        },
      }),
  });
}

/** Seals a photo or a voice note for a letter's add-ins (2l): resolves with `media:<id>`. */
export async function sealAddin(file, { mime, width, height, duration } = {}) {
  return sendFile(file, { kind: "media", body: { for: "letter" }, mime, width, height, duration });
}

/**
 * Changes a scheduled note before it goes (2l: tickets are editable until sent): its words, colour
 * and time. A time already past sends it now.
 */
export function useEditNote() {
  const o = useMailOverlay();
  const clock = usePartnerClock();
  return useMutation({
    mutationFn: async ({ id, kind = "note", title, body, colour, sendAt }) => {
      const at = sendAt ? sendAtFor(new Date(sendAt), clock) : null;
      const content = { kind, title, text: body, ...(colour ? { colour: noteColourOf(colour) } : {}) };
      const visibleAt = at && at.getTime() > Date.now() ? at : null;
      await o.act({ what: "note-edit", key: `edit:${id}:${keyOf("note", content)}`, apply: editMailItem(id, content, { visibleAt }), work: (real) => defaultCore().edit(real(id), content, { visibleAt: visibleAt ?? 0 }) });
      return { id, sendAt: at?.toISOString() ?? null };
    },
  });
}

/**
 * The notes this person put in their partner's jar, with how each went (never the jar itself):
 * `{ notes, counts, feelings }`.
 */
export function useJarNotes(enabled = true) {
  const items = useCoreItems({ enabled });
  const data = useMemo(() => {
    if (!items.data) return undefined;
    const notes = mailOf(items.data).jarWritten;
    const count = (status) => notes.filter((n) => n.status === status).length;
    return {
      notes,
      counts: { total: notes.length, waiting: count("waiting"), inJar: count("in_jar"), read: count("read") },
      feelings: FEELINGS.map(({ key, label, emoji }) => ({ key, label, emoji })),
    };
  }, [items.data]);
  return { ...items, data };
}

/** Filling the partner's jar: add (it joins at their next 08:00), change, skip the wait, take out. */
export function useJarEdit() {
  const session = useSession();
  const refresh = useRefreshItems();
  const partnerId = session.data?.partner?.id ?? null;
  const o = useMailOverlay();
  const add = useMutation({
    // request 445 A5: in the list at once, waiting for its morning (the next 08:00 here, until the server's
    // own time for their morning replaces it); the core sends it behind.
    mutationFn: async ({ text, feelings = [] }) => {
      if (!partnerId) throw Object.assign(new Error("Your partner's jar opens once you're paired."), { code: "no_partner" });
      const content = { jar: partnerId, text, feelings: cleanFeelings(feelings) };
      const morning = nextMorning();
      const id = await o.act({
        what: "jar",
        key: keyOf("jar", content),
        failWords: "the jar note didn’t go in",
        apply: newMailItem("jar", content, { visibleAt: morning }),
        work: async () => {
          const { releaseAt } = await api("/release/jar");
          return defaultCore().send("jar", content, { visibleAt: new Date(releaseAt) });
        },
      });
      return { id, releaseAt: morning.toISOString() };
    },
    onSuccess: () => refresh(),
  });
  const change = useMutation({
    mutationFn: async ({ id, text, feelings, releaseNow = false }) => {
      const shown = o.base().find((item) => item.id === id) ?? null;
      const before = shown?.body ?? {};
      const content = { jar: before.jar ?? partnerId, text: text ?? before.text ?? "", feelings: cleanFeelings(feelings ?? before.feelings) };
      await o.act({
        what: "jar-edit",
        key: `edit:${id}:${keyOf("jar", content)}:${releaseNow}`,
        apply: editMailItem(id, content, releaseNow ? { visibleAt: null } : {}),
        work: async (real) => {
          const item = shown ? null : await defaultCore().open(real(id));
          const body = shown ? content : { ...content, jar: item?.body?.jar ?? partnerId, text: text ?? item?.body?.text ?? "", feelings: cleanFeelings(feelings ?? item?.body?.feelings) };
          await defaultCore().edit(real(id), body, releaseNow ? { visibleAt: 0 } : {});
        },
      });
      return { id, told: releaseNow ? {} : undefined };
    },
  });
  const remove = useMutation({ mutationFn: (id) => o.act({ what: "jar-down", key: `remove:${id}`, apply: dropMailItem(id), work: (real) => defaultCore().delete(real(id)) }) });
  return { add, change, remove };
}

/** The next 08:00 on this phone: a jar note's morning, shown until the server's own time comes. */
function nextMorning(now = new Date()) {
  const morning = new Date(now);
  morning.setHours(8, 0, 0, 0);
  if (morning <= now) morning.setDate(morning.getDate() + 1);
  return morning;
}

export { coreAvailable };
