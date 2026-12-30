import { useLayoutEffect, useRef, useState } from "react";
import { EndCard, Little, useBests } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, hop, land, nope, spring, squash, stillness, swell } from "../../_solo/motion.js";
import { Roll, useShow } from "../../_solo/show.jsx";
import { LuckGame } from "../_kit/parts.jsx";
import { useLuck } from "../_kit/hooks.js";
import { play } from "../_kit/sound.js";
import { keepRound, keptRound } from "../_kit/keep.js";
import { chances, guessTurn, newDeck, newGame } from "./logic.js";
import { CardBack, CardFace, Room } from "./art.jsx";
import "./cards.css";

// Lilac cards, on a card table in the evening. Their little one deals: the next card is thrown off the pile, turns over in the air and
// comes down beside the last one; then it's put on the heap. The ten hearts along the table are the streak (5 and 10 earn a sticker).

const STEPS = [
  "will the next card be higher or lower? each button says how many of the cards left would make you right.",
  "the same number counts as right, too.",
  "keep it going: 5 in a row and 10 in a row earn a sticker.",
];
const SUIT_NAMES = { heart: "hearts", star: "stars", moon: "moons", flower: "flowers" };
const RIGHT = ["yes!", "lucky you", "spot on", "you read its mind", "ooh, nice"];
const WRONG = ["aw, not that one", "cheeky card", "so close"];
/** How long a card is in the air, and how long both lie there to be looked at. */
const FLIGHT = 560;
const LOOK = 620;
/** A streak that's worth a card of its own when it ends. */
const WORTH = 3;

const tilt = (n) => (((n * 37) % 7) - 3) * 0.9;

