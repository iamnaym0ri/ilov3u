// "moving in", put together: what's done (facts.js), what this phone remembers (kept.js), what shows (steps.js).
import { useCallback, useEffect, useMemo } from "react";
import { useAccount, useCard, usePartnerCard } from "../../lib/account.js";
import { coreAvailable } from "../../lib/core.js";
import { usePrefs, useSetPrefs } from "../../lib/days.js";
import { useSession } from "../../lib/session.js";
import { onThumbBeat } from "../../lib/thumb.js";
import { useFacts } from "./facts.js";
import { keep, keptNow, useKept } from "./kept.js";
import { STEPS, again, listOf, look, needOf, nextOf, notNow, sawThem, theirsOf, toldThem } from "./steps.js";

/**
 * `{ ready, list, show, news, land, need, name, facts, cameAt, told(keys), saw(keys), away(), home(), later() }`. `wanted`: somebody asked to see the
 * list, so it's read even if it was put away long ago. `show`: "list", "party" (all done, not looked at yet) or null; `early`: what
 * the button carried last time, until it's known what it carries now; `need`: the one
 * step that's still worth a word when there's no list any more; `theirs`: what the other one did for them (steps.js theirsOf).
 */
export function useFirsts({ wanted = false } = {}) {
  const session = useSession().data;
  const together = coreAvailable() && Boolean(session?.partner) && session?.space?.readOnly !== true;
  const kept = useKept();
  const account = useAccount({ enabled: together }).data ?? null;
  const card = useCard();
  const partner = usePartnerCard().data ?? null;
  const prefs = usePrefs({ enabled: together }).data ?? null;
  const save = useSetPrefs();
  const gone = prefs?.hints?.firsts === true;
  const over = Boolean(kept.list?.over) || gone;
  // (Once it's over nothing is read for it any more, and nothing is counted.)
  const read = useFacts(together && Boolean(prefs) && (!over || wanted));
  const name = partner?.name ?? "your person";

  const list = useMemo(() => {
    if (!together || !account) return null;
    const own = { myName: card?.name ?? null, named: Boolean(card?.name || card?.unnamed), spareKey: account.hasRecovery === true };
    const facts = { ...(read?.facts ?? {}), ...own };
    if (kept.kissed) facts.kiss = { mine: true, theirs: true };
    return listOf(facts, { knows: read?.knows ?? [], name });
  }, [together, account, card, read, kept.kissed, name]);

  const theirs = useMemo(() => (together && read ? theirsOf(read.facts, { knows: read.knows, name }) : []), [together, read, name]);

  const ready = Boolean(list && read && prefs);
  const now = Date.now();
  const at = ready ? look(list, kept.list ?? null, { now, cameAt: read.facts.cameAt, gone, theirs }) : null;
  const remember = at?.kept ?? null;
  const same = JSON.stringify(remember) === JSON.stringify(kept.list ?? null);
  useEffect(() => {
    if (remember && !same) keep({ list: remember });
  }, [same]); // eslint-disable-line react-hooks/exhaustive-deps

  // What the button carries is kept too, so the next time the app opens it's there with the page.
  const next = at?.show === "list" ? nextOf(list) : null;
  const shown = next ? `${next.key} ${list.filter((step) => step.done).length} ${list.length}` : null;
  useEffect(() => {
    if (ready && shown !== (keptNow().shown ?? null)) keep({ shown });
  }, [ready, shown]);
  const early = useMemo(() => {
    if (!together || over || ready || !kept.shown) return null;
    const [key, done, of] = kept.shown.split(" ");
    const step = STEPS.find((one) => one.key === key);
    return step ? { key, label: step.label({ name }), why: step.why({ name }), done: Number(done), of: Number(of) } : null;
  }, [together, over, ready, kept.shown, name]);

  // A thumb kiss isn't written down anywhere: only this phone knows that their thumbs touched.
  const listening = together && !over && !kept.kissed;
  useEffect(() => (listening ? onThumbBeat((n) => n === 0 && keep({ kissed: true })) : undefined), [listening]);

  const told = useCallback((keys) => keptNow().list && keep({ list: toldThem(keptNow().list, keys) }), []);
  const saw = useCallback((keys) => keptNow().list && keep({ list: sawThem(keptNow().list, keys) }), []);
  const forGood = useCallback(
    (how) => {
      const was = keptNow().list ?? { at: Date.now(), told: [], seen: [], last: Date.now() };
      // (The spare key may still be missing. It was just looked at and put away: nobody asks again right now.)
      keep({ list: { ...was, over: how }, asked: Date.now() });
      if (!gone) save.mutate({ hints: { firsts: true } });
    },
    [gone, save.mutate], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return {
    together,
    ready,
    list: list ?? [],
    show: at?.show ?? null,
    early,
    news: at?.news ?? [],
    theirs,
    over,
    land: at?.land ?? [],
    need: over && !at?.show && list && together ? needOf(list, { now, asked: kept.asked ?? null }) : null,
    name,
    me: card,
    partner,
    facts: read?.facts ?? null,
    knows: read?.knows ?? [],
    cameAt: read?.facts.cameAt ?? null,
    told,
    saw,
    away: useCallback(() => forGood("away"), [forGood]),
    home: useCallback(() => forGood("done"), [forGood]),
    /** Back on the screen, from the settings or the list. */
    back: useCallback(async () => {
      // (First the hint: as long as it says "put away", it's put away again.)
      if (gone) await save.mutateAsync({ hints: { firsts: false } }).catch(() => {});
      keep({ list: again(keptNow().list, Date.now()) });
    }, [gone, save.mutateAsync]), // eslint-disable-line react-hooks/exhaustive-deps
    later: useCallback(() => {
      const { list: was } = keptNow();
      if (!was || was.over) return keep({ asked: Date.now() }); // (only the one thing that was still worth a word)
      const next = notNow(was, Date.now());
      return next.over ? forGood("away") : keep({ list: next, shown: null });
    }, [forGood]),
  };
}
