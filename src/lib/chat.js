// The private chat on the phone (phase 5a; docs/design/ENCRYPTION.md section 3, MIGRATION-MAP §1-2).
// Every message, signal, reaction, read receipt and memory is a sealed item in the core
// (src/lib/chatItems.js has the kinds and their JSON); the server holds none of the words and no
// chat table. The chat reads core.items() with its kinds, a page at a time: the cursor is an item's
// `place` (where this phone learned it), so 500 messages sent in the same second page without a gap
// (MIGRATION-MAP §6). Sends show at once (optimistic, matched back by their clientId); a message's
// files are sealed and uploaded first, outside the core's queue, and the item names them itself.
// The app's one live connection (lib/live.js, lib/appLive.js) says "sync" when something changed;
// typing and "here now" come through it too, and without it an open chat polls.
// Nothing here is persisted: these are the opened words (keys under ["core"]; lib/persist.js
// leaves them out), and nothing is kept on the phone but the core's own store.
import { useCallback, useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api.js";
import { coreAvailable, defaultCore } from "./core.js";
import { fileBytes, itemFileUrl, uploadFile } from "./media.js";
import { gifFile } from "./gifs.js";
import { joinLive } from "./live.js";
import { sessionKey } from "./session.js";
import { ALBUM_MAX, CHAT_KINDS, PAGE, chatPage, itemOfMessage, memoriesByParent, namedSignals, readsOf, signalKindBody } from "./chatItems.js";
import { lookKey } from "./chatLook.js";

export { ALBUM_MAX };
export const chatKey = ["core", "chat", "messages"];
export const chatSummaryKey = ["core", "chat", "summary"];
export const savedMessagesKey = ["core", "chat", "memories"];
export const signalsKey = ["core", "chat", "signals"];
/** What the screen reads beside the messages: reactions, memories, read receipts, named signals. */
const SIDE_KINDS = Object.freeze(["reaction", "memory", "read", "signal_kind"]);
const POLL_MS = 4000;
const TYPING_EVERY_MS = 2500;
const TYPING_SHOWN_MS = 6000;
const UPLOADS_AT_ONCE = 3;

export const newClientId = () => `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 13)}`;

const core = () => defaultCore();
const byPlace = (a, b) => (a.place ?? 0) - (b.place ?? 0);
const fileUrl = (id, role, part) => itemFileUrl(id, role, part);
const bodyOf = (item) => (typeof item?.body === "string" ? JSON.parse(item.body) : (item?.body ?? {}));
/** The two people by user id, from the session (lib/session.js). */
const peopleOf = (queryClient) => {
  const session = queryClient.getQueryData(sessionKey);
  return { me: session?.me?.id ?? null, partner: session?.partner?.id ?? null };
};

/** The photos and videos of a message (an album). */
export function mediaItems(message) {
  const media = message?.media;
  if (!media || (message.kind !== "image" && message.kind !== "video")) return [];
  if (Array.isArray(media.items)) return media.items;
  return [{ type: "image", ...media }];
}

/** Keeps this phone's own previews of what it just sent, so the picture never flickers. */
function keepLocal(saved, local) {
  const flags = local.leaving && saved.kind !== "deleted" ? { leaving: true } : {};
  if (local?.media?.localUrl && saved?.media && !Array.isArray(saved.media.items)) return { ...saved, ...flags, media: { ...saved.media, localUrl: local.media.localUrl } };
  const savedItems = saved?.media?.items;
  const localItems = local?.media?.items;
  if (!Array.isArray(savedItems) || !Array.isArray(localItems)) return { ...saved, ...flags };
  return {
    ...saved,
    ...flags,
    media: {
      ...saved.media,
      items: savedItems.map((item, i) => {
        const mine = localItems[i];
        if (!mine?.localUrl) return item;
        return { ...item, localUrl: mine.localUrl, ...(item.poster && mine.poster?.localUrl ? { poster: { ...item.poster, localUrl: mine.poster.localUrl } } : {}) };
      }),
    },
  };
}

// ---------- reading ----------

/** One page of chat items (the newest, or the one before `before`) and every side item. */
async function readItems({ before, limit = PAGE } = {}) {
  const [page, side] = await Promise.all([core().items({ kinds: [...CHAT_KINDS], limit, ...(before != null ? { before } : {}) }), core().items({ kinds: [...SIDE_KINDS] })]);
  return { page: page.slice().sort(byPlace), side };
}

/** A page as the screen keeps it: its messages (oldest first), the cursor to the one before, and the chat's marks. */
function pageOf(page, side, people, { more }) {
  const messages = chatPage(page, side, people, { fileUrl });
  const myRead = side.find((item) => item.kind === "read" && item.mine && item.state === "open");
  return {
    messages,
    count: page.length,
    cursor: more && page.length ? page[0].place : null,
    me: people.me,
    partner: people.partner,
    reads: readsOf(side, people, messages),
    readThrough: myRead ? (bodyOf(myRead).through ?? null) : null,
  };
}

/** Oldest first, across every loaded page (page 0 is the newest). */
export const flatten = (data) => (data?.pages ?? []).slice().reverse().flatMap((page) => page.messages);

export function useChatMessages() {
  const queryClient = useQueryClient();
  // What's already in memory (an earlier visit) shows at once and is brought up to date quietly.
  const hadData = useRef(Boolean(queryClient.getQueryData(chatKey)));
  useEffect(() => {
    if (hadData.current) refreshLatest(queryClient).catch(() => {});
  }, [queryClient]);
  return useInfiniteQuery({
    queryKey: chatKey,
    enabled: coreAvailable(),
    queryFn: async ({ pageParam }) => {
      if (pageParam == null) await core().sync().catch(() => null);
      const { page, side } = await readItems({ before: pageParam ?? undefined });
      const people = peopleOf(queryClient);
      if (pageParam == null) rememberSide(queryClient, side);
      return pageOf(page, side, people, { more: page.length >= PAGE });
    },
    initialPageParam: null,
    getNextPageParam: (page) => page.cursor ?? undefined,
    staleTime: Infinity,
    refetchOnMount: false,
    meta: { persist: false },
  });
}

/** Whether this build can open the chat (the iPhone app; the website once its core lands). */
export const chatAvailable = () => coreAvailable();

function rememberSide(queryClient, side) {
  queryClient.setQueryData(savedMessagesKey, new Set(memoriesByParent(side).keys()));
  queryClient.setQueryData(signalsKey, namedSignals(side));
}

let refreshing = null;
let refreshAgain = false;
/**
 * What's loaded, read again from the core (after a sync, a send, an edit): new messages join, edits,
 * deletions, reactions and reads follow, and messages still sending stay. One at a time; asked
 * again meanwhile, it runs once more after.
 */
export function refreshLatest(queryClient) {
  if (refreshing) {
    refreshAgain = true;
    return refreshing;
  }
  refreshing = (async () => {
    do {
      refreshAgain = false;
      await refreshOnce(queryClient);
    } while (refreshAgain);
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function refreshOnce(queryClient) {
  if (!coreAvailable()) return;
  const data = queryClient.getQueryData(chatKey);
  if (!data?.pages?.length) return;
  const loaded = flatten(data).filter((m) => !m.pending);
  const oldest = loaded.reduce((min, m) => Math.min(min, m.place ?? Infinity), Infinity);
  const limit = data.pages.reduce((sum, page) => sum + (page.count ?? page.messages.length), 0) + PAGE;
  const { page, side } = await readItems({ limit });
  const all = page.length < limit;
  // The read reaches back to what was loaded: keep exactly that much. More arrived than a page
  // holds since: the newest ones replace the rest (older pages load again on scrolling up).
  const reaches = all || !Number.isFinite(oldest) || (page[0]?.place ?? Infinity) <= oldest;
  const keep = reaches && Number.isFinite(oldest) ? page.filter((item) => item.place >= oldest) : page;
  const olderLoaded = data.pages.at(-1)?.cursor != null;
  const more = !reaches ? true : keep.length < page.length || (!all && olderLoaded);
  const fresh = pageOf(keep, side, peopleOf(queryClient), { more });
  rememberSide(queryClient, side);
  queryClient.setQueryData(chatKey, (current) => {
    if (!current?.pages?.length) return current;
    const before = flatten(current);
    const local = new Map(before.map((m) => [m.clientId, m]));
    const messages = fresh.messages.map((m) => (local.has(m.clientId) ? keepLocal(m, local.get(m.clientId)) : m));
    const arrived = new Set(messages.map((m) => m.clientId));
    const waiting = before.filter((m) => m.pending && !arrived.has(m.clientId));
    return { pages: [{ ...fresh, messages: [...messages, ...waiting] }], pageParams: [null] };
  });
}

/**
 * Sync (inbox, item changes) and read again: the chat, its summary and both looks (the partner's
 * look item comes with the same sync: without a live connection, nothing else would read it again
 * while the chat stays open; the 5b flow's own-look step showed their bubbles still the old way).
 */
export async function catchUpChat(queryClient, { fresh = true } = {}) {
  if (!coreAvailable()) return;
  await core()
    .sync({ fresh })
    .catch(() => null);
  await refreshLatest(queryClient).catch(() => {});
  await Promise.all([queryClient.invalidateQueries({ queryKey: chatSummaryKey }), queryClient.invalidateQueries({ queryKey: lookKey })]);
}

export function updateMessage(queryClient, id, change) {
  queryClient.setQueryData(chatKey, (data) => data && { ...data, pages: data.pages.map((page) => ({ ...page, messages: page.messages.map((m) => (m.id === id ? change(m) : m)) })) });
}

function addMessage(queryClient, message) {
  queryClient.setQueryData(chatKey, (data) => {
    if (!data?.pages?.length) return data;
    const [first, ...rest] = data.pages;
    return { ...data, pages: [{ ...first, messages: [...first.messages.filter((m) => m.clientId !== message.clientId), message] }, ...rest] };
  });
}

function removeMessage(queryClient, id) {
  queryClient.setQueryData(chatKey, (data) => data && { ...data, pages: data.pages.map((page) => ({ ...page, messages: page.messages.filter((m) => m.id !== id) })) });
}

const gone = (m) => ({ ...m, kind: "deleted", body: "", media: null, reactions: {}, leaving: false });

// ---------- live: typing, "here now", and polling without it ----------

/**
 * Keeps an open chat live. The app's one connection (lib/live.js) brings "sync" (lib/appLive.js
 * reads everything again), the partner's typing (said by the server) and who is here (Ably
 * presence). While it isn't connected, the chat catches up every few seconds instead.
 * `theirNewest`: the id of the partner's newest message; when it changes their "typing…" ends.
 */
export function useChatLive({ me, enabled = true, theirNewest = null }) {
  const queryClient = useQueryClient();
  const [typing, setTyping] = useState(false);
  const [here, setHere] = useState([]);
  const [connected, setConnected] = useState(false);
  const typingTimer = useRef(null);
  const lastTypingSent = useRef(0);
  const typingOn = useRef(false);

  const catchUp = useCallback(() => catchUpChat(queryClient), [queryClient]);
  const showTyping = useCallback((on = true) => {
    clearTimeout(typingTimer.current);
    setTyping(on);
    if (on) typingTimer.current = setTimeout(() => setTyping(false), TYPING_SHOWN_MS);
  }, []);

  useEffect(() => {
    if (!enabled || !me) return undefined;
    const leave = joinLive({
      // Said by the server for whoever typed (POST /space/typing): their user id is `from`.
      onEvent: (name, data) => name === "typing" && data?.from && data.from !== me && showTyping(!data.stop),
      onStatus: setConnected,
      onPresence: setHere,
    });
    return () => {
      clearTimeout(typingTimer.current);
      leave();
    };
  }, [enabled, me, showTyping]);

  // Their message arriving ends their "typing…".
  useEffect(() => {
    if (theirNewest) showTyping(false);
  }, [theirNewest, showTyping]);

  // No live connection (local development, or it dropped): catch up while the chat is visible.
  useEffect(() => {
    if (!enabled || connected) return undefined;
    const tick = () => document.visibilityState === "visible" && catchUp();
    const poll = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(poll);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [enabled, connected, catchUp]);

  /**
   * Call with the field's text on every change: "typing" goes out at most every 2.5 s while there
   * are words, and "stopped" goes out once when the field empties (or on send/blur, with "").
   */
  const notifyTyping = useCallback((text = "x") => {
    const now = Date.now();
    const on = Boolean(text.trim());
    if (on && now - lastTypingSent.current < TYPING_EVERY_MS) return;
    if (!on && !typingOn.current) return;
    lastTypingSent.current = on ? now : 0;
    typingOn.current = on;
    // Through the server: phones only listen on the space's channel (their token can't publish).
    api("/space/typing", { method: "POST", body: on ? {} : { stop: true } }).catch(() => {});
  }, []);

  const online = here.some((id) => id && id !== me);
  return { typing, online, connected, notifyTyping, catchUp };
}

// ---------- sending ----------

/**
 * Files waiting to go up, by the message's clientId, so a failed send can be tried again with the
 * same photos: { attachments, sticker, voice }.
 */
const outbox = new Map();

/** The files a message carries, in part order: [{ file, mime, width, height, duration }]. */
function filesOf(message) {
  if (message.gif?.file) return [{ file: message.gif.file, mime: message.gif.mime, width: message.gif.width, height: message.gif.height }];
  if (message.sticker?.file) return [{ file: message.sticker.file, mime: message.sticker.file.type || "image/png", width: message.sticker.width, height: message.sticker.height }];
  if (message.voice?.file) return [{ file: message.voice.file, mime: message.voice.mime ?? message.voice.file.type, duration: message.voice.duration }];
  return (message.attachments ?? []).map((a) => ({ file: a.file, mime: a.mime ?? a.file?.type, width: a.width, height: a.height, duration: a.type === "video" ? a.duration : undefined }));
}

/** Seals and uploads a message's files (three at a time, outside the core's queue): their upload ids. */
async function uploadAll(files, onProgress) {
  const uploads = new Array(files.length);
  const progress = files.map(() => 0);
  let next = 0;
  let failed = null;
  async function worker() {
    while (next < files.length && !failed) {
      const part = next++;
      const f = files[part];
      try {
        const done = await uploadFile(f.file, {
          mime: f.mime,
          part,
          ...(f.width ? { width: Math.round(f.width), height: Math.round(f.height) } : {}),
          ...(f.duration ? { duration: Math.round(f.duration * 10) / 10 } : {}),
          onProgress: (pct) => {
            progress[part] = pct;
            onProgress?.(progress.slice());
          },
        });
        uploads[part] = done.upload;
      } catch (error) {
        failed = error;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(UPLOADS_AT_ONCE, files.length) }, worker));
  if (failed) {
    uploads.filter(Boolean).forEach((upload) => core().uploadDiscard(upload).catch(() => {}));
    throw failed;
  }
  return uploads;
}

/** The message's media as the item describes it (no phone-only previews). */
function mediaFor(message) {
  if (message.gif) return { mime: message.gif.mime, width: message.gif.width, height: message.gif.height, ...(message.gif.alt ? { alt: message.gif.alt } : {}) };
  if (message.sticker) return { width: message.sticker.width, height: message.sticker.height, mime: message.sticker.file?.type || "image/png", ...(message.sticker.alt ? { alt: message.sticker.alt } : {}) };
  if (message.voice) return { duration: message.voice.duration, peaks: message.voice.peaks, mime: message.voice.mime };
  if (message.attachments?.length) return { items: message.attachments.map((a) => ({ type: a.type, width: a.width, height: a.height, duration: a.duration, mime: a.mime, alt: a.alt })) };
  return message.media;
}

/**
 * Uploads a message's files, then sends its item: the item's id. A GIF goes as its KLIPY slug and
 * address (direct mode, phase 6c); in private mode (`media.sealed`) it's fetched here first, by the
 * sending phone, and sealed like a photo (lib/gifs.js), so the item names no address.
 */
async function sendChat(picked, onProgress) {
  const message = picked.kind === "gif" && !picked.gif && picked.media?.sealed ? { ...picked, gif: await gifFile(picked.media) } : picked;
  const uploads = await uploadAll(filesOf(message), onProgress);
  const { kind, body, viewOnce } = itemOfMessage({ ...message, media: mediaFor(message) }, { uploads });
  try {
    return await core().send(kind, body, { uploads, viewOnce });
  } catch (error) {
    uploads.forEach((upload) => core().uploadDiscard(upload).catch(() => {}));
    throw error;
  }
}

/** What the phone shows while a message's files go up: its own previews, with progress. */
function localMedia(message) {
  if (message.attachments?.length)
    return {
      items: message.attachments.map((a) => ({
        type: a.type,
        url: a.previewUrl,
        localUrl: a.previewUrl,
        width: a.width,
        height: a.height,
        ...(a.type === "video" ? { duration: a.duration, ...(a.poster ? { poster: { url: a.poster.previewUrl, localUrl: a.poster.previewUrl, width: a.poster.width, height: a.poster.height } } : {}) } : {}),
        progress: 0,
      })),
    };
  if (message.sticker?.previewUrl) return { url: message.sticker.previewUrl, localUrl: message.sticker.previewUrl, width: message.sticker.width, height: message.sticker.height };
  if (message.voice) return { url: message.voice.previewUrl, localUrl: message.voice.previewUrl, duration: message.voice.duration, peaks: message.voice.peaks ?? [], mime: message.voice.mime };
  // A KLIPY GIF shows as it will on both phones: its mp4 as a muted loop.
  if (message.kind === "gif" && message.media?.mime === "video/mp4") {
    const { url, sealed: _sealed, ...rest } = message.media; // eslint-disable-line no-unused-vars
    return { ...rest, mp4: url };
  }
  return message.media ?? null;
}

/**
 * Sends a message. Photos and videos (`attachments`), a keyboard sticker (`sticker`) or a voice
 * note (`voice`) show at once with the phone's own previews and upload progress, then the message
 * goes once every file is up.
 */
export function useSendMessage(me) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (message) => {
      // `after`: what was sent just before this in the same go (a sticker before the words); this
      // one goes only once that has, so both phones keep the order it was sent in.
      const before = message.after;
      const kept = outbox.get(message.clientId) ?? {};
      const full = { ...message, attachments: message.attachments ?? kept.attachments, sticker: message.sticker ?? kept.sticker, voice: message.voice ?? kept.voice };
      if (full.attachments?.length || full.sticker || full.voice) outbox.set(message.clientId, { attachments: full.attachments, sticker: full.sticker, voice: full.voice });
      if (before) await Promise.resolve(before).catch(() => {});
      let frame = 0;
      const id = await sendChat(full, (progress) => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() =>
          updateMessage(queryClient, `pending-${message.clientId}`, (m) => (m.media?.items ? { ...m, media: { ...m.media, items: m.media.items.map((item, i) => ({ ...item, progress: progress[i] })) } } : m)),
        );
      });
      cancelAnimationFrame(frame);
      outbox.delete(message.clientId);
      return id;
    },
    onMutate: (message) => {
      const { attachments: _a, sticker: _s, voice: _v, after: _after, ...rest } = message; // eslint-disable-line no-unused-vars
      addMessage(queryClient, {
        reactions: {},
        body: "",
        ...rest,
        media: localMedia(message),
        id: `pending-${message.clientId}`,
        sender: me,
        pending: true,
        failed: false,
        place: Infinity,
        createdAt: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      refreshLatest(queryClient).catch(() => {});
      queryClient.invalidateQueries({ queryKey: chatSummaryKey });
    },
    onError: (error, message) => updateMessage(queryClient, `pending-${message.clientId}`, (m) => ({ ...m, failed: true, failure: error?.code === "too_big" || error?.status === 413 ? "too_big" : "failed" })),
  });
}

/**
 * Opens a view-once photo or video sent to me: its files are read once into this page's memory,
 * then the core forgets it (the key, the opened copy and the file, here and on the server: told
 * as it opens, so it can't be opened twice) before it shows. `show(slides)` gets the viewer's
 * slides and settles when the viewer closes; the object URLs go then.
 */
export async function openOnceMessage(queryClient, message, show) {
  const items = mediaItems(message);
  if (!message.id || !items.length) return message;
  const slides = await Promise.all(
    items.map(async (item) => {
      const { bytes, type } = await fileBytes(item.url);
      return { type: item.type, src: URL.createObjectURL(new Blob([bytes], { type: item.mime ?? type ?? "application/octet-stream" })), width: item.width, height: item.height, alt: item.alt };
    }),
  );
  const urls = slides.map((slide) => slide.src);
  await core()
    .markViewed(message.id)
    .catch(() => {});
  await core()
    .mediaForget(message.id)
    .catch(() => {});
  updateMessage(queryClient, message.id, (m) => ({ ...m, media: null, openedAt: new Date().toISOString() }));
  try {
    await show(slides);
  } finally {
    urls.forEach((url) => URL.revokeObjectURL(url));
    refreshLatest(queryClient).catch(() => {});
  }
  return { ...message, media: null, openedAt: new Date().toISOString() };
}

/** Whether a failed message still has its files on this phone (so "try again" can work). */
export const canRetry = (message) => !(mediaItems(message).some((item) => item.localUrl) || message.media?.localUrl) || outbox.has(message.clientId);

/** Forgets a message that never went (a failed or stuck send). */
export function useDiscardMessage() {
  const queryClient = useQueryClient();
  return useCallback(
    (message) => {
      outbox.delete(message.clientId);
      removeMessage(queryClient, message.id);
    },
    [queryClient],
  );
}

/**
 * Sends one picture to the chat from elsewhere in the app (a game's "send to chat"): sealed,
 * uploaded and sent exactly like the composer's photos. Resolves with the item's id.
 */
export async function sendPhotoToChat({ file, width, height, alt, caption = "" }, queryClient) {
  const id = await sendChat({ clientId: newClientId(), kind: "image", body: caption, attachments: [{ type: "image", file, width, height, mime: file.type || "image/png", alt: alt?.slice(0, 200) }] });
  if (queryClient) {
    refreshLatest(queryClient).catch(() => {});
    queryClient.invalidateQueries({ queryKey: chatSummaryKey });
  }
  return id;
}

// ---------- editing, deleting, hiding, reacting ----------

/** Edits your own words or caption: a new version of the item. Shows at once; puts the old back if it fails. */
export function useEditMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ message, body }) => {
      const item = await core().open(message.id);
      const next = { ...bodyOf(item) };
      if (body) next.text = body;
      else delete next.text;
      await core().edit(message.id, next);
    },
    onMutate: ({ message, body }) => {
      updateMessage(queryClient, message.id, (m) => ({ ...m, body, editedAt: new Date().toISOString(), saving: true }));
      return { previous: message };
    },
    onSuccess: () => refreshLatest(queryClient).catch(() => {}),
    onError: (_error, _vars, context) => context?.previous && updateMessage(queryClient, context.previous.id, () => context.previous),
  });
}

