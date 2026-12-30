import { createPortal } from "react-dom";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { LIMITS, SIDE, TIERS } from "../../../../../../shared/duo/doodle-post.js";
import { checkDrawing } from "../../../../../../shared/duo/drawing.js";
import { feel } from "../../../games/_solo/feel.js";
import { burst, clear, deal, fly, hop, land, nope, spring, squash, stillness, swell } from "../../../games/_solo/motion.js";
import { Swap, useShow } from "../../../games/_solo/show.jsx";
import { Card, Go, Quiet, Tool } from "../../../games/_solo/Solo.jsx";
import { useEdge } from "../_made/edge.js";
import { Mark } from "../../Players.jsx";
import Sketch from "../_draw/Sketch.jsx";
import SealedSketch from "../_draw/SealedSketch.jsx";
import Studio from "../_draw/Studio.jsx";
import { Pen, inkTones } from "../_draw/Pens.jsx";
import { sealDrawing, useSealedDrawing } from "../_draw/sealed.js";
import { dropDraft } from "../_draw/draft.js";
import { line } from "../_draw/strokes.js";
import { Envelope, Letterbox, Peg, Pegs, Postmark, Stamp, usePost } from "./Post.jsx";
import "./doodle.css";

// doodle post: pick a word (three letters on the desk), draw it with the small kit on the paper that hangs from the thread, stamp it
// and post it. The other one takes it out of its envelope, watches it replay stroke by stroke, and spells the word from a bank of
// letters (phase 7a: the doodle travels sealed, a `play` item the move names; nothing is streamed live). Right guesses add the word's
// points and swap who draws; "give up" ends the run and hangs up everything you drew together.

