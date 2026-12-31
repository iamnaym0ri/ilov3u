import { useKept } from "../_kept/useKept.js";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FAIR, FORMS, PARTS } from "../../../../../../shared/duo/_words/nouns.js";
import { CLUE_MAX, DEW, TOTAL_PAIRS, cleanClue, clueClash, clueShape } from "../../../../../../shared/duo/_words/whisper.js";
import { sealPart } from "../../../../../lib/gameSeal.js";
import { feel } from "../../../games/_solo/feel.js";
import { burst, hop, nope, squash, swing, word as rise } from "../../../games/_solo/motion.js";
import { Roll } from "../../../games/_solo/show.jsx";
import { Face, Mark, useFaces } from "../../Players.jsx";
import { useDuoSignal } from "../../useDuo.js";
import { rememberPart, textOf, useSealedParts } from "../../sealedParts.js";
import { Painted, PaintedIn } from "../../../games/_solo/paint.jsx";
import { useFibre } from "../_tables/paper.jsx";
import { Bloom, Growth } from "../_words/Bloom.jsx";
import { BladeArt, DewArt, MoundletArt, WeedArt, night, useCards } from "./field-art.jsx";
import { useSeen } from "../_tables/seen.js";
import "./whisper.css";
import { pointOut } from "../../../../../shared/missing/missing.js";

// whisper grid, ours (phase 7b; shared/duo/whisper-grid.js, docs/phase-7.md "whisper grid, ours"):
// a 4×6 garden of 24 nouns. Each of you holds a key of three pairs and two weeds (the keys never
// share a card). The whisperer whispers one word for one of their pairs; the other plants two cards.
// Both of one pair: they bloom. Otherwise the planter hears how many of the two were halves of the
// whisperer's pairs, never which. Each whisper takes a drop of dew, a weed one more. All six pairs
// before the dew runs out.

// Four to a row, so a word is as big as the rest of the app's (the cards' order is the server's).
const COLUMNS = 4;
const FREE = { width: null, height: null }; // (whisper.css says how large)
const other = (role) => (role === "a" ? "b" : "a");
const PAIR_SHAPES = { 1: "♥", 2: "◆", 3: "★" };
const PAIR_NAMES = { 1: "heart", 2: "diamond", 3: "star" };
const keyWord = (mark) => (mark >= "1" && mark <= "3" ? `the ${PAIR_NAMES[mark]} pair` : mark === "w" ? "a weed" : "soil");

// The word lists (for compounds like "goldfish") load only when you whisper.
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

/** The whispers opened (phase 7a: each is a sealed `play` item the board names by id). */
function useOpened(duo) {
  const view = duo.view;
  const turns = view?.turns ?? [];
  const body = useSealedParts([view?.clue?.item, ...turns.map((turn) => turn.item)]);
  if (!view) return duo;
  const wordOf = (id) => textOf(body(id)) ?? "…";
  return {
    ...duo,
    view: { ...view, clue: view.clue ? { ...view.clue, word: wordOf(view.clue.item) } : view.clue, turns: turns.map((turn) => ({ ...turn, word: wordOf(turn.item) })) },
  };
}

/** What a plant earned, in words. */
function plantLine(turn, cards) {
  if (!turn?.at) return null;
  const two = `${cards[turn.at[0]]} + ${cards[turn.at[1]]}`;
  const weeds = turn.weeds ? ` · ${turn.weeds === 1 ? "a weed" : "two weeds"} pulled` : "";
  if (turn.bloom) return `${two}: they bloom ♡`;
  return `${two}: ${turn.halves === 0 ? "no halves" : turn.halves === 1 ? "one half" : "two halves, not a pair"}${weeds}`;
}

/** What a plant earned, for the headline: short. */
function plantCheer(turn) {
  if (turn.bloom) return "a pair, in bloom! ♡";
  if (turn.weeds) return turn.weeds === 1 ? "oh, a weed…" : "two weeds, oh dear…";
  return turn.halves === 0 ? "neither of those…" : turn.halves === 1 ? "one of them’s right ♡" : "halves of two pairs!";
}

