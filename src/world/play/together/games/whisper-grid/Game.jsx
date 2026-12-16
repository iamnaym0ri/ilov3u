import { useKept } from "../_kept/useKept.js";
import { useEffect, useRef, useState } from "react";
import { FAIR, FORMS, PARTS } from "../../../../../../shared/duo/_words/nouns.js";
import { CLUE_MAX, COLUMNS, DEW, TOTAL_PAIRS, cleanClue, clueClash, clueShape } from "../../../../../../shared/duo/_words/whisper.js";
import { haptic } from "../../../../../lib/native.js";
import { sealPart } from "../../../../../lib/gameSeal.js";
import { Mark } from "../../DuoStage.jsx";
import { useDuoSignal } from "../../useDuo.js";
import { rememberPart, textOf, useSealedParts } from "../../sealedParts.js";
import { Bloom } from "../_words/Bloom.jsx";
import "./whisper.css";

// whisper grid, ours (phase 7b; shared/duo/whisper-grid.js, docs/phase-7.md "whisper grid, ours"):
// a 4×6 garden of 24 nouns. Each of you holds a key of three pairs and two weeds (the keys never
// share a card). The whisperer whispers one word for one of their pairs; the other plants two cards.
// Both of one pair: they bloom. Otherwise the planter hears how many of the two were halves of the
// whisperer's pairs, never which. Each whisper takes a drop of dew, a weed one more. All six pairs
// before the dew runs out.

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

/** The dew: a drop for each whisper left. */
function Dew({ dew }) {
  return (
    <div className="wg-dew" role="img" aria-label={`${dew} ${dew === 1 ? "drop" : "drops"} of dew left`}>
      {Array.from({ length: DEW }, (_, i) => (
        <svg key={i} viewBox="0 0 12 16" className="wg-drop" data-dry={i >= dew || undefined} aria-hidden="true">
          <path d="M6 1C4 5 1.5 7.5 1.5 10.5a4.5 4.5 0 0 0 9 0C10.5 7.5 8 5 6 1z" />
        </svg>
      ))}
    </div>
  );
}

