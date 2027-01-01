// The private chat on the phone (phase 5a; docs/design/ENCRYPTION.md section 3, MIGRATION-MAP §1-2).
// Every message, signal, reaction, read receipt and memory is a sealed item in the core
// (src/lib/chatItems.js has the kinds and their JSON); the server holds none of the words and no
// chat table. The chat reads core.items() with its kinds, a page at a time: the cursor is an item's
// `place` (where this phone learned it), so 500 messages sent in the same second page without a gap
// (MIGRATION-MAP §6). Sends show at once (optimistic, matched back by their clientId); a message's
// files are sealed and uploaded first, outside the core's queue, and the item names them itself.
// Everything here reads this phone's own store and never waits for the network (request 470): a
// message is in it, and on the screen, before it goes out, and one that arrives is in it before the
// screen hears ("changed", lib/appLive.js). `way` on a message of mine says how far it got: "sending",
// "failed" (it tries again by itself; "try again" does it now), or nothing once the server has it.
// Typing and "here now" come through the live connection (lib/live.js); without it an open chat polls.
// Nothing here is persisted: these are the opened words (keys under ["core"]; lib/persist.js
// leaves them out), and nothing is kept on the phone but the core's own store.
import { useCallback, useEffect, useRef, useState } from "react";
import { replaceEqualDeep, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api.js";
import { coreAvailable, defaultCore } from "./core.js";
import { fileBytes, itemFileUrl, uploadFile } from "./media.js";
import { roomChanged, wasFull } from "./room.js";
import { gifFile } from "./gifs.js";
import { fromStore } from "./fromStore.js";
import { joinLive, wakeLive } from "./live.js";
import { SIGNAL_LIMITS } from "../../shared/limits.js";
import { typingDone } from "./presence.js";
import { sessionKey } from "./session.js";
import { ALBUM_MAX, CHAT_KINDS, PAGE, chatPage, itemOfMessage, mediaItems, messageOf, namedSignals, readsOf, signalKindBody, theirNewestOf, waitingIn } from "./chatItems.js";
import { changedBody, keptMap } from "./kept.js";
import { begin, jobOf, onJob, onSent, retryJob, sendJob, sendsByItself, takeBackJob, waitingJobs } from "./sendJobs.js";

export { ALBUM_MAX };
export const chatKey = ["core", "chat", "messages"];
export const chatSummaryKey = ["core", "chat", "summary"];
export const savedMessagesKey = ["core", "chat", "memories"];
export const signalsKey = ["core", "chat", "signals"];
/** What the screen reads beside the messages: reactions, memories, read receipts, named signals. */
const SIDE_KINDS = Object.freeze(["reaction", "memory", "read", "signal_kind"]);
const POLL_MS = 4000;
/** Read receipts go at most this often; the newest always goes. */
const READ_EVERY_MS = 1000;
const TYPING_EVERY_MS = 2500;
const TYPING_SHOWN_MS = 6000;
const TYPING_LATE_MS = 700;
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

export { mediaItems };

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
        // Sent by the phone itself: its finished file, over the small picture that stood here (and again at every later read).
        const full = mine?.under && (mine.full ?? mine.localUrl);
        if (mine?.under) return { ...item, under: mine.under, ...(full ? { localUrl: full } : {}), ...(item.poster ? { poster: { ...item.poster, localUrl: mine.under } } : {}) };
        if (!mine?.localUrl) return item;
        return { ...item, localUrl: mine.localUrl, ...(item.poster && mine.poster?.localUrl ? { poster: { ...item.poster, localUrl: mine.poster.localUrl } } : {}) };
      }),
    },
  };
}

// ---------- reading ----------

const waysOf = (sending) => new Map((sending ?? []).map((s) => [s.id, s.failed ? "failed" : "sending"]));

/**
 * What's loaded, as the core gave it: the chat items of the loaded pages in order, and every side item.
 * A change then costs a read of what changed, not of all of it again. In memory only, and gone with
 * the session.
 */
let raw = null;
let locks = 0; // (what was still being read as they signed out isn't kept either)
globalThis.window?.addEventListener?.("ilov3u:locked", () => ((raw = null), (locks += 1)));

const chatItems = async (options) => (await core().items({ kinds: [...CHAT_KINDS], ...options })).slice().sort(byPlace);
const sideItems = () => core().items({ kinds: [...SIDE_KINDS] });
const waysNow = () =>
  core()
    .sending()
    .then(waysOf, () => new Map());

/** One page of chat items (the newest, or the one before `before`), every side item, and what's still on its way. */
async function readItems({ before, limit = PAGE } = {}) {
  const older = before != null && raw;
  const lock = locks;
  const [page, side, ways] = await Promise.all([chatItems({ limit, ...(before != null ? { before } : {}) }), older ? raw.side : sideItems(), waysNow()]);
  if (lock !== locks) return { page: [], side: [], ways };
  if (!older) raw = { page, side };
  raw.older = page.length >= limit;
  if (older) raw.page = [...page.filter((item) => item.place < (raw.page[0]?.place ?? Infinity)), ...raw.page];
  return { page, side, ways };
}