/** What stands by the two cards for a moment. */
const plantWord = (turn) => (turn.weeds ? (turn.weeds === 1 ? "a weed!" : "two weeds!") : turn.halves === 0 ? "no halves" : turn.halves === 1 ? "one half ♡" : "two halves");

/** The six flowers to grow, and the dew: a drop on the blade of grass for each whisper left. One that's used falls. */
const along = (t, a, b, c, d) => (a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3).toFixed(1); // (a point on the blade's lower edge)
function Tally({ view }) {
  const { dew, bloomed } = view;
  const grown = ["a", "b"].flatMap((by) => Array(bloomed.filter((x) => x === by).length / 2).fill(by));
  return (
    <div className="wg-tally" role="img" aria-label={`${grown.length} of ${TOTAL_PAIRS} pairs in bloom, ${dew} ${dew === 1 ? "drop" : "drops"} of dew left`}>
      <span className="wg-tally__pairs">
        {Array.from({ length: TOTAL_PAIRS }, (_, i) => (
          <span key={i} data-grown={grown[i]}>
            <Painted now id={`whisper:mound:${night()}`} box={[0, 0, 26, 12]} width={26} className="wg-tally__mound" style={FREE}><MoundletArt dark={night()} /></Painted>
            {grown[i] ? <Bloom tone={grown[i] === "a" ? 0 : 1} /> : <Growth level={1} />}
          </span>
        ))}
      </span>
      <svg className="wg-tally__dew" viewBox="0 0 196 36">
        <PaintedIn id={`whisper:blade:${night()}`} box={[0, 0, 196, 36]}><BladeArt dark={night()} /></PaintedIn>
        {Array.from({ length: DEW }, (_, i) => {
          const t = (i + 0.7) / (DEW + 0.6);
          return (
            <g key={i} transform={`translate(${along(t, 2, 50, 120, 194)} ${along(t, 27, 5.500, 1.500, 15)})`}>
              <g className="wg-drop" data-dry={i >= dew || undefined} style={{ "--late": `${(i % 5) * -0.7}s` }}>
                <PaintedIn id="whisper:dew" box={[0, 0, 16, 20]} x={-8} y={-1} scale={1.2}><DewArt /></PaintedIn>
              </g>
            </g>
          );
        })}
      </svg>
      <span className="wg-tally__left" data-few={dew <= 3 || undefined}>
        <Roll value={dew} />
      </span>
    </div>
  );
}

function Weed({ className }) {
  return <Painted now id="whisper:weed" box={[0, 0, 24, 24]} width={30} className={className} style={FREE}><WeedArt /></Painted>;
}

