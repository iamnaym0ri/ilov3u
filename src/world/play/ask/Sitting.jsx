// A sitting with the cards (round 14): one big card at a time on a cloth, over the page it was opened from. A card is dealt off the
// deck and turned up; one tap, or a few words, and it's answered. Has the other one answered too, it turns over and both lie there.
// If not, it goes to their pile in the corner and the next one comes: nobody ever waits for anybody. Leaving halfway loses nothing,
// every answer is saved as it's given. What's said and to whom is ../../../lib/useAsk.js; the cards' two sides are CardFace.jsx.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { haptic } from "../../../lib/native.js";
import { usePartnerPresence } from "../../../lib/presence.js";
import { picturesAhead } from "../../../lib/askPictures.js";
import { seeAsk, useHeartAsk, useSitting } from "../../../lib/useAsk.js";
import { prefersLessMotion } from "../../../shared/effects.js";
import { useNight } from "../../sketchbook/art.jsx";
import { burst, fly, stillness } from "../games/_solo/motion.js";
import { Answers, Front } from "./CardFace.jsx";
import { DECKS, HOW, asked, toned } from "./sets.js";
import { knewOf, sumUp } from "./sum.js";
import SumUp from "./SumUp.jsx";
import { useKeep } from "./useKeep.js";
import { Back, Before, Close, Go, Heart, Keep, Who, useTwo } from "./parts.jsx";

const SIZE = 10;
const LAND = 300; // my half has reached what I chose
const LOOK = 950; // and is seen there, before the card goes to their pile
const HOLD = 6500; // and as long where the other one has the app open and may be at the same card
const AWAY = 420; // a card on its way off the table
const EXIT = 240;

const swipeBack = (on) => {
  try { window.webkit?.messageHandlers?.appSwipeBack?.postMessage(on); } catch { /* (a build without it) */ }
};

