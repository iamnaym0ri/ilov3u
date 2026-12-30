import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CHANGES, CLUE_MAX, IN_SYNC, MAX_POINTS, SIDE_MAX, cardProblem, clueProblem, tidyLine } from "../../../../../../shared/duo/somewhere-between.js";
import { sealPart } from "../../../../../lib/gameSeal.js";
import { useKept } from "../_kept/useKept.js";
import { rememberPart, textOf, useSealedParts } from "../../sealedParts.js";
import { feel } from "../../../games/_solo/feel.js";
import { burst, nope } from "../../../games/_solo/motion.js";
import { Go, Hand, Quiet } from "../../../games/_solo/Solo.jsx";
import { play } from "../../../games/luck/_kit/sound.js";
import { useDuoSignal } from "../../useDuo.js";
import { Face, useFaces } from "../../Players.jsx";
import { reducedMotion, useSeen, wait } from "../_tables/seen.js";
import Dial, { ASLEEP, LittleDial } from "./Dial.jsx";
import "./between.css";

// somewhere between: one of you sees where the target sits between the
// two ends of the card and writes a little clue; the other drags the needle there. Then the paper fan
// folds away from the spot and a lamp lights with the points. Six rounds, one shared score. While you're both here, the clue-giver
// watches the guesser's needle wander (a live signal; the game never needs it).

/** How long the fan takes to fold away. */
const FOLD = 520;
/**
 * Buttons beside a text field don't take the focus when pressed: the field keeps it until the move
 * is in, so the frame's strip (hidden while typing) doesn't pop back and shift the button mid-tap.
 */
const keepFocus = (event) => event.preventDefault();
const PALETTES = [
  ["#a9d3f5", "#f7b3b0"],
  ["#a8dcbd", "#c9b8f1"],
  ["#ffd29a", "#a9cdf0"],
  ["#c9b8f1", "#fbe08a"],
  ["#f7b3b0", "#a8dcbd"],
  ["#b5cdf2", "#ffc79a"],
];
const colorsFor = (round) => PALETTES[round % PALETTES.length];
const VERDICT = { 4: "bullseye! ✨", 3: "so close ♡", 2: "nearly ♡", 0: "a little far ♡ next one" };
/** Names as written (partner A, partner B). */
const nameOf = (name) => name ?? "";

/** Six little lamps along the foot of the wireless, one a round, and what's been scored together. */
function Lamps({ view, popping, round }) {
  const done = view.history.length;
  // While the newest round is still being shown, its points aren't in the total yet.
  const score = popping != null && popping === done - 1 ? view.score - view.history[popping].points : view.score;
  return (
    <div className="sb-progress" role="img" aria-label={`round ${round} of ${view.rounds}, ${score} points together`}>
      <span className="sb-progress__dots" aria-hidden="true">
        {Array.from({ length: view.rounds }, (_, i) => {
          const entry = view.history[i];
          const lit = entry && popping !== i;
          return (
            <span key={i} className="sb-dot" data-state={lit ? "done" : i === round - 1 ? "now" : "later"} data-points={lit ? entry.points : undefined}>
              {lit ? entry.points : ""}
            </span>
          );
        })}
      </span>
      <span className="sb-progress__score" aria-hidden="true">
        <strong key={score}>{score}</strong> ♡
      </span>
    </div>
  );
}

/** What hangs on the red thread above the wireless: a slip of paper, pegged. `still`: it hung there already. */
function Slip({ owner, picture, still, children, ...rest }) {
  return (
    <div className="sb-say" data-owner={owner} data-still={still || undefined}>
      <div className="sb-clue" {...rest}>
        <i className="bo-sb-peg" aria-hidden="true" />
        {owner && <Face owner={owner} picture={picture} />}
        {children}
      </div>
    </div>
  );
}

function ClueSlip({ clue, from, owner, waiting, still }) {
  const faces = useFaces();
  return (
    <Slip key={waiting ? "waiting" : "clue"} owner={owner} picture={from === "you" ? faces.mine : faces.theirs} still={still} data-waiting={waiting || undefined} data-long={String(clue ?? "").length > 17 || undefined}>
      {waiting ? (
        <span className="sb-clue__dots" aria-label={`${from} is thinking of a clue`}>
          <i />
          <i />
          <i />
        </span>
      ) : (
        <q className="sb-clue__text">{clue}</q>
      )}
      <span className="sr-only">{waiting ? `${from}’s clue` : `a clue from ${from}`}</span>
    </Slip>
  );
}

