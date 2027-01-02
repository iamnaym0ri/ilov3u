// Whether the partner has the app open (request 498; shared/presence.js): "typing", "active" (in
// front), "idle" (in the background, not closed) or "inactive" (closed, or an hour in the background).
//
// This phone says its own state (POST /space/presence) when it comes to the front, when it leaves it
// and every few minutes between; iOS closing the app is said by the native side (AppDelegate). The
// server keeps the last word in memory for an hour at most. The partner's comes on the space's channel
// ("presence") and in the answer to this phone's own word, so a chat opened later is right too. Being
// on the channel at all (Ably's presence) keeps "active" true between two words.
import { useEffect, useSyncExternalStore } from "react";
import { SAY_AGAIN_MS, changesIn, newerWord, partnerState } from "../../shared/presence.js";
import { api } from "./api.js";
import { joinLive, liveConnected } from "./live.js";

const TYPING_SHOWN_MS = 6000;
const TYPING_LATE_MS = 700;
/** Without the live connection the partner's state is asked for this often. */
const ASK_MS = 30_000;
const TRY_AGAIN_MS = [2_000, 10_000, 30_000];

// ---------- what this phone knows of the partner ----------

const NOTHING = Object.freeze({ typing: false, here: false, word: null });
let known = NOTHING;
let shown = "inactive";
let near = false;
let timer = 0;
let typingTimer = 0;
let doneAt = -Infinity;
const watching = new Set();

function know(news) {
  known = { ...known, ...news };
  clearTimeout(timer);
  const now = Date.now();
  const next = known.word ? changesIn(known.word, now) : null;
  if (next !== null) timer = setTimeout(() => know({}), next + 50);
  const state = partnerState(known, now);
  const there = known.here && (state === "active" || state === "typing");
  if (state === shown && there === near) return;
  shown = state;
  near = there;
  watching.forEach((fn) => fn());
}

function typing(on) {
  // Said just before their message went, heard just after it came: they're done.
  if (on && performance.now() - doneAt < TYPING_LATE_MS) return;
  clearTimeout(typingTimer);
  if (on) typingTimer = setTimeout(() => know({ typing: false }), TYPING_SHOWN_MS);
  know({ typing: on });
}

/** Their message arrived: that's the end of their "typing…". */
export function typingDone() {
  doneAt = performance.now();
  typing(false);
}

const watch = (fn) => {
  watching.add(fn);
  return () => watching.delete(fn);
};

/** The partner right now: "typing" | "active" | "idle" | "inactive". Redraws only when it changes. */
export const usePartnerPresence = () => useSyncExternalStore(watch, () => shown, () => "inactive");

/**
 * Whether their phone is in front and on the channel right now, for what only works while both hear each other. ("active" alone may be
 * minutes old: a phone that was locked, or lost its net, didn't say so. The channel notices after about 15 seconds.)
 */
export const usePartnerThere = () => useSyncExternalStore(watch, () => near, () => false);

// ---------- what this phone says of itself ----------

let mine = null; // the state being said
let saidAt = 0;
let tries = 0;
let againTimer = 0;
let going = null;

async function say(state) {
  mine = state;
  saidAt = Date.now();
  clearTimeout(againTimer);
  // An "idle" that iOS froze on its way out mustn't arrive after the "active" of coming back.
  going?.abort();
  const { signal } = (going = new AbortController());
  try {
    const answer = await api("/space/presence", { method: "POST", body: { state }, keepalive: true, signal });
    tries = 0;
    know({ word: newerWord(known.word, answer?.partner) });
  } catch {
    // Not through: again while it's still true. In the background the page is about to stop anyway.
    if (mine !== state || state !== "active") return;
    againTimer = setTimeout(() => mine === "active" && say("active"), TRY_AGAIN_MS[Math.min(tries, TRY_AGAIN_MS.length - 1)]);
    tries += 1;
  }
}

/** Says this phone's state and hears the partner's (`partner`: their user id), while `enabled`. Once, for the whole app. */
export function usePresence({ enabled, partner }) {
  useEffect(() => {
    if (!enabled) return undefined;
    const front = () => document.visibilityState === "visible";
    // A change is said at once; the same thing again only when `anyway` (coming back says it twice).
    const now = (state, anyway = false) => (anyway || state !== mine) && say(state);
    const seen = () => now(front() ? "active" : "idle");
    if (front()) now("active", true);
    document.addEventListener("visibilitychange", seen);
    // The app's own word too: the web view doesn't always say when it comes back.
    const listening = [];
    let gone = false;
    import("@capacitor/app")
      .then(({ App }) => Promise.all([App.addListener("pause", () => now("idle")), App.addListener("resume", () => now("active"))]))
      .then((handles) => (gone ? handles.forEach((handle) => handle.remove()) : listening.push(...handles)))
      .catch(() => {});
    const again = setInterval(() => front() && Date.now() - saidAt >= (liveConnected() ? SAY_AGAIN_MS : ASK_MS) && say("active"), ASK_MS / 2);
    const leave = joinLive({
      onEvent: (name, data) => {
        if (!partner || data?.from !== partner) return;
        if (name === "typing") typing(!data.stop);
        else if (name === "presence") know({ word: newerWord(known.word, data) });
      },
      onPresence: (people) => know({ here: Boolean(partner) && people.includes(partner) }),
    });
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", seen);
      listening.forEach((handle) => handle.remove());
      clearInterval(again);
      clearTimeout(againTimer);
      clearTimeout(typingTimer);
      leave();
      mine = null;
      know(NOTHING);
    };
  }, [enabled, partner]);
}