/** More changed than this at once: what's loaded is read again as a whole. */
const FEW = 40;

/**
 * The loaded items after `news` (the core's "changed"): what they name takes its place among them, new or changed, and what's
 * gone goes (round 12; an edit far down no longer reads every message above it again). More than a few, or everything: null, read it all.
 */
async function joined(news) {
  if (!raw || !news || news.all || !news.ids.length || news.ids.length > FEW) return null;
  const from = raw;
  const of = (kinds) => news.kinds.some((kind) => !kind || kinds.includes(kind));
  const [named, side, ways] = await Promise.all([of(CHAT_KINDS) ? core().named([...new Set(news.ids)], CHAT_KINDS) : [], of(SIDE_KINDS) ? sideItems() : raw.side, waysNow()]);
  if (raw !== from) return null; // (forgotten or read anew meanwhile)
  const page = new Map(raw.page.map((item) => [item.id, item]));
  // (One from before what's loaded comes with its own page.)
  const oldest = raw.older ? (raw.page[0]?.place ?? -Infinity) : -Infinity;
  for (const [id, item] of named) {
    if (!item) page.delete(id);
    else if (page.has(id) || (CHAT_KINDS.includes(item.kind) && item.place >= oldest)) page.set(id, item);
  }
  return { page: [...page.values()].sort(byPlace), side, ways };
}

const withWay = (message, way) => {
  if ((message.way ?? undefined) === way) return message;
  const { way: _way, ...rest } = message; // eslint-disable-line no-unused-vars
  return way ? { ...rest, way } : rest;
};

/** What's on its way changed (the core's "sending"): only the messages it touches are drawn again. */
export function showSending(queryClient, sending) {
  const ways = waysOf(sending);
  queryClient.setQueryData(chatKey, (data) => {
    if (!data?.pages?.length) return data;
    let touched = false;
    const pages = data.pages.map((page) => {
      let mine = false;
      const messages = page.messages.map((m) => {
        const next = m.pending ? m : withWay(m, ways.get(m.id));
        mine ||= next !== m;
        return next;
      });
      touched ||= mine;
      return mine ? { ...page, messages } : page;
    });
    return touched ? { ...data, pages } : data;
  });
}

/** A page as the screen keeps it: its messages (oldest first), the cursor to the one before, and the chat's marks. */
function pageOf(page, side, people, { more, ways = new Map() }) {
  const messages = chatPage(page, side, people, { fileUrl }).map((m) => withWay(m, ways.get(m.id)));
  const myRead = side.find((item) => item.kind === "read" && item.mine && item.state === "open");
  return {
    messages,
    count: page.length,
    cursor: more && page.length ? page[0].place : null,
    me: people.me,
    partner: people.partner,
    reads: readsOf(side, people, messages, page),
    theirNewest: theirNewestOf(page),
    readThrough: myRead ? (bodyOf(myRead).through ?? null) : null,
  };
}

/** Oldest first, across every loaded page (page 0 is the newest). */
export const flatten = (data) => (data?.pages ?? []).slice().reverse().flatMap((page) => page.messages);

const chatPages = (queryClient) => ({
  queryKey: chatKey,
  queryFn: async ({ pageParam }) => {
    // (What's still on its way from before is known by the time the first page is drawn.)
    const [{ page, side, ways }] = await Promise.all([readItems({ before: pageParam ?? undefined }), pageParam == null ? followJobs(queryClient) : null]);
    const people = peopleOf(queryClient);
    if (pageParam == null) rememberSide(queryClient, side);
    const made = pageOf(page, side, people, { more: page.length >= PAGE, ways });
    return pageParam == null ? { ...made, messages: inPlace(made.messages, jobsWaiting(made.messages, people)) } : made;
  },
  initialPageParam: null,
  getNextPageParam: (page) => page.cursor ?? undefined,
  staleTime: Infinity,
  meta: { persist: false, kinds: [...CHAT_KINDS, ...SIDE_KINDS] },
});

/**
 * The chat's loaded pages, from this phone. What's in memory from an earlier visit is already the
 * newest: the store's news folds in whether the chat is open or not (lib/appLive.js reread).
 */
export function useChatMessages() {
  const queryClient = useQueryClient();
  return useInfiniteQuery({ ...chatPages(queryClient), enabled: coreAvailable(), refetchOnMount: false });
}

/** The page before what's loaded, once a change being folded in is done. */
export const loadOlder = (query) => Promise.resolve(refreshing).then(() => query.fetchNextPage());

/** The newest page, read before the chat is opened (lib/ahead.js). */
export const prefetchChat = (queryClient) => queryClient.prefetchInfiniteQuery(chatPages(queryClient));

/** Whether this build can open the chat (the iPhone app; the website once its core lands). */
export const chatAvailable = () => coreAvailable();