/**
 * The room: the slip on its thread, the wireless on its shelf, and under it what there is to do. All three keep their
 * places from the first clue to the last round, so nothing jumps between one step and the next.
 */
const Room = ({ top, dial, bottom, host, ...rest }) => (
  <div className="sb" {...rest}>
    <div className="sb-stage" ref={host}>
      <i className="bo-sb-thread" aria-hidden="true" />
      <div className="sb-top">{top}</div>
      <div className="sb-dialbox">
        {dial}
        <i className="bo-sb-shelf" aria-hidden="true" />
      </div>
      <div className="sb-bottom">{bottom}</div>
    </div>
  </div>
);

/** The clue-giver's corner: write the clue, or change the card (twice a round). */
function ClueWriter({ duo, view, own, setOwn }) {
  const [text, setText] = useState("");
  const field = useRef(null);
  const left = CHANGES - view.changes;
  const send = async (event) => {
    event.preventDefault();
    // Checked here (the server can't read it), then sealed; the move names the item (phase 7a).
    const problem = clueProblem(text);
    if (problem) {
      nope(field.current);
      feel("nope");
      return duo.showError(problem);
    }
    const clue = tidyLine(text);
    const item = await sealPart("somewhere-between", "clue", { text: clue }).catch(() => null);
    if (!item) return duo.showError("that clue didn’t go, try again? ♡");
    rememberPart(item, { game: "somewhere-between", part: "clue", text: clue });
    const next = await duo.move({ type: "clue", item });
    if (next) {
      setText("");
      feel("right", 2);
      document.activeElement?.blur?.();
    }
  };
  const swap = async () => {
    if (await duo.move({ type: "swap" })) {
      feel("tap", 0, { quiet: true });
      play("flip");
    }
  };
  const useOwn = async (event) => {
    event.preventDefault();
    const problem = cardProblem(own.left, own.right);
    if (problem) {
      nope(field.current);
      feel("nope");
      return duo.showError(problem);
    }
    const ends = { left: tidyLine(own.left), right: tidyLine(own.right) };
    const item = await sealPart("somewhere-between", "word", ends).catch(() => null);
    if (!item) return duo.showError("that card didn’t go, try again? ♡");
    rememberPart(item, { game: "somewhere-between", part: "word", ...ends });
    if (await duo.move({ type: "card", item })) {
      setOwn(null);
      feel("right", 2);
    }
  };
  if (own) {
    return (
      <form className="sb-own" onSubmit={useOwn}>
        <div className="sb-own__row" ref={field}>
          <input className="sb-field" value={own.left} maxLength={SIDE_MAX} onChange={(e) => setOwn({ ...own, left: e.target.value })} placeholder="one end" aria-label="one end of our card" autoCapitalize="none" autoComplete="off" enterKeyHint="next" />
          <span aria-hidden="true">↔</span>
          <input className="sb-field" value={own.right} maxLength={SIDE_MAX} onChange={(e) => setOwn({ ...own, right: e.target.value })} placeholder="the other" aria-label="the other end" autoCapitalize="none" autoComplete="off" enterKeyHint="done" />
        </div>
        <div className="sb-own__row">
          <Quiet className="sb-small" onMouseDown={keepFocus} onClick={() => setOwn(null)}>
            cancel
          </Quiet>
          <Go type="submit" className="sb-small" onMouseDown={keepFocus} disabled={duo.pending}>
            use our card ♡
          </Go>
        </div>
      </form>
    );
  }
  return (
    <div className="sb-write">
      <form className="sb-write__row" onSubmit={send} ref={field}>
        <input
          className="sb-field"
          value={text}
          maxLength={CLUE_MAX}
          onChange={(event) => setText(event.target.value)}
          placeholder="a little clue…"
          aria-label="your clue"
          autoCapitalize="none"
          autoComplete="off"
          enterKeyHint="send"
        />
        <Go type="submit" className="sb-send" onMouseDown={keepFocus} disabled={!text.trim() || duo.pending}>
          send ♡
        </Go>
      </form>
      <div className="sb-tools">
        <Quiet icon="again" onClick={swap} disabled={left <= 0 || duo.pending}>
          another card
        </Quiet>
        <Quiet icon="pencil" onClick={() => setOwn({ left: "", right: "" })} disabled={left <= 0 || duo.pending}>
          write our own
        </Quiet>
        <span className="sb-tools__left">{left > 0 ? `${left} change${left === 1 ? "" : "s"} left` : "no changes left"}</span>
      </div>
    </div>
  );
}

