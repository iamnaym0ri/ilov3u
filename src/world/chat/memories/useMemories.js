// "Our memories" data (phase 5a): each memory is a sealed `memory` item, a child of what it keeps
// ({ parent }: a chat message, a letter, a little note, a jar note, an answer to a question; src/lib/chatItems.js), so it
// goes when what it keeps is deleted. The shelf is read from the core on this phone: the
// memory items, then each kept item opened, a page at a time. Never persisted (opened words: ["core"] keys).
import { useEffect, useMemo } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "../../../lib/core.js";
import { fromStore } from "../../../lib/fromStore.js";
import { itemFileUrl } from "../../../lib/media.js";
import { sessionKey } from "../../../lib/session.js";
import { messageOf } from "../../../lib/chatItems.js";
import { keptMap, keptOf } from "../../../lib/kept.js";
import { useSaveMemory } from "../../../lib/chat.js";
import { inOrder, pageOf, questionSnapshot } from "./shelf.js";

export { picturesOf, sortOf } from "./shelf.js";

export const memoriesKey = (shelf) => ["core", "memories", shelf];
const iso = (seconds) => new Date((Number(seconds) || 0) * 1000).toISOString();
const bodyOf = (item) => (typeof item?.body === "string" ? JSON.parse(item.body) : (item?.body ?? {}));

/** Everybody who keeps it: one of them, or both. */
function keepersOf(record, memory, people) {
  const keeps = (side) => Boolean(side && (side.all || side.only.size));
  if (!record) return [memory.mine ? people.me : people.partner];
  return [keeps(record.mine) && people.me, keeps(record.theirs) && people.partner].filter(Boolean);
}

/**
 * The questions a page needs: `of(item)` gives the card or the day an answer belongs to (the question game's, the daily question's), with what may be
 * read of it and nothing else. Both books are only read when something of theirs is kept.
 */
async function questionsFor(core, items) {
  const any = (kind) => items.some((item) => item?.kind === kind && item.state === "open");
  const [game, daily] = await Promise.all([
    any("ask") ? import("../../../lib/useAsk.js").then(({ readAsks }) => readAsks()) : null,
    any("day_answer") ? import("../../../lib/question.js").then(async (q) => ({ days: q.bookOf(await core.items({ kinds: [q.DAY_ANSWER] })).days, words: q.questionWords })) : null,
  ]);
  return (item) => {
    const body = bodyOf(item);
    const card = item.kind === "ask" ? game?.cards.get(body.question) : item.kind === "day_answer" ? daily?.days[body.day] : null;
    return card?.open ? { card, snapshot: questionSnapshot(card, daily?.words) } : null;
  };
}

/**
 * One memory as the shelves draw it: { id, parent, kind, snapshot, savedBy, createdAt, parts }, or null. `parts`: which pictures of a bundle are kept
 * (null: it isn't one). `asked`: for an answer, what `questionsFor` says of it.
 */
export function memoryOf(memory, kept, people, record = null, asked = null) {
  if (!kept || kept.state !== "open") return null;
  const base = { id: memory.id, parent: kept.id, savedBy: memory.mine ? people.me : people.partner, keptBy: keepersOf(record, memory, people), createdAt: iso(memory.createdAt), caption: "" };
  // (Who wrote it: a letter, a note and a jar note say it by whose item they are, like a message does.)
  const sender = kept.mine ? people.me : people.partner;
  const body = bodyOf(kept);
  if (kept.kind === "chat" || kept.kind === "signal") {
    const message = messageOf({ ...kept, body }, people, { fileUrl: itemFileUrl });
    // (Gone from this phone, taken back, or to be seen once: there's nothing to keep.)
    if (!message || message.kind === "deleted" || message.once) return null;
    const bundle = Array.isArray(message.media?.items) ? message.media.items.map((one) => one.part) : null;
    const parts = bundle && record ? keptOf(record, bundle) : bundle;
    if (bundle?.length && !parts.length) return null;
    return { ...base, parts, of: bundle, kind: "message", snapshot: { sender: message.sender, at: message.createdAt, kind: message.kind, body: message.body, media: message.media, ...(message.signal ? { signal: message.signal } : {}), ...(message.emoji ? { emoji: message.emoji } : {}) } };
  }
  if (kept.kind === "letter" || kept.kind === "note") return { ...base, kind: kept.kind, snapshot: { sender, at: iso(kept.createdAt), title: String(body.title ?? ""), body: String(body.text ?? "") } };
  if (kept.kind === "jar") return { ...base, kind: "jar", snapshot: { sender, at: iso(kept.createdAt), text: String(body.text ?? "") } };
  // A question with both answers; not before both are in, and not when this phone doesn't know the question yet.
  if (kept.kind === "ask" || kept.kind === "day_answer") return asked?.snapshot ? { ...base, kind: "question", snapshot: asked.snapshot } : null;
  return null;
}

