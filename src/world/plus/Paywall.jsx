// The plus paywall: their two little ones sit on the edge of the page with the thing somebody tapped between them, then
// what plus adds, two plans, the trial on a thread, one button. Prices, periods and trials are the store's own words,
// never typed in; the price is the biggest thing on a plan. It opens only when somebody wants to keep a plus thing, or
// from settings. Behind PLUS_ON (PlusHost.jsx).
import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { haptic } from "../../lib/native.js";
import { BUY, theStore } from "../../lib/purchases.js";
import { planCards, smallPrint, timeline } from "../../../shared/plus.js";
import LogoWord from "../../shared/LogoWord.jsx";
import { LegalText } from "../legal/LegalSheet.jsx";
import { Critter } from "../me/us/critters.jsx";
import "../me/us/critters.css";
import { useUs } from "../play/games/_solo/us.jsx";
import { isWaiting, keepGrant, keepWaiting } from "./kept.js";
import Over, { Cross } from "./Over.jsx";
import { rowsFor } from "./rows.jsx";
import { NOTES, PAYWALL, partOf } from "./words.js";
import { plusKey, usePlus } from "./usePlus.js";
import "./paywall.css";

/* global __ILOV3U_PLUS_TEST__ */
const PLUS_TEST = typeof __ILOV3U_PLUS_TEST__ !== "undefined" && __ILOV3U_PLUS_TEST__ === true;
const PATIENCE_MS = 15_000; // a store that never answers is a store that didn't
const inTime = (work) => Promise.race([work, new Promise((_, no) => setTimeout(() => no(new Error("the store didn’t answer")), PATIENCE_MS))]);

/** The store and its two plans: `{ cards, failed, store, again }`; `cards` is null while they're on their way. */
function usePlans(userId) {
  const plus = usePlus();
  const [state, setState] = useState({ cards: null, failed: false });
  const store = useRef(null);
  const live = useRef(true);
  const load = useCallback(async () => {
    setState({ cards: null, failed: false });
    try {
      const cards = await inTime(
        (async () => {
          const key = plus.data.storeKey ?? (PLUS_TEST ? null : (await plus.refetch()).data?.storeKey);
          const s = await theStore({ key, userId, plusTest: PLUS_TEST });
          store.current = s;
          const [offering, eligibility] = [await s.offering(), await s.eligibility()];
          return planCards(offering?.packages ?? [], eligibility);
        })(),
      );
      if (live.current) setState({ cards, failed: cards.length === 0 });
    } catch {
      if (live.current) setState({ cards: [], failed: true });
    }
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    live.current = true;
    load();
    return () => {
      live.current = false;
    };
  }, [load]);
  return { ...state, store, again: load };
}

/**
 * `about`: what they tapped, `{ reason, name, art, head, line, free: { words, act } }` (open.js). `onClose`: back to where they
 * were, still trying it on. `onFree`: the free way. `onBought({ restore })`: plus is on (the welcome follows).
 */