/** One round in play: writing, waiting, guessing or watching. `before`: the round this phone just showed, still lying on the dial. */
function Round({ duo, view, before }) {
  const { me, them, names } = duo;
  const giving = view.giver === me;
  const giverName = giving ? "you" : nameOf(names[view.giver]);
  const guesserName = nameOf(names[giving ? them : me]);
  const colors = colorsFor(view.round);
  const [needle, setNeedle] = useKept("somewhere-between", `${duo.match.id}:${view.round}`, "needle", 50, Number.isFinite);
  const [ghost, setGhost] = useState(null);
  // Writing our own card: the dial shows the ends as they're typed (the old target steps aside).
  const [own, setOwn] = useState(null);
  useEffect(() => setGhost(null), [view.phase]);
  useEffect(() => setOwn(null), [view.changes]);

  // Live: the guesser's needle, on the clue-giver's dial.
  useDuoSignal(duo, "dial", (value) => giving && view.phase === "guess" && Number.isFinite(value) && setGhost(Math.max(0, Math.min(100, value))));
  // The fan comes over the new card first; then, for whoever writes the clue, it folds away from the spot.
  const [shown, setShown] = useState(false);
  const knows = giving && !own;
  useEffect(() => {
    setShown(false);
    if (!knows) return undefined;
    const timer = setTimeout(() => {
      setShown(true);
      play("whoosh");
    }, reducedMotion() ? 0 : 760);
    return () => clearTimeout(timer);
  }, [knows, view.changes]);
  const [touched, setTouched] = useState(needle !== 50);
  const move = (value) => {
    setTouched(true);
    setNeedle(value);
    // useDuo sends at most ~10 a second, the newest value winning.
    if (duo.here) duo.signal("dial", value);
  };
  const lock = async () => {
    duo.signal("dial", needle);
    feel("set");
    play("clack");
    await duo.move({ type: "guess", value: needle });
  };

  let top;
  let bottom;
  if (view.phase === "clue" && giving) {
    top = (
      <Slip key={own ? "own" : "ask"}>
        <p className="sb-ask">{own ? "your own card ♡ the spot moves once it’s set" : <>say something that sits on the <b>4</b></>}</p>
      </Slip>
    );
    bottom = <ClueWriter duo={duo} view={view} own={own} setOwn={setOwn} />;
  } else if (view.phase === "clue") {
    top = <ClueSlip from={nameOf(names[view.giver])} owner={view.giver} waiting />;
    bottom = <p className="sb-note">the needle is yours once the clue lands ♡</p>;
  } else if (giving) {
    top = <ClueSlip clue={view.clue} from="you" owner={me} />;
    bottom = <p className="sb-note">{ghost != null ? `that’s ${guesserName}’s needle, wandering ♡` : `the dial swings once ${guesserName} locks in ♡`}</p>;
  } else {
    top = <ClueSlip clue={view.clue} from={giverName} owner={view.giver} />;
    bottom = (
      <div className="sb-lock">
        <Go onClick={lock} disabled={duo.pending}>
          lock it in ♡
        </Go>
      </div>
    );
  }

  const guessing = view.phase === "guess" && !giving;
  const card = own ? { left: own.left.trim() || "one end…", right: own.right.trim() || "the other…" } : view.card;
  return (
    <Room
      data-phase={view.phase}
      data-giving={giving || undefined}
      data-own={own ? true : undefined}
      top={top}
      bottom={bottom}
      dial={
        <Dial
          colors={colors}
          target={knows ? view.target : null}
          was={before?.target}
          spread
          open={shown}
          value={guessing ? needle : giving && ghost != null ? ghost : ASLEEP}
          faint={giving}
          owner={giving ? them : me}
          interactive={guessing && !duo.pending}
          onChange={move}
          ends={card}
          label={guessing ? `the needle, between ${view.card.left} and ${view.card.right}` : `${view.card.left} to ${view.card.right}`}
        >
          <Lamps view={view} round={view.round + 1} />
          {guessing && !touched && <Hand move="right" x="50%" y="calc(var(--w) * -0.6)" />}
        </Dial>
      }
    />
  );
}

