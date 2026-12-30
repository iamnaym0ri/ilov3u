import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FREEZE_MS, GRACE_MS, SYMBOLS } from "../../../../../../shared/duo/one-in-common.js";
import { feel } from "../../../games/_solo/feel.js";
import { burst } from "../../../games/_solo/motion.js";
import { PaintedIn } from "../../../games/_solo/paint.jsx";
import { play, unlockAudio } from "../../../games/luck/_kit/sound.js";
import { Face, Mark, useFaces } from "../../Players.jsx";
import Waiting from "../_live/Waiting.jsx";
import { useFibre } from "../_tables/paper.jsx";
import { reducedMotion, useMoveQueue, useNow, useReached, useToLocal } from "../_live/live.js";
import { Countdown, Link } from "./Bits.jsx";
import Card from "./Card.jsx";
import { StackArt } from "./china.jsx";
import Results from "./Results.jsx";

// The race (both here, live). Each of you holds a card; one sits in the middle. The first right tap
// the server sees takes the middle card, unless the other one, a moment behind on the network, saw it
// and tapped sooner on their own phone (each tap says how long the card had been showing; the server
// keeps a short grace window). Then a "who got it" moment: the picture glows (a red thread ties it to mine), the plate goes to
// whoever got it, and the next card turns over for both at the same server moment. A wrong tap is a
// one-second freeze (timed by the server). If one of you drops away, the race pauses on both phones,
// and the card turns over afresh when you're both back.

const GLOW_MS = 600;
const FLY_MS = 420;

