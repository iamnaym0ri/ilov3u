// Everything the two of them drew, as one book (round 3): the pages kept in it (sealed drawing pins, with what games
// gave: play/gallery/useArtworks.js) and what they sent each other, love notes and drawings on each other's phones
// (chat photos that carry their strokes: world/draw/ink.js). Nothing is copied: a drawing sent is in the book
// because it was sent, and taking it out of one place takes it out of both.
//
// A piece: { id, from: "book" | "chat", kind: "page" | "note" | "phone" | a game's kind, mine, at (ms), title,
//   ratio (wide over high), url, drawing (a chat one's strokes, read), art (a book one's pin), heart (whoever got it
//   loves it), notes, kept (in our memories), pinned (on the shrine's board) }
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { fromStore } from "../../lib/fromStore.js";
import { itemFileUrl } from "../../lib/media.js";
import { useShrine } from "../../lib/shrine.js";
import { REACTION } from "../../../shared/shrine.js";
import { readDrawing } from "../draw/ink.js";
import { artKind, artTitle } from "../play/gallery/kinds.js";
import { useArtworks } from "../play/gallery/useArtworks.js";

const PAGE_OF_CHAT = 300; // messages read at a time
const MOST_PAGES = 60;
const drawnKey = ["core", "sketchbook", "drawn"];

/** The drawings among the chat's items, newest first, read. Pure. */
export function drawnIn(items) {
  return items
    .filter((item) => item.kind === "chat" && item.state === "open" && !item.viewOnce && item.body?.drawing)
    .map((item) => ({ id: item.id, mine: Boolean(item.mine), at: (item.createdAt ?? 0) * 1000, place: item.place ?? 0, drawing: readDrawing(item.body.drawing) }))
    .filter((item) => item.drawing)
    .sort((a, b) => b.at - a.at || b.place - a.place);
}

/** Reads the chat backwards until there are `want` drawings, or there is no more of it. */
export async function readDrawn(want, core = defaultCore()) {
  const found = [];
  let before;
  for (let i = 0; i < MOST_PAGES; i += 1) {
    const items = await core.items({ kinds: ["chat"], limit: PAGE_OF_CHAT, ...(before != null ? { before } : {}) });
    found.push(...drawnIn(items));
    const oldest = Math.min(...items.map((item) => item.place ?? Infinity));
    if (items.length < PAGE_OF_CHAT || !Number.isFinite(oldest) || oldest === before) return { found, until: 0 };
    before = oldest;
    if (found.length >= want) return { found, until: Math.min(...items.map((item) => (item.createdAt ?? 0) * 1000)) };
  }
  return { found, until: 0 };
}

const ratioOf = (width, height, otherwise) => (width > 0 && height > 0 ? Math.min(2, Math.max(0.42, width / height)) : otherwise);

/** Both lists as one, newest first. `until`: the chat is read back to there; older pages wait for the rest. Pure. */
export function foldPieces({ pages, drawn, until = 0, reactions = [], kept = new Set() }) {
  const hearts = new Map();
  for (const item of reactions) if (item.body?.parent) hearts.set(`${item.body.parent}:${item.mine ? "me" : "them"}`, item.body.reaction);
  const fromBook = pages.map((art) => {
    const kind = artKind(art);
    return {
      id: art.id,
      from: "book",
      kind: kind === "doodle" ? "page" : kind,
      mine: art.mine,
      at: art.createdAt ? Date.parse(art.createdAt) : 0,
      title: art.prompt && !/^a little doodle$/i.test(art.prompt.trim()) ? artTitle(art) : "",
      ratio: ratioOf(art.width, art.height, 0.8),
      url: art.url,
      art,
      reaction: art.reaction,
      notes: art.notes,
      pinned: art.pinned,
      kept: kept.has(art.id),
    };
  });
  const fromChat = drawn.map(({ id, mine, at, drawing }) => ({
    id,
    from: "chat",
    kind: drawing.on ? "phone" : "note",
    mine,
    at,
    title: "",
    ratio: 1000 / drawing.h,
    url: itemFileUrl(id, "full"),
    drawing,
    reaction: hearts.get(`${id}:${mine ? "them" : "me"}`) ?? null,
    notes: [],
    kept: kept.has(id),
  }));
  return [...fromBook, ...fromChat].filter((piece) => piece.at >= until).sort((a, b) => b.at - a.at);
}