/**
 * Deletes your own message for both of you, with its reactions and memories (children, 4a). The
 * bubble first plays its goodbye (`leaving`), then it's gone; if it fails, it comes back.
 */
export function useDeleteMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (message) => core().delete(message.id),
    onMutate: (message) => {
      updateMessage(queryClient, message.id, (m) => ({ ...m, leaving: true }));
      return { previous: message };
    },
    onSuccess: (_r, message) => {
      updateMessage(queryClient, message.id, gone);
      refreshLatest(queryClient).catch(() => {});
      queryClient.invalidateQueries({ queryKey: chatSummaryKey });
    },
    onError: (_error, _message, context) => context?.previous && updateMessage(queryClient, context.previous.id, () => ({ ...context.previous, leaving: false })),
  });
}

/** Hides the partner's message on this person's phones only ("hide for me"); it folds away. */
export function useHideMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (message) => core().hide(message.id),
    onMutate: (message) => {
      updateMessage(queryClient, message.id, (m) => ({ ...m, leaving: true }));
      return { previous: message };
    },
    onSuccess: (_r, message) => {
      updateMessage(queryClient, message.id, gone);
      setTimeout(() => removeMessage(queryClient, message.id), 600);
      queryClient.invalidateQueries({ queryKey: chatSummaryKey });
    },
    onError: (_error, _message, context) => context?.previous && updateMessage(queryClient, context.previous.id, () => ({ ...context.previous, leaving: false })),
  });
}