export default function Game({ duo: sealed }) {
  const paper = useFibre();
  const duo = useOpened(sealed);
  const { view, me, names, pending } = duo;
  const them = other(me);
  const [lifted, setLifted] = useKept("whisper-grid", `${duo.match?.id}:${view?.turns?.length ?? 0}`, "lifted", [], Array.isArray);
  const [theirLift, setTheirLift] = useState([]);
  const [said, setSaid] = useState("");
  const [fresh, setFresh] = useState(null);
  const done = duo.done;
  const phase = view?.phase;
  const giver = view?.giver;
  const iWhisper = duo.active && phase === "clue" && giver === me;
  const iPlant = duo.active && phase === "plant" && giver === them;

  // Live bonus: while both are here, the whisperer sees which cards the planter is holding up.
  useDuoSignal(duo, "peek", (at) => setTheirLift(Array.isArray(at) ? at.filter(Number.isInteger).slice(0, 2) : []));
  useEffect(() => {
    if (iPlant) duo.signal("peek", lifted);
  }, [lifted, iPlant]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setLifted([]);
    setTheirLift([]);
  }, [phase, giver]);

  // A move arriving, live or while this was closed: shown once. A whisper pops up in its bubble; a
  // plant lifts its two cards, and they bloom or they don't.
  const turns = view?.turns?.length ?? 0;
  const last = view?.turns?.[turns - 1] ?? null;
  const stamp = turns * 2 + (last?.at ? 1 : 0);
  const seen = useSeen("whisper-grid", duo.match?.id, "moves", 0);
  const cheer = useRef(null);
  const garden = useRef(null);
  // What the two cards do: a pair is tied with a ribbon, hops and blooms; otherwise they sway and settle, and a word says how near it was.
  const act = (turn, at) => {
    const cards = at.map((i) => garden.current?.children[i]);
    if (!cards[0] || !cards[1]) return;
    const spots = cards.map((card) => [card.offsetLeft + card.offsetWidth / 2, card.offsetTop + card.offsetHeight / 2]);
    if (turn.bloom) {
      feel("right", 2);
      cards.forEach((card, i) => hop(card, { high: 13, delay: 60 + i * 130 }));
      spots.forEach(([x, y], i) => burst(garden.current, x, y, { count: 7, kinds: ["petal", "petal", "heart"], far: 52, delay: 330 + i * 130 }));
      return;
    }
    feel(turn.weeds ? "nope" : "slide");
    cards.forEach((card, i) => (turn.weeds ? squash(card, { hard: 1, delay: i * 80 }) : swing(card, { far: 5, beats: 2, delay: i * 80 })));
    const [x, y] = [(spots[0][0] + spots[1][0]) / 2, Math.min(spots[0][1], spots[1][1]) + Math.abs(spots[0][1] - spots[1][1]) / 2];
    rise(garden.current, Math.min(garden.current.offsetWidth - 48, Math.max(48, x)), Math.max(18, y), plantWord(turn), { size: 27, delay: 160 });
  };
  const show = (turn, at) => {
    setFresh({ at, bloom: turn.bloom, id: Date.now() });
    act(turn, at);
    if (done || duo.match?.status !== "active") return;
    duo.say?.(plantCheer(turn));
    clearTimeout(cheer.current);
    cheer.current = setTimeout(() => duo.say?.(null), 2600);
  };
  useEffect(() => () => clearTimeout(cheer.current), []);
  useEffect(() => {
    if (done) {
      clearTimeout(cheer.current);
      duo.say?.(null);
    }
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!view || stamp <= seen.value) return;
    seen.mark(stamp);
    if (!last) return;
    if (!last.at && last.giver === them) {
      feel("step", 2);
      setSaid(`${names[them]} whispered ${last.word}`);
    } else if (last.at && last.giver === me) {
      setSaid(`${names[them]} planted ${plantLine(last, view.cards)}`);
      show(last, last.at);
    }
  }, [stamp]); // eslint-disable-line react-hooks/exhaustive-deps

  // The last pair, just now: the whole garden hops, one flower after the other.
  useEffect(() => {
    if (!done || !fresh || !view?.bloomed) return undefined;
    const timer = setTimeout(() => {
      const all = [...(garden.current?.children ?? [])].filter((card) => card.dataset?.bloomed);
      if (all.length) feel(duo.result?.won ? "win" : "set");
      all.forEach((card, i) => hop(card, { high: duo.result?.won ? 14 : 5, delay: i * 55 }));
    }, 1000);
    return () => clearTimeout(timer);
  }, [done, fresh]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!view?.cards) return null;

  const tap = (at) => {
    if (!iPlant || pending) return;
    if (view.bloomed[at] || view.pulled[at]) {
      feel("nope");
      nope(garden.current?.children[at], { far: 5 });
      duo.showError(view.bloomed[at] ? "that one’s already blooming ♡" : "that one was a weed ♡");
      return;
    }
    feel(lifted.includes(at) ? "set" : "lift");
    setLifted((now) => (now.includes(at) ? now.filter((x) => x !== at) : [...now, at].slice(-2)));
  };
  const plant = async () => {
    if (!iPlant || pending || lifted.length !== 2) return;
    const index = view.turns.length - 1;
    const pair = [...lifted];
    const next = await duo.move({ type: "plant", at: pair });
    if (!next) return;
    const turn = next.view.turns[index];
    setLifted([]);
    if (next.view.turns.length && next.status !== "done" && turn) show({ ...turn, at: pair }, pair);
    else {
      setFresh({ at: pair, bloom: turn?.bloom, id: Date.now() });
      if (turn) act({ ...turn, at: pair }, pair);
    }
    setSaid(plantLine({ ...turn, at: pair }, view.cards));
  };

  return (
    <div className="wg" style={paper} data-me={me} data-phase={phase} data-done={done || undefined}>
      <p className="wg-sr" aria-live="polite">
        {said}
      </p>
      {done ? <Ending duo={duo} /> : <Header duo={duo} />}
      <Grid duo={duo} garden={garden} lifted={iPlant ? lifted : theirLift} fresh={fresh} canTap={iPlant && !pending} onTap={tap} />
      {!done && (
        <div className="wg-actions">
          {iWhisper && <Compose duo={duo} />}
          {iPlant && (
            <button type="button" className="duo-button duo-button--big" disabled={pending || lifted.length !== 2} onClick={plant}>
              {lifted.length === 2 ? `plant ${view.cards[lifted[0]]} + ${view.cards[lifted[1]]} ♡` : lifted.length ? "and one more…" : "tap two cards"}
            </button>
          )}
          {!iWhisper && !iPlant && <Waiting duo={duo} />}
        </div>
      )}
      <Story duo={duo} />
    </div>
  );
}