/** A round being shown: the needle where it was locked, the fan folding away from the spot, the points. */
function Reveal({ duo, view, index, onNext, nextLabel, onLanded }) {
  const entry = view.history[index];
  const guesser = entry.giver === "a" ? "b" : "a";
  const [open, setOpen] = useState(false);
  const [popped, setPopped] = useState(false);
  const stage = useRef(null);
  useEffect(() => {
    let live = true;
    const still = reducedMotion();
    setOpen(false);
    setPopped(false);
    (async () => {
      await wait(still ? 60 : 380);
      if (!live) return;
      setOpen(true);
      play("whoosh");
      await wait(still ? 90 : FOLD + 180);
      if (!live) return;
      setPopped(true);
      const box = stage.current?.getBoundingClientRect();
      const tip = stage.current?.querySelector(".sb-needle__tip")?.getBoundingClientRect();
      if (entry.points) {
        feel("right", entry.points, { quiet: !!onLanded });
        if (box && tip && !onLanded) burst(stage.current, tip.left + tip.width / 2 - box.left, tip.top + tip.height / 2 - box.top, { count: entry.points * 2, kinds: entry.points === 4 ? ["heart", "spark"] : ["spark"], far: 26 + entry.points * 9 });
      } else feel("gone");
      // The last round's landing is the frame's moment (it taps the phone itself).
      if (!onLanded) return;
      await wait(260);
      if (live) onLanded(tip ? { x: tip.left + tip.width / 2, y: tip.top + tip.height / 2 } : null);
    })();
    return () => {
      live = false;
    };
  }, [index, entry.points]); // eslint-disable-line react-hooks/exhaustive-deps
  const who = (role) => (role === duo.me ? "you" : nameOf(duo.names[role]));
  const Next = duo.done ? Quiet : Go;
  return (
    <Room
      host={stage}
      data-phase="shown"
      data-points={entry.points}
      top={<ClueSlip clue={entry.clue} from={who(entry.giver)} owner={entry.giver} still />}
      dial={
        <Dial colors={colorsFor(entry.round)} target={entry.target} open={open} value={entry.guess} owner={guesser} landed={popped ? entry.points : undefined} ends={entry.card} label={`${entry.card.left} to ${entry.card.right}: the guess and the target`}>
          <Lamps view={view} popping={popped ? null : index} round={index + 1} />
        </Dial>
      }
      bottom={
        <div className="sb-result">
          <div className="sb-result__slot" aria-live="polite">
            {popped && (
              <span className="sb-pop" data-points={entry.points}>
                <strong>+{entry.points}</strong>
                <span>{entry.points === 0 && entry.round === view.rounds - 1 ? "a little far ♡" : VERDICT[entry.points]}</span>
              </span>
            )}
          </div>
          {/* Once it's over the frame's "again ♡" is the one main button; this one steps back. */}
          <Next className="sb-next" data-shown={popped || undefined} onClick={onNext}>
            {nextLabel}
          </Next>
        </div>
      }
    />
  );
}

/** Something the headline doesn't already say: how many landed right on it. */
function bullseyes(history, stopped) {
  const n = history.filter((entry) => entry.points === 4).length;
  const rounds = `${history.length} round${history.length === 1 ? "" : "s"}`;
  if (!n) return stopped ? `${rounds} played ♡` : `${rounds} · no bullseyes yet ♡`;
  return `${rounds} · ${n} bullseye${n === 1 ? "" : "s"} ✨`;
}