/** The chat's red heart travels as the core's "heart" (items.rs check_reaction); any emoji as itself. */
const reactionValue = (emoji) => (!emoji ? null : emoji === "♥" || emoji === "❤️" ? "heart" : emoji);

export function useReact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, emoji }) => core().react(id, reactionValue(emoji)),
    onMutate: ({ id, emoji, me }) =>
      updateMessage(queryClient, id, (m) => {
        const reactions = { ...m.reactions };
        if (emoji) reactions[me] = emoji;
        else delete reactions[me];
        return { ...m, reactions };
      }),
    onSettled: () => refreshLatest(queryClient).catch(() => {}),
  });
}

/**
 * Marks everything read while the chat is open and visible (at most every few seconds): this
 * person's one read receipt moves forward to the partner's newest message. The partner sees it,
 * and the badge (local unread counts) follows.
 */
export function useMarkRead({ data, me, enabled }) {
  const queryClient = useQueryClient();
  const last = useRef(0);
  const newestFromThem = flatten(data).filter((m) => m.sender !== me && !m.pending).at(-1)?.id;
  const through = data?.pages?.[0]?.readThrough ?? null;
  useEffect(() => {
    if (!enabled || !newestFromThem || through === newestFromThem) return;
    if (document.visibilityState !== "visible" || Date.now() - last.current < 3000) return;
    last.current = Date.now();
    core()
      .markRead(newestFromThem)
      .then(() => {
        queryClient.setQueryData(chatKey, (current) => current?.pages?.length && { ...current, pages: [{ ...current.pages[0], readThrough: newestFromThem }, ...current.pages.slice(1)] });
        queryClient.setQueryData(chatSummaryKey, (summary) => summary && { ...summary, unread: 0 });
        window.dispatchEvent(new Event("ilov3u:badge"));
      })
      .catch(() => {});
  }, [enabled, newestFromThem, through, queryClient]);
}

