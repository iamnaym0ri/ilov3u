// The question game on this phone (round 14): read from its own store and answered into it. What any of it means: ask.js.
//
//   useAskReady()                          false: nothing of the game shows anywhere
//   useAsk()                               how it stands: what waits, what's left in each set, what's new
//   useSitting({ set, size, aloud })       the cards of one sitting, live
//   useAnswered(set)                       what both have answered, the newest first
//   useKeepQuestion(), useHeartAsk()       for a card here, and keeping also for a day of the daily question
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLiveOrPoll } from "./appLive.js";
import { useSavedMessages } from "./chat.js";
import { coreAvailable, defaultCore } from "./core.js";
import { localStore } from "./deviceUser.js";
import { fromStore } from "./fromStore.js";
import { isKept } from "./kept.js";
import { tellTrouble } from "./optimistic.js";
import { usePartnerPresence } from "./presence.js";
import { useSession } from "./session.js";
import { ASK, askedOf, blankOf, comingOf, countsOf, newsOf, openedOf, seedOf, seeing, settle, sit, waitingOf } from "./ask.js";
import { api } from "./api.js";
import { playedBody } from "./askCounts.js";
import { createAsks } from "./askStore.js";
import { askMarks, enterAsk, keepsAsks, mark, useAskMarks, useAskReady } from "./askTurn.js";

export * from "./ask.js";
export { useAskReady } from "./askTurn.js";
export { useIsKept, useKeepQuestion } from "./keepQuestion.js";

const REACTION = "reaction";

// ---------- the book ----------

const askKey = ["core", "ask"];
let client = null;
const asks = createAsks({ core: defaultCore, trouble: tellTrouble, put: (book) => client?.setQueryData(askKey, book) });
globalThis.window?.addEventListener?.("ilov3u:locked", asks.forget);

/** The book as this phone has it now, for whoever isn't a screen (our memories). */
export const readAsks = () => asks.read();
/** The card of `key` once everything on its way is saved: then it has its `parent`. */
export const savedCard = (key) => asks.saved(key);

// (The book keeps its own objects the same: nothing to compare. A covered answer isn't in it.)
function useBook() {
  client = useQueryClient();
  const ready = useAskReady();
  return useQuery({ queryKey: askKey, enabled: ready, ...fromStore([ASK]), structuralSharing: false, queryFn: asks.read }).data ?? null;
}
const EMPTY = Object.freeze({ cards: new Map(), last: 0 });

function useSeed() {
  const session = useSession().data;
  return seedOf(session?.me?.id, session?.partner?.id);
}

// ---------- hearts, and what's kept ----------

const heartsKey = ["core", "ask-hearts"];
/** `{ mine: { id: true }, theirs: { id: true } }`: the answers this person put a heart on, and the partner. */
async function readHearts() {
  const book = await asks.read();
  const ids = new Set([...book.cards.values()].flatMap((card) => card.ids));
  const hearts = { mine: {}, theirs: {} };
  if (ids.size) for (const item of await defaultCore().items({ kinds: [REACTION] })) if (item.state === "open" && item.body?.reaction && ids.has(item.body.parent)) hearts[item.mine ? "mine" : "theirs"][item.body.parent] = true;
  return hearts;
}
const useHearts = (enabled) => useQuery({ queryKey: heartsKey, enabled, ...fromStore([ASK, REACTION]), queryFn: readHearts }).data ?? null;

const dressed = new WeakMap(); // card → the same with its hearts, while they're the same
function dress(card, hearts, saved) {
  const mine = Boolean(card.open && hearts?.theirs[card.mine.id]);
  const theirs = Boolean(card.open && hearts?.mine[card.theirs.id]);
  const kept = card.ids.some((id) => isKept(saved?.get(id)));
  const had = dressed.get(card);
  if (had && had.kept === kept && Boolean(had.mine?.hearted) === mine && Boolean(had.theirs?.hearted) === theirs) return had;
  const one = { ...card, kept, mine: card.mine && { ...card.mine, hearted: mine }, theirs: card.open ? { ...card.theirs, hearted: theirs } : card.theirs };
  dressed.set(card, one);
  return one;
}
/** Cards with their hearts (`mine.hearted`, `theirs.hearted`) and whether they're in our memories (`kept`). */
function useDressed(cards) {
  const any = cards.some((card) => card.open);
  const hearts = useHearts(any);
  const saved = useSavedMessages({ enabled: any }).data;
  return useMemo(() => cards.map((card) => dress(card, hearts, saved)), [cards, hearts, saved]);
}

