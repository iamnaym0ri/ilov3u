import { useEffect, useMemo, useRef, useState } from "react";
import { LIMITS, SIDE, TIERS } from "../../../../../../shared/duo/doodle-post.js";
import { haptic } from "../../../../../lib/native.js";
import { useDuoSignal } from "../../useDuo.js";
import { Mark } from "../../DuoStage.jsx";
import Sketch from "../_draw/Sketch.jsx";
import Studio from "../_draw/Studio.jsx";
import { applyInk, emptyInk, inkMessage } from "../_draw/live.js";
import { dropDraft } from "../_draw/draft.js";
import { reducedMotion } from "../_draw/ink.js";
import "./doodle.css";

// doodle post: pick a word, draw it with the small kit, post it. The
// other one watches it replay stroke by stroke (or live, if you're both here) and spells the word
// from a bank of letters. Right guesses add the word's points and swap who draws; "I give up" ends
// the run and shows the little gallery of everything you drew together.

const pointsOf = (tier) => TIERS.find((each) => each.id === tier)?.points ?? 1;
/** "an easy", "a medium", "a hard". */
const aTier = (tier) => TIERS.find((each) => each.id === tier)?.a ?? "a";
const ordinal = (n) => {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${teen ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
};
/** Replays this phone has already played (so reopening the game doesn't replay it again). */
const watched = new Set();

export default function Game({ duo }) {
  const { view, me, done } = duo;
  const said = useAnnouncements(duo);
  if (!view || !me) return null;
  const drawing = view.drawer === me;
  let body;
  if (done) body = <Finale duo={duo} />;
  else if (view.phase === "pick") body = drawing ? <Pick duo={duo} /> : <Waiting duo={duo} />;
  else if (view.phase === "draw") body = drawing ? <DrawTurn key={`draw-${view.round}`} duo={duo} /> : <Waiting duo={duo} />;
  else body = drawing ? <TheyGuess duo={duo} /> : <Guess key={`guess-${duo.match.id}-${view.round}`} duo={duo} />;
  return (
    <div className="doodle" data-owner={me}>
      {body}
      <Cheer duo={duo} />
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  );
}

/** What VoiceOver says as the run moves on (the board itself changes silently). */
function useAnnouncements({ view, me, names, them, done, result }) {
  const [said, setSaid] = useState("");
  const seen = useRef(null);
  const stamp = view ? `${view.round}:${view.phase}:${view.triesCount}:${done}` : "";
  useEffect(() => {
    if (!view || !me) return;
    const first = seen.current === null;
    seen.current = stamp;
    if (first) return;
    const name = names[them];
    const drawer = view.drawer === me;
    let line = "";
    if (done) {
      const word = result?.word ?? view.word;
      const guessed = result?.rounds ?? Math.max(0, view.round - 1);
      line = `${word ? `it was ${word}. ` : ""}${guessed} guessed, ${view.points} ${view.points === 1 ? "point" : "points"} together`;
    } else if (view.phase === "pick") {
      const last = view.last;
      const got = last?.guessedBy ? `${last.guessedBy === me ? "you" : name} got ${last.word}, plus ${last.points}. ` : "";
      line = got + (drawer ? "your turn to draw: pick one of three words" : `${name} is picking a word`);
    } else if (view.phase === "draw") {
      line = drawer ? `draw ${view.word}, then send it` : `${name} is drawing ${aTier(view.tier)} word`;
    } else if (view.triesCount > 0) {
      const guess = view.tries?.at(-1);
      line = drawer ? `${name} guessed ${guess}, not quite` : `not ${guess}, try again`;
    } else {
      const letters = (view.pattern ?? []).reduce((sum, n) => sum + n, 0);
      line = drawer ? `posted. ${name} is guessing` : `${name} posted a doodle. ${letters} letters to fill from the bank below`;
    }
    setSaid(line);
  }, [stamp]); // eslint-disable-line react-hooks/exhaustive-deps
  return said;
}

/** "doodle 3 · 4 ♡ together": the run so far (every round before this one was guessed). */
function RunLine({ view, extra = null }) {
  const guessed = view.round - 1;
  return (
    <p className="doodle__run">
      doodle {view.round}
      {guessed > 0 && (
        <>
          {" "}
          · <strong>{view.points} ♡</strong> together
        </>
      )}
      {extra && ` · ${extra}`}
    </p>
  );
}

/** How the last word went, on top of the next pick. */
function LastRound({ duo }) {
  const { view, me, names } = duo;
  const last = view.last;
  if (!last?.guessedBy) return null;
  const tries = last.tries > 1 ? ` on the ${ordinal(last.tries)} try` : " first try!";
  return (
    <p className="doodle__last">
      {last.guessedBy === me ? (
        <>
          you guessed {names[last.by]}’s <strong>“{last.word}”</strong>
        </>
      ) : (
        <>
          {names[last.guessedBy]} guessed your <strong>“{last.word}”</strong>
        </>
      )}
      <span>
        {tries} +{last.points} ♡
      </span>
    </p>
  );
}

// ---------- picking ----------

function Pick({ duo }) {
  const { view, pending } = duo;
  const choose = async (choice) => {
    haptic("light");
    await duo.move({ type: "pick", choice });
  };
  return (
    <div className="doodle__pick">
      <RunLine view={view} />
      <LastRound duo={duo} />
      <div className="doodle__choices">
        {(view.choices ?? []).map((word, index) => {
          const tier = TIERS[index];
          return (
            <button key={`${tier.id}-${word}`} type="button" className="doodle__choice" data-tier={tier.id} disabled={pending} onClick={() => choose(index)}>
              <span className="doodle__choice-tier">{tier.id}</span>
              <strong>{word}</strong>
              <span className="doodle__choice-hearts" aria-label={`${tier.points} point${tier.points === 1 ? "" : "s"}`}>
                {"♡".repeat(tier.points)}
              </span>
            </button>
          );
        })}
      </div>
      {!view.rerolled && (
        <button type="button" className="doodle__link" disabled={pending} onClick={() => duo.move({ type: "reroll" })}>
          none of these? new words ↻
        </button>
      )}
    </div>
  );
}

// ---------- drawing ----------

function DrawTurn({ duo }) {
  const { view, match, names, them } = duo;
  const r = `${match.id}:${view.round}`;
  const strokes = useRef([]);
  const duoRef = useRef(duo);
  duoRef.current = duo;
  // Live ink, only while they're watching: they're here, or they said hello a moment ago (presence
  // can lag a heartbeat behind; a hello can't). Signals are dropped quietly without the live connection.
  const hello = useRef(0);
  const watching = () => duoRef.current.here || Date.now() - hello.current < 45_000;
  const send = (kind, message) => watching() && duoRef.current.signal(kind, message);
  // Someone just came in while you draw (or missed a bit): send them everything so far.
  useDuoSignal(duo, "ink-hello", (data) => {
    if (data?.r !== r) return;
    hello.current = Date.now();
    send("ink-all", { r, all: strokes.current });
  });
  const onSend = async (all) => {
    const ms = all.reduce((sum, stroke) => {
      let t = stroke[1] * 10;
      for (let i = 6; i < stroke.length; i += 3) t += stroke[i] * 10;
      return sum + t;
    }, 0);
    const next = await duo.move({ type: "draw", strokes: all, ms });
    if (next) haptic("success");
    return Boolean(next);
  };
  return (
    <Studio
      className="doodle__studio"
      draftKey={`doodle:${match.id}:${view.round}`}
      height={SIDE}
      limits={LIMITS}
      label={`drawing paper: draw ${view.word}`}
      sendLabel={`send to ${names[them]} ✉︎`}
      sending={duo.pending}
      onSend={onSend}
      onStrokes={(before, after) => {
        strokes.current = after;
        send("ink", inkMessage(r, after));
      }}
      onLive={({ stroke }) => send("ink", inkMessage(r, strokes.current, stroke))}
      fullNote="out of ink ♡ undo a little, or send it"
    />
  );
}

// ---------- waiting for them to pick or draw ----------

/** The envelope a doodle travels in; the pencil scribbles only while they're here drawing. */
function Envelope({ pencil = false }) {
  return (
    <svg className="doodle__envelope" viewBox="0 0 120 96" aria-hidden="true">
      <rect x="10" y="22" width="100" height="66" rx="10" fill="#fff4e6" stroke="#e9c9a8" strokeWidth="2.5" />
      <path d="M12 28 60 62 108 28" fill="none" stroke="#e9c9a8" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M60 58c-6-4.2-9.5-7.6-9.5-11.6 0-2.7 2.1-4.9 4.8-4.9 1.9 0 3.6 1 4.7 2.7 1.1-1.7 2.8-2.7 4.7-2.7 2.7 0 4.8 2.2 4.8 4.9 0 4-3.5 7.4-9.5 11.6z" fill="#f0649a" />
      {pencil && (
        <g className="doodle__pencil">
          <rect x="76" y="2" width="9" height="34" rx="2" transform="rotate(32 80 19)" fill="#f7c63e" />
          <path d="M71.2 33.6 69 41l6.2-4.4z" fill="#46304f" />
        </g>
      )}
    </svg>
  );
}

/** The doodle arriving: the envelope's flap opens and it slips away (about 600 ms) before the replay. */
function Opening() {
  return (
    <span className="doodle__opening" aria-hidden="true">
      <svg viewBox="0 0 120 96">
        {/* the flap folds up and lies open behind the paper slip, which rises out */}
        <path className="doodle__flap doodle__flap--back" d="M12 24 60 60 108 24Z" fill="#fde9d4" stroke="#e9c9a8" strokeWidth="2.5" strokeLinejoin="round" />
        <rect className="doodle__slip" x="22" y="28" width="76" height="52" rx="4" fill="#fffdf8" stroke="#e9c9a8" strokeWidth="1.5" />
        <rect x="10" y="22" width="100" height="66" rx="10" fill="#fff4e6" stroke="#e9c9a8" strokeWidth="2.5" />
        <path className="doodle__flap doodle__flap--front" d="M12 24 60 60 108 24Z" fill="#fde9d4" stroke="#e9c9a8" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M60 58c-6-4.2-9.5-7.6-9.5-11.6 0-2.7 2.1-4.9 4.8-4.9 1.9 0 3.6 1 4.7 2.7 1.1-1.7 2.8-2.7 4.7-2.7 2.7 0 4.8 2.2 4.8 4.9 0 4-3.5 7.4-9.5 11.6z" fill="#f0649a" />
      </svg>
    </span>
  );
}

function Waiting({ duo }) {
  const { view, names, them, here, match } = duo;
  const name = names[them];
  const drawing = view.phase === "draw";
  const r = `${match.id}:${view.round}`;
  const [ink, setInk] = useState(() => emptyInk(r));
  const take = (message) => {
    if (message?.r === r) setInk((now) => applyInk(now, message));
  };
  useDuoSignal(duo, "ink", take);
  useDuoSignal(duo, "ink-all", take);
  // Coming in while they draw, or missing strokes: ask once for everything so far.
  const signal = duo.signal;
  const asked = useRef(null);
  const canAsk = drawing && here && duo.live;
  useEffect(() => {
    if (canAsk && asked.current !== r) {
      asked.current = r;
      signal("ink-hello", { r });
    }
  }, [canAsk, r, signal]);
  useEffect(() => {
    if (canAsk && ink.behind) signal("ink-hello", { r });
  }, [ink.behind]); // eslint-disable-line react-hooks/exhaustive-deps
  const watching = drawing && (ink.strokes.length > 0 || ink.live);
  useEffect(() => {
    if (watching) watched.add(r);
  }, [watching, r]);
  return (
    <div className="doodle__wait" data-watching={watching || undefined}>
      <RunLine view={view} />
      {view.phase === "pick" && <LastRound duo={duo} />}
      {watching ? (
        <Sketch className="doodle__page" mode="live" strokes={ink.strokes} live={ink.live} label={`${name} drawing, live`}>
          <span className="doodle__live">live ✎</span>
        </Sketch>
      ) : (
        <Envelope pencil={drawing && here} />
      )}
      {drawing && <p className="doodle__wait-line">{`${aTier(view.tier)} word, worth ${pointsOf(view.tier)} ♡`}</p>}
      <p className="doodle__wait-sub">{here ? "you’ll see it the moment it’s posted ♡" : "the doodle comes to you by post ✉︎"}</p>
    </div>
  );
}

// ---------- guessing ----------

function Guess({ duo }) {
  const { view, names, them, match, pending } = duo;
  const r = `${match.id}:${view.round}`;
  const bank = view.bank ?? [];
  const pattern = view.pattern ?? [];
  const total = pattern.reduce((sum, n) => sum + n, 0);
  const [play, setPlay] = useState(() => (watched.has(r) ? 0 : 1));
  const [playing, setPlaying] = useState(() => !watched.has(r));
  // A first look: the envelope opens (about 600 ms), then the doodle replays.
  const [opening, setOpening] = useState(() => !watched.has(r) && !reducedMotion());
  useEffect(() => {
    if (!opening) return undefined;
    const timer = setTimeout(() => setOpening(false), 620);
    return () => clearTimeout(timer);
  }, [opening]);
  // One slot per letter of the word: the bank tile in it, or null.
  const [filled, setFilled] = useState(() => Array(total).fill(null));
  const placed = filled.filter((index) => index != null);
  const [order, setOrder] = useState(() => bank.map((_, index) => index));
  const [shake, setShake] = useState(0);
  const [asking, setAsking] = useState(false);
  const clearTimer = useRef(0);
  useEffect(() => () => clearTimeout(clearTimer.current), []);
  const busy = pending || shake > 0;

  const empty = () => Array(total).fill(null);
  const submit = async (next) => {
    const guess = next.map((index) => bank[index]).join("");
    const answer = await duo.move({ type: "guess", guess });
    if (answer?.view?.phase === "guess") {
      // Not it: a little shake, then the letters hop back.
      haptic("warning");
      setShake((n) => n + 1);
      clearTimer.current = setTimeout(() => {
        setFilled(empty());
        setShake(0);
      }, 720);
    } else if (!answer) setFilled(empty());
  };
  const tap = (index) => {
    const slot = filled.indexOf(null);
    if (busy || filled.includes(index) || slot < 0) return;
    const next = filled.slice();
    next[slot] = index;
    setFilled(next);
    haptic("light");
    if (!next.includes(null)) submit(next);
  };
  /** A letter in a blank goes back to the bank. */
  const lift = (slot) => {
    if (busy || filled[slot] == null) return;
    const next = filled.slice();
    next[slot] = null;
    setFilled(next);
    haptic("light");
  };
  const back = () => {
    for (let slot = filled.length - 1; slot >= 0; slot -= 1) if (filled[slot] != null) return lift(slot);
  };
  const mix = () => {
    const next = [...order];
    for (let i = next.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    setOrder(next);
    haptic("light");
  };

  // The blanks, in the word's shape ("ice cream": 3, then 5).
  let k = 0;
  const groups = pattern.map((length) => Array.from({ length }, () => k++));
  const cols = bank.length > 12 ? 7 : 6;
  const tries = view.tries ?? [];

  return (
    <div className="doodle__guess" data-long={bank.length > 12 || undefined}>
      <Sketch
        className="doodle__page"
        strokes={view.drawing}
        mode={opening ? "blank" : playing ? "replay" : "still"}
        playKey={play}
        onEnd={() => {
          setPlaying(false);
          watched.add(r);
        }}
        label={`${names[them]}’s doodle`}
      >
        {opening && <Opening />}
        {!playing && (
          <button
            type="button"
            className="doodle__again"
            onClick={() => {
              setPlaying(true);
              setPlay((n) => n + 1);
            }}
            aria-label="watch it again"
          >
            ↻
          </button>
        )}
      </Sketch>
      <div className="doodle__blanks" role="group" data-shake={shake || undefined} aria-label={`${total} letters`} data-size={total > 8 ? "small" : undefined}>
        {groups.map((group, g) => (
          <span className="doodle__word" key={g}>
            {group.map((slot) => (
              <button
                key={slot}
                type="button"
                className="doodle__blank"
                data-filled={filled[slot] != null || undefined}
                disabled={busy || filled[slot] == null}
                onClick={() => lift(slot)}
                aria-label={filled[slot] != null ? `${bank[filled[slot]]}, tap to take it back` : `blank ${slot + 1}`}
              >
                {filled[slot] != null ? bank[filled[slot]] : ""}
              </button>
            ))}
          </span>
        ))}
      </div>
      <div className="doodle__bank" style={{ "--cols": cols }} role="group" aria-label="letters">
        {order.map((index) => (
          <button key={index} type="button" className="doodle__tile" disabled={busy || filled.includes(index)} data-used={filled.includes(index) || undefined} onClick={() => tap(index)} aria-label={bank[index]}>
            {bank[index]}
          </button>
        ))}
      </div>
      <div className="doodle__tools">
        <button type="button" className="doodle__tool" onClick={back} disabled={busy || !placed.length} aria-label="take back a letter">
          ⌫
        </button>
        <button type="button" className="doodle__tool" onClick={mix} disabled={busy} aria-label="mix the letters">
          mix
        </button>
        <span className="doodle__tries" aria-label={tries.length ? `tried ${tries.join(", ")}` : undefined}>
          {tries.length > 0 && (
            <>
              not <s>{tries.at(-1)}</s> ♡ try again
            </>
          )}
        </span>
        <button type="button" className="doodle__tool doodle__tool--soft" onClick={() => setAsking(true)} disabled={busy}>
          give up
        </button>
      </div>
      {asking && (
        <div className="doodle__ask" role="dialog" aria-modal="true" aria-label="give up?">
          <div className="doodle__ask-card">
            <p>
              give up on this one? the word is shown and this run ends
              {view.points ? ` with ${view.points} ♡` : ""}.
            </p>
            {/* The same shape as the frame's "stop this game?": keep going first, the way out below. */}
            <button type="button" className="duo-button doodle__ask-button" onClick={() => setAsking(false)}>
              no, keep guessing ♡
            </button>
            <button
              type="button"
              className="duo-text-button"
              disabled={pending}
              onClick={async () => {
                await duo.move({ type: "pass" });
                setAsking(false);
              }}
            >
              yes, show me the word
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- the drawer, waiting for the guess ----------

function TheyGuess({ duo }) {
  const { view, names, them, here, match } = duo;
  const name = names[them];
  const tries = view.tries ?? [];
  // Posted: whatever this phone still kept for this doodle (a reply lost on the way) can go.
  useEffect(() => dropDraft(`doodle:${match.id}:${view.round}`), [match.id, view.round]);
  return (
    <div className="doodle__theirs">
      <RunLine view={view} extra="posted ✉︎" />
      <Sketch className="doodle__page" strokes={view.drawing} label={`your doodle of ${view.word}`} />
      <p className="doodle__wait-line">
        your <strong>“{view.word}”</strong> is in the post ✉︎
      </p>
      {tries.length > 0 ? (
        <p className="doodle__their-tries">
          {view.triesCount > tries.length ? "… " : ""}
          {tries.map((word, index) => (
            <span key={`${index}-${word}`}>{word}?</span>
          ))}
        </p>
      ) : (
        here && <p className="doodle__wait-sub">{`${name}’s guesses pop up here ♡`}</p>
      )}
    </div>
  );
}

// ---------- a right guess ----------

const BURST = ["♡", "✦", "♡", "✧", "♡", "⋆", "♡", "✦", "♡", "✧"];

function Cheer({ duo }) {
  const { view, me, names } = duo;
  const seen = useRef(view.round);
  const [cheer, setCheer] = useState(null);
  useEffect(() => {
    if (view.round > seen.current && view.last?.guessedBy) {
      setCheer({ ...view.last, mine: view.last.guessedBy === me, key: view.round });
      haptic("success");
    }
    seen.current = view.round;
  }, [view.round]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!cheer) return undefined;
    const timer = setTimeout(() => setCheer(null), reducedMotion() ? 1800 : 2600);
    return () => clearTimeout(timer);
  }, [cheer]);
  // The frame's headline holds the moment too (the card says who got it; the headline, what it's worth).
  const say = duo.say;
  useEffect(() => {
    if (!cheer) return undefined;
    say?.(`+${cheer.points} ♡ together`);
    return () => say?.(null);
  }, [cheer, say]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!cheer) return null;
  return (
    <button type="button" className="doodle__cheer" key={cheer.key} onClick={() => setCheer(null)} aria-live="polite">
      <span className="doodle__burst" aria-hidden="true">
        {BURST.map((glyph, index) => (
          <span key={index} style={{ "--a": `${index * 36}deg`, "--d": `${index % 2 ? 92 : 120}px` }}>
            {glyph}
          </span>
        ))}
      </span>
      <strong>{cheer.mine ? "you got it!" : `${names[cheer.guessedBy]} got it!`}</strong>
      <span className="doodle__cheer-word">“{cheer.word}”</span>
      <span className="doodle__cheer-points">+{cheer.points} ♡</span>
    </button>
  );
}

// ---------- the end of a run ----------

function Finale({ duo }) {
  const { view, result, names, me, them } = duo;
  const passed = result?.ended === "passed";
  // A doodle still in the post when the run was stopped (⋯ menu) joins the gallery, unguessed.
  const rounds = useMemo(() => {
    const kept = view.rounds ?? [];
    if (passed || !view.drawing) return kept;
    return [...kept, { word: view.word, by: view.drawer, tier: view.tier, points: 0, guessed: false, tries: view.triesCount ?? 0, drawing: view.drawing }];
  }, [passed, view.rounds, view.drawing, view.word, view.drawer, view.tier, view.triesCount]);
  // The gallery keeps the last 40; the count comes from the run itself.
  const guessed = result?.rounds ?? Math.max(0, view.round - 1);
  const [open, setOpen] = useState(null);
  const lastOne = rounds.at(-1);
  const missed = lastOne && !lastOne.guessed ? lastOne : null;
  const word = useRef(null);
  const reveal = duo.reveal;
  useEffect(() => {
    if (duo.revealed !== false) return undefined;
    const timer = setTimeout(() => {
      const box = word.current?.getBoundingClientRect();
      reveal?.(box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null);
    }, reducedMotion() ? 0 : 520);
    return () => clearTimeout(timer);
  }, [duo.revealed, reveal]);
  const watchable = rounds.some((round) => round.drawing);
  return (
    <div className="doodle__finale">
      {missed ? (
        <div className="doodle__reveal" ref={word}>
          <span>{!passed ? "the last one was" : missed.by === me ? `${names[them]} couldn’t guess your` : "it was"}</span>
          <strong>“{missed.word}”{passed && missed.by === me ? " ♡" : ""}</strong>
        </div>
      ) : (
        <div className="doodle__reveal" ref={word}>
          <span>run finished</span>
          <strong>{guessed ? "what a run ♡" : "a little run ♡"}</strong>
        </div>
      )}
      <p className="doodle__score">
        {guessed
          ? `${guessed} ${guessed === 1 ? "doodle" : "doodles"} guessed${watchable ? " · tap one to watch it again ↻" : ""}`
          : "this one got away ♡ start a new run?"}
      </p>
      {rounds.length > 0 && (
        <ul className="doodle__gallery" aria-label="this run’s doodles">
          {rounds.map((round, index) => (
            <li key={`${index}-${round.word}`}>
              <button type="button" className="doodle__thumb" data-owner={round.by} data-missed={!round.guessed || undefined} disabled={!round.drawing} onClick={() => setOpen(index)}>
                {round.drawing ? <Sketch strokes={round.drawing} label={`${round.word}, drawn by ${round.by === me ? "you" : names[round.by]}`} /> : <span className="doodle__thumb-gone">✎</span>}
                <span className="doodle__thumb-word">
                  {round.guessed ? "✓ " : ""}
                  {round.word}
                </span>
                <span className="doodle__thumb-by">
                  <Mark owner={round.by} />
                  {round.by === me ? "you" : names[round.by]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open != null && rounds[open] && <Viewer round={rounds[open]} names={names} me={me} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** One doodle from the run, big, replaying. */
function Viewer({ round, names, me, onClose }) {
  const [play, setPlay] = useState(1);
  const [playing, setPlaying] = useState(true);
  return (
    <div className="doodle__viewer" role="dialog" aria-modal="true" aria-label={round.word} onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="doodle__viewer-card" data-owner={round.by}>
        <Sketch className="doodle__page" strokes={round.drawing} mode={playing ? "replay" : "still"} playKey={play} onEnd={() => setPlaying(false)} label={round.word}>
          {!playing && (
            <button
              type="button"
              className="doodle__again"
              onClick={() => {
                setPlaying(true);
                setPlay((n) => n + 1);
              }}
              aria-label="watch it again"
            >
              ↻
            </button>
          )}
        </Sketch>
        <p className="doodle__viewer-line">
          <strong>“{round.word}”</strong> by {round.by === me ? "you" : names[round.by]}
          {round.guessed ? ` · guessed ${round.tries > 1 ? `on the ${ordinal(round.tries)} try` : "first try"}` : " · the one that got away"}
        </p>
        <button type="button" className="duo-button doodle__ask-button" onClick={onClose}>
          close
        </button>
      </div>
    </div>
  );
}
