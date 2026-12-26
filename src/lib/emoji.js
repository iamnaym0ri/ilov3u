// The couple's own emoji on the phone (request 409; the rules are shared/emoji.js). Each is a sealed
// `media` item of the space (`{ for: "emoji", name }`, a square PNG), sent with the sealed media
// upload every photo uses, so the server holds only sealed bytes. Its picture shows from the core's
// own media address, once its file is on this phone.
import { useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "./core.js";
import { fromStore } from "./fromStore.js";
import { itemOf, mediaUrl, sendFile } from "./media.js";
import { EMOJI_FOR, EMOJI_SIZE, emojiName, foldEmoji, goneOwnEmoji, nameProblem } from "../../shared/emoji.js";

export const emojiKey = ["core", "chat", "emoji"];
const core = () => defaultCore();

async function readEmoji() {
  const items = await core().items({ kinds: ["media", "comment"] });
  return { list: foldEmoji(items), gone: goneOwnEmoji(items) };
}

/**
 * The space's emoji: { list: [{ id, name, mine, createdAt, url }], byId: Map, byName: Map }. A gone
 * one of this person's own (the partner deleted it) is deleted here for real, once.
 */
export function useOurEmoji({ enabled = true } = {}) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: emojiKey,
    queryFn: readEmoji,
    enabled: enabled && coreAvailable(),
    ...fromStore(["media", "comment"]),
  });
  const gone = query.data?.gone ?? [];
  useEffect(() => {
    if (!gone.length) return;
    Promise.all(gone.map((id) => core().delete(id).catch(() => null))).then(() => queryClient.invalidateQueries({ queryKey: emojiKey }));
  }, [gone.join(","), queryClient]);
  return useMemo(() => {
    const list = (query.data?.list ?? []).map((emoji) => ({ ...emoji, url: mediaUrl(`media:${emoji.id}`, "full") }));
    return { list, byId: new Map(list.map((e) => [e.id, e])), byName: new Map(list.map((e) => [e.name, e])), loading: query.isLoading };
  }, [query.data, query.isLoading]);
}

/** Makes, renames and deletes them. Either of them may rename or delete any one. */
export function useEmojiActions() {
  const queryClient = useQueryClient();
  const done = () => queryClient.invalidateQueries({ queryKey: emojiKey });
  const make = useMutation({
    /** `{ file, size }`: the square PNG; `name` as typed; `taken` the names in use. Resolves with its id. */
    mutationFn: async ({ file, size = EMOJI_SIZE, name, taken = [] }) => {
      const clean = emojiName(name);
      const problem = nameProblem(clean, taken);
      if (problem) throw new Error(problem);
      return itemOf(await sendFile(file, { kind: "media", body: { for: EMOJI_FOR, name: clean }, mime: file.type || "image/png", width: size, height: size }));
    },
    onSuccess: done,
  });
  const rename = useMutation({
    mutationFn: async ({ emoji, name, taken = [] }) => {
      const clean = emojiName(name);
      const problem = nameProblem(clean, taken.filter((n) => n !== emoji.name));
      if (problem) throw new Error(problem);
      if (clean === emoji.name) return null;
      if (emoji.mine) return core().edit(emoji.id, { for: EMOJI_FOR, name: clean });
      return core().send("comment", { parent: emoji.id, text: "✧", emoji: "rename", name: clean });
    },
    onSuccess: done,
  });
  const remove = useMutation({
    mutationFn: async (emoji) => (emoji.mine ? core().delete(emoji.id) : core().send("comment", { parent: emoji.id, text: "✧", emoji: "gone" })),
    onSuccess: done,
  });
  return { make, rename, remove };
}
