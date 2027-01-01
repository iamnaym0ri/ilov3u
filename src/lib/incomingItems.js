// What the message island shows (request 498; src/lib/incoming.js keeps it going). Pure: no core, no
// React, so the tests run it as it is.
//
// An item from the partner that just reached this phone's store becomes { id, kind, name, picture,
// title, text, thumb, navigate, at }, in the words its notification has (the core's notify.rs, through
// `words`). Only what is new: never this person's own (their other phone's), never the same one twice,
// never what a catch-up brings from before.

import { ASK, isBell } from "./askItems.js";

/** The words of anything that mustn't be read over a shoulder (the core's FALLBACK). */
export const NEUTRAL = "something new ♡";
/** Older than this, it isn't arriving: the phone is catching up. */
export const FRESH_MS = 20_000;
/** The kinds that ask for a notification; "" is one not opened yet. Not the jar's: it never calls (request 519). */
export const NEWS_KINDS = new Set(["", "chat", "signal", "feeling_note", "note", "letter", "meeting", "shrine_notice", "opened", "screen_wish", "day_answer", ASK]);
/** Whose line is the title, when it isn't the partner's name: "{name} sent you a big hug 🤗". */
const TITLE_SAYS = new Set(["signal", "meeting", "letter", "jar", "opened"]);
const AT_ONCE = 12;

/** Where a tap goes: as the notification's (NotificationService.swift navigate). */
export function navigateOf(kind, id) {
  switch (kind) {
    case "chat":
    case "signal":
      return "/world/chat";
    case "drawing":
      return `/world/draw?item=${String(id).toLowerCase()}`;
    case "doodle":
      return `/world/play?doodle=${id}`;
    case "note":
    case "letter":
    case "jar":
      return `/world/mail?item=${id}`;
    case "opened":
      return "/world/mail";
    case "feeling_note":
      return "/world/me";
    case "shrine_notice":
      return "/world?whose=mine";
    case "day_answer":
      return "/world/me?question=1";
    case ASK:
      return "/world/play?ask=1";
    case "screen_wish":
      return "/world/me/drawings?give=1";
    case "coupon":
      return "/world?whose=theirs";
    default:
      return "/world";
  }
}

/** The pinned drawing a shrine notice is about, or null (request 525): it says so, or its pin is one. `read(id)`: the store's item. */
export async function doodleOf(item, read) {
  const { type, ref } = (item?.kind === "shrine_notice" && item.body) || {};
  if (typeof ref !== "string" || (type && type !== "drawing")) return null;
  if (type) return ref;
  const pin = await Promise.resolve(read(ref)).catch(() => null);
  return pin?.kind === "pin" && pin.body?.type === "drawing" ? ref : null;
}

/** When it reached the partner's reader, in ms: a scheduled one's own time, else when it was made. */
export const arrivedAt = (item) => Math.max(Number(item?.createdAt) || 0, Number(item?.visibleAt) || 0) * 1000;

/**
 * The island's line for an open item. `words`: the core's ({ title, body, category, picture, locked }),
 * null when this app build has none; `chatLocked`: the chat lock is on here; `card`: the partner's
 * { name, picture }; `thumbUrl(id)`; `doodle`: the pinned drawing a shrine notice is about (`doodleOf`).
 */
export function lineOf(item, { words = null, chatLocked = false, card = null, thumbUrl = () => null, doodle = null } = {}) {
  const kind = words?.category === "CHAT_DRAWING" ? "drawing" : item.kind;
  // A coupon used is about the shrine it was given on (request 522).
  const about = kind === "shrine_notice" && item.body?.type === "coupon" ? "coupon" : kind;
  const base = { id: item.id, kind, navigate: doodle ? navigateOf("doodle", doodle) : navigateOf(about, item.id), at: arrivedAt(item) };
  if (words?.locked || (chatLocked && (item.kind === "chat" || item.kind === "signal"))) {
    // Where it goes says no more than the words: the kind stays out too.
    return { ...base, kind: "locked", name: null, picture: null, title: null, text: NEUTRAL, thumb: null };
  }
  const name = card?.name ?? "your partner";
  const title = words?.title && words.title !== card?.name && words.title !== "your partner" ? words.title : null;
  return {
    ...base,
    name,
    picture: card?.picture ?? null,
    title,
    text: (title && TITLE_SAYS.has(item.kind) ? title : words?.body) || NEUTRAL,
    thumb: words?.picture === "thumb" ? thumbUrl(item.id) : null,
  };
}

/**
 * The list behind the island. `read(id)`: the open item, from this phone's store; `line(item)`: its
 * line (or null: not something a notification would show); `showing()`: whether an island may show now
 * (the app in front, not on the chat). `newest()`: the one to show, with `count`, how many came since
 * the last one was put away; `dismiss(id)` puts it and everything before it away.
 */
export function makeIncoming({ read, line, showing, now = Date.now }) {
  let waiting = [];
  let shown = null;
  const seen = new Set();
  const listeners = new Set();
  const tell = () => {
    const last = waiting.at(-1);
    shown = last ? { ...last, count: waiting.length } : null;
    listeners.forEach((fn) => fn());
  };
  async function take(id) {
    if (!id || seen.has(id)) return;
    seen.add(id);
    const item = await Promise.resolve(read(id)).catch(() => null);
    // Not opened yet: the store says so again once it is.
    if (!item || item.state === "waiting" || !item.kind) return void seen.delete(id);
    if (item.mine || item.state !== "open" || !NEWS_KINDS.has(item.kind)) return;
    // (Of the question game only the bell after a sitting calls; its answers come quietly.)
    if (item.kind === ASK && !isBell(item)) return;
    if (now() - arrivedAt(item) > FRESH_MS || !showing()) return;
    const made = await Promise.resolve(line(item)).catch(() => null);
    // Asked again: the person may have opened the chat, or left the app, meanwhile.
    if (!made || !showing()) return;
    waiting = [...waiting, made].sort((a, b) => a.at - b.at);
    tell();
  }
  return {
    /** The store's news ({ all, ids, kinds }, lib/core.js onChanged). */
    news: ({ all = false, ids = [], kinds = [] } = {}) =>
      all || (kinds.length && !kinds.some((kind) => NEWS_KINDS.has(kind ?? ""))) ? Promise.resolve() : Promise.all(ids.slice(-AT_ONCE).map(take)),
    newest: () => shown,
    dismiss(id) {
      const at = waiting.findIndex((x) => x.id === id);
      if (at < 0) return;
      waiting = waiting.slice(at + 1);
      tell();
    },
    /** The chat was opened, or the person signed out: nothing waits any more. */
    clear() {
      if (!waiting.length) return;
      waiting = [];
      tell();
    },
    watch(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
