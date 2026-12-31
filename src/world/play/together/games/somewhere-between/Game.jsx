import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CHANGES, CLUE_MAX, IN_SYNC, MAX_POINTS, SIDE_MAX, cardProblem, clueProblem, tidyLine } from "../../../../../../shared/duo/somewhere-between.js";
import { sealPart } from "../../../../../lib/gameSeal.js";
import { useKept } from "../_kept/useKept.js";
import { rememberPart, textOf, useSealedParts } from "../../sealedParts.js";
import { feel } from "../../../games/_solo/feel.js";
import { deep, mix, pale } from "../../../games/_fine/lines.js";
import { burst, nope, squash } from "../../../games/_solo/motion.js";
import { Go, Hand, Quiet } from "../../../games/_solo/Solo.jsx";
import { play } from "../../../games/luck/_kit/sound.js";
import { useDuoSignal } from "../../useDuo.js";
import { Face, useFaces } from "../../Players.jsx";
import { reducedMotion, useSeen, wait } from "../_tables/seen.js";
import Dial, { LIGHTS, LittleDial, isDark } from "./Dial.jsx";
import "./between.css";
import { pointOut } from "../../../../../shared/missing/missing.js";

// somewhere between: one arc of light goes from one word to the other. One of you sees where the spot lies between the two ends of the
// card and writes a little clue under the arc; the other slides the ring there. Then the light pales and the spot opens in it. Six
// rounds, one shared score. While you're both here, the clue-giver watches the guesser's ring wander (a live signal; the game never
// needs it).

/**
 * Buttons beside a text field don't take the focus when pressed: the field keeps it until the move
 * is in, so the frame's strip (hidden while typing) doesn't pop back and shift the button mid-tap.
 */
const keepFocus = (event) => event.preventDefault();
/** The light of each round: two clear colours that meet well (never yellow or orange, that's the spot's). */
const LIGHT = [
  ["#6fb4f5", "#ff7fa6"],
  ["#4fc9a2", "#a586f2"],
  ["#8d8ff5", "#ff86a0"],
  ["#4cc4d6", "#f58fd0"],
  ["#ff86a8", "#78a9f8"],
  ["#b08af4", "#5ccbb4"],
];
const colorsFor = (round) => LIGHT[round % LIGHT.length];
/** An end's word in its light's colour: deep on the pale wall, pale on the dark one. */
const wordColor = (c) => (isDark() ? pale(c, 0.42) : mix(deep(c, 0.5), "#46152a", 0.18));
const VERDICT = { 4: "right on it! ✨", 3: "so close ♡", 2: "nearly ♡", 0: "a little far ♡ next one" };
/** Names as written (partner A, partner B). */
const nameOf = (name) => name ?? "";
const HEART = "M12 20.500S3 14.700 3 8.600A4.900 4.900 0 0 1 12 6.200a4.900 4.900 0 0 1 9 2.400c0 6.100-9 11.900-9 11.900Z";

/** One round as a heart: it fills as far as that round went (4 of 4: full). */
function Heart({ points, now }) {
  const top = points == null ? 24 : 21.5 - (points / 4) * 18;
  return (
    <svg className="sb-heart" viewBox="0 0 24 24" data-now={now || undefined} data-lit={points != null || undefined}>
      <path className="sb-heart__glass" d={HEART} />
      {points > 0 && <path className="sb-heart__in" d={HEART} style={{ clipPath: `inset(${((top / 24) * 100).toFixed(1)}% 0 0 0)` }} />}
      <path className="sb-heart__line" d={HEART} />
    </svg>
  );
}

/** Six hearts, one a round, and what's been scored together. */
function Hearts({ view, popping, round }) {
  const done = view.history.length;
  // While the newest round is still being shown, its points aren't in the total yet.
  const score = popping != null && popping === done - 1 ? view.score - view.history[popping].points : view.score;
  return (
    <div className="sb-hearts" role="img" aria-label={`round ${round} of ${view.rounds}, ${score} points together`}>
      {Array.from({ length: view.rounds }, (_, i) => {
        const entry = view.history[i];
        return <Heart key={`${i}${Boolean(entry && popping !== i)}`} points={entry && popping !== i ? entry.points : null} now={i === round - 1} />;
      })}
      <strong key={score}>{score}</strong>
    </div>
  );
}

