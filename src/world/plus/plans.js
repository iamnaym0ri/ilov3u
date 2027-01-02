// The store's two plans for the paywall: asked when it opens, or a little ahead (the first time after the intro, firstOffer.js).
import { useCallback, useEffect, useRef, useState } from "react";
import { theStore } from "../../lib/purchases.js";
import { planCards } from "../../../shared/plus.js";
import { usePlus } from "./usePlus.js";

/* global __ILOV3U_PLUS_TEST__ */
export const PLUS_TEST = typeof __ILOV3U_PLUS_TEST__ !== "undefined" && __ILOV3U_PLUS_TEST__ === true;
const PATIENCE_MS = 15_000; // a store that never answers is a store that didn't
export const inTime = (work) => Promise.race([work, new Promise((_, no) => setTimeout(() => no(new Error("the store didn’t answer")), PATIENCE_MS))]);

/** The store, and what it offers this person in its own words: `{ store, cards }`. */
export async function askStore({ key, userId }) {
  const store = await theStore({ key, userId, plusTest: PLUS_TEST });
  const [offering, eligibility] = [await store.offering(), await store.eligibility()];
  return { store, cards: planCards(offering?.packages ?? [], eligibility) };
}

/** `{ cards, failed, store, again }`; `cards` is null while they're on their way. `ahead`: what `askStore` said already. */
export function usePlans(userId, ahead = null) {
  const plus = usePlus();
  const [state, setState] = useState(ahead ? { cards: ahead.cards, failed: false } : { cards: null, failed: false });
  const store = useRef(ahead?.store ?? null);
  const live = useRef(true);
  const load = useCallback(async () => {
    setState({ cards: null, failed: false });
    try {
      const { cards } = await inTime(
        (async () => {
          const said = await askStore({ key: plus.data.storeKey ?? (PLUS_TEST ? null : (await plus.refetch()).data?.storeKey), userId });
          store.current = said.store;
          return said;
        })(),
      );
      if (live.current) setState({ cards, failed: cards.length === 0 });
    } catch {
      if (live.current) setState({ cards: [], failed: true });
    }
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    live.current = true;
    if (!ahead) load();
    return () => {
      live.current = false;
    };
  }, [load]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, store, again: load };
}
