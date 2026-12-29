// The gate, the same everywhere. Every plus choice can be tried on: only keeping it asks. So a chooser does two things:
//
//   const plus = usePlusGate();
//   { …, mark: plus.marks(isFree(key)) }                       a tiny star on the choice (nothing while plus is on or off)
//   if (!plus.may({ ok: isFree(key) || key === kept, reason: "note", name: "the frog note", art, free: { words, act }, kept: send })) return;
//
// `may` is true when it can simply go on: a free choice, somebody with plus, the limits off, or something they had
// already (nothing is ever taken away). Else the paywall opens with that very thing on it, and `kept` runs by itself
// once plus is on; `free.act` is the way on without it. Closing the paywall changes nothing: they're still trying it on.
// Where saving can wait for an answer (a sheet's onSave), `await plus.ask({ …, instead: "send it on the butter note" })`
// says it in one line: "plus" (go on as it is), "free" (the free way) or null (closed: they're still at it).
// Several choices kept with one "done": `plus.parts(reason, [{ part, ok, back, name, art, instead }], { whole, instead })`
// asks once about those that aren't `ok` and hands back what to put over the draft ({} or { part: back }), or null.
import { LIMITS_ON, PLUS_ON } from "../../../shared/limits.js";
import { useEffect, useRef } from "react";
import { openPaywall } from "./open.js";
import { usePaid } from "./usePlus.js";
import "./mark.css";

const ALL = Object.freeze({ on: false, marks: () => false, may: () => true, ask: async () => "plus", parts: async () => ({}) });

export function usePlusGate() {
  const paid = usePaid();
  if (!LIMITS_ON || !PLUS_ON || paid) return ALL;
  const ask = ({ ok, reason, instead, ...about }) =>
    new Promise((say) => {
      if (ok) return say("plus");
      const opened = openPaywall(reason, { ...about, ...(instead ? { free: { words: instead, act: () => say("free") } } : {}), kept: () => say("plus"), shut: () => say(null) });
      if (!opened) say("plus");
    });
  return {
    /** The limits are on and they don't have plus. */
    on: true,
    marks: (free) => !free,
    may({ ok, reason, ...about }) {
      if (ok) return true;
      openPaywall(reason, about);
      return false;
    },
    ask,
    async parts(reason, list, { whole, instead }) {
      const extra = list.filter((one) => !one.ok);
      if (!extra.length) return {};
      const [first] = extra;
      const how = await ask({ reason, art: first.art, name: extra.length > 1 ? whole : first.name, instead: extra.length > 1 ? instead : first.instead });
      return how === "plus" ? {} : how === "free" ? Object.fromEntries(extra.map((one) => [one.part, one.back])) : null;
    },
  };
}

/**
 * For a chooser where something is tried on with the line below: `keep` runs as plus comes on (they bought it, or the
 * other one did), so what they were trying on stays on. Its `may` gets `kept: stays`: there's nothing more to do.
 */
export function useStays(asks, keep) {
  const was = useRef(asks);
  useEffect(() => {
    if (was.current && !asks) keep();
    was.current = asks;
  }, [asks]); // eslint-disable-line react-hooks/exhaustive-deps
}
export const stays = () => {};

/** The mark: one small gold star on the corner of a choice. No lock, and the picture under it stays as it is. */
export const PlusMark = ({ className = "" }) =>
  PLUS_ON ? (
    <span className={`pl-mark ${className}`.trim()} aria-hidden="true">
      <svg viewBox="0 0 16 16">
        <path d="M8 1.4C8.7 5.6 10.4 7.3 14.6 8 10.4 8.7 8.7 10.4 8 14.6 7.3 10.4 5.6 8.7 1.4 8 5.6 7.3 7.3 5.6 8 1.4Z" />
      </svg>
    </span>
  ) : null;
/** What VoiceOver adds to a choice with the mark. */
export const plusSaid = (marked) => (PLUS_ON && marked ? ", plus" : "");

/**
 * For a chooser that keeps on every tap: while a plus choice is only tried on, this line stands at the foot of its
 * sheet. `name`: what they're trying on; `onKeep` asks the gate; `onBack` puts the old one back.
 */
export function TryingOn({ name, onKeep, onBack }) {
  if (!PLUS_ON) return null;
  return (
    <div className="pl-try" role="status">
      <PlusMark className="pl-try__mark" />
      <span className="pl-try__words">
        <b>{name}</b>
        <span>you’re trying it on</span>
      </span>
      <button type="button" className="pl-try__back" onClick={onBack}>
        put back
      </button>
      <button type="button" className="pl-try__keep" onClick={onKeep}>
        keep it
      </button>
    </div>
  );
}