// The look moved into each person's own sealed `look` item (phase 5b): lib/chatLook.js.

// ---------- the summary: the tab bar's count, home's glance ----------

/** { me, partner, unread, last }: unread from the core's local counts (the badge's too), last the newest message. */
export function useChatSummary({ enabled = true, every } = {}) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: chatSummaryKey,
    enabled: enabled && coreAvailable(),
    queryFn: async () => {
      await core()
        .sync()
        .catch(() => null);
      const [unread, newest] = await Promise.all([core().unread(), core().items({ kinds: [...CHAT_KINDS], limit: 1 })]);
      const people = peopleOf(queryClient);
      return { me: people.me, partner: people.partner, unread, last: chatPage(newest, [], people, { fileUrl })[0] ?? null };
    },
    staleTime: 30_000,
    refetchInterval: every ?? 60_000,
    // Its latest message is opened words: not for the app's general cache.
    meta: { persist: false },
  });
}

// ---------- memories ----------

/** Keeps a message in our memories (a `memory` child item), or lets it go (`keep: false`). */
export function useSaveMemory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ sourceId, keep = true }) => core().remember(sourceId, keep),
    onMutate: ({ sourceId, keep = true }) =>
      queryClient.setQueryData(savedMessagesKey, (current) => {
        const next = new Set(current ?? []);
        if (keep) next.add(sourceId);
        else next.delete(sourceId);
        return next;
      }),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: savedMessagesKey });
      queryClient.invalidateQueries({ queryKey: ["core", "memories"] });
    },
  });
}