function rememberSide(queryClient, side) {
  const saved = keptMap(side);
  queryClient.setQueryData(savedMessagesKey, (was) => (was?.size === saved.size && [...saved].every(([id, kept]) => sameKept(was.get?.(id), kept)) ? was : saved));
  queryClient.setQueryData(signalsKey, namedSignals(side));
}

let refreshing = null;
let refreshNews = null;
/** A change made here, as news of its own. */
const about = (...ids) => ({ all: false, ids, kinds: [...CHAT_KINDS, ...SIDE_KINDS] });
/** Two pieces of news as one. Without any (after an edit, a pull): everything. */
const both = (a, b) => (!a ? b : a.all || b.all ? { all: true, ids: [], kinds: [] } : { all: false, ids: [...a.ids, ...b.ids], kinds: [...new Set([...a.kinds, ...b.kinds])] });
/**
 * What's loaded, read again from the core (after a sync, a send, an edit): new messages join, edits,
 * deletions, reactions and reads follow, and messages still sending stay. One at a time; asked
 * again meanwhile, it runs once more after. `news`: what changed (the core's "changed"), so only that
 * is read.
 */
export function refreshLatest(queryClient, news = { all: true, ids: [], kinds: [] }) {
  refreshNews = both(refreshNews, news);
  if (refreshing) return refreshing;
  refreshing = (async () => {
    while (refreshNews) {
      // An older page being read joins first: the two never write over each other (see `older`).
      const pages = queryClient.getQueryCache().find({ queryKey: chatKey, exact: true });
      if (pages?.state.fetchStatus === "fetching") await Promise.resolve(pages.promise).catch(() => {});
      const now = refreshNews;
      refreshNews = null;
      await refreshOnce(queryClient, now);
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function refreshOnce(queryClient, news) {
  if (!coreAvailable()) return;
  const data = queryClient.getQueryData(chatKey);
  if (!data?.pages?.length) return;
  const lock = locks;
  const loaded = flatten(data).filter((m) => !m.pending);
  const oldest = loaded.reduce((min, m) => Math.min(min, m.place ?? Infinity), Infinity);
  const limit = data.pages.reduce((sum, page) => sum + (page.count ?? page.messages.length), 0) + PAGE;
  const few = await joined(news);
  // What was read again reaches back a page further than what's shown; what joined is all shown.
  const { page, side, ways } = few ?? (await readItems({ limit }));
  const all = !few && page.length < limit;
  // The read reaches back to what was loaded: keep exactly that much. More arrived than a page
  // holds since: the newest ones replace the rest (older pages load again on scrolling up).
  const reaches = all || !Number.isFinite(oldest) || (page[0]?.place ?? Infinity) <= oldest;
  const keep = reaches && Number.isFinite(oldest) ? page.filter((item) => item.place >= oldest) : page;
  const olderLoaded = data.pages.at(-1)?.cursor != null;
  const more = !reaches ? true : keep.length < page.length || (!all && olderLoaded);
  if (lock !== locks) return;
  raw = { page: keep, side, older: more };
  const fresh = pageOf(keep, side, peopleOf(queryClient), { more, ways });
  rememberSide(queryClient, side);
  queryClient.setQueryData(chatKey, (current) => {
    if (!current?.pages?.length) return current;
    const before = flatten(current);
    const local = new Map(before.map((m) => [m.clientId, m]));
    // A message that says the same stays the same object: its row isn't drawn again.
    const messages = fresh.messages.map((m) => (local.has(m.clientId) ? replaceEqualDeep(local.get(m.clientId), keepLocal(m, local.get(m.clientId))) : m));
    const arrived = new Set(messages.map((m) => m.clientId));
    const waiting = before.filter((m) => m.pending && !arrived.has(m.clientId));
    waiting.push(...jobsWaiting([...messages, ...waiting], peopleOf(queryClient)));
    return { pages: [{ ...fresh, messages: inPlace(messages, waiting) }], pageParams: [null] };
  });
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

// ---------- photos and films on their way (lib/sendJobs.js) ----------

/**
 * What's still on its way stands where it was sent, however long a film takes: behind what was there then (`behind`: the
 * newest place, and what was itself still going), before what came since. Once it went it has a place of its own.
 */
export function inPlace(messages, waiting) {
  if (!waiting.some((m) => m.behind)) return [...messages, ...waiting];
  const out = messages.slice();
  for (const one of waiting) {
    const { place, ids = [] } = one.behind ?? {};
    const at = place == null ? out.length : out.findLastIndex((m) => (m.pending ? (m.behind?.place ?? Infinity) <= place : m.place <= place) || ids.includes(m.clientId)) + 1;
    out.splice(at, 0, one);
  }
  return out;
}
/** Where a message stands as it's sent. */
function standing(queryClient) {
  const list = flatten(queryClient.getQueryData(chatKey));
  return { place: list.findLast((m) => !m.pending)?.place ?? 0, ids: list.filter((m) => m.pending).map((m) => m.clientId).slice(-8) };
}

const FAILURES = { big: "too_big" };
/** How far a message on its way is, on the message itself. */
function withJob(message, job) {
  const failed = job.state === "failed";
  const progress = failed ? undefined : Math.min(99, job.progress ?? 0);
  const items = message.media?.items;
  return {
    ...message,
    job: true,
    failed,
    failure: failed ? (FAILURES[job.why] ?? job.why ?? "failed") : undefined,
    waits: !failed && job.state === "resting" ? (job.why ?? "offline") : undefined,
    ...(items ? { media: { ...message.media, items: items.map((item, i) => ({ ...itemOnItsWay(job.files[i] ?? {}, item), progress })) } } : {}),
  };
}
/** One photo or film on its way: the small picture this phone made, its size and length as soon as they're known. */
function itemOnItsWay(file, item = {}) {
  const under = item.under ?? file.thumb ?? undefined;
  const type = file.type ?? item.type;
  return {
    ...item,
    type,
    under,
    full: file.full ?? item.full ?? undefined,
    width: file.width ?? item.width,
    height: file.height ?? item.height,
    ...(type === "video" ? { duration: file.duration ?? item.duration, ...(under ? { poster: { url: under, localUrl: under } } : {}) } : {}),
  };
}

/** A message as the page draws it from a job alone: the app was closed meanwhile, and the phone still has it. */
function messageOfJob(job, people) {
  const parsed = (value) => (typeof value === "string" ? JSON.parse(value || "{}") : (value ?? {}));
  const item = { id: `pending-${job.clientId}`, kind: "chat", mine: true, state: "open", version: 1, viewOnce: job.viewOnce, createdAt: job.at / 1000, body: parsed(job.body) };
  const message = messageOf(item, people, { fileUrl: () => undefined });
  return withJob({ ...message, pending: true, place: Infinity, behind: parsed(job.note).behind, media: message.media?.items ? { items: message.media.items.map(({ type, part }) => ({ type, part })) } : message.media }, job);
}
const jobsWaiting = (messages, people) => {
  const there = new Set(messages.map((m) => m.clientId));
  return waitingJobs().filter((job) => !there.has(job.clientId)).map((job) => messageOfJob(job, people));
};

let following = null;
/** Draws what the phone says of the ones on their way, for as long as the app runs. */
function followJobs(queryClient) {
  if (!following) {
    onJob((job) => updateMessage(queryClient, `pending-${job.clientId}`, (m) => withJob(m, job)));
    onSent(({ id }) => {
      roomChanged(queryClient);
      refreshLatest(queryClient, about(id)).catch(() => {});
    });
    // (The chat never waits long for it: a slow answer joins when it comes.)
    const asked = begin().then(() => waitingJobs().length && refreshLatest(queryClient, about()).catch(() => {}));
    following = Promise.race([begin(), new Promise((r) => setTimeout(r, 800))]);
    asked.catch(() => {});
  }
  return following;
}

const gone = (m) => ({ ...m, kind: "deleted", body: "", media: null, reactions: {}, leaving: false });

// ---------- live: typing, "here now", and polling without it ----------

/**
 * Keeps an open chat live. The app's one connection (lib/live.js) brings the messages (lib/appLive.js),
 * the partner's typing (said by the server) and who is here (Ably presence). While it isn't
 * connected, the chat catches up every few seconds instead.
 * `theirNewest`: the id of the partner's newest message; when it changes their "typing…" ends.
 */
export function useChatLive({ me, enabled = true, theirNewest = null }) {
  const [typing, setTyping] = useState(false);
  const [here, setHere] = useState([]);
  const [connected, setConnected] = useState(false);
  const typingTimer = useRef(null);
  const lastTypingSent = useRef(0);
  const typingOn = useRef(false);
  const theirsAt = useRef(0);

  // One request; what it brings comes back as the store's news.
  const catchUp = useCallback(
    () =>
      core()
        .sync({ fresh: true })
        .then(wakeLive, () => null),
    [],
  );
  const showTyping = useCallback((on = true) => {
    // Said just before their message went, heard just after it came: they're done.
    if (on && performance.now() - theirsAt.current < TYPING_LATE_MS) return;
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
    if (!theirNewest) return;
    theirsAt.current = performance.now();
    showTyping(false);
    typingDone();
  }, [theirNewest, showTyping]);

  // No live connection (local development, or it dropped): catch up while the chat is visible.
  useEffect(() => {
    if (!enabled || connected) return undefined;
    const tick = () => document.visibilityState === "visible" && catchUp();
    const poll = setInterval(tick, POLL_MS);
    return () => clearInterval(poll);
  }, [enabled, connected, catchUp]);

  /**
   * Call with the field's text on every change: "typing" goes out at most every 2.5 s while there
   * are words, and "stopped" goes out once when the field empties (or on send/blur, with "").
   */
  const notifyTyping = useCallback((text = "x", { sent = false } = {}) => {
    const now = Date.now();
    const on = Boolean(text.trim());
    if (on && now - lastTypingSent.current < TYPING_EVERY_MS) return;
    if (!on && !typingOn.current) return;
    lastTypingSent.current = on ? now : 0;
    typingOn.current = on;
    // The message itself ends it on the other phone: sending costs no second request.
    if (sent) return;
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
  // A love note's thumbnail is bigger than a photo's: it's the lock screen's and the widgets' picture.
  const thumbEdge = message.drawing ? 720 : undefined;
  return (message.attachments ?? []).map((a) => ({ file: a.file, mime: a.mime ?? a.file?.type, width: a.width, height: a.height, duration: a.type === "video" ? a.duration : undefined, thumbEdge }));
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
          ...(f.thumbEdge ? { thumbEdge: f.thumbEdge } : {}),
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
  if (stopped.delete(message.clientId)) {
    uploads.forEach((upload) => core().uploadDiscard(upload).catch(() => {}));
    return null;
  }
  const { kind, body, viewOnce } = itemOfMessage({ ...message, media: mediaFor(message) }, { uploads });
  try {
    return await core().send(kind, body, { uploads, viewOnce });
  } catch (error) {
    uploads.forEach((upload) => core().uploadDiscard(upload).catch(() => {}));
    throw error;
  }
}

/** Sent the page's own way, and stopped before they were up. */
const stopped = new Set();

/** Hands a message to the phone, which finishes it by itself: picked photos and films, or words right behind them. */
async function sendByPhone(queryClient, message) {
  const files = message.attachments ?? [];
  const { body, viewOnce } = itemOfMessage({ ...message, media: files.length ? { items: files.map((a) => ({ type: a.type })) } : message.media });
  const { behind, createdAt } = flatten(queryClient.getQueryData(chatKey)).find((m) => m.clientId === message.clientId) ?? {};
  await followJobs(queryClient);
  await sendJob({ clientId: message.clientId, body, viewOnce, files, note: { behind }, at: createdAt ? Date.parse(createdAt) : Date.now() });
}
/** Whether the phone sends this one: photos and films picked in the app, and words sent in the same go. */
const byPhone = (message) => sendsByItself() && (Boolean(message.behindPhotos) || Boolean(message.attachments?.length && message.attachments.every((a) => a.native)));

/** Photos sent while they were still being got ready (the page's own way): waited for, and drawn as each is there. */
async function gotReady(queryClient, message) {
  if (!message.attachments?.some((a) => a.done)) return message;
  const all = await Promise.all(message.attachments.map((a) => a.done ?? a));
  const bad = all.find((a) => a.error);
  if (bad) throw Object.assign(new Error(bad.error), { code: "unread" });
  const media = localMedia({ ...message, attachments: all });
  updateMessage(queryClient, `pending-${message.clientId}`, (m) => ({ ...m, media }));
  return { ...message, attachments: all };
}

/** Sends something that travels as a chat item and never shows in the chat (a drawing for their lock screen): its id. */
export const sendOutOfChat = (message) => sendChat(message);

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
        // (The phone's own: its small picture, until the finished one is there.)
        ...(a.native ? { url: null, localUrl: undefined, under: a.previewUrl ?? undefined, full: a.full ?? undefined, ...(a.type === "video" && a.previewUrl ? { poster: { url: a.previewUrl, localUrl: a.previewUrl } } : {}) } : {}),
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
  return useMutation(sendMessageOptions(queryClient, me));
}

/** What `useSendMessage` runs, for a page that sends without the hook (a love note: world/draw). */
export function sendMessageOptions(queryClient, me) {
  return {
    mutationFn: async (message) => {
      // `after`: what was sent just before this in the same go (a sticker before the words); this
      // one goes only once that has, so both phones keep the order it was sent in.
      const before = message.after;
      if (jobOf(message.clientId)) return retryJob(message.clientId);
      const kept = outbox.get(message.clientId) ?? {};
      let full = { ...message, attachments: message.attachments ?? kept.attachments, sticker: message.sticker ?? kept.sticker, voice: message.voice ?? kept.voice };
      if (full.attachments?.length || full.sticker || full.voice) outbox.set(message.clientId, { attachments: full.attachments, sticker: full.sticker, voice: full.voice });
      if (before) await Promise.resolve(before).catch(() => {});
      if (byPhone(full)) {
        await sendByPhone(queryClient, full);
        outbox.delete(message.clientId);
        return null;
      }
      full = await gotReady(queryClient, full);
      let frame = 0;
      const id = await sendChat(full, (progress) => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() =>
          updateMessage(queryClient, `pending-${message.clientId}`, (m) => (m.media?.items ? { ...m, media: { ...m.media, items: m.media.items.map((item, i) => ({ ...item, progress: progress[i] })) } } : m)),
        );
      });
      cancelAnimationFrame(frame);
      outbox.delete(message.clientId);
      if (full.attachments?.length) roomChanged(queryClient);
      return id;
    },
    onMutate: (message) => {
      // "try again" for one the phone has: it stays where it is, and goes on.
      const job = jobOf(message.clientId);
      if (job) return updateMessage(queryClient, `pending-${message.clientId}`, (m) => withJob(m, { ...job, state: "going", why: null, progress: 0 }));
      const { attachments: _a, sticker: _s, voice: _v, after: _after, behindPhotos: _b, ...rest } = message; // eslint-disable-line no-unused-vars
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
        ...(byPhone(message) ? { job: true, behind: standing(queryClient) } : {}),
        createdAt: new Date().toISOString(),
      });
    },
    // In this phone's store: the store's news puts the real one in this one's place (lib/appLive.js),
    // and the core sends it.
    onError: (error, message) => {
      const fail = (failure) => updateMessage(queryClient, `pending-${message.clientId}`, (m) => ({ ...m, failed: true, failure }));
      fail(error?.code === "too_big" || error?.status === 413 ? "too_big" : ["no_room", "disk", "unread"].includes(error?.code) ? error.code : "failed");
      if (message.attachments?.length || outbox.get(message.clientId)?.attachments?.length) wasFull(queryClient).then((full) => full && fail("no_room"));
    },
  };
}

/**
 * Opens a view-once photo or video sent to me. `show(slides, seen)` gets the viewer's slides and settles when the viewer
 * closes. In the app (`inApp`, round 13) its own viewer opens the files into a temporary place and calls `seen` when all of it
 * is on the screen: then the core forgets it (the key, the opened copy and the file, here and on the server), so it can't be
 * opened twice. In a browser they're read into this page's memory first and it counts as seen before it shows; the object
 * URLs go when the viewer closes.
 */
export async function openOnceMessage(queryClient, message, show, { inApp = false } = {}) {
  const items = mediaItems(message);
  if (!message.id || !items.length) return message;
  const urls = [];
  const slides = await Promise.all(
    items.map(async (item) => {
      const what = { type: item.type, width: item.width, height: item.height, duration: item.duration, alt: item.alt };
      if (inApp) return { ...what, src: item.url };
      const { bytes, type } = await fileBytes(item.url);
      const src = URL.createObjectURL(new Blob([bytes], { type: item.mime ?? type ?? "application/octet-stream" }));
      urls.push(src);
      return { ...what, src };
    }),
  );
  let openedAt = null;
  const seen = async () => {
    if (openedAt) return;
    openedAt = new Date().toISOString();
    await core()
      .markViewed(message.id)
      .catch(() => {});
    await core()
      .mediaForget(message.id)
      .catch(() => {});
    updateMessage(queryClient, message.id, (m) => ({ ...m, media: null, openedAt }));
  };
  if (!inApp) await seen();
  try {
    await show(slides, seen);
  } finally {
    urls.forEach((url) => URL.revokeObjectURL(url));
    if (openedAt) refreshLatest(queryClient, about(message.id)).catch(() => {});
  }
  return openedAt ? { ...message, media: null, openedAt } : message;
}

/** "Try again" for a message that's in this phone's store and didn't get through (`way` "failed"). */
export const sendMessageAgain = (message) => core().sendAgain(message.id);

/** Whether a failed message still has its files on this phone (so "try again" can work). */
export const canRetry = (message) => message.job && !outbox.has(message.clientId) ? !["long", "unread", "lost", "too_big"].includes(message.failure) : !(mediaItems(message).some((item) => item.localUrl) || message.media?.localUrl) || outbox.has(message.clientId);

/** Forgets a message that never went (a failed or stuck send). */
export function useDiscardMessage() {
  const queryClient = useQueryClient();
  return useCallback(
    (message) => takeBack(queryClient, message.clientId),
    [queryClient],
  );
}

/** Takes a message back before it went: gone from the chat at once, whatever ran for it stops. */
export function takeBack(queryClient, clientId) {
  removeMessage(queryClient, `pending-${clientId}`);
  if (jobOf(clientId)) return void takeBackJob(clientId).then((gone) => gone || refreshLatest(queryClient).catch(() => {}));
  if (outbox.delete(clientId)) stopped.add(clientId);
}

/**
 * Sends one picture to the chat from elsewhere in the app (a game's "send to chat"): sealed,
 * uploaded and sent exactly like the composer's photos. Resolves with the item's id.
 */
export async function sendPhotoToChat({ file, width, height, alt, caption = "" }, queryClient) {
  const id = await sendChat({ clientId: newClientId(), kind: "image", body: caption, attachments: [{ type: "image", file, width, height, mime: file.type || "image/png", alt: alt?.slice(0, 200) }] });
  if (queryClient) {
    refreshLatest(queryClient, about(id)).catch(() => {});
    queryClient.invalidateQueries({ queryKey: chatSummaryKey });
  }
  return id;
}

// ---------- editing, deleting, hiding, reacting ----------

/** Edits your own words or caption: a new version of the item. Shows at once; puts the old back if it fails. */
export function useEditMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ message, body, emoji = null }) => {
      const item = await core().open(message.id);
      const next = { ...bodyOf(item) };
      if (body) next.text = body;
      else delete next.text;
      // The couple-made emoji the new words mean (request 409).
      if (body && emoji) next.emoji = emoji;
      else delete next.emoji;
      await core().edit(message.id, next);
    },
    onMutate: ({ message, body, emoji }) => {
      updateMessage(queryClient, message.id, (m) => ({ ...m, body, emoji: emoji ?? null, editedAt: new Date().toISOString(), saving: true }));
      return { previous: message };
    },
    onSuccess: (_r, { message }) => refreshLatest(queryClient, about(message.id)).catch(() => {}),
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
      refreshLatest(queryClient, about(message.id)).catch(() => {});
      queryClient.invalidateQueries({ queryKey: chatSummaryKey });
    },
    onError: (_error, _message, context) => context?.previous && updateMessage(queryClient, context.previous.id, () => ({ ...context.previous, leaving: false })),
  });
}

