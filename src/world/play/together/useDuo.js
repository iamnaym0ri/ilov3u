// Everything a two-player game's screen needs: the match as this person
// sees it, whose turn it is, whether the other one is here right now, and the moves. The server is the
// referee: `move()` sends a move and the board that comes back is the truth. Live updates come over
// Ably; without it (local dev, a dropped connection) the open game polls every 2.5 s.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../../lib/api.js";
import { useNames } from "../../../lib/account.js";
import { useAskTurn } from "../../../lib/askTurn.js";
import { coreAvailable } from "../../../lib/core.js";
import { haptic } from "../../../lib/native.js";
import { joinDuoLive, sendDuoLive } from "./live.js";
import { sealKey } from "../../../lib/gameSeal.js";
import { duoSummaryKey } from "../../../lib/comeBack.js";
import { keptCurrent, staleAfter } from "../../../lib/firstFrame.js";
import { liveConnected } from "../../../lib/live.js";
import { duoSaid, hereSaid } from "./summary.js";
import { outbox } from "./outbox.js";
import { previewMove, withQueued } from "./preview.js";
import { duoKey, keepBoard, newest, putBackBoard, startGames, takeBoard, timeout, useQueued, withMovesMade } from "./kept.js";

/**
 * Sealed parts a game's start carries (phase 7a): meet in the middle's key, which both phones open
 * to tag their words (the server compares tags; it never reads a word).
 */
const START_PARTS = {
  "meet-in-the-middle": async (options) => ({ ...options, key: (await sealKey("meet-in-the-middle")).id }),
};

export { duoKey, duoSummaryKey };

/**
 * The games whose moves only make sense now (both of them live, or a round against the server's
 * clock): those go straight to the server and keep what's unsent themselves. Every other move is
 * kept on the phone first and goes out from there (outbox.js, request 481 A).
 */
const LIVE_GAMES = new Set(["hush", "one-in-common", "letter-garden"]);

// How many games are open right now: while one is, the list under it isn't fetched on every move or
// event (it's marked stale and refreshes when the game closes).
let openGames = 0;
const listRefetch = () => (openGames > 0 ? "none" : "active");
const POLL_MS = 2500;
// Every 8 s (a live game counts someone as away after 20 s, so one lost beat never matters).
const BEAT_MS = 8_000;
/** Quick signals (a finger dragging, a stroke drawn) at most this often per kind. */
const SIGNAL_MS = 100;
const other = (role) => (role === "a" ? "b" : "a");

/** What to say when a request fails: the server's own gentle words, or a calm one when offline. */
export function failureText(failure, fallback = "that didn’t go through, try again? ♡") {
  if (!failure) return fallback;
  // fetch() itself failing (no network) has no status: WebKit's "Load failed" isn't for partner A.
  if (!failure.status) return "no connection right now ♡ try again?";
  return failure.message || fallback;
}

// The summary comes with the one catch-up (lib/comeBack.js), and what's said on the channel keeps it
// current (useDuoTurns); only without a connection is it asked for (request 470).
const asksItself = () => !(keptCurrent() && liveConnected());

/** The play-together list: every game's live match and scores (kept fresh by live events). */
export function useDuoSummary({ enabled = true } = {}) {
  // The partner's own name from their sealed profile item (phase 4c), over the server's placeholder.
  const { partner } = useNames();
  const { entries } = useQueued();
  const select = useCallback(
    (given) => {
      const data = withMovesMade(given, entries);
      const them = data?.me ? other(data.me) : null;
      return them && coreAvailable() ? { ...data, names: { ...data.names, [them]: partner } } : data;
    },
    [partner, entries],
  );
  return useQuery({ queryKey: duoSummaryKey, queryFn: () => api("/me/duo"), enabled, staleTime: staleAfter(15_000), refetchOnMount: () => (asksItself() ? "always" : true), refetchOnWindowFocus: () => !keptCurrent(), select });
}

/**
 * How many games are waiting on this person's move (the play tab's count); the question game is one of them, however many
 * of its questions wait (lib/askTurn.js). It's on screen all the
 * time, so it listens for the summary too: a move changes its line there from what was said, and
 * only a match that began or ended is asked for.
 */