/** The chat messages kept in our memories, as a Set of their ids (a little mark on each). */
export function useSavedMessages({ enabled = true } = {}) {
  return useQuery({
    queryKey: savedMessagesKey,
    queryFn: async () => new Set(memoriesByParent(await core().items({ kinds: ["memory"] })).keys()),
    enabled: enabled && coreAvailable(),
    staleTime: 30_000,
    meta: { persist: false },
  });
}

// ---------- named signals (M5) ----------

/** The signals the two of them named: [{ id, name, emoji, sound, mine }] (the widget's catalogue too). */
export function useNamedSignals({ enabled = true } = {}) {
  return useQuery({
    queryKey: signalsKey,
    queryFn: async () => namedSignals(await core().items({ kinds: ["signal_kind"] })),
    enabled: enabled && coreAvailable(),
    staleTime: 60_000,
    meta: { persist: false },
  });
}

/**
 * Names a signal of their own ({ name, emoji, sound }); its words travel inside the item. Free:
 * three named (counted in shared/limits.js, not stopped). `remove` takes one of yours back.
 */
export function useNameSignal() {
  const queryClient = useQueryClient();
  const done = () => {
    queryClient.invalidateQueries({ queryKey: signalsKey });
    window.dispatchEvent(new Event("ilov3u:widgets"));
  };
  const add = useMutation({ mutationFn: (signal) => core().send("signal_kind", signalKindBody(signal)), onSuccess: done });
  const remove = useMutation({ mutationFn: (id) => core().delete(id), onSuccess: done });
  return { add, remove };
}