/** Takes back several of this person's messages at once (making room): how many went. One that can't go stays as it is. */
export async function deleteMessages(queryClient, ids) {
  let went = 0;
  for (const id of ids) {
    try {
      await core().delete(id);
    } catch {
      continue;
    }
    went += 1;
    updateMessage(queryClient, id, gone);
  }
  refreshLatest(queryClient, about(...ids)).catch(() => {});
  queryClient.invalidateQueries({ queryKey: chatSummaryKey });
  return went;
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
    onSettled: (_r, _error, { id }) => refreshLatest(queryClient, { all: false, ids: [id], kinds: ["reaction"] }).catch(() => {}),
  });
}

/**
 * Marks everything read while the chat is open and visible: this person's one read receipt moves
 * forward to the partner's newest item (one that isn't drawn too: the core counts it), at once, and again at most every second while more come.
 * The partner sees it, and the badge (local unread counts) follows.
 */
export function useMarkRead({ data, enabled }) {
  const queryClient = useQueryClient();
  const last = useRef(0);
  const newestFromThem = data?.pages?.find((page) => page.theirNewest)?.theirNewest ?? null;
  const through = data?.pages?.[0]?.readThrough ?? null;
  useEffect(() => {
    if (!enabled || !newestFromThem || through === newestFromThem) return undefined;
    const mark = () => {
      if (document.visibilityState !== "visible") return;
      last.current = Date.now();
      core()
        .markRead(newestFromThem)
        .then(() => {
          queryClient.setQueryData(chatKey, (current) => current?.pages?.length && { ...current, pages: [{ ...current.pages[0], readThrough: newestFromThem }, ...current.pages.slice(1)] });
          queryClient.setQueryData(chatSummaryKey, (summary) => summary && { ...summary, unread: 0 });
          window.dispatchEvent(new Event("ilov3u:badge"));
        })
        .catch(() => {});
    };
    const wait = setTimeout(mark, Math.max(0, READ_EVERY_MS - (Date.now() - last.current)));
    // Hidden as it was due: seen when they're back.
    document.addEventListener("visibilitychange", mark);
    return () => {
      clearTimeout(wait);
      document.removeEventListener("visibilitychange", mark);
    };
  }, [enabled, newestFromThem, through, queryClient]);
}

