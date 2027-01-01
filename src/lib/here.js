// Where they are in the app, for as long as it runs. iOS may take the page away while the app stays (too little memory, a long
// time in the background), and an update that came in starts it anew: the same run of the app, but the page is loaded again. Then it comes
// back quietly where it was: no opening scene (shared/opening), the same page, about the same place on it (shared/AppFrame.jsx), and what
// stood in the chat's field (world/chat/Composer.jsx).
//
// Kept in sessionStorage: a web view keeps it in memory until the app is closed, never on the phone's disk. So it's there
// after such a loading and never after a real start. Only an address and a number; the chat's words are the person's own
// (`sessionStore`, lib/deviceUser.js), and go with them.
import { sessionStore } from "./deviceUser.js";

const KEY = "ilov3u:here";
const WORDS = "chat-words";
const SOON = 60_000; // back so soon after it was back before …
const OFTEN = 3; // … for so many times: something there breaks it

const store = {
  read() {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    } catch {
      return null;
    }
  },
  write(value) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(value));
    } catch {
      // Nowhere to keep it: the app opens as on any start.
    }
  },
};

/** An address the app may come back to: one of its own pages, and nothing that would be done a second time. Pure. */
export function addressOf({ pathname, search = "" }) {
  if (!/^\/world(\/|$)/.test(pathname) || pathname === "/world/pair") return null;
  const params = new URLSearchParams(search);
  for (const name of ["message", "back", "respond", "focus"]) params.delete(name);
  if (params.get("jar") === "pull") params.delete("jar");
  const rest = params.toString();
  return pathname + (rest ? `?${rest}` : "");
}

/**
 * What to do as the page starts. `type`: how it was loaded (navigate, reload, back_forward: WebKit's word after it lost its page),
 * `kept`: what this run wrote down. null: a real start. Pure.
 */
export function returning({ type, kept, now }) {
  if (!kept && (type ?? "navigate") === "navigate") return null;
  const times = now - (kept?.back ?? 0) < SOON ? (kept?.times ?? 0) + 1 : 1;
  // (Again and again within a minute: it's the place that breaks. Then it starts as on any day.)
  if (times >= OFTEN) return { quiet: false, to: "/", y: 0, times };
  return { quiet: true, to: kept?.to ?? null, y: kept?.y ?? 0, message: kept?.message ?? null, times };
}

const typeOfLoad = () => {
  try {
    return performance.getEntriesByType("navigation")[0]?.type ?? ["navigate", "reload", "back_forward"][performance.navigation?.type] ?? null;
  } catch {
    return null;
  }
};

let back = null;
let counted = {};

/** Once, before anything is drawn (main.jsx): where to go on, or null on a real start. Puts the address right by itself. */
export function comeBack() {
  const now = Date.now();
  back = returning({ type: typeOfLoad(), kept: store.read(), now });
  counted = back ? { back: now, times: back.times } : {};
  if (back?.to) history.replaceState(null, "", back.to + (back.message ? `${back.to.includes("?") ? "&" : "?"}back=${encodeURIComponent(back.message)}` : ""));
  listen();
  return back;
}
/** How far down the page was, asked once by the frame as it shows its first page. */
export function firstPlace() {
  const y = back?.quiet ? back.y : 0;
  if (back) back.y = 0;
  return y;
}

/** What's in the middle of the chat while they read further up (at its end there's nothing to keep: that's where it opens). */
function messageSeen() {
  const box = document.querySelector(".chat__viewport");
  if (!box || box.scrollHeight - box.scrollTop - box.clientHeight < box.clientHeight) return null;
  const at = box.getBoundingClientRect();
  for (const part of [0.5, 0.35, 0.65]) {
    const id = document.elementFromPoint(at.left + at.width / 2, at.top + at.height * part)?.closest(".msg[data-id]")?.dataset.id;
    if (id) return id;
  }
  return null;
}

let timer = 0;
let last = 0;
function keep() {
  clearTimeout(timer);
  timer = 0;
  const to = addressOf(location);
  store.write({ ...counted, to, y: to ? Math.max(0, Math.round(scrollY)) : 0, message: to?.startsWith("/world/chat") ? messageSeen() : null });
}
// A moment after the last thing that moved: nothing is measured while a finger is on it.
function wait() {
  timer = setTimeout(() => (performance.now() - last > 500 ? keep() : wait()), 520);
}
/** They're somewhere else now, or further down. */
export function noteHere() {
  last = performance.now();
  if (!timer) wait();
}
function listen() {
  window.addEventListener("scroll", noteHere, { passive: true, capture: true }); // (the chat has a scroller of its own)
  document.addEventListener("visibilitychange", () => document.hidden && keep());
  window.addEventListener("pagehide", keep);
  // Signed out: there's no place to come back to.
  window.addEventListener("ilov3u:locked", () => (clearTimeout(timer), (timer = 0), store.write({ ...counted, to: null, y: 0 })));
  noteHere();
}

/** What stands unsent in the chat's field. */
export function keptWords() {
  try {
    return sessionStore.getItem(WORDS) ?? "";
  } catch {
    return "";
  }
}
export function keepWords(words) {
  try {
    if (words) sessionStore.setItem(WORDS, words);
    else sessionStore.removeItem(WORDS);
  } catch {
    // Only for coming back: nothing is lost by it now.
  }
}