/** What stands under the arc: whose clue it is, and its words. */
function Card({ owner, picture, children, long, ...rest }) {
  return (
    <div className="sb-card" data-owner={owner} data-long={long || undefined} {...rest}>
      {picture !== undefined && (
        <span className="sb-card__who" aria-hidden="true">
          <Face owner={owner} picture={picture} />
        </span>
      )}
      <div className="sb-card__words">{children}</div>
    </div>
  );
}

function ClueCard({ clue, from, owner, waiting }) {
  const faces = useFaces();
  return (
    <Card owner={owner} picture={from === "you" ? faces.mine : faces.theirs} long={String(clue ?? "").length > 22} data-waiting={waiting || undefined}>
      {waiting ? (
        <span className="sb-dots" aria-label={`${from} is thinking of a clue`}>
          <i />
          <i />
          <i />
        </span>
      ) : (
        <q className="sb-clue" key={clue}>{clue}</q>
      )}
      <span className="sr-only">{waiting ? `${from}’s clue` : `a clue from ${from}`}</span>
    </Card>
  );
}

/** An end's words, each kept whole ("couple-y" never breaks at its hyphen), unless one is wider than the room. */
const whole = (text) => String(text ?? "").split(" ").flatMap((one, i) => (i ? [" ", <b key={i}>{one}</b>] : [<b key={i}>{one}</b>]));
const size = (text) => { const n = String(text ?? "").length; return n > 17 ? "small" : n > 11 ? "middle" : undefined; };

/** The two ends of the card, each under its end of the arc. */
function Ends({ ends, own, setOwn, colors }) {
  const side = (at, says, label) => (
    <div className="sb-end" data-side={at} data-size={own ? undefined : size(ends[at])}>
      {own ? (
        <input className="sb-field sb-end__field" value={own[at]} maxLength={SIDE_MAX} onChange={(e) => setOwn({ ...own, [at]: e.target.value })} placeholder={says} aria-label={label} autoCapitalize="none" autoComplete="off" enterKeyHint={at === "left" ? "next" : "done"} form="sb-own" />
      ) : (
        <span key={ends[at]}>{whole(ends[at])}</span>
      )}
    </div>
  );
  return (
    <div className="sb-ends" style={{ "--wa": wordColor(colors[0]), "--wb": wordColor(colors[1]) }}>
      {side("left", "one end", "one end of our card")}
      {side("right", "the other", "the other end")}
    </div>
  );
}

/**
 * The room, from the top: the hearts, the arc with its two words, and under it what there is to do. All of it keeps its place from the
 * first clue to the last round, so nothing jumps between one step and the next.
 */
const Room = ({ hearts, dial, ends, bottom, host, ...rest }) => (
  <div className="sb" {...rest}>
    <div className="sb-stage" ref={host}>
      {hearts}
      {dial}
      {ends}
      <div className="sb-bottom">{bottom}</div>
    </div>
  </div>
);