// The look moved into each person's own sealed `look` item (phase 5b): lib/chatLook.js.

// ---------- the summary: the tab bar's count, home's glance ----------

/** { me, partner, unread, last }: unread from the core's local counts (the badge's too), last the newest message that's drawn (null: none of the newest ten is). */
export function useChatSummary({ enabled = true } = {}) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: chatSummaryKey,
    enabled: enabled && coreAvailable(),
    queryFn: async () => {
      const waiting = await core().unread();
      // The core counts the drawings for the lock screen too: when something waits, it's counted again without them.
      const [newest, marks] = await Promise.all([core().items({ kinds: [...CHAT_KINDS], limit: waiting + 24 }), waiting ? core().items({ kinds: ["read"] }) : []]);
      const unread = waiting ? waitingIn(newest, marks) : 0;
      const people = peopleOf(queryClient);
      return { me: people.me, partner: people.partner, unread, last: chatPage(newest, [], people, { fileUrl }).at(-1) ?? null };
    },
    ...fromStore([...CHAT_KINDS, "read"]),
  });
}

// ---------- memories ----------

const sameKept = (a, b) => Boolean(a && b) && JSON.stringify([a.all, a.gone, [...a.only], [...a.out]]) === JSON.stringify([b.all, b.gone, [...b.only], [...b.out]]);
const turns = new Map(); // one change of a thing's memory at a time, in the order of the taps
/** Writes down what of `sourceId` this person keeps (lib/kept.js): all of it, or some `parts` of a bundle (`of`: every part it has). */
export function changeKept({ sourceId, keep = true, parts = null, of = null }, c = core()) {
  const turn = (turns.get(sourceId) ?? Promise.resolve())
    .catch(() => {})
    .then(async () => {
      const items = (await c.items({ kinds: ["memory"] })).filter((item) => item.state === "open" && item.body?.parent === sourceId);
      const [own, ...more] = items.filter((item) => item.mine);
      const body = changedBody(items, sourceId, { keep, parts, of });
      if (!body) for (const item of [own, ...more].filter(Boolean)) await c.delete(item.id);
      else if (own) {
        if (JSON.stringify(body) !== JSON.stringify(own.body)) await c.edit(own.id, body);
        for (const item of more) await c.delete(item.id);
      } else if (!body.only) await c.remember(sourceId, true);
      else {
        // (`remember` checks this itself: something to be seen once is never kept.)
        const it = await c.open(sourceId);
        if (it?.state !== "open" || it.viewOnce) throw new Error("that one can’t be kept");
        await c.send("memory", body);
      }
    });
  turns.set(sourceId, turn);
  const done = () => turns.get(sourceId) === turn && turns.delete(sourceId);
  turn.then(done, done);
  return turn;
}