/** The end: the shared score and every round, as a little keepsake. Tap a round to see it again. */
function Summary({ duo, view, onReplay }) {
  const who = (role) => (role === duo.me ? "you" : nameOf(duo.names[role]));
  const score = view.score;
  const stopped = duo.result?.ended === "stopped";
  return (
    <div className="sb sb--summary">
      <i className="bo-sb-thread" aria-hidden="true" />
      <div className="sb-total" data-won={score >= IN_SYNC || undefined}>
        <i className="bo-sb-peg" aria-hidden="true" />
        <span className="sb-total__n">
          <strong>{score}</strong>
          <span>/ {MAX_POINTS}</span>
        </span>
        <span className="sb-total__line">{bullseyes(view.history, stopped)}</span>
      </div>
      <ol className="sb-rounds">
        {view.history.map((entry, i) => (
          <li key={i} style={{ "--i": i }}>
            <button type="button" className="sb-row" onClick={() => onReplay(i)} aria-label={`round ${i + 1}: ${entry.card.left} to ${entry.card.right}, clue ${entry.clue}, ${entry.points} points. show it again`}>
              <LittleDial target={entry.target} guess={entry.guess} owner={entry.giver === "a" ? "b" : "a"} colors={colorsFor(entry.round)} />
              <span className="sb-row__clue">“{entry.clue}”</span>
              <span className="sb-row__card">
                {entry.card.left} <i>↔</i> {entry.card.right}
              </span>
              <span className="sb-dot" data-state="done" data-points={entry.points}>
                {entry.points}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** VoiceOver hears what the other one just did (a clue arriving, their guess landing). */
function useAnnouncement(duo) {
  const view = duo.view;
  const [said, setSaid] = useState("");
  const last = useRef(view?.moves ?? 0);
  useEffect(() => {
    const moves = view?.moves ?? 0;
    if (moves === last.current) return;
    last.current = moves;
    const move = view?.last;
    if (!move || move.by === duo.me) return;
    const name = duo.names[move.by] ?? "they";
    if (move.what === "clue") setSaid(`${name}’s clue: ${view.clue}. between ${view.card.left} and ${view.card.right}`);
    else if (move.what === "guess") {
      const entry = view.history.at(-1);
      if (entry) setSaid(`${name} locked in: ${entry.points} points. ${view.score} together`);
    } else if (move.what === "swap" || move.what === "card") setSaid(`${name} picked another card: ${view.card.left} to ${view.card.right}`);
  }, [view?.moves]); // eslint-disable-line react-hooks/exhaustive-deps
  return said;
}

/**
 * The board with its sealed parts opened (phase 7a): the clue's text, and a card of your own's two
 * ends, for this round and every round before.
 */
function useOpened(duo) {
  const view = duo.view;
  const history = view?.history ?? [];
  const body = useSealedParts([view?.clue, view?.card?.item, ...history.flatMap((entry) => [entry.clue, entry.card?.item])]);
  if (!view) return duo;
  const clueOf = (id) => (id ? (textOf(body(id)) ?? "…") : id);
  const cardOf = (card) => {
    if (!card?.item) return card;
    const ends = body(card.item);
    return { own: card.own, left: typeof ends?.left === "string" ? ends.left : "…", right: typeof ends?.right === "string" ? ends.right : "…" };
  };
  return {
    ...duo,
    view: { ...view, clue: clueOf(view.clue), card: cardOf(view.card), history: history.map((entry) => ({ ...entry, clue: clueOf(entry.clue), card: cardOf(entry.card) })) },
  };
}

export default function Game({ duo: sealed }) {
  const duo = useOpened(sealed);
  const said = useAnnouncement(duo);
  return (
    <>
      <Screens duo={duo} />
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </>
  );
}

function Screens({ duo }) {
  const view = duo.view;
  const matchId = duo.match?.id;
  const count = view?.history?.length ?? 0;
  const seen = useSeen("somewhere-between", matchId, "rounds", Math.max(0, count - 1));
  const [reveal, setReveal] = useState(() => (count > seen.value ? count - 1 : null));
  const [replay, setReplay] = useState(false);
  const showing = useRef(reveal != null);

  // (Before the screen is painted, or the next round would show for a moment.)
  useLayoutEffect(() => {
    if (count > seen.value) {
      seen.mark(count);
      showing.current = true;
      setReveal(count - 1);
      setReplay(false);
    }
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps

  // Over, and this phone already showed the last round: nothing to wait for, the result shows now.
  // (Not while the effect above has only just started that round: its own end tells the frame.)
  useEffect(() => {
    if (duo.done && !showing.current && duo.revealed === false) duo.reveal?.(null);
  }, [duo.done]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!view) return null;
  if (reveal != null && view.history[reveal]) {
    const last = reveal === count - 1 && !replay;
    const nextGiver = !duo.done && view.giver === duo.me;
    const label = replay ? "back to all rounds" : duo.done && last ? "see how we did ♡" : nextGiver ? "your turn to give a clue ›" : "next round ›";
    return (
      <Reveal
        key={`${reveal}-${replay}`}
        duo={duo}
        view={view}
        index={reveal}
        nextLabel={label}
        onLanded={duo.done && last ? (origin) => duo.reveal?.(origin) : null}
        onNext={() => {
          showing.current = false;
          setReveal(null);
          setReplay(false);
          feel("tap");
        }}
      />
    );
  }
  if (duo.done) {
    return (
      <Summary
        duo={duo}
        view={view}
        onReplay={(i) => {
          setReplay(true);
          setReveal(i);
        }}
      />
    );
  }
  return <Round key={`${matchId}-${view.round}`} duo={duo} view={view} before={count && seen.value >= count ? view.history[count - 1] : null} />;
}