export const isFromGame = (piece) => !["page", "note", "phone"].includes(piece.kind);

// What was just taken out is gone from every page at once, before the store has been read again.
let taken = new Set();
const listeners = new Set();
const setTaken = (next) => {
  taken = next;
  listeners.forEach((fn) => fn());
};
/** Takes `id` out while `work` (a promise) does it for real; it's back if that fails. */
export async function takingOut(id, work) {
  setTaken(new Set([...taken, id]));
  try {
    return await work;
  } catch (error) {
    setTaken(new Set([...taken].filter((each) => each !== id)));
    throw error;
  }
}
/** Whether this person can take it out: their own, and what the other one drew unless it hangs on the shrine's board. */
export const mayTakeOut = (piece) => piece.mine || !piece.pinned;
/** How it goes: one's own for both of them, the other one's only from this phone. */
export const takeOutOf = (piece, actions, core = defaultCore()) => (!piece.mine ? core.hide(piece.id) : piece.from === "chat" ? core.delete(piece.id) : actions.removePin(piece.id));
/** Several at once: gone from the page now, for real one after the other. Those that didn't go are back; their number. */
export async function takingAllOut(pieces, work) {
  setTaken(new Set([...taken, ...pieces.map((piece) => piece.id)]));
  const back = new Set();
  for (const piece of pieces) await Promise.resolve().then(() => work(piece)).catch(() => back.add(piece.id));
  if (back.size) setTaken(new Set([...taken].filter((id) => !back.has(id))));
  return back.size;
}
const hear = (fn) => (listeners.add(fn), () => listeners.delete(fn));

/** The book: `{ ready, pieces, whole, more }`. `more()` reads further back (when `whole` is false there is more). */
export function usePieces({ first = 24 } = {}) {
  const client = useQueryClient();
  const [want, setWant] = useState(first);
  const shrine = useShrine();
  const mine = useArtworks("me");
  const theirs = useArtworks("partner");
  const drawn = useQuery({
    queryKey: [...drawnKey, want],
    enabled: coreAvailable(),
    ...fromStore(["chat"], { calm: want > 24 }),
    placeholderData: (before) => before,
    queryFn: async () => ({ ...(await readDrawn(want)), want }),
  });
  const kept = useQuery({
    queryKey: ["core", "sketchbook", "kept"],
    enabled: coreAvailable(),
    ...fromStore(["memory"]),
    queryFn: async () => (await defaultCore().items({ kinds: ["memory"] })).filter((item) => item.state === "open").map((item) => item.body?.parent),
  });
  const pages = useMemo(() => [...mine.artworks, ...theirs.artworks], [mine.artworks, theirs.artworks]);
  const reactions = useMemo(() => shrine.items.filter((item) => item.kind === REACTION && item.state === "open"), [shrine.items]);
  const until = drawn.data?.until ?? 0;
  const out = useSyncExternalStore(hear, () => taken);
  const all = useMemo(() => foldPieces({ pages, drawn: drawn.data?.found ?? [], until, reactions, kept: new Set(kept.data ?? []) }), [pages, drawn.data, until, reactions, kept.data]);
  const pieces = useMemo(() => (out.size ? all.filter((piece) => !out.has(piece.id)) : all), [all, out]);
  const reading = useRef(false);
  reading.current = drawn.data?.want !== want;
  const more = useCallback(() => !reading.current && setWant((n) => n + 40), []);
  const refresh = useCallback(() => client.invalidateQueries({ queryKey: drawnKey }), [client]);
  return { ready: (!shrine.available || shrine.isSuccess) && (!coreAvailable() || drawn.isSuccess), failed: shrine.isError || drawn.isError, pieces, whole: !until, more, refresh, withNews: mine.withNews, retry: () => (shrine.refetch(), drawn.refetch()) };
}

/** "today", "yesterday", "tuesday", "12 dec" (with its year when it's another one): when a piece was made. */
export function dayOf(at, now = Date.now()) {
  const start = (ms) => new Date(ms).setHours(0, 0, 0, 0);
  const days = Math.round((start(now) - start(at)) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  const date = new Date(at);
  if (days < 6) return date.toLocaleDateString("en-GB", { weekday: "long" }).toLowerCase();
  const year = date.getFullYear() === new Date(now).getFullYear() ? {} : { year: "numeric" };
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...year }).toLowerCase();
}
