// The little notes the partner sent, from the core (phase 4a: they're sealed items). Same hooks
// as before for the tab bar, the website's notes page and the section; the data comes from
// lib/coreItems.js, the marks (opened, reactions) are items of their own.
import { useEffect, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { defaultCore } from "./core.js";
import { itemsKey, useCoreItems, useRefreshItems } from "./coreItems.js";
import { mailOf, withReaction } from "../world/mail/mailItems.js";

export const notesKey = itemsKey;

/**
 * `{ data: { notes, unread, unreadLetters, counts } }`: the notes that have arrived, how many
 * letters and notes are unread, and how many of each this person has (the profile card's).
 */
export function useNotes() {
  const items = useCoreItems();
  const data = useMemo(() => {
    if (!items.data) return undefined;
    const mail = mailOf(items.data);
    const opened = mail.letters.filter((letter) => !letter.locked);
    return { notes: mail.notes, unread: mail.unread, unreadLetters: opened.filter((letter) => !letter.openedAt).length, counts: { letters: opened.length, notes: mail.notes.length } };
  }, [items.data]);
  const unread = data?.unread;
  // The Home Screen icon's badge follows what's actually unread.
  useEffect(() => {
    if (unread === undefined) return;
    if (unread > 0) navigator.setAppBadge?.(unread).catch(() => {});
    else navigator.clearAppBadge?.().catch(() => {});
  }, [unread]);
  return { ...items, data };
}

/** Opening the partner's note (or letter): an opened mark, once. */
export function useOpenNote() {
  const refresh = useRefreshItems();
  return useMutation({ mutationFn: (id) => defaultCore().markOpened(id), onSettled: refresh });
}

/** A heart or emoji on the partner's note or letter. It shows straight away; a failed save puts the old one back. */
export function useReactToNote() {
  const queryClient = useQueryClient();
  const refresh = useRefreshItems();
  return useMutation({
    mutationFn: ({ id, reaction }) => defaultCore().react(id, reaction ?? null),
    onMutate: async ({ id, reaction }) => {
      await queryClient.cancelQueries({ queryKey: itemsKey });
      const previous = queryClient.getQueryData(itemsKey);
      if (previous) queryClient.setQueryData(itemsKey, withReaction(previous, id, reaction ?? null));
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(itemsKey, context.previous);
    },
    onSettled: refresh,
  });
}