/** The clue-giver's part: what's written on the card, and the two ways to change it (twice a round). */
function useWriter({ duo, view, own, setOwn }) {
  const [text, setText] = useState("");
  const field = useRef(null);
  const left = CHANGES - view.changes;
  const send = async (event) => {
    event?.preventDefault();
    if (duo.pending || pointOut([!text.trim() && { at: () => field.current?.querySelector("textarea"), say: "your clue" }], { so: "it can go" })) return;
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
      nope(document.querySelector(".sb-ends"));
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
    return {
      paper: <p className="sb-ask">write your own two ends down here ♡</p>,
      below: (
        <form id="sb-own" className="sb-row2" onSubmit={useOwn}>
          <Quiet onMouseDown={keepFocus} onClick={() => setOwn(null)}>
            cancel
          </Quiet>
          <Go type="submit" onMouseDown={keepFocus} disabled={duo.pending}>
            use our card ♡
          </Go>
        </form>
      ),
    };
  }
  return {
    // (The words grow in the middle of their place: an invisible copy gives the field its height.)
    paper: (
      <label className="sb-paper" ref={field} data-text={`${text || "something that sits on the 4"}\u200b`} data-long={text.length > 22 || undefined}>
        <textarea
          className="sb-paper__field"
          rows={1}
          value={text}
          maxLength={CLUE_MAX}
          onChange={(event) => setText(event.target.value.replace(/\n/g, " "))}
          onKeyDown={(event) => event.key === "Enter" && !event.nativeEvent.isComposing && send(event)}
          placeholder="something that sits on the 4"
          aria-label="your clue"
          autoCapitalize="none"
          autoComplete="off"
          enterKeyHint="send"
        />
      </label>
    ),
    below: (
      <form className="sb-write" onSubmit={send}>
        <Go type="submit" onMouseDown={keepFocus} disabled={duo.pending}>
          send the clue ♡
        </Go>
        <div className="sb-tools">
          <Quiet icon="again" onClick={swap} disabled={left <= 0 || duo.pending}>
            other words
          </Quiet>
          <Quiet icon="pencil" onClick={() => setOwn({ left: "", right: "" })} disabled={left <= 0 || duo.pending}>
            our own
          </Quiet>
          <span className="sb-tools__left">{left > 0 ? `${left} change${left === 1 ? "" : "s"} left` : "no changes left"}</span>
        </div>
      </form>
    ),
  };
}