export default function CardsGame({ onFinish }) {
  const luck = useLuck();
  const [game, setGame] = useState(() => keptRound("cards", (kept) => Array.isArray(kept.deck) && kept.current?.id && Number.isInteger(kept.streak)) ?? newGame());
  // What lies on the table: the heap (the last few) and, for a moment, the new card beside it.
  const [heap, setHeap] = useState(() => [{ key: game.turns, card: game.current }]);
  const [fresh, setFresh] = useState(null); // { key, card, result }
  const [flying, setFlying] = useState(false);
  const [streak, setStreak] = useState(game.streak);
  const [line, setLine] = useState({ at: 0, text: "higher or lower?" });
  const [end, setEnd] = useState(null); // { streak, best }
  const { mine } = useBests("cards");
  const best = Math.max(luck.data?.best?.cards ?? 0, mine ?? 0);
  const known = useRef(0);
  known.current = Math.max(known.current, best);
  const stage = useRef(null);
  const pile = useRef(null);
  const row = useRef(null);
  const dealer = useRef(null);
  const me = useRef(null);
  const show = useShow();
  const say = (text) => setLine((now) => ({ at: now.at + 1, text }));

  // Everything is on the table at once; only the first card is still being put down.
  const first = useRef(null);
  useLayoutEffect(() => {
    land(first.current, { high: 40, lean: -6, delay: 80, hit: () => feel("set", 0, { quiet: true }) });
  }, []);

  /** The new card goes onto the heap (CSS carries it over, it only lifts a little). */
  const put = (one) => {
    setFresh(null);
    setHeap((now) => [...now.slice(-3), { key: one.key, card: one.card }]);
    hop(stage.current?.querySelector(`[data-card="${one.key}"]`), { high: 12 });
  };

  const guess = (choice) => {
    if (flying || end) return;
    if (fresh) put(fresh);
    const next = guessTurn(game, choice);
    // Kept as it's thrown, before it turns: closed now, it comes back after this guess.
    keepRound("cards", next);
    setGame(next);
    setFlying(true);
    const one = { key: next.turns, card: next.current };
    setFresh(one);
    feel("lift");
    play("flip");
    hop(dealer.current, { high: 7 });
    show(async (rest) => {
      await rest(FLIGHT);
      const { result, streakBefore } = next.last;
      setFresh({ ...one, result });
      setFlying(false);
      const node = stage.current?.querySelector(`[data-card="${one.key}"]`);
      const old = game.streak;
      setStreak(next.streak);
      if (result === "wrong") {
        play("soft");
        feel("nope");
        nope(node);
        squash(me.current, { hard: 0.8 });
        say(WRONG[next.turns % WRONG.length]);
        // The hearts go out one after the other, the last one first.
        const hearts = [...(row.current?.children ?? [])].slice(0, ((old - 1) % 10) + 1).reverse();
        hearts.forEach((heart, i) => spring(heart, { scale: 1.12 }, {}, { kind: "soft", delay: i * 45 }));
        const record = streakBefore > known.current;
        known.current = Math.max(known.current, streakBefore);
        if (streakBefore > 0) onFinish?.({ streak: streakBefore });
        if (streakBefore >= WORTH) {
          await rest(760);
          put({ ...one, result });
          if (record) feel("win");
          return setEnd({ streak: streakBefore, best: record });
        }
      } else {
        feel("right", Math.min(7, next.streak - 1));
        swell(node, { much: 0.05 });
        hop(me.current, { high: next.streak % 5 === 0 ? 26 : 13 });
        say(result === "same" ? "the same! that counts" : RIGHT[next.turns % RIGHT.length]);
        const heart = row.current?.children[(next.streak - 1) % 10];
        if (heart) {
          land(heart, { high: 26, hard: 1.2 });
          if (next.streak % 5 === 0) {
            const [a, b] = [heart.getBoundingClientRect(), stage.current.getBoundingClientRect()];
            feel("win");
            hop(dealer.current, { high: 20, delay: 90 });
            burst(stage.current, a.left - b.left + a.width / 2, a.top - b.top + a.height / 2, { count: next.streak % 10 === 0 ? 12 : 8, kinds: ["heart", "star"], far: 74, size: 18, delay: 160 });
          }
        }
      }
      await rest(LOOK);
      put({ ...one, result });
      if (next.fresh) {
        say("a fresh deck, shuffled for you");
        land(pile.current, { high: 40 });
      }
    });
  };

  // The throw itself: off the pile, up in a bow, over once, down with its own weight.
  useLayoutEffect(() => {
    if (!fresh || fresh.result || stillness()) return;
    const node = stage.current.querySelector(`[data-card="${fresh.key}"]`);
    const [a, b] = [pile.current.getBoundingClientRect(), node.getBoundingClientRect()];
    const [dx, dy, small] = [a.left + a.width / 2 - b.left - b.width / 2, a.top + a.height / 2 - b.top - b.height / 2, a.width / b.width];
    const n = Math.round((FLIGHT / 1000) * 60);
    const way = [];
    const turn = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const e = t < 0.62 ? 0.5 - 0.5 * Math.cos((t / 0.62) * Math.PI) : 1; // (over there by two thirds, then it only comes down)
      const up = t < 0.62 ? Math.sin((t / 0.62) * 1.5708) : 1 - ((t - 0.62) / 0.38) ** 2;
      way.push({ translate: `${(dx * (1 - e)).toFixed(2)}px ${(dy * (1 - e) - 46 * up).toFixed(2)}px`, scale: ((small + (1 - small) * e) * (1 + 0.1 * up)).toFixed(4), rotate: `${(-7 * Math.sin(t * Math.PI)).toFixed(2)}deg` });
      const o = Math.max(0, Math.min(1, (t - 0.12) / 0.64));
      turn.push({ rotate: `y ${(180 * (1 - (o < 0.5 ? 2 * o * o : 1 - 2 * (1 - o) * (1 - o)))).toFixed(2)}deg` });
    }
    for (const s of [1.035, 1.02, 0.994, 1]) way.push({ translate: "0 0", scale: `${s} ${(2 - s).toFixed(3)}`, rotate: "0deg" });
    node.animate(way, { duration: (way.length * 1000) / 60 });
    node.firstElementChild.animate(turn, { duration: ((n + 1) * 1000) / 60 });
  }, [fresh?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  const showing = fresh?.result ? fresh : null;
  const left = game.deck.length;
  // What's still in the deck (a fresh deck when it's empty): a same number counts as right either way.
  // (While a card is in the air the buttons still say what they said, so they don't give it away.)
  const odds = useRef(null);
  if (!odds.current || !flying) odds.current = chances(game.current, left ? game.deck : newDeck(Math.random, game.current));
  const { higher, lower, same } = odds.current;
  const total = higher + lower + same;
  const lit = streak ? ((streak - 1) % 10) + 1 : 0;

  return (
    <LuckGame
      game="cards"
      ground="lilac"
      aria-label="lilac cards, higher or lower"
      steps={STEPS}
      best={Math.max(best, known.current)}
      say={(n) => `${n} in a row`}
      status={
        <span aria-label={`streak ${streak}`}>
          <b>
            <Roll value={streak} />
          </b>{" "}
          <small>in a row</small>
        </span>
      }
    >
      <Room />
      <div ref={stage} className="solo-col cards">
        <div className="cards-far" aria-hidden="true">
          <i ref={me}>
            <Little who="me" size={82} mood={showing && showing.result !== "wrong" ? "happy" : "awake"} sit />
          </i>
          <i ref={dealer}>
            <Little who="them" size={82} mood={showing && showing.result !== "wrong" ? "happy" : "awake"} sit flip />
          </i>
        </div>
        <div className="cards-table">
          <svg className="cards-rim" viewBox="0 0 414 60" preserveAspectRatio="none" aria-hidden="true">
            <path className="cards-rim__wood" d="M-6 66V40Q207-20 420 40V66Z" />
            <path className="cards-rim__cloth" d="M-6 66V54Q207-5 420 54V66Z" />
          </svg>
          <svg className="cards-seam" viewBox="0 0 414 60" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-6 66Q207 6 420 66" />
          </svg>
          <div className="cards-pile" ref={pile} data-left={Math.min(4, Math.ceil(left / 13))}>
            <CardBack />
            <small>{left ? `${left} left` : "a new deck"}</small>
          </div>
          <div className="cards-spots">
            <span className="cards-spot" aria-hidden="true" />
            <span className="cards-spot" aria-hidden="true" />
            {[...heap.map((one) => ({ ...one, on: "heap" })), ...(fresh ? [{ ...fresh, on: "new" }] : [])].map((one, i, all) => (
              <div key={one.key} ref={i === 0 ? first : undefined} className="cards-one" data-card={one.key} data-on={one.on} aria-hidden={i < all.length - (fresh ? 2 : 1) || undefined} style={{ "--tilt": `${tilt(one.key)}deg` }}>
                <div className="cards-turn">
                  <CardFace card={one.card} />
                  {one.on === "new" && <CardBack />}
                </div>
              </div>
            ))}
          </div>
          <p className="cards-line" role="status" aria-live="polite">
            {showing && <span className="luck-sr">{`${showing.card.rank} of ${SUIT_NAMES[showing.card.suit]}. `}</span>}
            <span key={line.at}>{line.text}</span>
          </p>
          <div className="cards-streak" ref={row} aria-hidden="true" data-gold={streak > 10 || undefined}>
            {Array.from({ length: 10 }, (_, i) => (
              <svg key={i} viewBox="0 0 24 24" data-lit={i < lit || undefined} data-big={i % 5 === 4 || undefined}>
                <path d="M12 21S3 14.800 3 8.600A4.700 4.700 0 0 1 12 6.400a4.700 4.700 0 0 1 9 2.200C21 14.800 12 21 12 21Z" />
              </svg>
            ))}
          </div>
          <div className="cards-keys">
            <button type="button" className="cards-key" onClick={() => guess("higher")} disabled={flying}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 20V4.500M5 11.500l7-7 7 7" />
              </svg>
              <span>
                higher<small>{higher + same} of {total}</small>
              </span>
            </button>
            <button type="button" className="cards-key" onClick={() => guess("lower")} disabled={flying}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 4v15.500M5 12.500l7 7 7-7" />
              </svg>
              <span>
                lower<small>{lower + same} of {total}</small>
              </span>
            </button>
          </div>
        </div>
      </div>
      <EndCard open={Boolean(end)} game="cards" count={end?.streak ?? 0} unit="in a row" best={end?.best} local={Math.max(best, known.current)} say={(n) => `${n} in a row`} line={end && (end.best ? undefined : "the cards were cheeky")} onAgain={() => (feel("gone"), setEnd(null), say("higher or lower?"))} />
    </LuckGame>
  );
}
