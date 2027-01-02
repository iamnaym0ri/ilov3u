// The little victories at work (round 15): their numbers, the flags along the road, what's new, and sending one to be celebrated.
// What's remembered is this phone's alone: what it has told ("road-told"), when it saw them ("road-won"), whose cheers it heard.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "../../../lib/core.js";
import { phoneDay, useStats } from "../../../lib/days.js";
import { localStore } from "../../../lib/deviceUser.js";
import { fromStore } from "../../../lib/fromStore.js";
import { useMilestones, useSaveMilestone } from "../../../lib/milestones.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { localDay } from "../../../../shared/time.js";
import { gameTotals } from "../../play/together/gameTotals.js";
import { victories } from "./milestones.js";
import { WIN_KINDS, cheerOf, flagsOf, freshCheers, freshWins, levelsOf, nameOf, partsOf, winFacts } from "./wins.js";

const read = (key, none) => {
  try {
    return JSON.parse(localStore.getItem(key)) ?? none;
  } catch {
    return none;
  }
};
const write = (key, value) => localStore.setItem(key, JSON.stringify(value));
const [NONE, GAMES] = [[], ["games"]];
const [TOLD, WON, HEARD] = ["road-told", "road-won", "road-heard"];
/** When each finished game was, oldest first. */
const playedAt = (all) => all.filter((one) => one?.at && gameTotals([one], null).allTime.played).map((one) => Date.parse(one.at)).filter(Boolean).sort((a, b) => a - b);
const dayOf = (ms) => localDay(new Date(ms), phoneZone());

/** `{ ready, unknown, numbers, times }`. `on`: somebody wants to know; nothing is read from the store before. */
export function useWinNumbers({ on = true, pet = null } = {}) {
  const stats = useStats({ enabled: on }).data ?? null;
  const items = useQuery({ queryKey: ["core", "road-wins"], enabled: on && coreAvailable(), ...fromStore([...WIN_KINDS], { calm: true }), queryFn: () => defaultCore().items({ kinds: [...WIN_KINDS] }) }).data ?? null;
  // (Nothing is asked of the server for this: the us page looks at the games by itself, UsHome.jsx useGames.)
  const results = useQuery({ queryKey: ["me", "duo-results"], enabled: false, queryFn: () => null }).data ?? null;
  const today = phoneDay();
  const facts = useMemo(() => (items ? winFacts(items, { dayOf }) : null), [items, today]); // eslint-disable-line react-hooks/exhaustive-deps
  return useMemo(() => {
    const all = stats?.allTime;
    const both = (key) => (all ? (all.mine?.[key] ?? 0) + (all.theirs?.[key] ?? 0) : 0);
    const { counts = {}, times = null } = facts ?? {};
    return {
      ready: Boolean(stats && facts),
      unknown: results ? NONE : GAMES, // (what there’s no number for yet)
      times: times && results ? { ...times, games: playedAt(results.results ?? []) } : times,
      numbers: {
        ...counts,
        messages: both("messages"),
        signals: both("signals"),
        letters: Math.max(both("letters"), counts.letters ?? 0),
        notes: Math.max(both("notes"), counts.notes ?? 0),
        games: results ? (gameTotals(results.results, results.me).allTime?.played ?? 0) : 0,
        streak: stats?.streak ?? 0,
        names: { pet },
      },
    };
  }, [stats, facts, results, pet]);
}

/** The flags along the road (wins.js flagsOf), for the page that shows them. */
export function useFlags({ on = true, wins, times }) {
  const own = useMilestones().data;
  const [days] = useState(() => read(WON, {}));
  return useMemo(() => (on ? flagsOf(wins, { times, days, cheers: (own ?? []).filter((one) => one.won), dayOf }) : []), [on, wins, times, days, own]);
}

/**
 * What to tell: `{ news: [{ key, title, text, icon, level, n }], told(keys) }`, the other one's cheers first. Whatever there is when this phone listens
 * for the first time is simply there. `quiet`: names that are told by something else already (the first little note: "moving in").
 */
export function useWinNews({ on, ready, unknown = NONE, numbers, name, quiet }) {
  const own = useMilestones().data;
  const [told, setTold] = useState(() => read(TOLD, null));
  const [heard, setHeard] = useState(() => read(HEARD, []));
  const wins = useMemo(() => victories(numbers, read("road-wins", {})), [numbers]);
  const keepTold = useCallback((next) => (write(TOLD, next), setTold(next)), []);
  useEffect(() => {
    if (!on || !ready) return;
    const now = levelsOf(wins, unknown);
    if (!told || Object.keys(now).some((key) => !(key in told))) keepTold({ ...now, ...told });
  }, [on, ready, unknown, told, wins, keepTold]);
  const fresh = useMemo(() => (on && ready ? freshWins(wins, told) : []), [on, ready, wins, told]);
  // Their day is today, as far as this phone knows; and what's told elsewhere needs no second word.
  useEffect(() => {
    if (!fresh.length) return;
    const days = read(WON, {});
    const more = fresh.filter((one) => !days[one]);
    if (more.length) write(WON, { ...days, ...Object.fromEntries(more.map((one) => [one, phoneDay()])) });
    const said = fresh.filter((one) => quiet?.has(one));
    if (said.length) keepTold({ ...told, ...Object.fromEntries(said.map(partsOf)) });
  }, [fresh, quiet, told, keepTold]);
  const news = useMemo(() => {
    const from = on ? freshCheers(own ?? [], heard) : [];
    const look = (won) => {
      const [key, level] = partsOf(won);
      const win = wins.find((one) => one.key === key);
      return win ? { icon: win.icon, level, n: win.steps[level - 1] ?? 0, words: win.steps[level - 1] ? win.won[level - 1] : null } : null;
    };
    return [
      ...from.map((one) => ({ key: `cheer:${one.id}`, title: `${name || "your person"} celebrates with you`, text: one.title, ...look(one.won) })),
      ...fresh.filter((one) => !quiet?.has(one)).map((one) => ({ key: `win:${one}`, title: look(one).words, text: "a little flag on your road", ...look(one) })),
    ];
  }, [on, own, heard, fresh, wins, name, quiet]);
  const hear = useCallback((keys) => {
    const ids = keys.filter((key) => key.startsWith("cheer:")).map((key) => key.slice(6));
    if (ids.length) setHeard((had) => { const next = [...had, ...ids].slice(-40); write(HEARD, next); return next; });
    const names = keys.filter((key) => key.startsWith("win:")).map((key) => partsOf(key.slice(4)));
    if (names.length) keepTold({ ...(told ?? {}), ...Object.fromEntries(names) });
  }, [told, keepTold]);
  return { news, told: hear };
}

/** `celebrate(flag)`: it goes to the other one's road, where their phone makes a small party of it. Only when somebody taps it. */
export function useCelebrate() {
  const save = useSaveMilestone();
  return { celebrate: (flag) => save.mutateAsync(cheerOf(flag, phoneDay())), back: (id) => save.mutateAsync({ id, remove: true }), saving: save.isPending };
}
export { nameOf };