const tierOf = (tier) => TIERS.find((each) => each.id === tier);
const pointsOf = (tier) => tierOf(tier)?.points ?? 1;
/** "an easy", "a medium", "a hard". */
const aTier = (tier) => tierOf(tier)?.a ?? "a";
const ordinal = (n) => {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${teen ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
};
/** Replays this phone has already played (so reopening the game doesn't replay it again). */
const watched = new Set();
/** Doodles posted from this phone a moment ago: they get their stamp now (reopened, they simply have it). */
const posted = new Set();

export default function Game({ duo }) {
  const look = usePost();
  const { view, me, them, names, done, match } = duo;
  const said = useAnnouncements(duo);
  const [cheer, enough] = useCheer(duo);
  const edge = useRef(null);
  const drawing = view?.drawer === me;
  let at = "wait";
  if (done) at = "end";
  else if (cheer) at = "cheer";
  else if (view?.phase === "guess") at = drawing ? "theirs" : "guess";
  else if (drawing) at = view.phase === "pick" ? "pick" : "draw";
  useEdge(edge, at);
  if (!view || !me) return null;
  const outside = at === "wait" || at === "theirs";
  let body;
  if (at === "end") body = <Finale duo={duo} />;
  else if (at === "cheer") body = <Cheer duo={duo} cheer={cheer} onDone={enough} />;
  else if (at === "pick") body = <Pick duo={duo} />;
  else if (at === "draw") body = <DrawTurn duo={duo} />;
  else if (at === "theirs") body = <TheyGuess duo={duo} />;
  else if (at === "guess") body = <Guess duo={duo} />;
  else body = <Waiting duo={duo} />;
  return (
    <div className="doodle" style={look} data-owner={me} data-at={at}>
      <span className="doodle-gate" data-here={outside || undefined}>
        <Letterbox name={names[them]} up={at === "theirs"} full={at === "theirs"} />
      </span>
      <i ref={edge} className="doodle-desk" aria-hidden="true" />
      <Swap className="doodle-steps" at={at === "end" ? "end" : `${match.id}-${at}-${view.round}`} way={at === "theirs" || at === "cheer" ? "fade" : "up"}>
        {body}
      </Swap>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  );
}

/** A right guess holds the next word back for a moment (a tap goes on): what was guessed, by whom, and the doodle it was. */
function useCheer({ view, me }) {
  const [seen, setSeen] = useState(() => ({ round: view?.round, cheer: null }));
  const doodle = useRef(null);
  if (view?.phase === "guess" && view.drawing) doodle.current = { round: view.round, id: view.drawing };
  if (view && view.round !== seen.round) {
    const right = seen.round != null && view.round > seen.round && view.last?.guessedBy;
    const id = doodle.current?.round === view.round - 1 ? doodle.current.id : null;
    setSeen({ round: view.round, cheer: right ? { ...view.last, mine: view.last.guessedBy === me, id, tier: TIERS.find((tier) => tier.points === view.last.points)?.id } : null });
  }
  const enough = useCallback(() => setSeen((now) => (now.cheer ? { ...now, cheer: null } : now)), []);
  return [seen.cheer, enough];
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
function RunLine({ view }) {
  return (
    <p className="doodle__run">
      doodle {view.round}
      {view.round > 1 && (
        <>
          {" · "}
          <strong>{view.points} ♡</strong> together
        </>
      )}
    </p>
  );
}

/** How the last word went, on top of the next pick. */
function LastRound({ duo }) {
  const { view, me, names } = duo;
  const last = view.last;
  if (!last?.guessedBy) return <RunLine view={view} />;
  return (
    <p className="doodle__run">
      {last.guessedBy === me ? `you got “${last.word}”` : `${names[last.guessedBy]} got “${last.word}”`}
      {" · "}
      <strong>{view.points} ♡</strong> together
    </p>
  );
}

/** The paper where it hangs: on the thread, by two pegs. */
function Hung({ children, sheet, className = "" }) {
  return (
    <div className={`doodle-hung ${className}`.trim()}>
      <Pegs />
      <div ref={sheet} className="doodle-sheet">
        {children}
      </div>
    </div>
  );
}

// ---------- picking ----------

function Pick({ duo }) {
  const { view, pending } = duo;
  const list = useRef(null);
  const [picked, setPicked] = useState(null);
  const choices = view.choices ?? [];
  const words = choices.join("|");
  const first = useRef(true);
  // Three letters come onto the desk; other words, and the next three do.
  useLayoutEffect(() => {
    deal(list.current?.children ?? [], { from: (i) => ({ x: i % 2 ? 60 : -60, y: 26, rotate: i % 2 ? 7 : -7, opacity: 0 }), step: 80, delay: first.current ? 120 : 0 });
    first.current = false;
  }, [words]);
  const choose = async (choice) => {
    if (picked != null || pending) return;
    setPicked(choice);
    feel("set");
    const letter = list.current.children[choice];
    spring(letter.querySelector(".doodle-mark"), { scale: 1.8, rotate: -20, opacity: 0 }, {}, { kind: "snap" });
    squash(letter, { hard: 0.5, delay: 70 });
    if (!(await duo.move({ type: "pick", choice }))) setPicked(null);
  };
  return (
    <div className="doodle__pick">
      <LastRound duo={duo} />
      <div ref={list} className="doodle__choices" data-picked={picked != null || undefined}>
        {choices.map((word, index) => {
          const tier = TIERS[index];
          return (
            <button key={`${tier.id}-${word}`} type="button" className="doodle__choice" data-tier={tier.id} data-on={picked === index || undefined} disabled={pending && picked == null} onClick={() => choose(index)}>
              <span className="doodle__choice-tier">{tier.id}</span>
              <strong>{word}</strong>
              <span className="doodle__choice-stamp" role="img" aria-label={`${tier.points} point${tier.points === 1 ? "" : "s"}`}>
                <Stamp tier={tier.id} hearts={tier.points} />
                <Postmark />
              </span>
            </button>
          );
        })}
      </div>
      {!view.rerolled && (
        <Quiet
          icon="again"
          className="doodle__link"
          disabled={pending || picked != null}
          onClick={() => {
            feel("slide");
            duo.move({ type: "reroll" });
          }}
        >
          none of these? new words
        </Quiet>
      )}
    </div>
  );
}

// ---------- drawing ----------

function DrawTurn({ duo }) {
  const { view, match, names, them } = duo;
  const onSend = async (all) => {
    // Checked here (the server can't see it), then sealed to the space; the move names the item.
    try {
      checkDrawing(all, { height: SIDE, limits: LIMITS });
    } catch {
      return false;
    }
    const ms = all.reduce((sum, stroke) => {
      let t = stroke[1] * 10;
      for (let i = 6; i < stroke.length; i += 3) t += stroke[i] * 10;
      return sum + t;
    }, 0);
    feel("tap");
    const item = await sealDrawing("doodle-post", all).catch(() => null);
    if (!item) return false;
    const key = `${match.id}:${view.round}`;
    posted.add(key);
    const next = await duo.move({ type: "draw", item, ms });
    if (!next) posted.delete(key);
    return Boolean(next);
  };
  return (
    <Studio
      className="doodle__studio"
      draftKey={`doodle:${match.id}:${view.round}`}
      height={SIDE}
      limits={LIMITS}
      label={`drawing paper: draw ${view.word}`}
      top={<Pegs />}
      sendLabel={`send to ${names[them]}`}
      sending={duo.pending}
      onSend={onSend}
      fullNote="out of ink ♡ undo a little, or send it"
    />
  );
}

// ---------- waiting for them to pick or draw ----------

const wave = (y, from, to, high) => Array.from({ length: 19 }, (_, i) => [from + ((to - from) * i) / 18, y + high * Math.sin((i / 18) * Math.PI * 5)]);
/** What the pen does on their paper: lines and loops, nothing of the real doodle (it's a surprise). */
const SCRIBBLES = [
  line(1, wave(300, 190, 800, 46), 1500, 500),
  line(5, wave(500, 160, 640, 52), 1300, 700),
  line(5, wave(490, 700, 850, 26), 500, 300),
  line(3, wave(700, 230, 780, 46), 1500, 800),
];

/** Their paper: when they're here a pen runs over it, over and over; else it hangs there, the pen lying on the desk. */
function TheirPaper({ busy }) {
  const [play, setPlay] = useState(1);
  const again = useRef(0);
  useEffect(() => () => clearTimeout(again.current), []);
  const moves = busy && !stillness();
  return (
    <div className="doodle__secret" aria-hidden="true">
      <Sketch strokes={SCRIBBLES} mode={!busy ? "blank" : moves ? "replay" : "still"} playKey={play} onEnd={() => (again.current = setTimeout(() => setPlay((n) => n + 1), 1800))} />
    </div>
  );
}

/** They choose: three letters on the thread, and one after the other is thought about. */
function TheirLetters({ busy }) {
  const row = useRef(null);
  useEffect(() => {
    if (!busy) return undefined;
    let i = 0;
    const timer = setInterval(() => {
      const all = row.current?.querySelectorAll(".doodle__letter-shut") ?? [];
      if (all.length && document.visibilityState === "visible") hop(all[[0, 2, 1][i++ % 3]], { high: 12, lean: i % 2 ? 4 : -4 });
    }, 1900);
    return () => clearInterval(timer);
  }, [busy]);
  return (
    <div ref={row} className="doodle__letters" aria-hidden="true">
      <Pegs pegs={0} />
      {TIERS.map((tier) => (
        <span key={tier.id} className="doodle__letter-shut">
          <Peg />
          <Envelope part="shut" />
        </span>
      ))}
    </div>
  );
}

function Waiting({ duo }) {
  const { view, here, them, names } = duo;
  const drawing = view.phase === "draw";
  return (
    <div className="doodle__wait">
      <LastRound duo={duo} />
      {drawing ? (
        <Hung>
          <TheirPaper busy={here} />
        </Hung>
      ) : (
        <TheirLetters busy={here} />
      )}
      <div className="doodle__below">
        <p className="doodle__wait-line">{drawing ? `${aTier(view.tier)} word, worth ${pointsOf(view.tier)} ♡` : `${names[them]} picks a word next`}</p>
      </div>
      {drawing && !here && (
        <span className="doodle__lying" style={inkTones(2)} aria-hidden="true">
          <Pen cap />
        </span>
      )}
    </div>
  );
}

// ---------- guessing ----------

/** The doodle comes out of its envelope: it lands on the desk, opens, the paper goes up onto the thread, and the envelope is put away. */
function useUnpack(on, done) {
  const sheet = useRef(null);
  const wrap = useRef([]); // (its back and its front: the paper comes up between them)
  const show = useShow();
  const skip = useRef(null);
  useLayoutEffect(() => {
    if (!on) return undefined;
    const paper = sheet.current;
    const both = wrap.current;
    const env = both[0];
    const hung = paper.parentElement;
    const pegs = hung.querySelectorAll(".doodle-peg");
    // (It hangs by its upper edge: small, that edge is where it's put.)
    const [small, inside] = [(env.offsetWidth * 0.74) / paper.offsetWidth, env.offsetTop - hung.offsetTop + env.offsetHeight * 0.14];
    paper.style.visibility = "hidden";
    pegs.forEach((peg) => (peg.style.visibility = "hidden"));
    const finish = () => {
      if (!skip.current) return;
      skip.current = null;
      delete hung.dataset.tucked;
      paper.style.visibility = "";
      pegs.forEach((peg) => (peg.style.visibility = ""));
      done();
    };
    skip.current = finish;
    show(async (rest) => {
      both.forEach((half, i) => land(half, { high: 90, lean: -5, hit: i ? undefined : () => feel("set") }));
      await rest(300);
      both.forEach((half) => (half.dataset.open = ""));
      feel("slide");
      await rest(170);
      paper.style.visibility = "";
      hung.dataset.tucked = "";
      spring(paper, { y: inside, scale: small }, { y: inside - env.offsetHeight * 0.8, scale: small }, { kind: "set", hold: true });
      await rest(210);
      delete hung.dataset.tucked;
      spring(paper, null, {}, { kind: "set" });
      clear(both, { to: { y: 110, scale: 0.9, opacity: 0 }, step: 0, ms: 230 });
      await rest(230);
      pegs.forEach((peg, i) => {
        peg.style.visibility = "";
        spring(peg, { y: -16, scale: 1.3, opacity: 0 }, {}, { kind: "snap", delay: i * 60 });
      });
      feel("tap");
      await rest(150);
      finish();
    });
    return () => void (skip.current = null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { sheet, wrap, skip: () => skip.current && (show(() => {}), skip.current()) };
}

function Guess({ duo }) {
  const { view, names, them, match, pending } = duo;
  const r = `${match.id}:${view.round}`;
  const bank = view.bank ?? [];
  const pattern = view.pattern ?? [];
  const total = pattern.reduce((sum, n) => sum + n, 0);
  const { strokes: drawing } = useSealedDrawing(view.drawing);
  const [play, setPlay] = useState(() => (watched.has(r) ? 0 : 1));
  const [playing, setPlaying] = useState(() => !watched.has(r));
  const [opening, setOpening] = useState(() => !watched.has(r) && !stillness());
  const { sheet, wrap, skip } = useUnpack(opening, () => setOpening(false));
  // One slot per letter of the word: the bank tile in it, or null.
  const [filled, setFilled] = useState(() => Array(total).fill(null));
  const placed = filled.filter((index) => index != null);
  const [order, setOrder] = useState(() => bank.map((_, index) => index));
  const [wrong, setWrong] = useState(false);
  const [asking, setAsking] = useState(false);
  const slots = useRef([]);
  const tiles = useRef([]);
  const row = useRef(null);
  const letters = useRef(null);
  const clearTimer = useRef(0);
  useEffect(() => () => clearTimeout(clearTimer.current), []);
  const busy = pending || wrong;

  // The letters come up out of the desk's drawer while the envelope is still being opened: they can be tapped at once.
  useLayoutEffect(() => {
    deal(letters.current?.children ?? [], { step: 16, delay: 60 });
  }, []);
  // A letter goes over to its blank, and back to where it came from.
  const was = useRef(filled);
  useLayoutEffect(() => {
    const before = was.current;
    was.current = filled;
    if (before === filled) return;
    let back = 0;
    before.forEach((index, slot) => {
      if (index == null || filled.includes(index)) return;
      const letter = tiles.current[index]?.firstElementChild;
      if (letter && slots.current[slot]) go(letter, slots.current[slot], tiles.current[index], back++ * 26);
    });
    filled.forEach((index, slot) => {
      if (index == null || before[slot] === index) return;
      const letter = slots.current[slot]?.firstElementChild;
      if (letter && tiles.current[index]) go(letter, tiles.current[index], slots.current[slot], 0);
    });
  }, [filled]);

  // The line at the foot says what it wasn't, until the next letter.
  const say = duo.say;
  const [not, setNot] = useState(null);
  useEffect(() => {
    if (!not) return undefined;
    say?.(`not “${not}”, try again ♡`);
    return () => say?.(null);
  }, [not, say]);

  const submit = async (next) => {
    const guess = next.map((index) => bank[index]).join("");
    const answer = await duo.move({ type: "guess", guess });
    if (answer?.view?.phase === "guess") {
      // Not it: a little shake, then the letters hop back.
      feel("nope");
      setWrong(true);
      nope(row.current);
      setNot(answer.view.tries?.at(-1) ?? guess);
      clearTimer.current = setTimeout(() => {
        setFilled(Array(total).fill(null));
        setWrong(false);
      }, 560);
    } else if (!answer) setFilled(Array(total).fill(null));
  };
  const tap = (index) => {
    const slot = filled.indexOf(null);
    if (busy || filled.includes(index) || slot < 0) return;
    const next = filled.slice();
    next[slot] = index;
    setFilled(next);
    setNot(null);
    feel("step", placed.length);
    if (!next.includes(null)) submit(next);
  };
  /** A letter in a blank goes back to the bank. */
  const lift = (slot) => {
    if (busy || filled[slot] == null) return;
    const next = filled.slice();
    next[slot] = null;
    setFilled(next);
    feel("lift");
  };
  const back = () => {
    for (let slot = filled.length - 1; slot >= 0; slot -= 1) if (filled[slot] != null) return lift(slot);
  };
  const mixing = useRef(null);
  const mix = () => {
    mixing.current = new Map(tiles.current.map((tile) => [tile, tile?.getBoundingClientRect()]));
    const next = [...order];
    for (let i = next.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    setOrder(next);
    feel("slide");
  };
  useLayoutEffect(() => {
    for (const [tile, from] of mixing.current ?? []) if (tile) spring(tile, away(from, tile), {}, { kind: "set" });
    mixing.current = null;
  }, [order]);

  // The blanks, in the word's shape ("ice cream": 3, then 5).
  let k = 0;
  const groups = pattern.map((length) => Array.from({ length }, () => k++));
  const cols = bank.length > 12 ? 7 : 6;
  const tries = view.tries ?? [];

  return (
    <div className="doodle__guess">
      <Hung sheet={sheet}>
        <Sketch
          strokes={drawing ?? []}
          mode={opening || !drawing ? "blank" : playing ? "replay" : "still"}
          playKey={play}
          onEnd={() => {
            setPlaying(false);
            watched.add(r);
          }}
          label={`${names[them]}’s doodle`}
        >
          {!playing && (
            <Tool
              icon="again"
              className="doodle__again"
              label="watch it again"
              onClick={() => {
                feel("tap");
                setPlaying(true);
                setPlay((n) => n + 1);
              }}
            />
          )}
        </Sketch>
      </Hung>
      {opening && (
        <>
          <span ref={(node) => void (node && (wrap.current[0] = node))} className="doodle__wrap" aria-hidden="true">
            <Envelope part="back" />
          </span>
          <span ref={(node) => void (node && (wrap.current[1] = node))} className="doodle__wrap doodle__wrap--front" aria-hidden="true" onClick={skip}>
            <Envelope part="front" />
          </span>
        </>
      )}
      <div ref={row} className="doodle__blanks" role="group" data-wrong={wrong || undefined} aria-label={`${total} letters`} data-size={total > 8 ? "small" : undefined}>
        {groups.map((group, g) => (
          <span className="doodle__word" key={g}>
            {group.map((slot) => (
              <button
                key={slot}
                ref={(node) => void (slots.current[slot] = node)}
                type="button"
                className="doodle__blank"
                disabled={busy || filled[slot] == null}
                onClick={() => lift(slot)}
                aria-label={filled[slot] != null ? `${bank[filled[slot]]}, tap to take it back` : `blank ${slot + 1}`}
              >
                {filled[slot] != null && <span className="doodle__letter">{bank[filled[slot]]}</span>}
              </button>
            ))}
          </span>
        ))}
      </div>
      <div ref={letters} className="doodle__bank" style={{ "--cols": cols }} role="group" aria-label="letters">
        {order.map((index) => (
          <button key={index} ref={(node) => void (tiles.current[index] = node)} type="button" className="doodle__tile" disabled={busy || filled.includes(index)} data-used={filled.includes(index) || undefined} onClick={() => tap(index)} aria-label={bank[index]}>
            <span className="doodle__letter">{bank[index]}</span>
          </button>
        ))}
      </div>
      <div className="doodle__tools">
        <Tool icon="undo" onClick={back} disabled={busy || !placed.length} label="take back a letter" />
        <Tool icon={<MixIcon />} onClick={mix} disabled={busy} label="mix the letters">
          mix
        </Tool>
        <span className="doodle__tries" aria-label={tries.length ? `tried ${tries.join(", ")}` : undefined}>
          {tries.slice(-2).map((word, i) => (
            <s key={`${tries.length}-${i}-${word}`}>{word}</s>
          ))}
        </span>
        <Quiet onClick={() => setAsking(true)} disabled={busy}>
          give up
        </Quiet>
      </div>
      <Over at={row}>
        <Card open={asking} title="give up on this one?" onClose={() => setAsking(false)}>
          <p className="doodle__ask">
            the word is shown and this run ends
            {view.points ? ` with ${view.points} ♡` : ""}.
          </p>
          {/* The same shape as the frame's "stop this game?": keep going first, the way out below. */}
          <Go onClick={() => setAsking(false)}>no, keep guessing ♡</Go>
          <Quiet
            disabled={pending}
            onClick={async () => {
              await duo.move({ type: "pass" });
              setAsking(false);
            }}
          >
            yes, show me the word
          </Quiet>
        </Card>
      </Over>
    </div>
  );
}
/** A card lies over the whole game, not only over this step of it. */
const Over = ({ at, children }) => (at.current ? createPortal(children, at.current.closest(".doodle")) : null);
const away = (from, node) => {
  const to = node.getBoundingClientRect();
  return { x: from.left + from.width / 2 - to.left - to.width / 2, y: from.top + from.height / 2 - to.top - to.height / 2 };
};
/** A letter from one place to another, a little nearer to the eye on its way. */
const go = (letter, from, to, delay) => fly(letter, from.getBoundingClientRect(), to.getBoundingClientRect(), { arc: 12, ms: 210, scale: [1.12, 1], delay, lands: 0.5 });
const MixIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.500 7.500H7C11.500 7.500 12.500 16.500 17 16.500H20.500M17.500 13.500l3 3-3 3M3.500 16.500H7c1.700 0 2.900-1.300 4-3M13.300 10.400C14.300 8.800 15.400 7.500 17 7.500H20.500M17.500 4.500l3 3-3 3" />
  </svg>
);

// ---------- the drawer, waiting for the guess ----------

function TheyGuess({ duo }) {
  const { view, names, them, here, match } = duo;
  const key = `${match.id}:${view.round}`;
  const [fresh] = useState(() => posted.has(key) && !stillness());
  const sheet = useRef(null);
  const slips = useRef(null);
  const show = useShow();
  const tries = view.tries ?? [];
  const first = view.triesCount - tries.length;
  // Posted: whatever this phone still kept for this doodle (a reply lost on the way) can go.
  useEffect(() => {
    posted.delete(key);
    dropDraft(`doodle:${key}`);
  }, [key]);
  // Just sent: the stamp goes on, the postmark over it, and the flag at the gate goes up (doodle.css).
  useLayoutEffect(() => {
    if (!fresh) return;
    const paper = sheet.current;
    const [stamp, mark] = [paper.querySelector(".doodle-stamp"), paper.querySelector(".doodle-mark")];
    spring(paper, { scale: 1.14, y: 14 }, {}, { kind: "set" });
    spring(stamp, { x: 40, y: -60, scale: 1.9, rotate: 24, opacity: 0 }, {}, { kind: "snap", delay: 300 });
    spring(mark, { scale: 1.9, rotate: -16, opacity: 0 }, {}, { kind: "snap", delay: 620 });
    show(async (rest) => {
      await rest(370);
      feel("tap");
      await rest(320);
      feel("set");
      squash(paper, { hard: 0.4 });
      await rest(420);
      feel("step", 3);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Each guess comes out of the letterbox.
  const count = useRef(view.triesCount);
  useLayoutEffect(() => {
    const news = view.triesCount - count.current;
    count.current = view.triesCount;
    if (news <= 0) return;
    const all = [...(slips.current?.children ?? [])].slice(-news);
    const box = slips.current?.closest(".doodle")?.querySelector(".doodle-box")?.getBoundingClientRect();
    all.forEach((slip, i) => {
      const to = slip.getBoundingClientRect();
      spring(slip, { x: box ? box.left + box.width * 0.2 - to.left - to.width / 2 : 90, y: box ? box.top + box.height * 0.4 - to.top : -60, scale: 0.3, rotate: 20, opacity: 0 }, {}, { kind: "set", delay: i * 120 });
    });
    feel("lift");
  }, [view.triesCount]);
  return (
    <div className="doodle__theirs" data-fresh={fresh || undefined}>
      <RunLine view={view} />
      <Hung sheet={sheet}>
        <SealedSketch id={view.drawing} label={`your doodle of ${view.word}`} />
        <span className="doodle-posted" aria-hidden="true">
          <Stamp tier={view.tier} hearts={pointsOf(view.tier)} />
          <Postmark />
        </span>
      </Hung>
      <div className="doodle__below">
        <p className="doodle__wait-line">your “{view.word}” is in the post</p>
        {tries.length > 0 ? (
          <p ref={slips} className="doodle__their-tries">
            {tries.map((word, index) => (
              <span key={`${first + index}-${word}`} data-old={index < tries.length - 3 || undefined}>
                {word}?
              </span>
            ))}
          </p>
        ) : (
          here && <p className="doodle__wait-sub">{`${names[them]}’s guesses come out here ♡`}</p>
        )}
      </div>
    </div>
  );
}

// ---------- a right guess ----------

function Cheer({ duo, cheer, onDone }) {
  const { names } = duo;
  const root = useRef(null);
  const show = useShow();
  const say = duo.say;
  // The foot holds the moment too (the board says who got it; the foot, what it's worth).
  useEffect(() => {
    say?.(`+${cheer.points} ♡ together`);
    return () => say?.(null);
  }, [cheer, say]);
  useEffect(() => {
    const timer = setTimeout(onDone, stillness() ? 1800 : 2500);
    return () => clearTimeout(timer);
  }, [onDone]);
  useLayoutEffect(() => {
    const node = root.current;
    const mark = node.querySelector(".doodle__got");
    const sheet = node.querySelector(".doodle-sheet");
    if (stillness()) return void feel("win");
    if (!cheer.mine && sheet) spring(sheet, { scale: 0.88, y: -14 }, {}, { kind: "set" });
    spring(mark, { scale: 2.1, rotate: 18, opacity: 0 }, {}, { kind: "snap", delay: 420 });
    feel("right", 2);
    show(async (rest) => {
      node.querySelectorAll(".doodle__letter").forEach((letter, i) => hop(letter, { high: 18, delay: i * 45 }));
      await rest(490);
      feel("win");
      if (sheet) squash(sheet, { hard: 0.6 });
      swell(mark, { much: 0.08, delay: 160 });
      const [box, at] = [node.getBoundingClientRect(), mark.getBoundingClientRect()];
      const [x, y] = [at.left + at.width / 2 - box.left, at.top + at.height / 2 - box.top];
      burst(node, x, y, { count: 6 + cheer.points * 2, kinds: ["heart", "star", "heart"], far: 96, size: 19 });
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const letters = [...cheer.word];
  const tries = cheer.tries > 1 ? `on the ${ordinal(cheer.tries)} try` : "first try!";
  return (
    <button ref={root} type="button" className="doodle__cheer" onClick={onDone} aria-live="polite">
      <Hung className={cheer.id ? "" : "doodle-hung--word"}>
        {cheer.id ? <SealedSketch id={cheer.id} label={`the doodle of ${cheer.word}`} /> : <span className="ink-page doodle__blankpage" />}
        <span className="doodle__got">
          <strong>{cheer.mine ? "you got it!" : `${names[cheer.guessedBy]} got it!`}</strong>
          <span>{tries}</span>
        </span>
      </Hung>
      <span className="doodle__blanks" aria-label={`“${cheer.word}”`} data-size={letters.length > 9 ? "small" : undefined}>
        {cheer.word.split(" ").map((part, g) => (
          <span className="doodle__word" key={g} aria-hidden="true">
            {[...part].map((letter, i) => (
              <span key={i} className="doodle__blank" data-right="">
                <span className="doodle__letter">{letter}</span>
              </span>
            ))}
          </span>
        ))}
      </span>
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
  const wall = useRef(null);
  const reveal = duo.reveal;
  const held = duo.revealed === false;
  useEffect(() => {
    if (!held) return undefined;
    const timer = setTimeout(() => {
      const box = word.current?.getBoundingClientRect();
      reveal?.(box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null);
    }, stillness() ? 0 : 900);
    return () => clearTimeout(timer);
  }, [held, reveal]);
  // The word is turned over, then everything you drew is hung up, one after the other.
  useLayoutEffect(() => {
    if (!held) return;
    spring(word.current, { y: -30, scale: 0.6, rotate: -6, opacity: 0 }, {}, { kind: "lively", delay: 180 });
    deal([...(wall.current?.children ?? [])].slice(0, 12), { from: (i) => ({ y: -30, rotate: i % 2 ? 9 : -9, opacity: 0 }), step: 90, most: 700, kind: "lively", delay: 420 });
    feel("slide");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const watchable = rounds.some((round) => round.drawing);
  return (
    <div className="doodle__finale">
      <div className="doodle__reveal" ref={word}>
        {missed ? (
          <>
            <span>{!passed ? "the last one was" : missed.by === me ? `${names[them]} couldn’t guess your` : "it was"}</span>
            <strong>“{missed.word}”</strong>
          </>
        ) : (
          <>
            <span>run finished</span>
            <strong>{guessed ? "what a run ♡" : "a little run ♡"}</strong>
          </>
        )}
      </div>
      <p className="doodle__score">
        {guessed ? `${guessed} ${guessed === 1 ? "doodle" : "doodles"} guessed${watchable ? ", tap one to watch it again" : ""}` : "this one got away ♡ start a new run?"}
      </p>
      {rounds.length > 0 && (
        <ul ref={wall} className="doodle__gallery" data-few={rounds.length < 5 ? rounds.length : undefined} aria-label="this run’s doodles">
          {rounds.map((round, index) => (
            <li key={`${index}-${round.word}`} style={{ "--turn": `${[-1.6, 1.3, -0.7, 1.9, -1.2][index % 5]}deg` }}>
              <button
                type="button"
                className="doodle__thumb"
                data-owner={round.by}
                data-missed={!round.guessed || undefined}
                disabled={!round.drawing}
                onClick={() => {
                  feel("tap");
                  setOpen(index);
                }}
              >
                {round.drawing ? <SealedSketch id={round.drawing} label={`${round.word}, drawn by ${round.by === me ? "you" : names[round.by]}`} /> : <span className="ink-page doodle__blankpage" />}
                <span className="doodle__thumb-word">{round.word}</span>
                <span className="doodle__thumb-by">
                  <Mark owner={round.by} />
                  {round.by === me ? "you" : names[round.by]}
                  {round.guessed && <b>+{round.points}</b>}
                </span>
              </button>
              <Pegs pegs={1} />
            </li>
          ))}
        </ul>
      )}
      <Over at={word}>
        <Viewer round={open != null ? rounds[open] : null} names={names} me={me} onClose={() => setOpen(null)} />
      </Over>
    </div>
  );
}

/** One doodle from the run, big, replaying. */
function Viewer({ round, names, me, onClose }) {
  const [play, setPlay] = useState(1);
  const [playing, setPlaying] = useState(!stillness());
  useEffect(() => {
    if (round) setPlaying(!stillness());
  }, [round]);
  return (
    <Card open={Boolean(round)} title={round ? `“${round.word}”` : ""} onClose={onClose} className="doodle__viewer">
      {round && (
        <>
          <SealedSketch id={round.drawing} mode={playing ? "replay" : "still"} playKey={play} onEnd={() => setPlaying(false)} label={round.word}>
            {!playing && (
              <Tool
                icon="again"
                className="doodle__again"
                label="watch it again"
                onClick={() => {
                  setPlaying(true);
                  setPlay((n) => n + 1);
                }}
              />
            )}
          </SealedSketch>
          <p className="doodle__ask">
            by {round.by === me ? "you" : names[round.by]}
            {round.guessed ? `, guessed ${round.tries > 1 ? `on the ${ordinal(round.tries)} try` : "first try"}` : ", the one that got away"}
          </p>
          <Go onClick={onClose}>close</Go>
        </>
      )}
    </Card>
  );
}