// ---------- what was seen on this phone ----------

/** These cards were seen turned over: they're no news any more. */
export function seeAsk(keys) {
  const marks = askMarks();
  if (marks && keys.length) mark(seeing(asks.now(), marks, keys));
}
const newestWaiting = (book) => waitingOf(book).at(-1)?.came ?? 0;
/** The game itself is open: what came from the partner has been seen, and the sign on the play tab goes until something new comes. In every screen of the game. */
export function useAskLook() {
  const last = useBook()?.last ?? 0;
  useEffect(() => {
    if (last > (askMarks()?.looked ?? 0)) mark({ looked: last });
  }, [last]);
}
/** For the sign on the play tab (askTurn.js): something waits for this person that they haven't seen, or theirs came to an answer of this person's. */
async function askTurn() {
  const book = await asks.read();
  const marks = askMarks();
  return newestWaiting(book) > (marks?.looked ?? 0) || newsOf(book, marks).length > 0;
}
keepsAsks(askTurn);

// ---------- the partner, right now ----------

const HERE_MS = 2 * 60_000;
/** They have the app open and did something in the game a moment ago (`last`, seconds). */
function useHere(last) {
  const there = usePartnerPresence();
  const [, again] = useState(0);
  const until = last * 1000 + HERE_MS;
  const here = (there === "active" || there === "typing") && Date.now() < until;
  useEffect(() => {
    if (!here) return undefined;
    const timer = setTimeout(() => again((n) => n + 1), until - Date.now() + 50);
    return () => clearTimeout(timer);
  }, [here, until]);
  return here;
}

// ---------- how it stands ----------

/**
 * `{ ready, sets: { ml: { all, left, both, waiting, theirTurn, votes, same, me, them }, … }, waiting, theirTurn, both, beyond, first, next, news, last, here }`.
 * - `waiting`: how many wait for me; `theirTurn`: how many wait for them; the rest: ask.js countsOf.
 * - `first`: the question a mix begins with (one that waits for me, if any); `next`: the next one nobody has touched. Keys, or null.
 * - `news`: cards that opened after I had answered, not seen turned over here yet (`seeAsk(keys)`). `last`: the last six both answered.
 * - `here`: the partner is at it right now.
 */
export function useAsk() {
  const loaded = useBook();
  const book = loaded ?? EMPTY;
  const seed = useSeed();
  const marks = useAskMarks();
  const here = useHere(book.last);
  // (A phone that never had the game: nothing from before is news.)
  useEffect(() => {
    if (loaded && !askMarks()) mark({});
  }, [loaded]);
  const news = useDressed(useMemo(() => newsOf(book, marks), [book, marks]));
  const last = useDressed(useMemo(() => openedOf(book).slice(0, 6), [book]));
  return useMemo(
    () => ({ ready: Boolean(loaded), ...countsOf(book), first: comingOf(book, "mix", { seed })[0] ?? null, next: comingOf(book, "mix", { seed, aloud: true })[0] ?? null, news, last, here }),
    [loaded, book, seed, news, last, here],
  );
}

/**
 * One sitting. `set`: a set, "mix", "waiting" (only what waits for me) or "news" (only what has opened and I haven't seen). `aloud`: out
 * loud, one phone between them: only questions nobody has touched.
 * `{ ready, cards, at, done, here, answer(key, { pick, text }), skip(key), said(key), go(at), more(), leave() }`
 * - The cards stay as they're laid out; what's in them is live. Nothing moves up to the one on top. A skipped one stays where it lay (`gone`),
 *   and one more comes at the end for it; one further on that the partner put away leaves, and another comes for it. If they put away the
 *   one on top, it stays, with `gone` and `goneBy: "them"`.
 * - None of them moves on: `go(at + 1)` does, when the screen is ready. `done`: past the last card.
 * - `answer` again changes my answer, until theirs is there too.
 * - `more()`: another round of the same (after "waiting" and "news": of everything), from its first card.
 * - `leave()`: the sitting is over; the partner is told if there's something to tell. As often as you like: it's one notification. (Leaving
 *   the page or the app does it by itself.)
 */