/** Keeps a message in our memories (a `memory` child item), or lets it go (`keep: false`); of a bundle of pictures also only some `parts`. */
export function useSaveMemory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change) => changeKept(change),
    onMutate: (change) => {
      const { sourceId } = change;
      queryClient.setQueryData(savedMessagesKey, (current) => {
        const next = new Map(current ?? []);
        const was = next.get(sourceId);
        // What's there now, said as items again: the other one's part of it, and the change laid over it.
        const says = (side, mine) => (side?.all || side?.only.size ? [{ kind: "memory", state: "open", mine, body: { parent: sourceId, ...(side.all ? {} : { only: [...side.only] }), ...(mine && was.out.size ? { out: [...was.out] } : {}) } }] : []);
        const before = was ? [...says(was.theirs, false), ...says(was.mine, true)] : [];
        const body = changedBody(before, sourceId, change);
        const kept = keptMap([...before.filter((item) => !item.mine), ...(body ? [{ kind: "memory", state: "open", mine: true, body }] : [])]).get(sourceId);
        if (kept) next.set(sourceId, kept);
        else next.delete(sourceId);
        return next;
      });
      // Off the shelf at once; what's new on it comes with the next read.
      if (change.keep === false)
        queryClient.setQueriesData({ queryKey: ["core", "memories"] }, (data) =>
          data?.pages
            ? { ...data, pages: data.pages.map((page) => ({ ...page, items: page.items.map((memory) => (memory.parent !== sourceId ? memory : change.parts && memory.parts ? { ...memory, parts: memory.parts.filter((part) => !change.parts.includes(part)) } : null)).filter((memory) => memory && memory.parts?.length !== 0) })) }
            : data,
        );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: savedMessagesKey });
      queryClient.invalidateQueries({ queryKey: ["core", "memories"] });
    },
  });
}

