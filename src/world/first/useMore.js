// "little adventures", put together as "moving in" is (useFirsts.js): what's done, what this phone remembers, what the button carries.
// It begins when somebody opens the second box, never by itself, and it's only this phone's.
import { useCallback, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { useStats } from "../../lib/days.js";
import { fromStore } from "../../lib/fromStore.js";
import { phoneZone } from "../../../shared/timeZone.js";
import { localDay } from "../../../shared/time.js";
import { gameTotals } from "../play/together/gameTotals.js";
import { adventuresFrom } from "./found.js";
import { keep, keptNow, useKept } from "./kept.js";
import { MORE, MORE_STILL, petDays } from "./more.js";
import { again, listOf, look, sawThem, toldThem } from "./steps.js";

const KINDS = ["signal_kind", "letter", "media", "meeting", "milestone", "memory"];
const dayOf = (ms) => localDay(new Date(ms), phoneZone());

let voices = null; // (the chat is gone through once: after that only what's new in it)
async function heard() {
  const core = defaultCore();
  if (voices?.core !== core) {
    const spoken = (mine) => core.trail("chat", (item) => item.state === "open" && item.body?.type === "voice" && Boolean(item.mine) === mine);
    voices = { core, mine: spoken(true), theirs: spoken(false) };
  }
  const [mine, theirs] = await Promise.all([voices.mine.read(1), voices.theirs.read(1)]);
  return { mine: mine.items.length > 0, theirs: theirs.items.length > 0 };
}

/** `together`, `name`, `knows`: from useFirsts; `home`: their pet (usePet); `wanted`: the list is open. Answers as useFirsts does, and `start()`, `stop()`. */
export function useMore({ together, name, knows, home, wanted }) {
  const kept = useKept();
  const mine = kept.more ?? null;
  const on = Boolean(mine && !mine.over);
  const read = together && (on || wanted) && coreAvailable();
  const items = useQuery({ queryKey: ["core", "firsts", "more"], enabled: read, ...fromStore(KINDS), queryFn: () => defaultCore().items({ kinds: KINDS }) }).data ?? null;
  const voice = useQuery({ queryKey: ["core", "firsts", "voice"], enabled: read, ...fromStore(["chat"], { calm: true }), queryFn: () => heard().catch(() => null) }).data ?? null;
  const stats = useStats({ enabled: read }).data ?? null;
  // (Who won is the server's to know. Nothing is asked for this: it's there once the us page has been looked at, UsHome.jsx useGames.)
  const results = useQuery({ queryKey: ["me", "duo-results"], enabled: false, queryFn: () => null }).data ?? null;

  const { pet, cares } = home;
  const days = useMemo(() => (on && pet ? petDays(kept.petDays ?? [], cares, dayOf) : (kept.petDays ?? [])), [on, pet, cares, kept.petDays]);
  useEffect(() => {
    if (days !== (kept.petDays ?? days)) keep({ petDays: days });
    else if (!kept.petDays && days.length) keep({ petDays: days });
  }, [days]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() => {
    if (!items || !stats) return [];
    const wins = results ? gameTotals(results.results, results.me).allTime : null;
    return listOf(adventuresFrom(items, { stats, voice, wins, pet: pet ? { name: home.name } : null, petDays: days.length }), { knows, name, steps: MORE });
  }, [items, stats, voice, results, pet, home.name, days, knows, name]);
  const ready = list.length > 0;
  const at = on && ready ? look(list, mine, { now: Date.now(), cameAt: 0, still: MORE_STILL }) : null;
  const remember = at?.kept ?? null;
  const same = JSON.stringify(remember) === JSON.stringify(mine);
  useEffect(() => {
    if (remember && !same) keep({ more: remember });
  }, [same]); // eslint-disable-line react-hooks/exhaustive-deps
  return {
    ready,
    list,
    on,
    opened: Boolean(mine),
    show: at?.show ?? null,
    news: at?.news ?? [],
    told: useCallback((keys) => keptNow().more && keep({ more: toldThem(keptNow().more, keys) }), []),
    saw: useCallback((keys) => keptNow().more && keep({ more: sawThem(keptNow().more, keys) }), []),
    /** The box is opened, or taken up again. (What was there before is simply there.) */
    start: useCallback((done) => {
      const now = Date.now();
      const was = keptNow().more;
      keep({ more: was ? again(was, now) : { at: now, told: done, seen: done, last: now, them: true } });
    }, []),
    stop: useCallback((how = "away") => keptNow().more && keep({ more: { ...keptNow().more, over: how } }), []),
  };
}