/** `set`: a deck, "mix", "waiting" (what waits for me) or "news" (both are in and I haven't looked). `onClose()`. */
export default function Sitting({ set, aloud = false, onClose, leaving = false }) {
  const panel = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const html = document.documentElement, previous = document.activeElement;
    html.classList.add("game-sheet-open");
    swipeBack(false);
    panel.current?.focus({ preventScroll: true });
    const key = (event) => event.key === "Escape" && close.current?.();
    document.addEventListener("keydown", key);
    return () => {
      html.classList.remove("game-sheet-open");
      swipeBack(true);
      document.removeEventListener("keydown", key);
      previous?.focus?.({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <div ref={panel} className="qa-sit qa-cloth" data-leaving={leaving || undefined} role="dialog" aria-modal="true" aria-label={`questions, ${(DECKS[set] ?? DECKS.mix).name}`} tabIndex={-1}>
      <Table set={set} aloud={aloud} onClose={onClose} />
    </div>,
    document.body,
  );
}

function Table({ set, aloud, onClose }) {
  const two = useTwo(), dark = useNight();
  const sit = useSitting({ set, size: SIZE, aloud });
  const { ready, cards, at, done, here } = sit;
  const card = cards[at] ?? null;
  const [gone, setGone] = useState(null); // the card on its way off: { card, how, n }
  const [came, setCame] = useState("deck"); // where this one came from: "deck", or "pile" (one goes back to it)
  const [round, setRound] = useState(0);
  const pile = useRef(null), table = useRef(null), live = useRef(sit);
  const [turned, setTurned] = useState(() => new Set()); // the cards whose other side they’ve seen in this sitting
  const from = useRef(null); // where they were when they went back to look at one
  const alone = useRef(false); // a card has waited here for the other one, and they didn’t come
  live.current = sit;
  const [shape, setShape] = useState(null); // how large the cards are, for the picture on their backs
  useEffect(() => () => live.current.leave?.(), []);
  const waits = useMemo(() => cards.filter((one) => one.mine && !one.open && !one.gone).length, [cards]);

  const go = useCallback((to, how) => {
    const { at: now, cards: all } = live.current;
    if (to === now) return;
    setGone(all[now] ? { card: all[now], how, n: now } : null); // (back from the summing-up: no card goes away)
    setCame(to < now ? "pile" : "deck");
    live.current.go(to);
  }, []);
  const next = useCallback((how) => {
    const { at: now, cards: all } = live.current, to = Math.max(now + 1, from.current ?? 0);
    from.current = null;
    go(to, how ?? (all[now]?.open ? "done" : "wait"));
  }, [go]);
  // One of those they’ve left behind has been answered by the other one meanwhile: back to it, and then on from here.
  const behind = cards.findIndex((one, i) => i < at && one.open && !turned.has(one.key));
  const look = behind < 0 ? null : () => { from.current = Math.max(at, from.current ?? 0); go(behind, "back"); };
  const turn = useCallback((key) => setTurned((was) => (was.has(key) ? was : new Set(was).add(key))), []);
  useEffect(() => {
    if (!gone) return undefined;
    const timer = setTimeout(() => setGone(null), AWAY + 60);
    return () => clearTimeout(timer);
  }, [gone]);
  // Where their pile is, for the cards that go there.
  useLayoutEffect(() => {
    const measure = () => {
      const [a, b] = [table.current?.getBoundingClientRect(), pile.current?.getBoundingClientRect()];
      if (!a || !b) return;
      const lies = table.current.querySelector(".qa-fly");
      if (lies?.offsetWidth) setShape((was) => { const tall = Math.round((40 * lies.offsetHeight) / lies.offsetWidth) * 3; return was?.width === lies.offsetWidth && was.tall === tall ? was : { width: lies.offsetWidth, tall }; });
      table.current.style.setProperty("--qa-pile-x", `${Math.round(b.left + b.width / 2 - a.left - a.width / 2)}px`);
      table.current.style.setProperty("--qa-pile-y", `${Math.round(b.top + b.height / 2 - a.top - a.height / 2)}px`);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [done]);
  // (The pictures of the cards to come, while there's time.)
  useEffect(() => void picturesAhead(cards.slice(at).map((one) => one.question)), [cards, at]);
  const sum = useMemo(() => sumUp(cards), [cards]);
  const again = () => {
    haptic("light");
    setGone(null), setCame("deck"), setRound((n) => n + 1);
    sit.leave?.();
    sit.more();
  };
  useEffect(() => { if (done) sit.leave?.(); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const tone = card?.set ?? (DECKS[set] ? set : "mix"), under = cards[at + 1]?.set;
  return (
    <>
      <header className="qa-bar">
        <button type="button" className="qa-bar__close" aria-label="close" onClick={onClose}><Close /></button>
        <span className="qa-pips" role="img" aria-label={done ? "all cards seen" : `card ${at + 1} of ${cards.length}`}>
          {cards.map((one, i) => <i key={one.key} data-mark={sum.marks[i]} data-now={i === at || undefined} />)}
        </span>
        <span className="qa-them" ref={pile} data-here={here || undefined}>
          <Who one={two.them} size={34} ring={false} />
          {waits > 0 && <i aria-hidden="true" />}{waits > 2 && <i aria-hidden="true" />}
          <span className="sr-only">{`${two.them.name}${here ? " is here too" : ""}${waits ? `, ${waits} waiting for them` : ""}`}</span>
        </span>
      </header>
      <main className="qa-table" ref={table} style={toned(tone)}>
        {!done && under && <span className="qa-deck" aria-hidden="true" style={toned(under)}>{cards.length - at > 2 && <i />}{shape && <Back set={under} dark={dark} {...shape} className="qa-back" />}</span>}
        {gone && <div className="qa-fly" data-off={gone.how} key={`off-${round}-${gone.n}-${gone.card.key}`} aria-hidden="true" inert><Still card={gone.card} two={two} aloud={aloud} /></div>}
        {card && !done && <Dealt key={`${round}-${card.key}`} card={card} came={came} two={two} dark={dark} shape={shape} aloud={aloud} sit={sit} first={at === 0 && !gone} onNext={next} onTurned={turn} onLook={look} alone={alone} onBefore={at > 0 ? () => go(at - 1, "back") : null} />}
        {ready && done && <SumUp key={`sum-${round}`} sum={sum} onLook={look} cards={cards} two={two} set={set} aloud={aloud} onMore={again} onClose={onClose} />}
      </main>
    </>
  );
}

/** A card as it lay, on its way off the table. */
const Still = ({ card, two, aloud }) => <div className="qa-card" data-turned={card.open || undefined}><div className="qa-side-up">{card.open ? <Answers card={card} two={two} as="p" /> : <Front card={card} two={two} aloud={aloud} onAnswer={() => {}} as="p" />}</div></div>;

/** The card in front of them, and the buttons under it. */
function Dealt({ card, came, two, dark, shape, aloud, sit, first, alone, onNext, onTurned, onLook, onBefore }) {
  const box = useRef(null), timers = useRef([]), fresh = useRef(false), seat = useRef(null);
  const heart = useHeartAsk(), keep = useKeep();
  const [turned, setTurned] = useState(false);
  const [nod, setNod] = useState(0);
  const there = usePartnerPresence() === "active";
  const [dealt, setDealt] = useState(false); // (until then the other side of it is the deck's back)
  const less = prefersLessMotion();
  const seen = useRef(null); // (theirs may come in while mine is on its way off)
  seen.current = { ...card, here: sit.here };
  const thinking = sit.here && Boolean(card.mine) && !card.theirs && !card.gone;
  const later = (ms, run) => timers.current.push(setTimeout(run, less ? Math.min(ms, 60) : ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { const t = setTimeout(() => setDealt(true), less ? 0 : 440); return () => clearTimeout(t); }, [less]);
  useEffect(() => { haptic("light"); }, []);

  // Both are in: it turns over. At once when I was the second; a breath later when theirs comes in while I look; and a card that was
  // open before I came (the news) shows its question first.
  useEffect(() => {
    if (!card.open || turned || !dealt) return undefined;
    const t = setTimeout(() => setTurned(true), less ? 0 : fresh.current ? (HOW[card.set] === "words" ? 80 : LAND) : first || !card.mine ? 700 : 520);
    return () => clearTimeout(t);
  }, [card.open, turned, dealt]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!turned) return undefined;
    seeAsk([card.key]);
    onTurned(card.key);
    const t = setTimeout(() => meet(box.current, HOW[card.set] !== "see" ? card.same : knewOf(card).me && knewOf(card).them), less ? 0 : card.same ? 800 : 400); // (the two halves are together then)
    return () => clearTimeout(t);
  }, [turned]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = (body, node) => {
    if (card.gone) return void (haptic("light"), setNod((n) => n + 1));
    if (card.open) return;
    fresh.current = true;
    const tapped = body.pick || HOW[card.set] === "see";
    haptic(tapped ? "medium" : "success");
    seat.current = node ? box.current?.querySelector(".qa-side-up .qa-seat .qa-half[data-on][data-whose=me], .qa-side-up [data-given] .qa-half")?.getBoundingClientRect() : null;
    timers.current.forEach(clearTimeout);
    sit.answer(card.key, body);
    // Nobody there to wait for: it goes to their pile by itself. (With them here it stays until it turns, or until "next".)
    // Has the other one the app open, they may be sitting at this very card: the first one waits a little for them.
    const stay = there && !alone.current;
    if (!card.theirs && !sit.here) later(stay ? HOLD : tapped ? LOOK : 620, () => { if (seen.current.theirs || seen.current.here) return; alone.current = true; onNext("wait"); });
  };
  // My half of the heart goes over to what I chose.
  useLayoutEffect(() => {
    const [from, half] = [seat.current, box.current?.querySelector(".qa-side-up [data-given] .qa-half")];
    seat.current = null;
    if (from && half) fly(half, from, half.getBoundingClientRect(), { arc: 22, ms: LAND, scale: [0.9, 1] });
  }, [card.mine?.pick]);
  const on = () => {
    haptic("light");
    timers.current.forEach(clearTimeout);
    if (card.mine && !card.theirs && !sit.here) alone.current = true; // (they don't want to wait)
    onNext();
  };
  const open = turned && card.open;
  // What's under the card. In the moment before it turns over nothing changes there.
  const foot = useRef("none");
  if (!card.open) foot.current = card.mine || card.gone ? "wait" : "ask";
  const waiting = foot.current === "wait";
  return (
    <>
      <div className="qa-fly" data-on={came} ref={box}>
        <div className="qa-card" data-turned={open || undefined} data-dealt={dealt || undefined} data-came={came}>
          <div className="qa-side-up" inert={open || undefined} aria-hidden={open || undefined}>
            <Front card={card} two={two} aloud={aloud} thinking={thinking} nod={nod} onAnswer={answer} />
          </div>
          <div className="qa-side-down" inert={!open || undefined} aria-hidden={!open || undefined}>
            {dealt || came === "pile" ? (card.open ? <Answers card={card} two={two} /> : <span className="qa-face" />) : shape && <Back set={card.set} dark={dark} {...shape} className="qa-back" />}
          </div>
        </div>
      </div>
      <footer className="qa-foot" data-state={open ? "open" : waiting ? "wait" : "ask"} data-aloud={aloud || undefined}>
        {open ? (
          <>
            <button type="button" className="qa-round qa-round--heart" aria-pressed={Boolean(card.theirs?.hearted)} aria-label={`heart ${two.them.short}’s answer`} onClick={() => (haptic("light"), heart.mutate({ card, on: !card.theirs?.hearted }))}><Heart /></button>
            <button type="button" className="qa-round qa-round--keep" aria-pressed={card.kept} aria-label={card.kept ? "kept in our memories. take it out again" : "keep it in our memories"} onClick={() => keep(card, !card.kept)}><Keep />{card.kept ? "kept" : "keep"}</button>
            <button type="button" className="qa-next" onClick={on}>next<Go /></button>
          </>
        ) : (
          <>
            {onLook ? <button type="button" className="qa-quiet qa-quiet--look" aria-label={`${two.them.name} has answered one you went past. turn it over`} onClick={() => (haptic("light"), onLook())}><Heart size={17} /><span>{two.them.short} answered</span></button> : onBefore ? <button type="button" className="qa-quiet" onClick={() => (haptic("light"), onBefore())}><Before />before</button> : <span />}
            {waiting ? (
              <button type="button" className="qa-next" onClick={on}>next<Go /></button>
            ) : (
              <>
                {foot.current === "ask" && <button type="button" className="qa-quiet" onClick={() => card.open || (haptic("light"), sit.skip(card.key), onNext("skip"))}>not this one</button>}
                {aloud && <button type="button" className="qa-next" onClick={() => (haptic("light"), sit.said(card.key), onNext("done"))}>next<Go /></button>}
              </>
            )}
          </>
        )}
      </footer>
      <p className="sr-only" aria-live="assertive">{open ? `both answers are open. ${asked(card.question)}` : ""}</p>
    </>
  );
}

// ---------------------------------------------------------------- the halves
/** Turned: the two halves have come to lie. Meant the same? Then they're one heart, and it beats. */
function meet(box, alike) {
  if (alike === null || !box) return void haptic("success");
  haptic(alike ? "success" : "light");
  const spot = alike && !stillness() && box.querySelector(".qa-side-down :is(.qa-whole, .qa-four)");
  if (!spot) return;
  const [a, b] = [box.getBoundingClientRect(), spot.getBoundingClientRect()];
  burst(box, b.left + b.width / 2 - a.left, b.top + b.height / 2 - a.top, { count: 7, kinds: ["heart"], far: 58, size: 14, delay: 60 });
}