/** Over the garden: my pairs to whisper for, or the whisper itself, or their face while they think. */
function Header({ duo }) {
  const { view, me } = duo;
  const faces = useFaces();
  const { giver } = view;
  if (view.phase === "clue" && giver === me) {
    return (
      <div className="wg-head">
        <Tally view={view} />
        <ul className="wg-aim" aria-label="your pairs still to bloom">
          {[1, 2, 3].map((pair) => {
            const at = [...view.mine].flatMap((mark, i) => (mark === String(pair) ? [i] : []));
            return (
              <li key={pair} data-key={pair} data-grown={at.every((i) => view.bloomed[i]) || undefined}>
                <i aria-hidden="true">{PAIR_SHAPES[pair]}</i>
                <span>{at.map((i) => view.cards[i]).join(" + ")}</span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }
  return (
    <div className="wg-head">
      <Tally view={view} />
      <div className="wg-say" data-owner={giver}>
        <Face owner={giver} picture={giver === me ? faces.mine : faces.theirs} />
        <p className="wg-bubble" data-word={view.phase === "plant" || undefined} key={view.clue?.word ?? "thinking"}>
          {view.phase === "plant" ? (
            <span className="wg-bubble__clue" style={{ "--letters": view.clue?.word?.length ?? 6 }}>
              <span className="wg-sr">“{view.clue?.word ?? "…"}”</span>
              {/* (Letter by letter, as one whispers.) */}
              <span aria-hidden="true">
                {[..."“", ...(view.clue?.word ?? "…"), ..."”"].map((letter, i) => (
                  <i key={i} style={{ "--i": i }}>
                    {letter}
                  </i>
                ))}
              </span>
            </span>
          ) : (
            <span className="wg-dots" aria-label="thinking of a whisper">
              <i /><i /><i />
            </span>
          )}
        </p>
      </div>
    </div>
  );
}

/** A ribbon from one card of the pair to the other, with a heart in its middle; it's gone after a moment. */
function Ribbon({ garden, at }) {
  const [line, setLine] = useState(null);
  useLayoutEffect(() => {
    const [a, b] = at.map((i) => garden.current?.children[i]).map((card) => card && [card.offsetLeft + card.offsetWidth / 2, card.offsetTop + card.offsetHeight / 2]);
    if (!a || !b) return;
    // It hangs through a little, to the side it has more room on.
    const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const bow = Math.min(34, long * 0.2) * (b[0] >= a[0] ? 1 : -1);
    const [px, py] = [mx - ((b[1] - a[1]) / long) * bow, my + ((b[0] - a[0]) / long) * bow];
    setLine({ d: `M${a}Q${px} ${py} ${b}`, x: (mx + px) / 2, y: (my + py) / 2 });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!line) return null;
  return (
    <svg className="wg-ribbon" aria-hidden="true">
      <path className="wg-ribbon__under" pathLength="1" d={line.d} />
      <path className="wg-ribbon__top" pathLength="1" d={line.d} />
      <path className="wg-ribbon__shine" pathLength="1" d={line.d} />
      <g transform={`translate(${line.x} ${line.y})`}>
        <path className="wg-ribbon__heart" d="M0 13C-9 6-14 1-14-5a7.500 7.500 0 0 1 14-3.700A7.500 7.500 0 0 1 14-5C14 1 9 6 0 13Z" />
        <path className="wg-ribbon__glint" d="M-10.500-4.500C-10.500-7.500-8.500-9.200-6-9" />
      </g>
    </svg>
  );
}

function Grid({ duo, garden, lifted, fresh, canTap, onTap }) {
  const art = useCards();
  const { view, me, names } = duo;
  const them = other(me);
  const done = duo.done;
  const keys = done && view.keys ? view.keys : null;
  // Planting for their key, mine only says which cards it can't be: it steps back.
  const quiet = view.phase === "plant" && view.giver === them && !done;
  return (
    <div ref={garden} className="wg-grid" role="group" aria-label="the garden" data-quiet={quiet || undefined} data-drawn={art ? "" : undefined} style={{ ...art, "--columns": COLUMNS }}>
      {view.cards.map((word, at) => {
        const mine = view.mine[at];
        const bloomedBy = view.bloomed[at];
        const pulled = view.pulled[at];
        const theirs = keys ? keys[them][at] : null;
        const label = [
          word,
          bloomedBy ? "in bloom" : null,
          pulled ? "a weed, pulled" : null,
          !keys && mine !== "." ? `on your key: ${keyWord(mine)}` : null,
          keys ? `yours: ${keyWord(keys[me][at])}, ${names[them]}’s: ${keyWord(theirs)}` : null,
        ]
          .filter(Boolean)
          .join(", ");
        const isFresh = fresh?.at?.includes(at);
        return (
          <button
            key={at}
            type="button"
            className="wg-card"
            style={{ "--i": at }}
            data-key={mine !== "." && !keys ? mine : undefined}
            data-bloomed={bloomedBy || undefined}
            data-pulled={pulled || undefined}
            data-lifted={lifted.includes(at) || undefined}
            data-fresh={isFresh ? (fresh.bloom ? "bloom" : "plain") : undefined}
            aria-pressed={lifted.includes(at)}
            aria-label={label}
            disabled={!canTap}
            onClick={() => onTap(at)}
          >
            {bloomedBy && <Bloom tone={bloomedBy === "a" ? 0 : 1} className="wg-card__bloom" />}
            {pulled && <Weed className="wg-card__weed" />}
            <span className="wg-card__word" style={{ "--letters": word.length }}>
              {word}
            </span>
            <span className="wg-card__marks" aria-hidden="true">
              {mine !== "." && !bloomedBy && <span className="wg-card__mark" data-owner={me} data-key={mine}>{mine === "w" ? <Weed /> : PAIR_SHAPES[mine]}</span>}
              {theirs && theirs !== "." && !bloomedBy && <span className="wg-card__mark" data-owner={them} data-key={theirs}>{theirs === "w" ? <Weed /> : PAIR_SHAPES[theirs]}</span>}
            </span>
          </button>
        );
      })}
      {fresh?.bloom && <Ribbon key={fresh.id} garden={garden} at={fresh.at} />}
    </div>
  );
}

function Compose({ duo }) {
  const { view, me } = duo;
  const [text, setText] = useState("");
  const [refused, setRefused] = useState(null);
  const input = useRef(null);
  const everyday = useEverydayCheck();
  const clue = cleanClue(text);
  // The phone's check (the server can't read a sealed whisper): one word, not a card nor too close to one.
  const clash = clue ? clueClash(clue, view.cards, { everyday, parts: PARTS, forms: FORMS, fair: FAIR }) : null;
  const problem = text.trim() ? (clueShape(clue) ?? (clash ? `too close to “${clash}” ♡` : null)) : null;
  const ready = Boolean(clue) && !problem && !duo.pending;
  const send = async (event) => {
    event.preventDefault();
    if (!clue && pointOut([{ at: input, say: "one word" }], { so: "it’s whispered" })) return;
    if (!ready) return;
    setRefused(null);
    let why = null;
    const item = await sealPart("whisper-grid", "word", { text: clue }).catch(() => null);
    if (!item) {
      setRefused(`“${clue}” didn’t go through ♡ try again?`);
      return;
    }
    rememberPart(item, { game: "whisper-grid", part: "word", text: clue });
    const next = await duo.move({ type: "clue", item }, { quiet: true, onFailure: (failure) => (why = failure) });
    if (next) {
      feel("step", 3);
      setText("");
      input.current?.blur();
    } else if (why?.sent) {
      feel("nope");
      setRefused(why.message || `“${clue}” didn’t go through ♡ try again?`);
    }
  };
  return (
    <form className="wg-compose" onSubmit={send} data-owner={me}>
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
          placeholder="one word for one pair…"
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="send"
          maxLength={CLUE_MAX + 4}
        />
      </label>
        <button type="submit" className="duo-button wg-compose__send" onMouseDown={(event) => event.preventDefault()} disabled={duo.pending}>
          whisper ♡
        </button>
      </div>
      <p className="wg-compose__hint" data-problem={problem || refused ? true : undefined} role={problem || refused ? "alert" : undefined}>
        {problem ?? refused ?? "it always means two cards · mind your weeds"}
      </p>
    </form>
  );
}

function Waiting({ duo }) {
  const { view, me, names } = duo;
  const them = other(me);
  const last = view.turns[view.turns.length - 1];
  if (view.phase === "plant" && view.giver === me) return <p className="wg-waiting">{names[them]} is choosing two cards for it</p>;
  return <p className="wg-waiting">{last?.at ? plantLine(last, view.cards) : `${names[them]} whispers first ♡`}</p>;
}

function Ending({ duo }) {
  const { view, result, me, names } = duo;
  const them = other(me);
  const won = result?.won;
  return (
    <div className="wg-ending" data-won={won || undefined}>
      <Tally view={view} />
      <p>
        {won
          ? `a whole garden, and ${result.score} ${result.score === 1 ? "drop" : "drops"} of dew to spare ♡`
          : result?.ended
            ? `${result?.found ?? view.bloomed.filter(Boolean).length / 2} of ${TOTAL_PAIRS} pairs in bloom`
            : "the dew ran out, the flowers stay ♡"}
      </p>
      <p className="wg-ending__legend">
        <span data-owner={me}>
          <Mark owner={me} /> your key
        </span>{" "}
        ·{" "}
        <span data-owner={them}>
          <Mark owner={them} /> {names[them]}’s
        </span>
      </p>
    </div>
  );
}

/** The whispers so far, turn by turn: what the planter works from, and the keepsake at the end. */
function Story({ duo }) {
  const { view, me, names } = duo;
  // (The one being planted is already in its bubble over the garden.)
  const turns = view.turns.filter((turn) => turn.at || duo.done);
  if (!turns.length) return null;
  const name = (role) => (role === me ? "you" : names[role]);
  return (
    <ol className="wg-story" aria-label="the whispers">
      {turns.map((turn, index) => (
        <li key={index} data-owner={turn.giver}>
          <span className="wg-story__who">
            <Mark owner={turn.giver} />
            {name(turn.giver)}
          </span>
          <span className="wg-story__clue">“{turn.word}”</span>
          <span className="wg-story__picks" data-bloom={turn.bloom || undefined}>
            {turn.at ? plantLine(turn, view.cards) : "planting…"}
          </span>
        </li>
      ))}
    </ol>
  );
}
