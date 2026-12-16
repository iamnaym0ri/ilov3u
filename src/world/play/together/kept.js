// The two-player games' boards and unsent moves, wired to the app (request 481 A): the outbox's
// sender, what its answers do to the screens, and the last board of each game as the server sent it
// (already without the other one's secrets), written to this phone at once. The query cache is
// written a second or two later (lib/persist.js), and an app can be closed in between.
import { useMemo, useSyncExternalStore } from "react";
import { api } from "../../../lib/api.js";
import { duoSummaryKey } from "../../../lib/comeBack.js";
import { localStore, onDeviceUser } from "../../../lib/deviceUser.js";
import { outbox } from "./outbox.js";

export const duoKey = (game) => ["me", "duo", game];
export const playKey = ["me", "games"];
const BOARD = (game) => `ilov3u-games-board:${game}`;
/** A move or report that hasn't been answered in this long is tried again later. */
const WRITE_TIMEOUT_MS = 15_000;
export const timeout = () => (typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(WRITE_TIMEOUT_MS) : undefined);

/** Never let an older copy of the same match (a slow poll) replace a newer one we already have. */
export function newest(current, next) {
  if (current && next && current.id === next.id && next.version < current.version) return current;
  return next;
}

/** One game's answer (GET /me/duo/games/:game), kept until a newer one. */
export function keepBoard(game, data) {
  try {
    if (data?.match) localStore.setItem(BOARD(game), JSON.stringify({ at: Date.now(), data }));
    else localStore.removeItem(BOARD(game));
  } catch {
    // No room or no storage: the query cache has it a moment later.
  }
}
function keptBoard(game) {
  try {
    const kept = JSON.parse(localStore.getItem(BOARD(game)) ?? "null");
    return kept?.data?.match?.id ? kept : null;
  } catch {
    return null;
  }
}
/** Opening a game: the board this phone kept, when it's newer than the cached one. */
export function putBackBoard(queryClient, game) {
  const kept = keptBoard(game);
  if (!kept) return;
  const key = duoKey(game);
  const cached = queryClient.getQueryData(key);
  const same = cached?.match?.id === kept.data.match.id;
  const newer = !cached || (same ? kept.data.match.version > cached.match.version : kept.at > (queryClient.getQueryState(key)?.dataUpdatedAt ?? 0));
  if (newer) queryClient.setQueryData(key, kept.data, { updatedAt: kept.at });
}

/** The server's newer board of a match, onto the screen and the phone. */
export function takeBoard(queryClient, game, match) {
  const next = queryClient.setQueryData(duoKey(game), (old) => (old ? { ...old, match: newest(old.match, match) } : old));
  if (next) keepBoard(game, next);
}

const waitingFor = new Set();
/** Hears the stickers a solo game's report earned when it got through later (PlaySection.jsx). */
export function onLateStickers(listener) {
  waitingFor.add(listener);
  return () => waitingFor.delete(listener);
}

/** Starts sending what's kept, and again whenever there's a connection, the app is back or someone signs in. */
export function startGames(queryClient) {
  const changed = () => queryClient.invalidateQueries({ queryKey: duoSummaryKey, exact: true });
  outbox.use({
    send: (entry) =>
      entry.kind === "finish"
        ? api(`/me/games/${encodeURIComponent(entry.game)}/finish`, { method: "POST", body: { result: entry.result, key: entry.key }, signal: timeout() })
        : api(`/me/duo/matches/${entry.match}/move`, { method: "POST", body: { version: entry.version, move: entry.move, key: entry.key }, signal: timeout() }),
    sent: (entry, answer) => {
      if (entry.kind === "finish") {
        queryClient.invalidateQueries({ queryKey: playKey });
        if (answer?.rewards?.length) queryClient.invalidateQueries({ queryKey: ["me", "stickers"] });
        return;
      }
      const { serverNow, ...match } = answer ?? {};
      if (match.id) takeBoard(queryClient, entry.game, match);
      // A finished match changes the scores too.
      if (match.status === "done") {
        queryClient.invalidateQueries({ queryKey: duoKey(entry.game), exact: true });
        queryClient.invalidateQueries({ queryKey: ["me", "duo-results"] });
      }
      changed();
    },
    refused: (entry, failure) => {
      if (entry.kind !== "move") return;
      if (failure?.body?.match) takeBoard(queryClient, entry.game, failure.body.match);
      queryClient.invalidateQueries({ queryKey: duoKey(entry.game), exact: true });
      changed();
    },
  });
  const go = () => document.visibilityState !== "hidden" && outbox.flush();
  const person = onDeviceUser(() => {
    outbox.reread();
    go();
  });
  window.addEventListener("online", go);
  document.addEventListener("visibilitychange", go);
  go();
  return () => {
    person();
    window.removeEventListener("online", go);
    document.removeEventListener("visibilitychange", go);
  };
}

/**
 * A finished solo game's report: kept, then sent. Resolves with the server's answer, or null when it
 * has to wait for a connection (its stickers come when it gets through: onLateStickers).
 */
export function reportFinish(game, result) {
  const { entry, done } = outbox.add({ kind: "finish", game, result });
  return new Promise((resolve) => {
    let late = false;
    const stop = outbox.subscribe(() => {
      if (!outbox.waiting() || !outbox.list().some((each) => each.key === entry.key)) return;
      late = true;
      stop();
      resolve(null);
    });
    done.then(({ answer }) => {
      stop();
      if (late && answer?.rewards?.length) waitingFor.forEach((listener) => listener(answer.rewards));
      resolve(answer ?? null);
    });
  });
}

/** This phone's unsent moves in `game`, and whether they're waiting for a connection. */
export function useQueued(game) {
  const entries = useSyncExternalStore(outbox.subscribe, outbox.list, outbox.list);
  const waiting = useSyncExternalStore(outbox.subscribe, outbox.waiting, outbox.waiting);
  const mine = useMemo(() => entries.filter((entry) => entry.kind === "move" && (!game || entry.game === game)), [entries, game]);
  return { entries: mine, waiting: waiting && mine.length > 0 };
}

/** The list's turn marks: a game whose move is on its way isn't waiting on this person any more. */
export function withMovesMade(summary, entries) {
  if (!summary?.games || !entries.length) return summary;
  const passed = entries.filter((entry) => entry.passes && summary.games[entry.game]?.live?.yourTurn && summary.games[entry.game].live.id === entry.match && summary.games[entry.game].live.version === entry.version);
  if (!passed.length) return summary;
  const games = { ...summary.games };
  for (const { game } of passed) games[game] = { ...games[game], live: { ...games[game].live, yourTurn: false } };
  return { ...summary, games };
}