/** A question is one memory, also when it was kept under both of its answers (somebody had answered it on two phones). */
function once(memories) {
  const seen = new Set();
  return memories.filter(({ kind, snapshot }) => kind !== "question" || (!seen.has(snapshot.day ?? snapshot.question.key) && seen.add(snapshot.day ?? snapshot.question.key)));
}

/** How many kept things are opened at a time. */
const PAGE = 36;
/** The things opened so far: what's said about one of them (a word changed, its picture is here) concerns the shelf. */
const opened = new Set();
globalThis.window?.addEventListener?.("ilov3u:locked", () => opened.clear());

/**
 * Lets a memory go, or one picture of it (`part`); what it kept stays where it is. What the other one keeps goes from this
 * person's shelf only (lib/kept.js).
 */
export function useRemoveMemory() {
  const save = useSaveMemory();
  return { ...save, mutate: ({ memory, part = null }, options) => save.mutate({ sourceId: memory.parent, keep: false, ...(part === null ? {} : { parts: [part], of: memory.of }) }, options) };
}

/**
 * Our memories in pages (round 12), what was kept last first: { query, all, left, until, useMore }. Only what is about to be seen is opened:
 * `all` are those here, `left` how many aren't, and what happened after `until` is complete (shelf.js `settled`: nothing kept
 * later can come between). `useMore(need)` brings the next page for as long as `need` is true. Opened once, a memory is opened again
 * only when there are news of it (lib/itemMemory.js).
 */
export function useMemories() {
  const queryClient = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: memoriesKey("all"),
    enabled: coreAvailable(),
    queryFn: async ({ pageParam: after }) => {
      const session = queryClient.getQueryData(sessionKey);
      const people = { me: session?.me?.id ?? null, partner: session?.partner?.id ?? null };
      const core = defaultCore();
      // (Read again: each page ends where it ended before, so what's new makes the first one longer and nothing moves at the end.)
      const before = queryClient.getQueryData(memoriesKey("all"))?.pages.find((page) => page.after?.parent === after?.parent);
      // What both of them kept is one memory (lib/kept.js), and they're opened several at a time.
      const page = pageOf(inOrder(keptMap(await core.items({ kinds: ["memory"] }))), { after, through: before?.through, size: PAGE });
      const found = await Promise.all(
        page.records.map(([parent]) => {
          opened.add(parent);
          return core.known(parent).catch(() => null);
        }),
      );
      const askedOf = await questionsFor(core, found).catch(() => () => null);
      const items = page.records.map(([, record], i) => {
        const asked = found[i] ? askedOf(found[i]) : null;
        asked?.card.ids.forEach((id) => opened.add(id)); // (both answers are on the shelf)
        try {
          return memoryOf(record.newest, found[i], people, record, asked);
        } catch {
          return null;
        }
      });
      return { items: items.filter(Boolean), after, through: page.through, left: page.left, until: page.until === null ? null : iso(page.until) };
    },
    initialPageParam: null,
    getNextPageParam: (page) => (page.left ? page.through : undefined),
    ...fromStore(["memory"], { holds: (id) => opened.has(id) }),
    notifyOnChangeProps: ["data", "isPending", "isError", "isFetching", "hasNextPage"],
  });
  const { data, hasNextPage, isFetching, isError, fetchNextPage } = query;
  const all = useMemo(() => once(data?.pages.flatMap((page) => page.items) ?? []), [data]);
  const last = data?.pages.at(-1);
  const useMore = (need) =>
    useEffect(() => {
      if (need && hasNextPage && !isFetching && !isError) fetchNextPage();
    }, [need, hasNextPage, isFetching, isError]); // eslint-disable-line react-hooks/exhaustive-deps
  return { query, all, left: last?.left ?? 0, until: last?.until ?? null, useMore };
}
