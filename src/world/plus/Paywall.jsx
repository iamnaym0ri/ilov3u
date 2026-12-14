// The plus paywall (lists/83, PROPOSAL section 5): the intro design's page, with the store's two plans,
// their prices, periods and trial in the store's own words (never typed in), and Apple's own purchase
// sheet. It opens only when someone taps a plus thing, or from settings; never for someone who has it.
// Behind PLUS_ON (PlusHost.jsx).
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { haptic } from "../../lib/native.js";
import { BUY, theStore } from "../../lib/purchases.js";
import { planCards, smallPrint, timeline } from "../../../shared/plus.js";
import { GLYPH } from "./art.js";
import { escape, paywallHTML, renumber } from "./markup.js";
import { CloseIcon, Frame } from "./Frame.jsx";
import { plusKey, usePlus } from "./usePlus.js";

/* global __ILOV3U_PLUS_TEST__ */
const PLUS_TEST = typeof __ILOV3U_PLUS_TEST__ !== "undefined" && __ILOV3U_PLUS_TEST__ === true;

export const NOTES = Object.freeze({
  [BUY.pending]: "waiting for approval. plus turns on as soon as it’s approved.",
  [BUY.offline]: "no connection right now. try again in a moment?",
  [BUY.already]: "this Apple ID already has plus. try restore purchases.",
  [BUY.failed]: "that didn’t go through, and nothing was charged. try again?",
  none: "no purchases found on this Apple ID",
  loading: "the plans didn’t load. check your connection and try again.",
});

/** `onBought({ restore })`: plus is on (the welcome follows). `onClose`: back to where they were. */
export default function Paywall({ userId, onClose, onBought }) {
  const plus = usePlus();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const page = useRef(null);
  const store = useRef(null);
  const [cards, setCards] = useState(null);
  const [note, setNote] = useState("");
  const chosen = useRef("year");
  const busy = useRef(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const s = await theStore({ key: plus.data.storeKey, userId, plusTest: PLUS_TEST });
      store.current = s;
      await s.logIn(userId).catch(() => {});
      const offering = await s.offering();
      const eligibility = await s.eligibility();
      if (live) setCards(planCards(offering?.packages ?? [], eligibility));
    })().catch(() => {
      if (live) {
        setCards([]);
        setNote(NOTES.loading);
      }
    });
    return () => {
      live = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The page is drawn once (it builds as it arrives); a plan picked changes only its own parts.
  const html = useMemo(() => (cards?.length ? paywallHTML(cards, "year") : null), [cards]);
  useEffect(() => {
    if (!page.current || !html) return;
    renumber(page.current);
  }, [html]);

  const pick = (period) => {
    chosen.current = period;
    const card = cards.find((c) => c.period === period);
    const root = page.current;
    root.querySelectorAll(".plan").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.plan === period)));
    const tl = root.querySelector(".timeline");
    const steps = timeline(card);
    tl.hidden = steps.length === 0;
    tl.innerHTML = steps.map((s, n) => `<div class="tl ${n === 0 ? "now" : ""}"><span class="nd">${GLYPH.ic(["spark", "bell", "heart"][n])}</span><b>${escape(s.when)}</b><small>${escape(s.what)}</small></div>`).join("");
    root.querySelector(".fine").textContent = smallPrint(card);
    haptic("selection");
  };

  const settle = async () => {
    await queryClient.invalidateQueries({ queryKey: plusKey });
    return queryClient.getQueryData(plusKey);
  };

  const buy = async () => {
    if (busy.current || !store.current) return;
    const card = cards.find((c) => c.period === chosen.current) ?? cards[0];
    if (!card) return;
    busy.current = true;
    const button = page.current.querySelector(".js-buy");
    button.setAttribute("aria-busy", "true");
    setNote("");
    try {
      const outcome = await store.current.buy(card.pack).catch(() => BUY.failed);
      if (outcome === BUY.done) {
        haptic("success");
        await settle();
        onBought({ restore: false });
      } else if (outcome !== BUY.cancelled) setNote(NOTES[outcome] ?? NOTES[BUY.failed]);
    } finally {
      busy.current = false;
      button?.removeAttribute("aria-busy");
    }
  };

  const restore = async () => {
    if (busy.current || !store.current) return;
    busy.current = true;
    setNote("");
    try {
      const found = await store.current.restore().catch(() => false);
      if (found) {
        await settle();
        onBought({ restore: true });
      } else setNote(NOTES.none);
    } finally {
      busy.current = false;
    }
  };

  const onClick = (event) => {
    const el = event.target.closest("button");
    if (!el) return;
    if (el.classList.contains("plan")) return pick(el.dataset.plan);
    if (el.classList.contains("js-buy")) return void buy();
    if (el.classList.contains("js-free")) return onClose();
    if (el.classList.contains("js-link")) {
      if (el.dataset.link === "restore purchases") return void restore();
      onClose();
      navigate("/world/me/legal");
    }
  };

  return (
    <Frame
      label="ilov3u plus"
      top={
        <header className="topbar">
          <div className="top-left">
            <button type="button" className="icon-btn close" aria-label="close, continue with free" onClick={onClose}>
              <CloseIcon />
            </button>
          </div>
        </header>
      }
      foot={
        <p className="plus-note" role="status" hidden={!note}>
          {note}
        </p>
      }
    >
      <div className="track">{html && <div ref={page} className="plus-page-host" onClick={onClick} dangerouslySetInnerHTML={{ __html: html.replace('class="page page-plan"', 'class="page page-plan b is-active is-here" data-state="active"') }} />}</div>
    </Frame>
  );
}