function Weed({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21V11M12 14c-3-1-6-4-6-8 3 1 6 4 6 8zM12 12c3-1 6-4 6-8-3 1-6 4-6 8z" fill="#7d8f5a" stroke="#56653b" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M9 21h6" stroke="#56653b" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export default function Game({ duo: sealed }) {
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

  // Their moves arriving: a soft tap, and VoiceOver hears what happened.
  const seen = useRef(null);
  const last = view?.turns?.[view.turns.length - 1] ?? null;
  useEffect(() => {
    if (!view) return;
    const stamp = `${view.turns.length}:${last?.at ? 1 : 0}`;
    const before = seen.current;
    seen.current = stamp;
    if (!before || before === stamp || !last) return;
    if (!last.at && last.giver === them) {
      haptic("light");
      setSaid(`${names[them]} whispered ${last.word}`);
    } else if (last.at && last.giver === me) {
      haptic(last.bloom ? "success" : "light");
      setSaid(`${names[them]} planted ${plantLine(last, view.cards)}`);
      setFresh({ at: last.at, bloom: last.bloom, id: Date.now() });
    }
  }, [view?.turns.length, last?.at]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!view?.cards) return null;

  const tap = (at) => {
    if (!iPlant || pending) return;
    if (view.bloomed[at] || view.pulled[at]) {
      duo.showError(view.bloomed[at] ? "that one’s already blooming ♡" : "that one was a weed ♡");
      return;
    }
    haptic("light");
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
    setFresh({ at: pair, bloom: turn?.bloom, id: Date.now() });
    haptic(turn?.bloom ? "success" : turn?.weeds ? "warning" : "light");
    setSaid(plantLine({ ...turn, at: pair }, view.cards));
  };

  return (
    <div className="wg" data-me={me} data-phase={phase} data-done={done || undefined}>
      <p className="wg-sr" aria-live="polite">
        {said}
      </p>
      {done ? <Ending duo={duo} /> : <Header duo={duo} />}
      <Grid duo={duo} lifted={iPlant ? lifted : theirLift} fresh={fresh} canTap={iPlant && !pending} onTap={tap} />
      {!done && (
        <div className="wg-actions">
          {iWhisper && <Compose duo={duo} />}
          {iPlant && (
            <div className="wg-pickbar">
              <p className="wg-pickbar__hint">
                {lifted.length === 2
                  ? `plant ${view.cards[lifted[0]]} + ${view.cards[lifted[1]]}?`
                  : `tap two cards for ${names[giver]}’s “${view.clue?.word ?? "…"}” · only ${names[giver]}’s key counts now`}
              </p>
              <button type="button" className="duo-button duo-button--big" disabled={pending || lifted.length !== 2} onClick={plant}>
                plant these two ♡
              </button>
            </div>
          )}
          {!iWhisper && !iPlant && <Waiting duo={duo} />}
        </div>
      )}
      <Story duo={duo} />
    </div>
  );
}

function Header({ duo }) {
  const { view, me, names } = duo;
  const them = other(me);
  const found = view.bloomed.filter(Boolean).length / 2;
  const clue = view.phase === "plant" ? view.clue : null;
  return (
    <div className="wg-head">
      <Dew dew={view.dew} />
      {clue && (
        <div className="wg-bubble" data-owner={view.giver}>
          <span className="wg-bubble__from">{view.giver === them ? `${names[them]} whispers` : "you whispered"}</span>
          <span className="wg-bubble__clue">“{clue.word}”</span>
          <span className="wg-bubble__progress">a pair, somewhere ♡</span>
        </div>
      )}
      <p className="wg-head__count">
        <strong>{found}</strong> of {TOTAL_PAIRS} pairs in bloom · {view.dew} {view.dew === 1 ? "drop" : "drops"} of dew
      </p>
    </div>
  );
}

function Grid({ duo, lifted, fresh, canTap, onTap }) {
  const { view, me, names } = duo;
  const them = other(me);
  const done = duo.done;
  const keys = done && view.keys ? view.keys : null;
  return (
    <div className="wg-grid" role="group" aria-label="the garden" style={{ "--columns": COLUMNS }}>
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
            data-key={mine !== "." ? mine : undefined}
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
  const open = [1, 2, 3].filter((pair) => [...view.mine].some((mark, at) => mark === String(pair) && !view.bloomed[at]));
  const send = async (event) => {
    event.preventDefault();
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
      haptic("success");
      setText("");
      input.current?.blur();
    } else if (why?.sent) {
      haptic("warning");
      setRefused(why.message || `“${clue}” didn’t go through ♡ try again?`);
    }
  };
  return (
    <form className="wg-compose" onSubmit={send} data-owner={me}>
      <p className="wg-aim">
        your pairs still to bloom:{" "}
        {open.map((pair) => (
          <span key={pair} className="wg-aim__pair" data-key={String(pair)}>
            {PAIR_SHAPES[pair]} {view.cards.filter((_, at) => view.mine[at] === String(pair)).join(" + ")}
          </span>
        ))}
      </p>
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
      <button type="submit" className="duo-button duo-button--big wg-compose__send" disabled={!ready}>
        {clue && !problem ? `whisper “${clue}” ♡` : "whisper ♡"}
      </button>
      <p className="wg-compose__hint" data-problem={problem || refused ? true : undefined} role={problem || refused ? "alert" : undefined}>
        {problem ?? refused ?? "a whisper always means two cards · mind your weeds"}
      </p>
    </form>
  );
}

function Waiting({ duo }) {
  const { view, me, names } = duo;
  const them = other(me);
  if (view.phase === "plant" && view.giver === me) return <p className="wg-waiting">{names[them]} is planting two cards for your “{view.clue?.word ?? "…"}”</p>;
  const last = view.turns[view.turns.length - 1];
  return (
    <p className="wg-waiting">
      {last?.at && (
        <>
          {plantLine(last, view.cards)}
          <br />
        </>
      )}
      {last ? `now ${names[them]} is thinking of a whisper` : `${names[them]} whispers first ♡`}
    </p>
  );
}

function Ending({ duo }) {
  const { view, result, me, names } = duo;
  const them = other(me);
  const won = result?.won;
  return (
    <div className="wg-ending" data-won={won || undefined}>
      <Bloom tone={0} className="wg-ending__flower" />
      {won ? (
        <>
          <h3>
            all six pairs · {result.score} {result.score === 1 ? "drop" : "drops"} of dew to spare
          </h3>
          <p>a whole garden, grown together ♡</p>
        </>
      ) : (
        <>
          <h3>{result?.ended ? "the round was ended" : "the dew ran out"}</h3>
          <p>
            {result?.found ?? view.bloomed.filter(Boolean).length / 2} of {TOTAL_PAIRS} pairs in bloom, together ♡
          </p>
        </>
      )}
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
  const turns = view.turns;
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
