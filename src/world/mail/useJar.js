import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { defaultCore } from "../../lib/core.js";
import { itemsKey, useRefreshItems } from "../../lib/coreItems.js";
import { haptic } from "../../lib/native.js";
import { useDailyStyle } from "../../shared/DailyStyle.jsx";
import { batteryOf, energyOf, olderFeeling } from "../../../shared/feelings.js";
import { jarKey, nameOf, useJarSummary } from "./useMail.js";
import { namesKey, signOf } from "../../lib/account.js";
import { jarNoteOf, localDay, marksOf, withReaction } from "./mailItems.js";

// Pulling notes from the jar in the app: no daily limit, and no waiting. Since phase 4a the jar's
// notes are sealed items and the draw happens here, in the core (ilov3u-core items.rs): the
// summary carries the next note (drawn ahead), so a tap shows it at once, and the pull keeps that
// very note (`prefer`). A note's first draw sends its opened mark (the writer sees it was read)
// and tells the server (for the jar's evening reminder only). Only the jar's owner pulls from it:
// the partner who fills it sees the notes they wrote (write/JarEditor.jsx), never a peek into the jar.

/** The jar's 0-4 energy from the day's Us battery; 2 when there's none. */
export function jarEnergy(current) {
  const cells = batteryOf(current);
  return cells == null ? 2 : energyOf(cells);
}

const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (Math.random() * 16) >> (c / 4)).toString(16));

/**
 * `entry` (what the reveal shows): { key, origin, note, fresh, revisited, status, record, reaction,
 * error }. status: "pending" (shown, being kept), "kept" (in the jar's history), "failed", "empty".
 */
export function useJar() {
  const queryClient = useQueryClient();
  const refresh = useRefreshItems();
  const daily = useDailyStyle() ?? {};
  // Jar notes are tagged with the corner's 8: a day on one of the 16 takes the older key it replaced.
  // (Today's only: at midnight it clears, as in the Us tab and on the jar's own chip.)
  const feeling = daily.current?.setDay === daily.day ? olderFeeling(daily.current?.usFeeling ?? daily.current?.feeling?.key) : null;
  // Its notes carry the old 0-4 energy: the Us tab's battery (0-8) in its five steps (lists/110
  // fix 3; feelings.js energyOf: 0, 1-2, 3-4, 5-6, 7-8), the middle one when no battery is set.
  const energy = jarEnergy(daily.current);
  const summary = useJarSummary({ feeling, energy });
  const [entry, setEntry] = useState(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const patch = useCallback((key, change) => {
    if (!alive.current) return;
    setEntry((current) => (current?.key === key ? { ...current, ...(typeof change === "function" ? change(current) : change) } : current));
  }, []);

  /** Takes a note out of the jar, now. `origin`: where on screen it comes out from. */
  const pull = useCallback(
    async (origin = null) => {
      haptic("light");
      const key = newId();
      const next = summary.data?.next ?? null;
      setEntry({ key, origin, note: next?.note ?? null, fresh: Boolean(next?.fresh), revisited: Boolean(next?.revisited), status: "pending", record: null, reaction: null, error: null });
      try {
        const core = defaultCore();
        const record = await core.jarPull({ requestId: key, day: localDay(), feeling, energy, prefer: next?.note?.id ?? null });
        if (!record) {
          patch(key, { status: "empty" });
          return key;
        }
        const item = next?.note?.id === record.noteId ? null : await core.open(record.noteId);
        // How the partner signs: their sealed profile item (lib/account.js useNames).
        const signature = nameOf(signOf(queryClient.getQueryData(namesKey)));
        // A note drawn again shows the heart or emoji already on it.
        const reaction = marksOf(queryClient.getQueryData(itemsKey) ?? []).get(record.noteId)?.mine.reaction ?? null;
        patch(key, (current) => ({
          reaction: current.reaction ?? reaction,
          record: { ...record, at: record.at ? record.at * 1000 : Date.now() },
          note: item ? jarNoteOf(item, signature) : current.note,
          fresh: record.fresh,
          revisited: record.revisited,
          status: "kept",
        }));
        await refresh();
      } catch {
        patch(key, { status: "failed", error: "this one didn’t come out of your jar. try another?" });
      }
      return key;
    },
    [summary.data, feeling, energy, patch, queryClient, refresh],
  );

  /** A heart or emoji on the note in front of them (its own small item). Shows at once; a failed save puts it back. */
  const react = useCallback(
    async (reaction) => {
      const current = entry;
      const noteId = current?.record?.noteId ?? current?.note?.id;
      if (!current || !noteId) return;
      const previous = current.reaction ?? null;
      patch(current.key, { reaction, reactionError: null });
      haptic("light");
      try {
        const items = queryClient.getQueryData(itemsKey);
        if (items) queryClient.setQueryData(itemsKey, withReaction(items, noteId, reaction ?? null));
        await defaultCore().react(noteId, reaction ?? null);
        await refresh();
      } catch {
        patch(current.key, { reaction: previous, reactionError: "that reaction didn’t save. try again?" });
        queryClient.invalidateQueries({ queryKey: itemsKey });
      }
    },
    [entry, patch, queryClient, refresh],
  );

  /** A note that came out already, once more: "read on" from the Home Screen's jar. Nothing is drawn or counted. False when it's gone. */
  const show = useCallback(
    async (id) => {
      const item = await defaultCore().open(id).catch(() => null);
      if (!item?.body || item.kind !== "jar" || item.mine) return false;
      if (!alive.current) return true;
      const signature = nameOf(signOf(queryClient.getQueryData(namesKey)));
      const reaction = marksOf(queryClient.getQueryData(itemsKey) ?? []).get(id)?.mine.reaction ?? null;
      setEntry({ key: newId(), origin: null, note: jarNoteOf(item, signature), fresh: false, revisited: false, status: "kept", record: { noteId: id }, reaction, error: null });
      return true;
    },
    [queryClient],
  );

  const close = useCallback(() => {
    setEntry(null);
    queryClient.invalidateQueries({ queryKey: jarKey });
  }, [queryClient]);

  return { summary, entry, pull, show, react, close };
}