/** One round in play: writing, waiting, guessing or watching. */
function Round({ duo, view }) {
  const { me, them, names } = duo;
  const giving = view.giver === me;
  const giverName = giving ? "you" : nameOf(names[view.giver]);
  const guesserName = nameOf(names[giving ? them : me]);
  const colors = colorsFor(view.round);
  const [needle, setNeedle] = useKept("somewhere-between", `${duo.match.id}:${view.round}`, "needle", 50, Number.isFinite);
  const [ghost, setGhost] = useState(null);
  // Writing our own card: the two words can be written, and the old spot steps aside.
  const [own, setOwn] = useState(null);
  useEffect(() => setGhost(null), [view.phase]);
  useEffect(() => setOwn(null), [view.changes]);
  const writer = useWriter({ duo, view, own, setOwn });
  const faces = useFaces();

  // Live: the guesser's ring, on the clue-giver's arc.
  useDuoSignal(duo, "dial", (value) => giving && view.phase === "guess" && Number.isFinite(value) && setGhost(Math.max(0, Math.min(100, value))));
  // The arc lights for the new words first; then, for whoever writes the clue, the spot in it.
  const [shown, setShown] = useState(false);
  const knows = giving && !own;
  useEffect(() => {
    setShown(false);
    if (!knows) return undefined;
    const timers = [setTimeout(() => (setShown(true), play("whoosh")), reducedMotion() ? 0 : 520), setTimeout(() => feel("step", 3), reducedMotion() ? 0 : 520 + LIGHTS)];
    return () => timers.forEach(clearTimeout);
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

  let paper;
  let bottom;
  if (view.phase === "clue" && giving) {
    paper = <Card owner={me} picture={own ? undefined : faces.mine}>{writer.paper}</Card>;
    bottom = writer.below;
  } else if (view.phase === "clue") {
    paper = <ClueCard from={nameOf(names[view.giver])} owner={view.giver} waiting />;
    bottom = <p className="sb-note">the ring is yours once the clue is here ♡</p>;
  } else if (giving) {
    paper = <ClueCard clue={view.clue} from="you" owner={me} />;
    bottom = <p className="sb-note">{ghost != null ? `that’s ${guesserName}’s ring, wandering ♡` : `the spot shows once ${guesserName} locks in ♡`}</p>;
  } else {
    paper = <ClueCard clue={view.clue} from={giverName} owner={view.giver} />;
    bottom = (
      <Go onClick={lock} disabled={duo.pending}>
        lock it in ♡
      </Go>
    );
  }

  const guessing = view.phase === "guess" && !giving;
  return (
    <Room
      data-phase={view.phase}
      data-giving={giving || undefined}
      data-own={own ? true : undefined}
      hearts={<Hearts view={view} round={view.round + 1} />}
      dial={
        <Dial
          colors={colors}
          target={knows ? view.target : null}
          open={shown}
          value={guessing ? needle : giving ? ghost : null}
          faint={giving}
          owner={giving ? them : me}
          interactive={guessing && !duo.pending}
          onChange={move}
          label={guessing ? `the ring, between ${view.card.left} and ${view.card.right}` : `${view.card.left} to ${view.card.right}`}
          hint={guessing && !touched && <Hand move="right" x="50%" y="calc(var(--k) * 60)" />}
        >
          {paper}
        </Dial>
      }
      ends={<Ends ends={view.card} own={own} setOwn={setOwn} colors={colors} />}
      bottom={bottom}
    />
  );
}

/** A round being shown: the ring where it was locked, the light pales, the spot opens, the points. */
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
      await wait(still ? 60 : 420);
      if (!live) return;
      setOpen(true);
      play("whoosh");
      await wait(still ? 90 : LIGHTS + 240);
      if (!live) return;
      setPopped(true);
      const box = stage.current?.getBoundingClientRect();
      const ring = stage.current?.querySelector(".sb-ring");
      const tip = ring?.getBoundingClientRect();
      if (entry.points) {
        feel("right", entry.points, { quiet: !!onLanded });
        squash(ring, { hard: 0.6 });
        if (box && tip && !onLanded) {
          const [x, y] = [tip.left + tip.width / 2 - box.left, tip.top + tip.height / 2 - box.top];
          burst(stage.current, x, y, { count: entry.points + 1, kinds: ["heart"], far: 22 + entry.points * 7 });
        }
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
  // The line at the foot tells of this round while it's shown (the frame already knows of the next).
  const say = duo.say;
  const line = popped ? (onLanded ? null : `round ${index + 1} of ${view.rounds}`) : "let’s see…";
  useEffect(() => say?.(line), [say, line]);
  useEffect(() => () => say?.(null), [say]);
  const who = (role) => (role === duo.me ? "you" : nameOf(duo.names[role]));
  const colors = colorsFor(entry.round);
  const Next = duo.done ? Quiet : Go;
  return (
    <Room
      host={stage}
      data-phase="shown"
      data-points={entry.points}
      hearts={<Hearts view={view} popping={popped ? null : index} round={index + 1} />}
      dial={
        <Dial colors={colors} target={entry.target} open={open} value={entry.guess} owner={guesser} label={`${entry.card.left} to ${entry.card.right}: the guess and the target`}>
          <ClueCard clue={entry.clue} from={who(entry.giver)} owner={entry.giver} />
        </Dial>
      }
      ends={<Ends ends={entry.card} colors={colors} />}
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

/** The end: the score, and every round with its own little arc. Tap one to see it again. */
function Summary({ duo, view, onReplay }) {
  const who = (role) => (role === duo.me ? "you" : nameOf(duo.names[role]));
  const score = view.score;
  const stopped = duo.result?.ended === "stopped";
  return (
    <div className="sb sb--summary">
      <div className="sb-total" data-won={score >= IN_SYNC || undefined}>
        <span className="sb-total__n">
          <strong>{score}</strong>
          <span>of {MAX_POINTS}</span>
        </span>
        <span className="sb-total__line">{bullseyes(view.history, stopped)}</span>
      </div>
      <ol className="sb-rounds">
        {view.history.map((entry, i) => (
          <li key={i} style={{ "--i": i }}>
            <button type="button" className="sb-row" onClick={() => onReplay(i)} aria-label={`round ${i + 1}: ${entry.card.left} to ${entry.card.right}, clue ${entry.clue} from ${who(entry.giver)}, ${entry.points} points. show it again`}>
              <LittleDial target={entry.target} guess={entry.guess} owner={entry.giver === "a" ? "b" : "a"} colors={colorsFor(entry.round)} />
              <span className="sb-row__words">
                <span className="sb-row__clue" data-owner={entry.giver}>“{entry.clue}”</span>
                <span className="sb-row__card">
                  {entry.card.left} <i>·</i> {entry.card.right}
                </span>
              </span>
              <span className="sb-row__points">
                {entry.points}
                <Heart points={entry.points} />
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
  return <Round key={`${matchId}-${view.round}`} duo={duo} view={view} />;
}