export default function Paywall({ userId, about = {}, leaving, onClose, onFree, onBought }) {
  const queryClient = useQueryClient();
  const us = useUs();
  const { cards, failed, store, again } = usePlans(userId);
  const [period, setPeriod] = useState("year");
  const [note, setNote] = useState(() => (isWaiting() ? NOTES.waiting : ""));
  const [busy, setBusy] = useState(null); // "buy" | "restore"
  const [page, setPage] = useState(null); // the terms or the privacy page, over this one
  const card = cards?.find((c) => c.period === period) ?? cards?.[0] ?? null;
  const steps = timeline(card);

  const done = async (restore) => {
    haptic("success");
    keepGrant(store.current?.granted?.() ?? null);
    // Apple said yes: plus is on now. Whether our server has heard is its own business (usePlus.js keeps asking).
    await Promise.race([queryClient.invalidateQueries({ queryKey: plusKey }), new Promise((go) => setTimeout(go, 2500))]);
    onBought({ restore });
  };
  const buy = async () => {
    if (busy || !store.current || !card) return;
    setBusy("buy");
    setNote("");
    const outcome = await store.current.buy(card.pack).catch(() => BUY.failed);
    if (outcome === BUY.done) return void done(false);
    if (outcome === BUY.pending) keepWaiting(true);
    setBusy(null);
    if (outcome !== BUY.cancelled) setNote(NOTES[outcome] ?? NOTES[BUY.failed]);
  };
  const restore = async () => {
    if (busy) return;
    setBusy("restore");
    setNote("");
    try {
      store.current ??= await theStore({ key: queryClient.getQueryData(plusKey)?.storeKey, userId, plusTest: PLUS_TEST });
      if (await inTime(store.current.restore())) return void done(true);
      setNote(NOTES.none);
    } catch {
      setNote(NOTES.offline);
    }
    setBusy(null);
  };
  const pick = (next) => {
    if (next === period) return;
    haptic("selection");
    setPeriod(next);
  };

  return (
    <Over label={PAYWALL.name} className="pl-pay" leaving={leaving} onClose={page ? () => setPage(null) : onClose}>
      <button type="button" className="pl-x" aria-label="close" onClick={onClose}>
        <Cross />
      </button>
      <div className="pl-top">
        <p className="pl-logo" role="img" aria-label={PAYWALL.name}>
          <LogoWord />
          <b aria-hidden="true">plus</b>
        </p>
        <div className="pl-stage" aria-hidden="true">
          <span className="pl-one">
            <Critter name={us.me.critter} size={78} sit />
          </span>
          {about.art && <span className="pl-thing">{about.art}</span>}
          <span className="pl-one">
            <Critter name={us.them.critter} size={78} sit flip lead={1} />
          </span>
        </div>
        <div className="pl-page">
          <h2 className="pl-head" data-long={(about.name?.length ?? 0) > 12 || undefined}>{about.head ?? (about.name ? partOf(about.name) : <>{PAYWALL.headline} <i aria-hidden="true">&lt;3</i></>)}</h2>
          <p className="pl-both">{about.line ?? PAYWALL.both}</p>
          <ul className="pl-rows">
            {rowsFor(about.reason).map((row) => (
              <li key={row.key} className="pl-row">
                <span className="pl-row__art" aria-hidden="true">
                  {row.art}
                </span>
                {row.words}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="pl-foot">
        {!failed && (
          <div className="pl-plans" role="radiogroup" aria-label="plans" data-n={cards?.length ?? 2}>
            {cards ? cards.map((c) => <Plan key={c.period} card={c} chosen={c === card} onPick={() => pick(c.period)} />) : [0, 1].map((n) => <span key={n} className="pl-plan pl-plan--soon" />)}
          </div>
        )}
        {steps.length > 0 && <Thread steps={steps} />}
        {(note || failed) && (
          <p className="pl-note" role="status">
            {note || NOTES.loading}
          </p>
        )}
        <button type="button" className="btn btn--primary pl-join" aria-busy={busy === "buy" || undefined} disabled={!cards || Boolean(busy)} onClick={failed ? again : buy}>
          {busy === "buy" ? <Dots /> : failed ? PAYWALL.again : PAYWALL.join(card)}
        </button>
        <button type="button" className="pl-free" onClick={onFree ?? onClose}>
          {about.free?.words ? `or ${about.free.words}` : PAYWALL.free}
        </button>
        <p className="pl-fine">{card ? smallPrint(card) : failed ? "" : PAYWALL.loading}</p>
        <p className="pl-links">
          <button type="button" onClick={() => setPage("terms")}>
            terms
          </button>
          <button type="button" onClick={() => setPage("privacy")}>
            privacy
          </button>
          <button type="button" onClick={restore} aria-busy={busy === "restore" || undefined}>
            {busy === "restore" ? "looking…" : "restore purchases"}
          </button>
        </p>
      </div>
      {page && (
        <div className="pl-legal">
          <button type="button" className="pl-x" aria-label="back" onClick={() => setPage(null)}>
            <Cross />
          </button>
          <div className="pl-legal__text">
            <LegalText name={page} />
          </div>
        </div>
      )}
    </Over>
  );
}

function Plan({ card, chosen, onPick }) {
  const said = [card.price, `a ${card.period}`, card.perMonth, card.save].filter(Boolean).join(", ");
  return (
    <button type="button" className="pl-plan" role="radio" aria-checked={chosen} aria-label={said} onClick={onPick}>
      <span className="pl-plan__price">{card.price}</span>
      <span className="pl-plan__per">a {card.period}</span>
      {card.perMonth && <span className="pl-plan__small">{card.perMonth}</span>}
      {card.save && <span className="pl-plan__save">{card.save}</span>}
      <svg className="pl-plan__tick" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20.6S3 14.9 3 8.9A4.6 4.6 0 0 1 12 7.3a4.6 4.6 0 0 1 9 1.6c0 6-9 11.7-9 11.7Z" />
      </svg>
    </button>
  );
}

/** The trial on a thread: today, the reminder, the first charge. */
function Thread({ steps }) {
  return (
    <ol className="pl-thread">
      <svg className="pl-thread__line" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
        <path d="M50 6C84 10.5 116 1.5 150 6S216 10.5 250 6" vectorEffect="non-scaling-stroke" />
      </svg>
      {steps.map((step, n) => (
        <li key={step.when}>
          <i aria-hidden="true">{KNOTS[n]}</i>
          <b>{step.when}</b>
          <span>{step.what}</span>
        </li>
      ))}
    </ol>
  );
}
const KNOTS = [
  <svg key="now" viewBox="0 0 16 16"><path d="M8 13.7S2.2 10 2.2 6.2A2.9 2.9 0 0 1 8 5.2a2.9 2.9 0 0 1 5.8 1c0 3.8-5.8 7.5-5.8 7.5Z" fill="var(--accent-red)" /></svg>,
  <svg key="bell" viewBox="0 0 16 16"><path d="M3.3 11.3c1.3-1.1 1.2-2.4 1.3-4.3C4.7 4.9 6 3.6 8 3.6S11.3 4.9 11.4 7c.1 1.9 0 3.2 1.3 4.3Z" fill="var(--mat-gold)" stroke="var(--pl-line)" strokeWidth="1.2" strokeLinejoin="round" /><path d="M6.8 13a1.3 1.3 0 0 0 2.4 0M8 3.4V2.3" fill="none" stroke="var(--pl-line)" strokeWidth="1.2" strokeLinecap="round" /></svg>,
  <svg key="then" viewBox="0 0 16 16"><path d="M8 13.3S2.6 9.9 2.6 6.3A2.7 2.7 0 0 1 8 5.5a2.7 2.7 0 0 1 5.4.8c0 3.6-5.4 7-5.4 7Z" fill="var(--surface)" stroke="var(--accent-red)" strokeWidth="1.5" strokeLinejoin="round" /></svg>,
];

const Dots = () => (
  <span className="pl-dots" aria-label="one moment">
    <i />
    <i />
    <i />
  </span>
);