export function useSitting({ set = "mix", size = 10, aloud = false } = {}) {
  const book = useBook();
  const seed = useSeed();
  const marks = useAskMarks();
  const [sitting, setSitting] = useState(null); // ask.js sit, and `of`: the set that was asked for
  let now = sitting;
  if (book && seed) {
    const same = sitting && sitting.of === set && sitting.aloud === aloud && sitting.seed === seed;
    now = same ? settle(sitting, book) : { ...sit(book, { set, size, aloud, seed, keys: set === "news" ? newsOf(book, marks).map((card) => card.key) : null }), of: set };
    if (now !== sitting) setSitting(now);
  }
  const keys = now?.keys;
  const cards = useDressed(useMemo(() => (keys && book ? keys.map((key) => book.cards.get(key) ?? blankOf(key)) : []), [keys, book]));
  const here = useHere(book?.last ?? 0);
  useLiveOrPoll({ enabled: Boolean(book) });
  useAskLook();

  useEffect(() => enterAsk(), []);
  const leave = useRef(null);
  const played = useRef(new Set()); // answered since it was last told (askCounts.js)
  leave.current = () => {
    const body = playedBody([...played.current], asks.now());
    played.current.clear();
    if (body) api("/me/games/cards", { method: "POST", body }).catch(() => {}); // (nobody notices whether it arrived)
    return aloud ? Promise.resolve(null) : asks.ring({ here });
  };
  useEffect(() => {
    const away = () => document.visibilityState === "hidden" && leave.current();
    document.addEventListener("visibilitychange", away);
    return () => {
      document.removeEventListener("visibilitychange", away);
      leave.current();
    };
  }, []);
  const ways = useMemo(() => {
    // (The one more that comes for a skipped card is laid out in the same moment: the sitting never looks over in between.)
    const say = (key, answer) => {
      const done = asks.say(key, answer);
      if (answer?.pick !== "skip") played.current.add(key);
      const now = asks.now();
      setSitting((was) => was && settle(was, now));
      return done;
    };
    return {
      answer: say,
      skip: (key) => say(key, { pick: "skip" }),
      said: (key) => say(key, { pick: "said" }),
      go: (at) => setSitting((was) => was && { ...was, at: Math.min(was.keys.length, Math.max(0, at)) }),
      more: () => setSitting((was) => was && { ...sit(asks.now(), { set: was.set === "waiting" || was.set === "news" ? "mix" : was.set, size, aloud: was.aloud, seed: was.seed }), of: was.of }),
      leave: () => leave.current(),
    };
  }, [size]);
  return { ready: Boolean(now), cards, at: now?.at ?? 0, done: Boolean(now) && now.at >= now.keys.length, here, ...ways };
}

/** What both have answered (`set` or "all"), the newest first: `{ cards, whole, more }`. `whole`: how many there are; `more()`: a page more, or null. */
export function useAnswered(set = "all", { size = 20 } = {}) {
  const book = useBook() ?? EMPTY;
  const [shown, setShown] = useState({ set, pages: 1 });
  const pages = shown.set === set ? shown.pages : 1;
  const { cards, left } = useMemo(() => askedOf(book, set, { pages, size }), [book, set, pages, size]);
  return { cards: useDressed(cards), whole: cards.length + left, more: left ? () => setShown({ set, pages: pages + 1 }) : null };
}

// ---------- a heart, and our memories ----------

/** `mutate({ card, on })`: a heart on their answer, or not any more. */
export function useHeartAsk() {
  const queryClient = useQueryClient();
  return useMemo(() => {
    const show = (id, on) =>
      queryClient.setQueryData(heartsKey, (had = { mine: {}, theirs: {} }) => {
        const { [id]: _was, ...mine } = had.mine; // eslint-disable-line no-unused-vars
        return { ...had, mine: on ? { ...mine, [id]: true } : mine };
      });
    return {
      async mutate({ card, on }) {
        const id = card.open ? card.theirs.id : null;
        if (!id) return;
        await queryClient.cancelQueries({ queryKey: heartsKey });
        show(id, on);
        try {
          await defaultCore().react(id, on ? "heart" : null);
        } catch {
          show(id, !on);
          tellTrouble({ words: "that didn’t save" });
        }
        queryClient.invalidateQueries({ queryKey: heartsKey });
      },
    };
  }, [queryClient]);
}