export function useDuoTurns({ enabled = true } = {}) {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: duoSummaryKey, queryFn: () => api("/me/duo"), enabled, staleTime: staleAfter(30_000), refetchInterval: () => (asksItself() ? 120_000 : false), refetchOnWindowFocus: () => !keptCurrent() });
  const live = Boolean(query.data?.live);
  // The tab bar is always there, so what this phone kept goes out from here (request 481 A).
  useEffect(() => startGames(queryClient), [queryClient]);
  const { entries } = useQueued();
  useEffect(() => {
    if (!enabled || !live) return undefined;
    return joinDuoLive({
      onEvent: (name, said) => {
        if (name === "here") queryClient.setQueryData(duoSummaryKey, (old) => hereSaid(old, said));
        if (name !== "duo") return;
        const next = duoSaid(queryClient.getQueryData(duoSummaryKey), said);
        if (next) queryClient.setQueryData(duoSummaryKey, next);
        else {
          queryClient.invalidateQueries({ queryKey: duoSummaryKey, exact: true, refetchType: listRefetch() });
          queryClient.invalidateQueries({ queryKey: ["me", "duo-results"] });
        }
      },
    });
  }, [enabled, live, queryClient]);
  // A game's notification arriving while the app is open (src/lib/native.js): refresh at once.
  useEffect(() => {
    if (!enabled) return undefined;
    const onPush = (event) => {
      if (event.detail?.kind !== "duo") return;
      queryClient.invalidateQueries({ queryKey: duoSummaryKey, refetchType: listRefetch() });
    };
    window.addEventListener("app:push", onPush);
    return () => window.removeEventListener("app:push", onPush);
  }, [enabled, queryClient]);
  const asked = useAskTurn();
  const games = withMovesMade(query.data, entries)?.games ?? {};
  return Object.values(games).filter((game) => game.live?.yourTurn).length + (asked ? 1 : 0);
}

// Closing a game says "I've left" a moment later, so reopening it straight away (or React's dev
// double-mount) doesn't send here → left → here, which could land in the wrong order and make you
// look away to the other phone for a heartbeat (hush pauses when one of you leaves).
let pendingLeave = 0;
const LEAVE_DELAY_MS = 300;

/**
 * One game, open on screen. Returns:
 * - `match` (null before the first one), `view` (the rules' view for this person), `me`, `them`,
 *   `names` ({ a, b }: by seat), `myTurn`, `theirTurn`, `done`, `result`, `stats`, `here` (the
 *   other one has this game open right now);
 * - `move(m, { quiet, onFailure })` → the new match, or null if it was turned away (then `error` says why,
 *   briefly, unless `quiet`: a race game's "too slow" needn't be an error). The move is kept on this
 *   phone first and sent from there, so without a connection it simply waits (`unsent`), also while
 *   the app is closed. A move this phone can play out itself shows at once and answers at once
 *   (preview.js); one only the server can (a pebble, a guess) answers when the server has. One at a
 *   time: a second call while one is on its way returns null at once.
 *   `onFailure({ status, sent, message, match })` says why it came back null: a 4xx with `match` was
 *   turned away, status 0 had no answer (the live games only);
 * - `start(options)`, `end()`, `nudge()`;
 * - `signal(kind, data)` / `onSignal(kind, fn)`: quick unsaved signals between the phones while both
 *   are here (only with the live connection; at most ~10 a second per kind, the latest one wins;
 *   never rely on them for the game's state);
 * - `pulse()`: a cheap "anything new?" for live moments (never stacks up on a slow network);
 * - `serverNow()`: the server's clock as this phone estimates it (learned from every answer).
 */
