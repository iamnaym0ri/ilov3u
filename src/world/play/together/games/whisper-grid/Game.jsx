import { useEffect, useMemo, useRef, useState } from "react";
import { FAIR, FORMS, PARTS } from "../../../../../../shared/duo/_words/nouns.js";
import { CLUE_MAX, PETALS, TOTAL_BLOOMS, cleanClue, clueClash, clueShape } from "../../../../../../shared/duo/_words/whisper.js";
import { haptic } from "../../../../../lib/native.js";
import { Mark } from "../../DuoStage.jsx";
import { useDuoSignal } from "../../useDuo.js";
import { Bloom, Petal } from "../_words/Bloom.jsx";
import "./whisper.css";

// whisper grid: a 5×5 grid of cute nouns and a secret key each. The one
// whose turn it is whispers one word and a number; the other taps cards (tap to lift, tap again to
// pick). Blooms on the whisperer's key keep the turn going, a leaf ends it (a petal falls), a thorn
// ends the game. At the end both keys turn over, and the whispers are kept as a little story.

const other = (role) => (role === "a" ? "b" : "a");
const HIT_WORD = { bloom: "a bloom ✿", leaf: "a leaf", thorn: "a thorn" };

/** A thorn: a little prickly burr (reads at 14 px, where a stem's thorns don't). */
function Thorn({ className }) {
  const spikes = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    const p = (r, da) => `${(12 + r * Math.cos(a + da)).toFixed(2)} ${(12 + r * Math.sin(a + da)).toFixed(2)}`;
    return `M${p(5.6, -0.3)}L${p(11.4, 0)}L${p(5.6, 0.3)}Z`;
  }).join("");
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={spikes} fill="#c2416a" />
      <circle cx="12" cy="12" r="6.6" fill="#d9577f" />
      <circle cx="10.2" cy="10.2" r="1.7" fill="#fff" opacity="0.45" />
    </svg>
  );
}
function Leaf({ className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4 20C4 11 10 5 20 4c0 10-6 16-16 16z" fill="currentColor" />
      <path d="M5 19c4-4 8-8 12-12" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Ten petals round a little daisy: the turns you have left. */
function Daisy({ petals }) {
  const fallen = PETALS - petals;
  return (
    <div className="wg-daisy" role="img" aria-label={`${petals} ${petals === 1 ? "petal" : "petals"} left`}>
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
        {Array.from({ length: PETALS }, (_, index) => (
          <g key={index} transform={`rotate(${index * 36})`} className="wg-daisy__petal" data-fallen={index < fallen || undefined}>
            <ellipse cx="0" cy="-28" rx="9" ry="18" />
          </g>
        ))}
        <circle r="14" className="wg-daisy__heart" />
        <text y="5.5" textAnchor="middle" className="wg-daisy__count">
          {petals}
        </text>
      </svg>
    </div>
  );
}

// The word lists (for spotting compound clues like "goldfish" while you type, the same way the
// server does) load only when you whisper.
let everydayPromise = null;
function useEverydayCheck() {
  const [everyday, setEveryday] = useState(null);
  useEffect(() => {
    let live = true;
    everydayPromise ??= Promise.all([import("../../../../../../shared/duo/_words/lexicon.js"), import("../../../../../../shared/duo/_words/everyday.js")]).then(([words, common]) => common.everydayIn(words.lexicon()));
    everydayPromise.then((check) => live && setEveryday(() => check)).catch(() => {
      everydayPromise = null;
    });
    return () => {
      live = false;
    };
  }, []);
  return everyday;
}

const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const REPLAY_START_MS = 600;
const REPLAY_STEP_MS = 560;
const TURN_HOLD_MS = 1400;
const FINALE_MS = 900;

/** "partner B picked: thimble ✿ mint ✿ tea (a leaf)" */
function pickedLine(cards, picks) {
  return picks.map((pick) => `${cards[pick.at]}${pick.hit === "bloom" ? " ✿" : pick.hit === "thorn" ? " (a thorn)" : " (a leaf)"}`).join(" ");
}

export default function Game({ duo }) {
  const { view, me, names, pending } = duo;
  const them = other(me);
  const [lifted, setLifted] = useState(null);
  const [said, setSaid] = useState("");
  const [theirPeek, setTheirPeek] = useState(null);
  const [fresh, setFresh] = useState(null); // the card just picked, for its little moment
  const [typing, setTyping] = useState(false);
  const [peekMine, setPeekMine] = useState(false);
  const [hold, setHold] = useState(null); // your turn just ended: the guess stays a moment longer
  const [replay, setReplay] = useState(null); // their picks on your whisper, played back on opening
  const gridRef = useRef(null);
  const timers = useRef([]);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const done = duo.done;
  const revealed = duo.revealed !== false;
  const showEnd = done && revealed;
  const phase = view?.phase;
  const giver = view?.giver;
  const holding = Boolean(hold);
  const iGive = duo.active && !holding && phase === "clue" && giver === me;
  const iGuess = duo.active && !holding && phase === "guess" && giver === them;
  const turn = view?.turns?.[view.turns.length - 1] ?? null;
  const picksThisTurn = phase === "guess" ? (turn?.picks.length ?? 0) : 0;
  const hidden = replay && !replay.finished ? replay.hidden : null;
  const found = view ? view.bloomed.filter((by, at) => by && !hidden?.has(at)).length : 0;

  // Live bonus: while both are here, the whisperer sees which card the guesser is holding up.
  useDuoSignal(duo, "peek", (at) => setTheirPeek(typeof at === "number" ? at : null));
  useEffect(() => {
    if (iGuess) duo.signal("peek", lifted);
  }, [lifted, iGuess]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (phase !== "guess") setTheirPeek(null);
    setLifted(null);
    setPeekMine(false);
  }, [phase, giver]);

  // Opening the game after they guessed your whisper: once the board is fresh from the server, their
  // picks play back one by one (drawn un-picked until their moment), with a line saying what they were.
  const replayed = useRef(false);
  useEffect(() => {
    if (!duo.fresh || replayed.current || !view) return undefined;
    replayed.current = true;
    const last = view.turns[view.turns.length - 1];
    if (!last || last.giver !== me || !last.picks.length || reducedMotion()) return undefined;
    const picks = last.picks;
    const own = [];
    setReplay({ turn: view.turns.length - 1, hidden: new Set(picks.map((pick) => pick.at)), shown: [], finished: false });
    picks.forEach((pick, index) =>
      own.push(
        setTimeout(() => {
          setReplay((now) => now && { ...now, hidden: new Set([...now.hidden].filter((at) => at !== pick.at)), shown: [...now.shown, pick] });
          setFresh({ at: pick.at, hit: pick.hit, id: `replay-${index}` });
          haptic(pick.hit === "bloom" ? "light" : "medium");
        }, REPLAY_START_MS + index * REPLAY_STEP_MS),
      ),
    );
    own.push(setTimeout(() => setReplay((now) => now && { ...now, finished: true }), REPLAY_START_MS + picks.length * REPLAY_STEP_MS));
    setSaid(`${names[them]} picked: ${pickedLine(view.cards, picks)}`);
    // Cleared before it ran (React's double start in development, or leaving): it may start again.
    return () => {
      own.forEach(clearTimeout);
      replayed.current = false;
      setReplay(null);
    };
  }, [duo.fresh]); // eslint-disable-line react-hooks/exhaustive-deps
  // The playback line stays until the game moves on to another whisper.
  useEffect(() => {
    if (replay && view && view.turns.length - 1 !== replay.turn) setReplay(null);
  }, [view?.turns.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // The end: the card that ended it has its moment (a thorn shakes red, the last bloom opens), then
  // the frame shows the result and every card turns over.
  const finaleFor = useRef(null);
  useEffect(() => {
    if (!done || revealed || !view || (replay && !replay.finished)) return undefined;
    if (!duo.fresh || finaleFor.current === duo.match?.id) return undefined;
    finaleFor.current = duo.match?.id;
    const matchId = duo.match?.id;
    const last = view.turns[view.turns.length - 1]?.picks.at(-1) ?? null;
    if (last) setFresh({ at: last.at, hit: last.hit, id: "finale" });
    const timer = setTimeout(
      () => {
        const card = last ? gridRef.current?.children[last.at] : null;
        const box = card?.getBoundingClientRect();
        duo.reveal?.(box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null);
      },
      reducedMotion() ? 0 : FINALE_MS,
    );
    return () => {
      clearTimeout(timer);
      if (finaleFor.current === matchId) finaleFor.current = null;
    };
  }, [done, revealed, duo.fresh, replay?.finished]); // eslint-disable-line react-hooks/exhaustive-deps

  // Their moves arriving: a soft tap, and VoiceOver hears what happened.
  const seen = useRef(null);
  useEffect(() => {
    if (!view) return;
    const stamp = { turns: view.turns.length, picks: turn?.picks.length ?? 0 };
    const before = seen.current;
    seen.current = stamp;
    if (!before) return;
    if (stamp.turns > before.turns && turn?.giver === them) {
      haptic("light");
      setSaid(`${names[them]} whispered ${turn.word}, ${turn.count}`);
    } else if (stamp.turns === before.turns && stamp.picks > before.picks && turn?.giver === me) {
      const pick = turn.picks[turn.picks.length - 1];
      haptic(pick.hit === "bloom" ? "light" : "medium");
      setSaid(`${names[them]} picked ${view.cards[pick.at]}: ${HIT_WORD[pick.hit]}`);
      setFresh({ at: pick.at, hit: pick.hit, id: Date.now() });
      // Their picks as they come join the line ("partner B picked: thimble ✿ mint ✿ …").
      const index = view.turns.length - 1;
      setReplay((now) => {
        if (now && now.turn === index) return now.shown.some((shown) => shown.at === pick.at) ? now : { ...now, shown: [...now.shown, pick] };
        return { turn: index, hidden: new Set(), shown: [...turn.picks], finished: true };
      });
    }
  }, [view?.turns.length, turn?.picks.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!view?.cards) return null;

  /** Your turn just ended (a leaf, or you rested): the guess stays on screen a moment, then swaps. */
  const holdTurn = (text, clueTurn, headline) => {
    setHold({ text, clue: clueTurn ? { word: clueTurn.word, count: clueTurn.count, giver: clueTurn.giver } : null });
    setSaid(text);
    duo.say?.(headline);
    later(
      () => {
        setHold(null);
        duo.say?.(null);
      },
      reducedMotion() ? 600 : TURN_HOLD_MS,
    );
  };
  const pick = async (at) => {
    if (!iGuess || pending) return;
    const index = view.turns.length - 1;
    setLifted(null);
    const next = await duo.move({ type: "guess", at });
    if (!next) return;
    const guessed = next.view.turns[index];
    const last = guessed?.picks.at(-1);
    const hit = last?.at === at ? last.hit : null;
    setFresh({ at, hit, id: Date.now() });
    haptic(hit === "bloom" ? "success" : "warning");
    setSaid(`${view.cards[at]}: ${HIT_WORD[hit] ?? "picked"}`);
    if (next.status !== "done" && guessed?.ended === "leaf") holdTurn(`“${view.cards[at]}” was a leaf · a petal falls ✿`, guessed, "a leaf · a petal falls ✿");
    else if (next.status !== "done" && guessed?.ended === "cleared") holdTurn(`you found all of ${names[giver]}’s blooms ✿ · a petal falls`, guessed, "all of them ✿ a petal falls");
  };
  const stop = async () => {
    if (!iGuess || pending) return;
    const index = view.turns.length - 1;
    const next = await duo.move({ type: "stop" });
    if (next && next.status !== "done") holdTurn("resting here ✿ · a petal falls", next.view.turns[index], "a petal falls ✿");
  };
  const tapCard = (at) => {
    if (!iGuess || pending) return;
    if (view.bloomed[at] || view.tried[giver].includes(at)) {
      duo.showError(view.bloomed[at] ? "that one’s already blooming ♡" : `that one’s a leaf for ${names[giver]} ♡`);
      return;
    }
    if (lifted === at) pick(at);
    else {
      setLifted(at);
      haptic("light");
    }
  };
  // Hold to peek at your own key while guessing (it's their key that counts now).
  const peekProps = {
    onPointerDown: (event) => {
      event.preventDefault();
      setPeekMine(true);
    },
    onPointerUp: () => setPeekMine(false),
    onPointerLeave: () => setPeekMine(false),
    onPointerCancel: () => setPeekMine(false),
    onContextMenu: (event) => event.preventDefault(),
    onClick: (event) => event.detail === 0 && setPeekMine((now) => !now),
  };
  const replayCaption = replay && view.turns.length - 1 === replay.turn && replay.shown.length ? `${names[them]} picked: ${pickedLine(view.cards, replay.shown)}` : null;
  const ending = done && !revealed;
  const lastPick = turn?.picks.at(-1);
  const endingLine = !ending ? "" : lastPick?.hit === "thorn" ? "oh no, a thorn…" : lastPick?.hit === "bloom" ? "the last bloom ✿" : duo.result?.out ? "the last petal falls…" : "";

  return (
    <div
      className="wg"
      data-me={me}
      data-phase={phase}
      data-guessing={(iGuess || (holding && hold.clue?.giver === them) || (ending && turn?.giver === them)) || undefined}
      data-peek-mine={peekMine || undefined}
      data-typing={(iGive && typing) || undefined}
      data-done={showEnd || undefined}
    >
      <p className="wg-sr" aria-live="polite">
        {said}
      </p>
      {showEnd ? <Ending duo={duo} /> : <Header duo={duo} found={found} hold={hold} />}
      <Grid duo={duo} gridRef={gridRef} lifted={lifted} theirPeek={iGuess ? null : theirPeek} fresh={fresh} hidden={hidden} showKeys={showEnd} onTap={tapCard} canTap={iGuess && !pending} />
      {!showEnd && (
        <div className="wg-actions">
          {holding || ending ? (
            <p className="wg-waiting wg-waiting--moment" role="status">
              {holding ? hold.text : endingLine}
            </p>
          ) : (
            <>
              {iGive && <Compose duo={duo} typing={typing} onTyping={setTyping} />}
              {iGuess &&
                (lifted != null ? (
                  <div className="wg-pickbar">
                    <button type="button" className="duo-button duo-button--soft" onClick={() => setLifted(null)}>
                      not this one
                    </button>
                    <button type="button" className="duo-button duo-button--big wg-pickbar__go" disabled={pending} onClick={() => pick(lifted)}>
                      pick “{view.cards[lifted]}”
                    </button>
                  </div>
                ) : (
                  <div className="wg-pickbar wg-pickbar--rest">
                    <p className="wg-pickbar__hint">
                      {picksThisTurn ? "another? or end your turn" : "tap a card, then tap again to pick it"} · only {names[giver]}’s key counts now ♡
                    </p>
                    <div className="wg-pickbar__row">
                      <button type="button" className="wg-peek" aria-pressed={peekMine} {...peekProps}>
                        hold to peek at my key
                      </button>
                      {picksThisTurn > 0 && (
                        <button type="button" className="duo-button duo-button--soft" disabled={pending} onClick={stop}>
                          end my turn
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              {!iGive && !iGuess && <Waiting duo={duo} caption={replayCaption} quiet={!duo.fresh || Boolean(replay && !replay.finished)} />}
            </>
          )}
        </div>
      )}
      {showEnd && <Story duo={duo} />}
    </div>
  );
}

function Header({ duo, found, hold }) {
  const { view, me, names } = duo;
  const them = other(me);
  const turn = view.turns[view.turns.length - 1];
  // While your turn's last moment holds (or the game's), the whisper you were guessing stays up.
  const clue = hold?.clue ?? (view.phase === "guess" || duo.done ? (turn ? { word: turn.word, count: turn.count, giver: turn.giver } : null) : null);
  const fromThem = clue && clue.giver === them;
  const blooms = turn && clue && turn.word === clue.word ? turn.picks.filter((pick) => pick.hit === "bloom").length : 0;
  return (
    <div className="wg-head">
      <Daisy petals={view.petals} />
      <div className="wg-head__main">
        {clue ? (
          <div className="wg-bubble" data-owner={clue.giver}>
            <span className="wg-bubble__from">{fromThem ? `${names[them]} whispers` : "you whispered"}</span>
            <span className="wg-bubble__clue">
              “{clue.word}” <b>{clue.count}</b>
            </span>
            <span className="wg-bubble__progress" aria-label={`${blooms} of ${clue.count} found`}>
              {!blooms ? `${clue.count} to find` : blooms <= clue.count ? `${"✿".repeat(blooms)} of ${clue.count}` : `all ${clue.count} ✿ +${blooms - clue.count}`}
            </span>
          </div>
        ) : null}
        <p className="wg-head__count">
          <strong>{found}</strong> of {TOTAL_BLOOMS} blooms found · {view.petals} {view.petals === 1 ? "petal" : "petals"} left
        </p>
      </div>
    </div>
  );
}

function Grid({ duo, gridRef, lifted, theirPeek, fresh, hidden, showKeys, onTap, canTap }) {
  const { view, me, names } = duo;
  const them = other(me);
  const done = duo.done;
  const giver = view.giver;
  const lastTurn = view.turns[view.turns.length - 1];
  const thornAt = lastTurn?.ended === "thorn" ? lastTurn.picks.at(-1)?.at : null;
  return (
    <div className="wg-grid" role="group" aria-label="the cards" ref={gridRef}>
      {view.cards.map((word, at) => {
        const mark = view.mine[at];
        // A pick still waiting for its moment in the playback is drawn as it was before.
        const waiting = hidden?.has(at);
        const bloomedBy = waiting ? null : view.bloomed[at];
        const triedFor = waiting ? [] : ["a", "b"].filter((role) => view.tried[role].includes(at));
        // A leaf for this whisperer can't be picked again: it fades. Blooms stay bright (no tapping them either).
        const blocked = !bloomedBy && view.tried[giver]?.includes(at);
        const keys = showKeys && view.keys ? { [me]: view.keys[me][at], [them]: view.keys[them][at] } : null;
        const label = [
          word,
          bloomedBy ? "in bloom" : null,
          !showKeys && mark === "b" ? "a bloom on your key" : null,
          !showKeys && mark === "t" ? "a thorn on your key" : null,
          triedFor.map((role) => `a leaf for ${role === me ? "you" : names[role]}`).join(", ") || null,
          keys ? `yours: ${keyWord(keys[me])}, ${names[them]}’s: ${keyWord(keys[them])}` : null,
        ]
          .filter(Boolean)
          .join(", ");
        return (
          <button
            key={at}
            type="button"
            className="wg-card"
            style={{ "--len": Math.max(4, word.length), "--i": at }}
            data-mark={showKeys ? undefined : mark}
            data-bloomed={bloomedBy || undefined}
            data-blocked={(canTap && blocked) || undefined}
            data-lifted={lifted === at || undefined}
            data-peek={theirPeek === at || undefined}
            data-thorn={(thornAt === at && !waiting) || undefined}
            data-fresh={fresh?.at === at ? fresh.hit : undefined}
            data-missed={(keys && !bloomedBy && (keys[me] === "b" || keys[them] === "b")) || undefined}
            aria-pressed={lifted === at}
            aria-label={label}
            disabled={!canTap}
            onClick={() => onTap(at)}
          >
            {bloomedBy && <Bloom tone={bloomedBy === "a" ? 0 : 1} className="wg-card__bloom" />}
            <span className="wg-card__word">{word}</span>
            {!showKeys && !bloomedBy && mark === "b" && <Bloom tone={4} className="wg-card__mark" />}
            {!showKeys && mark === "t" && <Thorn className="wg-card__mark wg-card__mark--thorn" />}
            {triedFor.length > 0 && !bloomedBy && (
              <span className="wg-card__leaves" aria-hidden="true">
                {triedFor.map((role) => (
                  <Leaf key={role} className="wg-card__leaf" style={{ color: role === "a" ? "#ec5f95" : "#6f74d8" }} />
                ))}
              </span>
            )}
            {keys && (
              <span className="wg-card__keys" aria-hidden="true">
                {[me, them].map((role) => (
                  <span key={role} className="wg-card__key" data-owner={role} data-key={keys[role]}>
                    {keys[role] === "b" ? <Bloom tone={role === "a" ? 0 : 1} /> : keys[role] === "t" ? <Thorn /> : null}
                  </span>
                ))}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
const keyWord = (mark) => (mark === "b" ? "bloom" : mark === "t" ? "thorn" : "leaf");

function Compose({ duo, typing, onTyping }) {
  const { view, me } = duo;
  const left = [...view.mine].filter((mark, at) => mark === "b" && !view.bloomed[at]).length;
  const [text, setText] = useState("");
  const [count, setCount] = useState(Math.min(2, left));
  const [refused, setRefused] = useState(null);
  const input = useRef(null);
  const everyday = useEverydayCheck();
  const clue = cleanClue(text);
  // The same check the server makes (with the word lists once they're here), so the hint says it first.
  const clash = clue ? clueClash(clue, view.cards, { everyday, parts: PARTS, forms: FORMS, fair: FAIR }) : null;
  const problem = text.trim() ? (clueShape(clue) ?? (clash ? `too close to “${clash}” ♡` : null)) : null;
  const ready = Boolean(clue) && !problem && !duo.pending;
  const blooms = view.cards.filter((_, at) => view.mine[at] === "b" && !view.bloomed[at]);
  const thorns = view.cards.filter((_, at) => view.mine[at] === "t");
  useEffect(() => {
    if (count > left) setCount(Math.max(1, left));
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  // While the keyboard is up there's no room for the grid: a short list of what to aim for instead.
  useEffect(() => () => onTyping(false), [onTyping]);
  const send = async (event) => {
    event.preventDefault();
    if (!ready) return;
    setRefused(null);
    // Quiet: a refusal belongs in the hint under the box, not in a toast over the send button.
    let why = null;
    const next = await duo.move({ type: "clue", word: clue, count }, { quiet: true, onFailure: (failure) => (why = failure) });
    if (next) {
      haptic("success");
      setText("");
      input.current?.blur();
    } else if (why?.sent) {
      haptic("warning");
      setRefused(why.message || `“${clue}” didn’t go through ♡ try again?`);
    }
  };
  const keep = (event) => event.preventDefault(); // tapping − / + keeps the keyboard up
  return (
    <form className="wg-compose" onSubmit={send} data-owner={me}>
      {typing && (
        <div className="wg-aim" aria-hidden="true">
          <p>
            <Bloom tone={4} className="wg-aim__icon" /> {blooms.join(" · ")}
          </p>
          <p data-thorns>
            <Thorn className="wg-aim__icon" /> not {thorns.join(" or ")}
          </p>
        </div>
      )}
      <div className="wg-compose__row">
        <label className="wg-compose__field">
          <span className="wg-sr">your whisper, one word</span>
          <input
            ref={input}
            value={text}
            onChange={(event) => {
              setText(event.target.value.slice(0, CLUE_MAX + 4));
              setRefused(null);
            }}
            onFocus={() => onTyping(true)}
            onBlur={() => onTyping(false)}
            placeholder="one word…"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="send"
            maxLength={CLUE_MAX + 4}
          />
        </label>
        <div className="wg-count" role="group" aria-label={`for ${count} ${count === 1 ? "card" : "cards"}`}>
          <button type="button" onPointerDown={keep} onClick={() => setCount((n) => Math.max(1, n - 1))} disabled={count <= 1} aria-label="fewer">
            −
          </button>
          <output aria-live="polite">{count}</output>
          <button type="button" onPointerDown={keep} onClick={() => setCount((n) => Math.min(left, n + 1))} disabled={count >= left} aria-label="more">
            +
          </button>
        </div>
      </div>
      <button type="submit" className="duo-button duo-button--big wg-compose__send" disabled={!ready} onPointerDown={keep}>
        {clue && !problem ? `whisper “${clue}” for ${count} ♡` : "whisper ♡"}
      </button>
      <p className="wg-compose__hint" data-problem={problem || refused ? true : undefined} role={problem || refused ? "alert" : undefined}>
        {problem ?? refused ?? `${left} ${left === 1 ? "bloom" : "blooms"} left on your key · avoid the thorns`}
      </p>
    </form>
  );
}

function Waiting({ duo, caption, quiet }) {
  const { view, me, names } = duo;
  const them = other(me);
  const clue = view.clue;
  const last = view.turns[view.turns.length - 1];
  if (view.phase === "guess" && view.giver === me && clue)
    return (
      <p className="wg-waiting">
        {names[them]} is guessing your <strong>“{clue.word}” · {clue.count}</strong>
      </p>
    );
  if (!last) return <p className="wg-waiting">{names[them]} goes first · you’ll hear the whisper ♡</p>;
  const blooms = last.picks.filter((pick) => pick.hit === "bloom").length;
  // While their picks play back, the line says what they picked as they land.
  return (
    <p className="wg-waiting">
      {caption ? (
        <>
          {caption}
          <br />
        </>
      ) : quiet ? null : (
        <>
          {last.giver === me ? "your" : `${names[them]}’s`} <strong>“{last.word}”</strong> found {blooms ? `${blooms} ${blooms === 1 ? "bloom" : "blooms"} ✿` : "a leaf"}
          <br />
        </>
      )}
      now {names[them]} is thinking of one for you
    </p>
  );
}

function Ending({ duo }) {
  const { view, result, names, me } = duo;
  const them = other(me);
  const won = result?.won;
  const stopped = result?.ended === "stopped";
  const thorn = result?.thorn != null ? view.cards[result.thorn] : null;
  return (
    <div className="wg-ending" data-won={won || undefined}>
      {won ? (
        <>
          <Bloom tone={0} className="wg-ending__flower" />
          <h3>
            {result.score} {result.score === 1 ? "petal" : "petals"} left ✿
          </h3>
          <p>a perfect little garden, found together ♡</p>
        </>
      ) : (
        <>
          {thorn && <Thorn className="wg-ending__flower" />}
          <h3>{stopped ? "the round was ended" : thorn ? `“${thorn}” was a thorn` : "out of petals"}</h3>
          <p>
            {result?.found ?? view.bloomed.filter(Boolean).length} of {TOTAL_BLOOMS} blooms found together ♡
          </p>
        </>
      )}
      <p className="wg-ending__legend">
        on each card: left{" "}
        <span data-owner={me}>
          <Mark owner={me} /> your key
        </span>{" "}
        · right{" "}
        <span data-owner={them}>
          <Mark owner={them} /> {names[them]}’s
        </span>
      </p>
    </div>
  );
}

/** The whispers, turn by turn: the keepsake of the game. */
function Story({ duo }) {
  const { view, me, names } = duo;
  const turns = view.turns;
  const name = (role) => (role === me ? "you" : names[role]);
  if (!turns.length) return null;
  return (
    <ol className="wg-story" aria-label="the whispers">
      {turns.map((turn, index) => (
        <li key={index} data-owner={turn.giver}>
          <span className="wg-story__who">
            <Mark owner={turn.giver} />
            {name(turn.giver)}
          </span>
          <span className="wg-story__clue">
            “{turn.word}” · {turn.count}
          </span>
          <span className="wg-story__picks">
            {turn.picks.length ? turn.picks.map((pick) => (
              <span key={pick.at} data-hit={pick.hit}>
                {view.cards[pick.at]}
              </span>
            )) : <span>no picks</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
