// "Our memories" data (phase 5a): each memory is a sealed `memory` item, a child of what it keeps
// ({ parent }: a chat message, a letter, a little note, a jar note; src/lib/chatItems.js), so it
// goes when what it keeps is deleted. The shelves are read from the core on this phone: the
// memory items, then each kept item opened. Never persisted (opened words: ["core"] keys).
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "../../../lib/core.js";
import { fromStore } from "../../../lib/fromStore.js";
import { itemFileUrl } from "../../../lib/media.js";
import { sessionKey } from "../../../lib/session.js";
import { messageOf } from "../../../lib/chatItems.js";
import { keptMap, keptOf } from "../../../lib/kept.js";
import { useSaveMemory } from "../../../lib/chat.js";
import { shelfOf } from "./shelf.js";

export { picturesOf, piecesOf, shelfOf, sortOf } from "./shelf.js";

export const SHELVES = [
  { key: "messages", label: "messages", icon: "message", empty: "hold a message in the chat and tap “save to our memories” ✿" },
  { key: "pictures", label: "pictures", icon: "picture", empty: "photos, videos, GIFs and stickers you save from the chat live here" },
  { key: "voice", label: "voice notes", icon: "voice", empty: "save a voice note from the chat to hear it again any time ♡" },
  { key: "letters", label: "letters & notes", icon: "letter", empty: "letters, little notes and jar notes you keep live here ♡" },
];

export const memoriesKey = (shelf) => ["core", "memories", shelf];
const iso = (seconds) => new Date((Number(seconds) || 0) * 1000).toISOString();
const bodyOf = (item) => (typeof item?.body === "string" ? JSON.parse(item.body) : (item?.body ?? {}));

/** Everybody who keeps it: one of them, or both. */
function keepersOf(record, memory, people) {
  const keeps = (side) => Boolean(side && (side.all || side.only.size));
  if (!record) return [memory.mine ? people.me : people.partner];
  return [keeps(record.mine) && people.me, keeps(record.theirs) && people.partner].filter(Boolean);
}

/** One memory as the shelves draw it: { id, parent, kind, snapshot, savedBy, createdAt, parts }, or null. `parts`: which pictures of a bundle are kept (null: it isn't one). */
export function memoryOf(memory, kept, people, record = null) {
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
  return null;
}

/** Every memory, newest first, with its shelf counts. */
async function readMemories(people) {
  const core = defaultCore();
  // What both of them kept is one memory (lib/kept.js), and they're opened several at a time.
  const kept = [...keptMap(await core.items({ kinds: ["memory"] }))].filter(([, record]) => record.newest).sort(([, a], [, b]) => (b.newest.place ?? 0) - (a.newest.place ?? 0));
  const out = [];
  for (let i = 0; i < kept.length; i += 24) {
    const some = await Promise.all(
      kept.slice(i, i + 24).map(async ([parent, record]) => memoryOf(record.newest, await core.open(parent).catch(() => null), people, record)),
    );
    out.push(...some.filter(Boolean));
  }
  const counts = Object.fromEntries(SHELVES.map((shelf) => [shelf.key, 0]));
  for (const memory of out) counts[shelfOf(memory)] += 1;
  return { memories: out, counts };
}

export function useMemoryShelf(shelf) {
  const queryClient = useQueryClient();
  return useInfiniteQuery({
    queryKey: memoriesKey(shelf),
    enabled: coreAvailable(),
    queryFn: async () => {
      const session = queryClient.getQueryData(sessionKey);
      const { memories, counts } = await readMemories({ me: session?.me?.id ?? null, partner: session?.partner?.id ?? null });
      return { items: memories.filter((memory) => shelfOf(memory) === shelf), counts, next: null };
    },
    initialPageParam: null,
    getNextPageParam: () => undefined,
    ...fromStore(["memory", "chat", "signal", "letter", "note", "jar"]),
  });
}

/**
 * Lets a memory go, or one picture of it (`part`); what it kept stays where it is. What the other one keeps goes from this
 * person's shelf only (lib/kept.js).
 */
export function useRemoveMemory() {
  const save = useSaveMemory();
  return { ...save, mutate: ({ memory, part = null }, options) => save.mutate({ sourceId: memory.parent, keep: false, ...(part === null ? {} : { parts: [part], of: memory.of }) }, options) };
}

/** Every memory at once, newest first (round 2: the grid on Us). */
export function useMemories() {
  const queryClient = useQueryClient();
  return useInfiniteQuery({
    queryKey: memoriesKey("all"),
    enabled: coreAvailable(),
    queryFn: async () => {
      const session = queryClient.getQueryData(sessionKey);
      const { memories } = await readMemories({ me: session?.me?.id ?? null, partner: session?.partner?.id ?? null });
      return { items: memories, next: null };
    },
    initialPageParam: null,
    getNextPageParam: () => undefined,
    ...fromStore(["memory", "chat", "signal", "letter", "note", "jar"]),
  });
}