/** The chat messages kept in our memories, as a Map of their ids (a little mark on each) to what of them is kept (lib/kept.js). */
export function useSavedMessages({ enabled = true } = {}) {
  return useQuery({
    queryKey: savedMessagesKey,
    queryFn: async () => keptMap(await core().items({ kinds: ["memory"] })),
    enabled: enabled && coreAvailable(),
    ...fromStore(["memory"]),
  });
}

// ---------- named signals (M5) ----------

/** The signals the two of them named: [{ id, name, emoji, sound, mine }] (the widget's catalogue too). */
export function useNamedSignals({ enabled = true } = {}) {
  return useQuery({
    queryKey: signalsKey,
    queryFn: async () => namedSignals(await core().items({ kinds: ["signal_kind"] })),
    enabled: enabled && coreAvailable(),
    ...fromStore(["signal_kind"]),
  });
}

/**
 * Makes a signal of their own ({ name, emoji, sound, colour }); its words travel inside the item. Seven each
 * (shared/limits.js mayMakeSignal). `change` makes one of yours anew ({ id, … }); `remove` lets one go: yours for both, one the
 * other one made only here. What was sent with it stays as it is.
 */
export function useNameSignal() {
  const queryClient = useQueryClient();
  const done = () => {
    queryClient.invalidateQueries({ queryKey: signalsKey });
    window.dispatchEvent(new Event("ilov3u:widgets"));
  };
  const add = useMutation({
    mutationFn: async (signal) => {
      const mine = namedSignals(await core().items({ kinds: ["signal_kind"] })).filter((s) => s.mine).length;
      if (mine >= SIGNAL_LIMITS.paid) throw new Error(`that’s all ${SIGNAL_LIMITS.paid} ♡ let one go to make another`);
      return core().send("signal_kind", signalKindBody(signal));
    },
    onSuccess: done,
  });
  const change = useMutation({ mutationFn: ({ id, ...signal }) => core().edit(id, signalKindBody(signal)), onSuccess: done });
  const remove = useMutation({ mutationFn: ({ id, mine }) => (mine ? core().delete(id) : core().hide(id)), onSuccess: done });
  return { add, change, remove };
}