export default function Race({ duo }) {
  const { view, me, them, names, here } = duo;
  const send = useMoveQueue(duo);
  const toLocal = useToLocal(duo);
  const paper = useFibre();
  const themName = names[them] ?? "them";
  const playing = view.phase === "play";
  // This phone's own line to the server: no answer for 5 s and it shows no live card (an offline
  // phone mustn't sit with the card face up, studying it).
  const tick = useNow(duo.active && (playing || view.phase === "final"), 500);
  const lastContact = duo.lastContact?.() ?? 0;
  const offline = lastContact > 0 && tick - lastContact > 5000;
  const paused = playing && (view.pausedAt != null || !here || offline);
  // "Anything new?" while racing: often without the live connection, and now and then with it too
  // (it keeps this phone's contact, and its heartbeat, fresh). Never while you're apart.
  const { pulse, live } = duo;
  const racing = duo.active && here && (playing || view.phase === "waiting" || view.phase === "final");
  useEffect(() => {
    if (!racing || !pulse) return undefined;
    const timer = setInterval(pulse, live ? 1500 : 700);
    return () => clearInterval(timer);
  }, [racing, live, pulse]);

  // Start the moment you're both here: either phone says "go" (the server checks you both are).
  const goSent = useRef(false);
  const [goTries, setGoTries] = useState(0);
  useEffect(() => {
    if (view.phase !== "waiting" || !here || !duo.active || goSent.current) return undefined;
    const timer = setTimeout(async () => {
      goSent.current = true;
      const next = await send({ type: "go" }, { quiet: true });
      if (!next)
        setTimeout(() => {
          goSent.current = false;
          setGoTries((n) => n + 1);
        }, 1500);
    }, 900);
    return () => clearTimeout(timer);
  }, [view.phase, here, duo.active, send, goTries]);

  // Pausing and picking up again, on the server too: left alone, say so; both back, a fresh card. Each
  // keeps trying (every 1.5 s) until the server's state shows it took.
  const [pauseTries, setPauseTries] = useState(0);
  useEffect(() => {
    if (!playing || here || !duo.active || view.pausedAt != null) return undefined;
    let cancelled = false;
    send({ type: "pause" }, { quiet: true }).then((next) => !cancelled && !next && setTimeout(() => !cancelled && setPauseTries((n) => n + 1), 1500));
    return () => {
      cancelled = true;
    };
  }, [playing, here, duo.active, view.pausedAt, send, pauseTries]);
  const [resumeTries, setResumeTries] = useState(0);
  useEffect(() => {
    if (!playing || !here || offline || !duo.active || view.pausedAt == null) return undefined;
    let cancelled = false;
    send({ type: "resume" }, { quiet: true }).then((next) => !cancelled && !next && setTimeout(() => !cancelled && setResumeTries((n) => n + 1), 1500));
    return () => {
      cancelled = true;
    };
  }, [playing, here, offline, duo.active, view.pausedAt, send, resumeTries]);

  // When the middle card opens, on this phone's clock (the server's time, as this phone knows it).
  const goAt = playing ? toLocal(view.goAt) : null;
  const open = useReached(goAt) && playing && !paused;
  const firstCard = view.round === 1 && !view.log.length;
  useEffect(() => {
    if (!open) return;
    play("flip");
    if (firstCard) feel("set");
  }, [open, firstCard, view.round]);

  // The last card's grace window: then either phone settles it, trying again every half second
  // (a refusal, a dropped answer) until the race is over.
  const settleAt = view.phase === "final" ? toLocal(view.settleAt) : null;
  useEffect(() => {
    if (settleAt == null || !duo.active) return undefined;
    let timer = 0;
    const attempt = () => {
      send({ type: "settle" }, { quiet: true });
      timer = setTimeout(attempt, 500);
    };
    timer = setTimeout(attempt, Math.max(0, settleAt - Date.now()) + 40);
    return () => clearTimeout(timer);
  }, [settleAt, duo.active, send]);

  // Taps: right ones wait for the server; a wrong one freezes this phone for a second, on the
  // server's stamp once it answers (so a right tap just after the freeze isn't turned away).
  const [tapped, setTapped] = useState(null); // { round, symbol, right }
  const tappedRef = useRef(null);
  tappedRef.current = tapped;
  const viewRef = useRef(view);
  viewRef.current = view;
  const [frozenUntil, setFrozenUntil] = useState(0);
  const serverFrozen = view.frozen?.[me] ?? 0;
  useEffect(() => {
    if (serverFrozen) setFrozenUntil(toLocal(serverFrozen));
  }, [serverFrozen]); // eslint-disable-line react-hooks/exhaustive-deps
  const thawed = useReached(frozenUntil || null);
  const frozen = !thawed;

  // When this phone actually showed the current card (each tap says how long it had been up).
  const shown = useRef({ key: "", at: 0 });

  const got = (mine) => {
    feel(mine ? "right" : "gone", view.taken?.[me] ?? 0, { quiet: !mine });
    if (!mine) play("whoosh");
  };
  // "Who got it": a new entry in the log since last time (or the same card changing hands within
  // the grace window, when the other one was quicker on their own phone).
  const [moment, setMoment] = useState(null);
  const finalFlight = useRef(false);
  const lastKey = useRef(view.last ? `${view.last.round}:${view.last.by}` : "");
  const heldBefore = useRef(view.hands?.[me] ?? null);
  // (Before paint, so the new board never flashes before its moment.)
  useLayoutEffect(() => {
    const last = view.last;
    const key = last ? `${last.round}:${last.by}` : "";
    if (!last || key === lastKey.current) {
      heldBefore.current = view.hands?.[me] ?? null;
      return;
    }
    const swapped = Boolean(last.swapped) && lastKey.current.startsWith(`${last.round}:`);
    lastKey.current = key;
    const mine = last.by === me;
    const close = !mine && tappedRef.current?.round === last.round && tappedRef.current.right;
    const ahead = view.goAt == null ? GLOW_MS + FLY_MS : toLocal(view.goAt) - Date.now();
    const quick = swapped || ahead < GLOW_MS + FLY_MS - 150 || reducedMotion();
    // The last card's flight holds the result back (a ref, so this commit's reveal check sees it).
    finalFlight.current = view.phase !== "play" && !quick;
    // Your own take waits out the grace window before it celebrates (a swap mustn't reverse a cheer).
    const settled = toLocal(last.at + GRACE_MS) - Date.now();
    const hold = mine && !swapped && settled > 0;
    setMoment({ ...last, card: view.hands[last.by], before: heldBefore.current, close, swapped, stage: hold ? "hold" : quick ? "flash" : "glow", holdMs: Math.min(GRACE_MS, Math.max(0, settled)) });
    heldBefore.current = view.hands[me];
    if (!hold) got(mine);
  }, [view.last?.round, view.last?.by]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!moment) return undefined;
    if (moment.stage === "hold") {
      const timer = setTimeout(() => {
        got(true);
        setMoment((now) => (now && now.stage === "hold" ? { ...now, stage: "glow" } : now));
      }, moment.holdMs + 20);
      return () => clearTimeout(timer);
    }
    const next = moment.stage === "glow" ? ["fly", GLOW_MS] : moment.stage === "fly" ? [null, FLY_MS] : [null, 1100];
    const timer = setTimeout(() => {
      if (!next[0]) finalFlight.current = false;
      setMoment((now) => (now && next[0] ? { ...now, stage: next[0] } : null));
    }, next[1]);
    return () => clearTimeout(timer);
  }, [moment?.stage, moment?.round, moment?.by]); // eslint-disable-line react-hooks/exhaustive-deps
  // VoiceOver: who took each card, and when the next one turns over.
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (!moment || moment.stage === "fly") return;
    const name = SYMBOLS[moment.symbol]?.name ?? "it";
    const score = `you ${view.taken[me]}, ${themName} ${view.taken[them]}`;
    setSaid(moment.by === me ? `you got it, the ${name}. ${score}` : `${themName} got it, the ${name}${moment.close ? ", by a hair" : ""}. ${score}`);
  }, [moment?.round, moment?.by]); // eslint-disable-line react-hooks/exhaustive-deps
  // The finish: the frame holds the result (holdsReveal) until the last card has flown, then pops
  // it and celebrates on the winner's phone from their card.
  const faces = useFaces();
  const mineSlot = useRef(null);
  const origin = useRef(null);
  useLayoutEffect(() => {
    const box = mineSlot.current?.getBoundingClientRect();
    if (box) origin.current = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  });
  useEffect(() => {
    if (!duo.done || duo.revealed !== false || finalFlight.current) return;
    duo.reveal?.(origin.current);
  }, [duo.done, duo.revealed, moment?.stage]); // eslint-disable-line react-hooks/exhaustive-deps
  // A new round clears the last tap.
  useEffect(() => {
    if (tapped && tapped.round !== view.round) setTapped(null);
  }, [view.round]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mine: hearts at the picture they share, and the plate that lands in front of me is a new one.
  const table = useRef(null);
  const took = useRef(null);
  if (moment && moment.by === me) took.current = view.hands[me]?.id ?? null;
  useEffect(() => {
    if (moment?.stage !== "glow" || moment.by !== me) return;
    const box = table.current?.getBoundingClientRect(), mark = table.current?.querySelector('[data-slot="middle"] .oic-sym[data-glow]')?.getBoundingClientRect();
    if (box && mark) burst(table.current, mark.left + mark.width / 2 - box.left, mark.top + mark.height / 2 - box.top, { count: 7, kinds: [me === "a" ? "heart" : "star", "spark"], far: 62, size: 16 });
  }, [moment?.stage, moment?.round]); // eslint-disable-line react-hooks/exhaustive-deps
  // Just picked up again after a pause: a 3 · 2 · 1 and "back together ♡" before the fresh card.
  const resumedNow = view.resumed === view.round && !open;
  // The headline says "get ready" while a card is about to turn over after a count (not "tap…").
  const { say } = duo;
  const counting = playing && !open && !paused && (firstCard || resumedNow);
  useEffect(() => {
    if (!say) return undefined;
    say(counting ? (resumedNow ? "back together ♡" : "get ready… ♡") : null);
    return undefined;
  }, [counting, resumedNow, say]);
  useEffect(() => () => say?.(null), [say]);
  const middle = view.centre;
  const inMoment = moment && (moment.stage === "glow" || moment.stage === "fly" || moment.stage === "hold");
  const cheering = moment && moment.stage !== "hold";
  const showing = open && middle && !inMoment;
  // (Keyed by the card's opening too: after a pause it opens afresh, and the count starts again.)
  const showKey = `${view.round}:${view.goAt}`;
  useLayoutEffect(() => {
    if (showing && shown.current.key !== showKey) shown.current = { key: showKey, at: Date.now() };
  }, [showing, showKey]);

  if (duo.done && !(moment && moment.stage !== "flash")) return <Results duo={duo} />;

  if (view.phase === "waiting") {
    // (The headline above says who's here; the panel says what happens next.)
    return here ? (
      <Waiting duo={duo} title="get ready… ♡" line="the first card turns over in a moment" />
    ) : (
      <Waiting duo={duo} title="starts when you’re both here" line={`${themName} got a little ping ♡`} />
    );
  }

  const hand = view.hands[me];
  const pendingRight = tapped?.round === view.round && tapped.right;
  const canTap = duo.active && playing && open && !frozen && !pendingRight && !inMoment;

  const tap = async (symbol) => {
    if (!canTap) return;
    const round = view.round;
    const seen = shown.current.key === `${round}:${view.goAt}` ? Date.now() - shown.current.at : undefined;
    const right = hand.symbols.includes(symbol) && middle.symbols.includes(symbol);
    if (!right) {
      // Frozen from now; the server's stamp (in its answer) sets the exact end.
      setFrozenUntil(Date.now() + FREEZE_MS);
      setTapped({ round, symbol, right: false });
      feel("nope");
      send({ type: "tap", round, symbol, seen }, { quiet: true });
      return;
    }
    setTapped({ round, symbol, right: true });
    feel("tap");
    play("tick");
    // (A wrong tap still on its way: this one waits for it, then goes.)
    const next = await send({ type: "tap", round, symbol, seen }, { quiet: true });
    // Turned away but the card is still there (a hiccup): let them tap again.
    if (!next) setTimeout(() => viewRef.current.round === round && setTapped((now) => (now?.round === round ? null : now)), 80);
  };

  // The line between the two cards.
  const emoji = (symbol) => SYMBOLS[symbol]?.emoji ?? "";
  let banner;
  let tone = "plain";
  let mark = null;
  if (moment && !cheering) banner = "…";
  else if (moment) {
    tone = moment.by === me ? "me" : "them";
    mark = moment.by;
    if (moment.swapped) banner = moment.by === me ? "you were quicker! ✨" : `${themName}, by a hair ♡`;
    else banner = moment.by === me ? `you got it ${emoji(moment.symbol)} ✨` : moment.close ? `${themName}, by a hair ♡` : `${themName} got it ${emoji(moment.symbol)}`;
  } else if (frozen) {
    tone = "cold";
    banner = "brr, not that one";
  } else if (view.phase === "final") banner = "that was the last card ✨";
  else if (!open) banner = resumedNow ? "back together ♡" : firstCard ? "first tap wins it ♡" : view.round === view.cards ? "last card! ✨" : "next card…";
  else if (firstCard) banner = "go! find it ♡";
  else banner = view.round === view.cards ? "last card! ✨" : `card ${view.round} of ${view.cards}`;

  const wrongSymbol = frozen && tapped && !tapped.right ? tapped.symbol : null;
  const picked = pendingRight ? tapped.symbol : null;
  let centre;
  if (inMoment) {
    // The taken card on top; the next one waits face down beneath it.
    centre = (
      <>
        <Card card={null} label={middle ? "the next card, face down" : "no more cards"} state={middle ? "under" : "empty"} />
        <Card
          key={`m${moment.round}${moment.by}`}
          card={moment.card}
          seed={view.seed}
          label="the card that was in the middle"
          glow={cheering ? moment.symbol : null}
          picked={cheering ? null : moment.symbol}
          glowBy={moment.by}
          state={moment.stage === "fly" ? `fly-${moment.by === me ? "me" : "them"}` : "won"}
        />
      </>
    );
  } else if (!open || !middle) {
    centre = (
      <div className="oic__deal">
        <Card card={null} className={firstCard ? "bo-oic-dealt" : ""} label={middle ? "the next card, face down" : "no more cards"} state={middle ? "waiting" : "empty"} />
        {playing && (firstCard || resumedNow) && !paused && <Countdown at={goAt} />}
      </div>
    );
  } else {
    centre = <Card key={middle.id} card={middle} seed={view.seed} label="the middle card" onTap={tap} disabled={!canTap} picked={picked} wrong={wrongSymbol} state="in" />;
  }
  let mine;
  if (inMoment && moment.by === me && moment.before) {
    mine = (
      <Card
        key={`b${moment.round}`}
        card={moment.before}
        seed={view.seed}
        owner={me}
        label="your card"
        glow={moment.stage === "glow" ? moment.symbol : null}
        picked={moment.stage === "hold" ? moment.symbol : null}
        glowBy={me}
        state={moment.stage === "fly" ? "leave" : undefined}
      />
    );
  } else {
    mine = (
      <Card
        key={hand.id}
        card={hand}
        seed={view.seed}
        owner={me}
        label="your card"
        onTap={open ? tap : undefined}
        disabled={!canTap}
        picked={picked}
        wrong={wrongSymbol}
        state={frozen ? "frozen" : hand.id === took.current ? "landed" : firstCard && !open ? "dealt" : undefined}
      />
    );
  }

  return (
    <div className="oic" style={paper} data-me={me} data-mode="race" onPointerDownCapture={unlockAudio}>
      <div className="oic__table" ref={table}>
        {inMoment && cheering && moment.by === me && moment.before && <Link key={moment.round} host={table} pull={moment.stage === "fly"} />}
        <div className="oic__slot" data-slot="middle">
          {centre}
        </div>
        <Pile owner={me} count={(view.taken?.[me] ?? 0) - (inMoment && moment.by === me ? 1 : 0)} side="me" />
        <p className="oic__banner" data-tone={tone} aria-hidden="true" key={banner}>
          {mark && (
            <span className="oic__who" data-owner={mark}>
              <Mark owner={mark} />
            </span>
          )}
          {banner}
        </p>
        <Pile owner={them} count={(view.taken?.[them] ?? 0) - (inMoment && moment.by === them ? 1 : 0)} side="them" />
        <div className="oic__slot" data-slot="mine" ref={mineSlot}>
          {mine}
          <span className="oic__mine" aria-hidden="true">
            <Face owner={me} picture={faces.mine} />
          </span>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {frozen ? "not that one, frozen for a second" : open && !inMoment && middle ? `${said ? `${said}. ` : ""}${view.round === view.cards ? "the last card" : `card ${view.round} of ${view.cards}`} is up` : said}
      </p>
      {paused && duo.active && (
        <Waiting duo={duo} overlay title="paused ♡" line={offline ? "finding the connection…" : here ? "picking up again…" : `the race waits until ${themName} is back`} />
      )}
    </div>
  );
}

/** The plates each of you has won, stacked on either side of the line: the last one drops onto the others. */
function Pile({ owner, count, side }) {
  const many = Math.min(5, count);
  return (
    <span className="oic__pile" data-owner={owner} data-side={side} style={{ "--n": many }} aria-hidden="true">
      <svg viewBox="0 0 56 44">
        <ellipse className="bo-oic-pile__spot" cx="28" cy="36" rx="25" ry="7" />
        {Array.from({ length: many }, (_, i) => (
          <g key={i === many - 1 ? `top${count}` : i} data-top={i === many - 1 || undefined}>
            <PaintedIn id={`oic:stack:${owner}`} box={[0, 0, 48, 18]} x={4} y={26.5 - i * 4.5} width={48} height={18} scale={1.1}><StackArt owner={owner} /></PaintedIn>
          </g>
        ))}
      </svg>
      <b key={count}>{count}</b>
    </span>
  );
}