export function useDuo(game, { enabled = true } = {}) {
  const queryClient = useQueryClient();
  const key = useMemo(() => duoKey(game), [game]);
  useState(() => enabled && game && putBackBoard(queryClient, game));
  // When this phone last changed the match (a move, "again ♡", giving up): a read that set off
  // before then may carry the board from before it, so the match we already have wins.
  const lastWrite = useRef(0);
  // The server's clock, as best this phone can tell: from every answer that carries `serverNow`,
  // keeping the sample with the shortest round trip (the most exact one) among the recent ones.
  const clock = useRef({ offset: 0, rtt: Infinity, at: 0 });
  // When this phone last heard from the server at all (live games hide a card once it's been a while).
  const contact = useRef(0);
  const lastContact = useCallback(() => contact.current, []);
  const learnClock = useCallback((serverNow, sentAt, gotAt = Date.now()) => {
    if (!Number.isFinite(serverNow)) return;
    contact.current = Math.max(contact.current, gotAt);
    const rtt = gotAt - sentAt;
    const current = clock.current;
    // A better (shorter) sample wins; an old best one gives way after a minute (clocks drift).
    if (rtt <= current.rtt || gotAt - current.at > 60_000) clock.current = { offset: serverNow - (sentAt + gotAt) / 2, rtt, at: gotAt };
  }, []);
  const serverNow = useCallback(() => Date.now() + clock.current.offset, []);

  const queryFn = useCallback(
    async ({ signal }) => {
      const asked = Date.now();
      const next = await api(`/me/duo/games/${game}`, { signal });
      learnClock(next.serverNow, asked);
      const current = queryClient.getQueryData(key)?.match ?? null;
      const board = { ...next, match: asked < lastWrite.current ? current : newest(current, next.match) };
      keepBoard(game, board);
      return board;
    },
    [game, key, queryClient, learnClock],
  );
  const query = useQuery({ queryKey: key, queryFn, enabled: enabled && Boolean(game), staleTime: 0, refetchOnWindowFocus: true });
  const data = query.data;
  const me = data?.me ?? null;
  const [connected, setConnected] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  const signals = useRef(new Map());
  const errorTimer = useRef(0);
  const inFlight = useRef(false);

  const refresh = useCallback(() => queryClient.invalidateQueries({ queryKey: key, exact: true }, { cancelRefetch: false }), [queryClient, key]);
  const refreshList = useCallback(() => queryClient.invalidateQueries({ queryKey: duoSummaryKey, exact: true, refetchType: listRefetch() }), [queryClient]);
  // Counted while open; on close the list is asked again, once, if something moved meanwhile (every move and event marks it) or nothing says so.
  useEffect(() => {
    if (!enabled || !game) return undefined;
    openGames += 1;
    return () => {
      openGames = Math.max(0, openGames - 1);
      if (asksItself() || queryClient.getQueryState(duoSummaryKey)?.isInvalidated) queryClient.invalidateQueries({ queryKey: duoSummaryKey, exact: true });
    };
  }, [enabled, game, queryClient]);
  const setMatch = useCallback(
    (match) => {
      takeBoard(queryClient, game, match);
      refreshList();
    },
    [queryClient, game, refreshList],
  );
  const showError = useCallback((message) => {
    clearTimeout(errorTimer.current);
    setError(message || null);
    if (message) errorTimer.current = setTimeout(() => setError(null), 3200);
  }, []);
  useEffect(() => () => clearTimeout(errorTimer.current), []);

  // Live: the server's "changed" events, the other one arriving or leaving, and their signals.
  useEffect(() => {
    if (!enabled || !game || !data?.live) return undefined;
    return joinDuoLive({
      onEvent: (name, payload) => {
        if (name === "duo" && payload?.game === game) {
          const current = queryClient.getQueryData(key)?.match;
          if (!current || current.id !== payload.id || payload.version > current.version) refresh();
        } else if (name === "here" && payload?.seat && payload.seat !== me) {
          // Keep what we knew (seenAt: when they were last in this game) and ask the server for the rest.
          queryClient.setQueryData(key, (old) => (old ? { ...old, them: { ...old.them, game: payload.game, here: payload.game === game, ...(payload.game === game ? { seenAt: Date.now() } : {}) } } : old));
          pulseRef.current?.();
        } else if (name === "live" && payload?.game === game && payload.from !== me) {
          signals.current.get(payload.kind)?.forEach((listener) => listener(payload.data));
        }
      },
      onStatus: setConnected,
    });
  }, [enabled, game, data?.live, me, key, queryClient, refresh]);

  // "I'm here": a heartbeat while the game is open and on screen (it also catches a missed event).
  useEffect(() => {
    if (!enabled || !game) return undefined;
    let stopped = false;
    const beat = async () => {
      if (document.visibilityState !== "visible") return;
      clearTimeout(pendingLeave);
      const sentAt = Date.now();
      const answer = await api("/me/duo/here", { method: "POST", body: { game } }).catch(() => null);
      if (answer) learnClock(answer.serverNow, sentAt);
      const current = queryClient.getQueryData(key);
      if (!answer || stopped || !current) return;
      const liveId = current.match?.status === "active" ? current.match.id : null;
      if ((answer.live?.id ?? null) !== liveId || (answer.live && answer.live.version > current.match?.version)) refresh();
      else if (current.them?.here !== answer.them?.here || current.them?.seenAt !== answer.them?.seenAt) queryClient.setQueryData(key, (old) => (old ? { ...old, them: answer.them } : old));
    };
    const leave = () => api("/me/duo/here", { method: "POST", body: { game: null } }).catch(() => {});
    beat();
    const timer = setInterval(beat, BEAT_MS);
    // Going to the background says so at once (the phone may be suspended before any timer fires).
    const onVisibility = () => (document.visibilityState === "visible" ? beat() : leave());
    document.addEventListener("visibilitychange", onVisibility);
    // Back online after a dropout: say so at once, not at the next beat.
    window.addEventListener("online", beat);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", beat);
      clearTimeout(pendingLeave);
      pendingLeave = setTimeout(leave, LEAVE_DELAY_MS);
    };
  }, [enabled, game, key, queryClient, refresh]);

  // "Anything new?": the cheap pulse (id, version, presence, clock); the whole game only when the
  // match moved. One at a time, so a slow network never piles requests up.
  const pulsing = useRef(false);
  const pulse = useCallback(async () => {
    if (!game || pulsing.current || document.visibilityState !== "visible") return;
    pulsing.current = true;
    const sentAt = Date.now();
    try {
      const answer = await api(`/me/duo/games/${game}/pulse`);
      learnClock(answer.serverNow, sentAt);
      const current = queryClient.getQueryData(key);
      if (!current) return;
      const liveId = current.match?.status === "active" ? current.match.id : null;
      if ((answer.live?.id ?? null) !== liveId || (answer.live && answer.live.version > (current.match?.version ?? -1))) refresh();
      else if (current.them?.here !== answer.them?.here || current.them?.game !== answer.them?.game || current.them?.seenAt !== answer.them?.seenAt) queryClient.setQueryData(key, (old) => (old ? { ...old, them: answer.them } : old));
    } catch {
      // The next pulse tries again.
    } finally {
      pulsing.current = false;
    }
  }, [game, key, queryClient, refresh, learnClock]);

  const pulseRef = useRef(null);
  pulseRef.current = pulse;

  // No live connection: pulse while it's on screen.
  useEffect(() => {
    if (!enabled || !game || connected || !query.isSuccess) return undefined;
    const timer = setInterval(pulse, POLL_MS);
    return () => clearInterval(timer);
  }, [enabled, game, connected, query.isSuccess, pulse]);

  // What the server last said, with this phone's own unsent moves on it. Read from the cache itself:
  // an answer is there the moment the move leaves the queue, a tick before this query hears of it.
  const { entries: queued, waiting: unsent } = useQueued(game);
  const said = (data && queryClient.getQueryData(key)?.match) || (data?.match ?? null);
  const { match, waiting } = useMemo(() => withQueued(said, queued, me), [said, queued, me]);
  const matchRef = useRef(match);
  matchRef.current = match;
  const waitingRef = useRef(waiting);
  waitingRef.current = waiting;

  // Whenever the match moves on (theirs or ours), the list's turn marks follow.
  const seenVersion = useRef(null);
  useEffect(() => {
    const stamp = match ? `${match.id}:${match.version}` : null;
    if (seenVersion.current !== null && stamp !== seenVersion.current) refreshList();
    seenVersion.current = stamp;
  }, [match?.id, match?.version]); // eslint-disable-line react-hooks/exhaustive-deps

  const move = useCallback(
    async (value, { quiet = false, onFailure = null } = {}) => {
      const current = matchRef.current;
      if (!current || current.status !== "active" || inFlight.current || waitingRef.current) {
        // Not sent at all (another move is on its way, or the match is over): nothing was refused.
        onFailure?.({ status: 0, sent: false, message: null, match: null });
        return null;
      }
      if (!LIVE_GAMES.has(game)) {
        const version = queryClient.getQueryData(key)?.match?.version ?? current.version;
        const shown = previewMove(current, { version, move: value, at: Date.now() }, me, { version });
        const { done } = outbox.add({ kind: "move", game, match: current.id, version, move: value, both: current.turn === "both", passes: shown ? !shown.yourTurn : true });
        const answered = done.then(({ state, answer, failure }) => {
          if (state === "ok") {
            lastWrite.current = Date.now();
            showError(null);
            return answer;
          }
          if (!quiet) {
            showError(failureText(failure));
            haptic("warning");
          }
          onFailure?.({ status: failure?.status ?? 0, sent: true, message: failureText(failure), match: failure?.body?.match ?? null });
          return null;
        });
        if (shown) {
          matchRef.current = shown;
          return shown;
        }
        inFlight.current = true;
        setPending(true);
        return answered.finally(() => {
          inFlight.current = false;
          setPending(false);
        });
      }
      inFlight.current = true;
      setPending(true);
      // A poll that's already on its way would bring back the board from before this move.
      await queryClient.cancelQueries({ queryKey: key, exact: true });
      const sentAt = Date.now();
      try {
        const next = await api(`/me/duo/matches/${current.id}/move`, { method: "POST", body: { version: current.version, move: value }, signal: timeout() });
        lastWrite.current = Date.now();
        learnClock(next.serverNow, sentAt, lastWrite.current);
        matchRef.current = next;
        setMatch(next);
        showError(null);
        // A finished match changes the scores too.
        if (next.status === "done") refresh();
        return next;
      } catch (failure) {
        if (failure?.body?.serverNow) learnClock(failure.body.serverNow, sentAt);
        if (failure?.body?.match) {
          matchRef.current = failure.body.match;
          setMatch(failure.body.match);
        } else if (failure?.name === "TimeoutError" || failure?.name === "AbortError") refresh(); // it may have landed
        if (!quiet) {
          showError(failureText(failure));
          haptic("warning");
        }
        // Why, for a game that decides what to do next (a 4xx with the board: turned away; status 0:
        // no answer at all, it may still have landed; 5xx: try again).
        onFailure?.({ status: failure?.status ?? 0, sent: true, message: failureText(failure), match: failure?.body?.match ?? null });
        return null;
      } finally {
        inFlight.current = false;
        setPending(false);
      }
    },
    [game, me, key, queryClient, setMatch, showError, refresh, learnClock],
  );

  const start = useCallback(
    async (options) => {
      if (inFlight.current) return null;
      inFlight.current = true;
      setPending(true);
      await queryClient.cancelQueries({ queryKey: key, exact: true });
      try {
        // The last game's final move goes first, if it's still here.
        await outbox.flush();
        // A game whose start carries a sealed part seals it first (meet in the middle's key).
        const prepare = START_PARTS[game];
        const sent = prepare ? await prepare(options ?? {}) : options;
        const next = await api(`/me/duo/games/${game}/start`, { method: "POST", body: sent ? { options: sent } : {}, signal: timeout() });
        lastWrite.current = Date.now();
        queryClient.setQueryData(key, next);
        keepBoard(game, next);
        refreshList();
        haptic("light");
        return next.match;
      } catch (failure) {
        showError(failureText(failure, "couldn’t start, try again? ♡"));
        return null;
      } finally {
        inFlight.current = false;
        setPending(false);
      }
    },
    [game, key, queryClient, showError, refreshList],
  );

  const end = useCallback(async () => {
    const current = matchRef.current;
    if (!current || current.status !== "active") return null;
    await queryClient.cancelQueries({ queryKey: key, exact: true });
    try {
      await outbox.flush();
      const next = await api(`/me/duo/matches/${current.id}/end`, { method: "POST", body: {}, signal: timeout() });
      lastWrite.current = Date.now();
      if (next?.result?.ended === "abandoned") {
        // Nobody had moved: a fresh start (the lobby), not the last finished one.
        queryClient.setQueryData(key, (old) => (old ? { ...old, match: null } : old));
        keepBoard(game, null);
        refreshList();
      } else {
        setMatch(next);
        refresh();
      }
      return next;
    } catch (failure) {
      showError(failureText(failure));
      return null;
    }
  }, [game, key, queryClient, setMatch, showError, refresh, refreshList]);

  const nudge = useCallback(async () => {
    const current = matchRef.current;
    if (!current) return false;
    try {
      await api(`/me/duo/matches/${current.id}/nudge`, { method: "POST", body: {} });
      queryClient.setQueryData(key, (old) => (old?.match ? { ...old, match: { ...old.match, nudgedAt: new Date().toISOString() } } : old));
      haptic("light");
      return true;
    } catch (failure) {
      showError(failureText(failure));
      return false;
    }
  }, [key, queryClient, showError]);

  // Quick signals: the latest per kind, at most every SIGNAL_MS (a drag can fire 60 times a second).
  const signalsOut = useRef(new Map());
  const signal = useCallback(
    (kind, value) => {
      if (!me) return false;
      const slot = signalsOut.current.get(kind) ?? { at: 0, timer: 0, value: undefined };
      signalsOut.current.set(kind, slot);
      slot.value = value;
      const flush = () => {
        slot.at = Date.now();
        slot.timer = 0;
        sendDuoLive({ game, kind, data: slot.value });
      };
      const wait = SIGNAL_MS - (Date.now() - slot.at);
      if (wait <= 0 && !slot.timer) flush();
      else if (!slot.timer) slot.timer = setTimeout(flush, Math.max(0, wait));
      return true;
    },
    [game, me],
  );
  useEffect(
    () => () => {
      for (const slot of signalsOut.current.values()) clearTimeout(slot.timer);
    },
    [],
  );
  const onSignal = useCallback((kind, listener) => {
    const set = signals.current.get(kind) ?? new Set();
    set.add(listener);
    signals.current.set(kind, set);
    return () => set.delete(listener);
  }, []);

  const them = me ? other(me) : null;
  // The partner's own name from their sealed profile item (phase 4c), over the server's placeholder.
  const { partner } = useNames();
  const names = useMemo(
    () => ({ ...(data?.names ?? (me ? { [me]: "you", [them]: "your partner" } : {})), ...(them && coreAvailable() ? { [them]: partner } : {}) }),
    [data?.names, me, them, partner],
  );
  return {
    game,
    loading: query.isPending,
    failed: query.isError && !data,
    retry: refresh,
    me,
    them,
    // By seat (the turn order); until the server says, the other one is "your partner".
    names,
    kind: data?.kind ?? null,
    match,
    view: match?.view ?? null,
    status: match?.status ?? null,
    active: match?.status === "active",
    done: match?.status === "done",
    result: match?.result ?? null,
    myTurn: Boolean(match?.yourTurn),
    theirTurn: Boolean(match && match.status === "active" && !match.yourTurn && (match.turn === them || match.turn === "both")),
    stats: data?.stats ?? null,
    // The last finished match, when a new one is already under way (so its ending isn't lost).
    last: data?.last ?? null,
    // False until this screen has heard from the server once (what's kept on the phone may be old),
    // or has found there's no reaching it: then what's kept is what there is.
    fresh: query.isFetchedAfterMount || query.failureCount > 0 || query.fetchStatus === "paused",
    here: Boolean(data?.them?.here) && query.isFetchedAfterMount,
    live: connected,
    pending: pending || Boolean(waiting),
    // This phone's move that's waiting for the server to play it out, and whether any of its moves
    // are kept here until there's a connection ("it goes out when you're back online").
    waiting,
    unsent,
    error,
    showError,
    move,
    start,
    end,
    nudge,
    signal,
    onSignal,
    // Live games: a cheap "anything new?" to call more often during live moments (one at a time,
    // fetches the whole game only when it moved), and the server's clock as best this phone knows it.
    pulse,
    serverNow,
    lastContact,
    // Live games: when the other one was last in this game at all (server ms), across a step away.
    theirSeenAt: data?.them?.seenAt ?? null,
  };
}

/** Listens to one kind of quick signal from the other phone while mounted. */
export function useDuoSignal(duo, kind, listener) {
  const latest = useRef(listener);
  latest.current = listener;
  const { onSignal } = duo;
  useEffect(() => onSignal(kind, (value) => latest.current(value)), [onSignal, kind]);
}
