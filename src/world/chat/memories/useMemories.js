// "Our memories" data (phase 5a): each memory is a sealed `memory` item, a child of what it keeps
// ({ parent }: a chat message, a letter, a little note, a jar note; src/lib/chatItems.js), so it
// goes when what it keeps is deleted. The shelves are read from the core on this phone: the
// memory items, then each kept item opened. Never persisted (opened words: ["core"] keys).
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "../../../lib/core.js";
import { fromStore } from "../../../lib/fromStore.js";
import { itemFileUrl } from "../../../lib/media.js";
import { sessionKey } from "../../../lib/session.js";
import { messageOf } from "../../../lib/chatItems.js";

export const SHELVES = [
  { key: "messages", label: "messages", icon: "message", empty: "hold a message in the chat and tap “save to our memories” ✿" },
  { key: "pictures", label: "pictures", icon: "picture", empty: "photos, videos, GIFs and stickers you save from the chat live here" },
  { key: "voice", label: "voice notes", icon: "voice", empty: "save a voice note from the chat to hear it again any time ♡" },
  { key: "letters", label: "letters & notes", icon: "letter", empty: "letters, little notes and jar notes you keep live here ♡" },
];

export const memoriesKey = (shelf) => ["core", "memories", shelf];
const iso = (seconds) => new Date((Number(seconds) || 0) * 1000).toISOString();
const bodyOf = (item) => (typeof item?.body === "string" ? JSON.parse(item.body) : (item?.body ?? {}));

/** One memory as the shelves draw it: { id, kind, snapshot, savedBy, createdAt }, or null. */
export function memoryOf(memory, kept, people) {
  if (!kept || kept.state !== "open") return null;
  const base = { id: memory.id, parent: kept.id, savedBy: memory.mine ? people.me : people.partner, createdAt: iso(memory.createdAt), caption: "" };
  const body = bodyOf(kept);
  if (kept.kind === "chat" || kept.kind === "signal") {
    const message = messageOf({ ...kept, body }, people, { fileUrl: itemFileUrl });
    if (!message) return null;
    return { ...base, kind: "message", snapshot: { sender: message.sender, at: message.createdAt, kind: message.kind, body: message.body, media: message.media, ...(message.signal ? { signal: message.signal } : {}) } };
  }
  if (kept.kind === "letter" || kept.kind === "note") return { ...base, kind: kept.kind, snapshot: { at: iso(kept.createdAt), title: String(body.title ?? ""), body: String(body.text ?? "") } };
  if (kept.kind === "jar") return { ...base, kind: "jar", snapshot: { at: iso(kept.createdAt), text: String(body.text ?? "") } };
  return null;
}

/** Which shelf a memory sits on. */
export function shelfOf(memory) {
  if (memory.kind !== "message") return "letters";
  const kind = memory.snapshot.kind;
  if (kind === "image" || kind === "gif" || kind === "sticker") return "pictures";
  if (kind === "voice") return "voice";
  return "messages";
}

/** Every memory, newest first, with its shelf counts. */
async function readMemories(people) {
  const core = defaultCore();
  const memories = (await core.items({ kinds: ["memory"] })).filter((m) => m.state === "open" && bodyOf(m).parent);
  const out = [];
  for (const memory of memories.sort((a, b) => (b.place ?? 0) - (a.place ?? 0))) {
    const kept = await core.open(bodyOf(memory).parent).catch(() => null);
    const shaped = memoryOf(memory, kept, people);
    if (shaped) out.push(shaped);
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

/** Lets a memory go (the memory item is deleted; what it kept stays). */
export function useRemoveMemory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => defaultCore().delete(id),
    onMutate: (id) => {
      // Gone at once from every shelf; the counts follow on the next load.
      queryClient.setQueriesData({ queryKey: ["core", "memories"] }, (data) =>
        data?.pages ? { ...data, pages: data.pages.map((page) => ({ ...page, items: page.items.filter((item) => item.id !== id) })) } : data,
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["core", "memories"] });
      queryClient.invalidateQueries({ queryKey: ["core", "chat", "memories"] });
    },
  });
}

/** Every picture inside a saved message (an album, a single photo, a GIF or a sticker). */
export function picturesOf(memory) {
  const s = memory.snapshot ?? {};
  if (s.locked || !s.media) return [];
  if (Array.isArray(s.media.items)) return s.media.items.map((item) => ({ ...item, type: item.type ?? "image" }));
  if (s.kind === "gif") return [{ type: "gif", ...s.media }];
  if (s.kind === "sticker") return [{ type: "sticker", ...s.media }];
  return [{ type: "image", ...s.media }];
}

/** What a memory is on the grid: "photo", "video", "voice" or "words" (a message, a letter, a note). */
export function sortOf(memory) {
  const shelf = shelfOf(memory);
  if (shelf === "voice") return "voice";
  if (shelf !== "pictures") return "words";
  return picturesOf(memory)[0]?.type === "video" ? "video" : "photo";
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
