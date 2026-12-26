import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNames } from "../../../lib/account.js";
import { mediaUrl } from "../../../lib/media.js";
import { cleanImageFile } from "../../../lib/imageMeta.js";
import { fileWithInk } from "../../sketchbook/inPicture.js";
import { shrineKey, useShrine, useShrineActions } from "../../../lib/shrine.js";
import { COMMENT } from "../../../../shared/shrine.js";
import { HEART } from "../../../../shared/reactions.js";

// The doodle gallery on sealed items (phase 5b; MIGRATION-MAP: artworks and artwork_notes go). Each
// saved drawing is a `pin` item of type "drawing" (`board: false` until its author pins it to the
// shrine's board); the partner's reaction is a reaction item on it and their notes are `comment`
// items. The play section's gallery card, the gallery screen and the sketchbook read the same
// shrine query (src/lib/shrine.js), so a kept doodle shows up everywhere at once.
//
// An artwork keeps the shape the gallery drew before: { id, url, photo, prompt, width, height, mine,
// createdAt, pinned, reaction (the other one's), notes: [{ id, body, mine, seenAt }] }.

const SEEN = "ilov3u:doodle-notes-seen";
const SEEN_EVENT = "ilov3u:doodle-notes-seen";
function seenNotes() {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN) ?? "[]"));
  } catch {
    return new Set();
  }
}

function asArtwork(pin, seen) {
  const theirs = (list) => list.filter((entry) => entry.mine !== pin.mine);
  return {
    id: pin.id,
    url: pin.photo ? mediaUrl(pin.photo, "full") : null,
    photo: pin.photo,
    prompt: pin.prompt ?? (pin.text || null),
    width: pin.width,
    height: pin.height,
    mine: pin.mine,
    pinned: pin.board,
    createdAt: pin.at ? new Date(pin.at * 1000).toISOString() : null,
    reaction: theirs(pin.reactions)[0]?.reaction ?? null,
    myReaction: pin.reactions.find((r) => r.mine)?.reaction ?? null,
    notes: theirs(pin.comments).map((c) => ({ id: c.id, body: c.text, mine: c.mine, seenAt: pin.mine && !seen.has(c.id) ? null : "seen" })),
    myNotes: pin.comments.filter((c) => c.mine).map((c) => ({ id: c.id, body: c.text, mine: true, seenAt: "seen" })),
  };
}

/** `whose`: "me" (what I made) or "partner". */
export function useArtworks(whose = "me") {
  const shrine = useShrine();
  // Without the core (the website) there's nothing to wait for: the gallery lives on the phones.
  const query = shrine.available ? shrine : { ...shrine, isPending: false };
  const [seenTick, setSeenTick] = useState(0);
  useEffect(() => {
    const bump = () => setSeenTick((tick) => tick + 1);
    window.addEventListener(SEEN_EVENT, bump);
    return () => window.removeEventListener(SEEN_EVENT, bump);
  }, []);
  const all = useMemo(() => {
    const seen = seenNotes();
    return query.shrine.gallery.map((pin) => asArtwork(pin, seen));
  }, [query.shrine.gallery, seenTick]); // eslint-disable-line react-hooks/exhaustive-deps
  const artworks = all.filter((art) => art.mine === (whose === "me"));
  // Notes to read are only ever on one's own pieces (the partner left them).
  const withNews = whose === "me" ? artworks.filter((art) => art.notes.some((note) => !note.seenAt)) : [];
  return { query, artworks, withNews };
}

/** The notes' signature, as it shows beside them: the partner's sealed profile ("your partner" until it arrives). */
export const useSignature = () => useNames().signature;

export const reactionGlyph = (reaction) => (reaction === HEART ? "♥" : reaction);
export const isHeart = (reaction) => reaction === HEART;

/** Marks these note ids seen on this phone (only ids are kept, never the words). */
export function markSeen(ids) {
  const seen = seenNotes();
  let changed = false;
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    changed = true;
  }
  if (changed) {
    localStorage.setItem(SEEN, JSON.stringify([...seen].slice(-500)));
    window.dispatchEvent(new Event(SEEN_EVENT));
  }
  return changed;
}

/** Opening one of one's own pieces marks the partner's notes on it seen (on this phone). */
export function useMarkNotesSeen() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const items = client.getQueryData(shrineKey) ?? [];
      const pin = items.find((item) => item.id === id);
      if (!pin?.mine) return { seen: false };
      const notes = items.filter((item) => item.kind === COMMENT && !item.mine && item.body?.parent === id).map((item) => item.id);
      return { seen: markSeen(notes) };
    },
  });
}

/**
 * Keeping a drawing: its picture (redrawn without metadata) sealed, then a drawing pin naming it. `ink`: a page of the
 * sketchbook's own strokes, which ride inside the picture (sketchbook/inPicture.js).
 */
export function useKeepDoodle() {
  const actions = useShrineActions();
  return useCallback(
    async ({ file, width, height, prompt, ink = null }) => {
      const clean = await fileWithInk(await cleanImageFile(file), ink);
      const id = await actions.addPin({
        type: "drawing",
        file: clean,
        size: { mime: clean.type || "image/png", width, height },
        prompt: prompt ? String(prompt).slice(0, 300) : null,
        width: width ?? null,
        height: height ?? null,
        board: false,
      });
      return { id, prompt: prompt ?? null };
    },
    [actions],
  );
}

/** What either of them does to a doodle: react, leave or take back a note, pin it, remove it. */
export function useDoodleActions() {
  const actions = useShrineActions();
  return useMemo(
    () => ({
      react: (id, reaction) => actions.react(id, reaction),
      addNote: (id, body) => actions.comment(id, body),
      removeNote: (noteId) => actions.uncomment(noteId),
      setPinned: (id, pinned) => actions.editPin(id, { board: pinned }),
      remove: (id) => actions.removePin(id),
    }),
    [actions],
  );
}

export function useRemoveArtwork() {
  const { remove } = useDoodleActions();
  return useMutation({ mutationFn: (id) => remove(id) });
}
