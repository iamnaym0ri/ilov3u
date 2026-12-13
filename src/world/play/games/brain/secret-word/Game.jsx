import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../../../../lib/api.js";
import { openKey, openPart, sealPart, tagsOf } from "../../../../../lib/gameSeal.js";
import { EditPencil } from "../../../../../shared/edit/EditPencil.jsx";
import BrainGame from "../common/BrainGame.jsx";
import { feel } from "../common/feel.js";
import { readStore, useReducedMotion, writeStore } from "../common/hooks.js";
import { EXTRA_WORDS, isWordShape, pinnedLetters, triesFor, wordStatus } from "./words.js";
import { guessMessages } from "../../../../../../shared/games/secretWord.js";
import "./secret-word.css";
import { DEFAULT_TZ } from "../../../../../../shared/timeZone.js";

// The secret word, sealed (phase 7a; server/lib/secretWord.js, shared/games/secretWord.js) and ours
// (phase 7b; docs/phase-7.md "the secret word, ours"): your partner sets a word of 4 to 7 letters on
// their phone, which seals its key (and their note) to the space and gives the server only tags.
// This phone opens the key, turns each guess into tags, and the server answers with a plant: how
// many letters are in bloom (the right place) and how many are seeds (in the word, elsewhere),
// counted, never letter by letter, plus the bee, who settles on one right place a guess and pins
// it above the garden. No coloured letters, no coloured keyboard: guesses are typed in a plain field.

const WordPicker = lazy(() => import("./WordPicker.jsx"));

const GAME = "secret-word";
const PUZZLE_KEY = ["games", GAME];
const SAVE = "ilov3u:brain:secret-word";
const HISTORY = "ilov3u:brain:secret-word:history";

// The guesses a word may be: the shared word list (4 to 7 letters of it), with a few extras. It's
// big, so it arrives just after the garden is on screen.
let dictionary = null;
const loadDictionary = () =>
  import("../../../../../../shared/duo/_words/lexicon.js").then((module) => {
    if (!dictionary) {
      const list = module.lexicon();
      const extra = new Set(EXTRA_WORDS);
      dictionary = { has: (word) => isWordShape(word) && (list.has(word) || extra.has(word)) };
    }
    return dictionary;
  });

const dayLabel = (day) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: DEFAULT_TZ }).toLowerCase();

function praise(tries, max) {
  if (tries === 1) return "first try?! that’s magic.";
  if (tries === max) return "phew, the very last try!";
  if (tries <= 3) return `${tries} tries. who told you?`;
  return `${tries} tries. found it ♡`;
}

function usePuzzle() {
  return useQuery({ queryKey: PUZZLE_KEY, queryFn: () => api(`/me/games/${GAME}`), staleTime: 60_000, refetchOnWindowFocus: true });
}

/** Today's key and note, opened from the sealed item the partner set (null until it arrives). */
function useWordKey(puzzle) {
  const [opened, setOpened] = useState({ id: null, key: null, note: null, missing: false });
  useEffect(() => {
    if (!puzzle?.key) return undefined;
    let live = true;
    (async () => {
      const key = await openKey(puzzle.key).catch(() => null);
      const body = key ? await openPart(puzzle.key, { part: "key" }).catch(() => null) : null;
      if (live) setOpened({ id: puzzle.key, key, note: typeof body?.text === "string" ? body.text : null, missing: !key });
    })();
    return () => {
      live = false;
    };
  }, [puzzle?.key]);
  return opened.id === puzzle?.key ? opened : { id: null, key: null, note: null, missing: false };
}

/** The letters of today's guesses: this phone's copy, or the sealed list another phone saved. */
function useGuessLetters(puzzle, play) {
  const [guesses, setGuesses] = useState(() => {
    const saved = readStore(SAVE, null);
    return saved?.day === puzzle.day && saved.id === puzzle.id ? saved.guesses : [];
  });
  const rows = play?.rows?.length ?? 0;
  useEffect(() => {
    if (!play?.guesses || guesses.length >= rows) return;
    let live = true;
    openPart(play.guesses, { part: "guesses" })
      .then((body) => {
        if (live && Array.isArray(body?.words) && body.words.length > guesses.length) setGuesses(body.words.slice(0, triesFor(puzzle.length)).map(String));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [play?.guesses, rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const remember = useCallback(
    (next) => {
      setGuesses(next);
      writeStore(SAVE, { day: puzzle.day, id: puzzle.id, guesses: next });
    },
    [puzzle.day, puzzle.id],
  );
  return [guesses, remember];
}

/** Our bee: round, striped, two wings. */
function Bee({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 20" width={size} height={size * 0.84} className="sw-bee" aria-hidden="true">
      <ellipse cx="9" cy="6" rx="4.5" ry="3.6" fill="#eef4ff" stroke="#6b4a78" strokeWidth="1.2" />
      <ellipse cx="15" cy="5.5" rx="4" ry="3.2" fill="#eef4ff" stroke="#6b4a78" strokeWidth="1.2" />
      <ellipse cx="12" cy="12.5" rx="7.5" ry="5.6" fill="#ffd36e" stroke="#6b4a78" strokeWidth="1.4" />
      <path d="M10 7.6v9.8M14 7.6v9.8" stroke="#6b4a78" strokeWidth="2" />
      <circle cx="18" cy="11.4" r="0.9" fill="#6b4a78" />
    </svg>
  );
}

// Where a plant's flowers sit, up to seven, and its seeds in the soil.
const FLOWERS = [
  [24, 12],
  [14, 17],
  [34, 17],
  [8, 26],
  [40, 26],
  [19, 6],
  [30, 6],
];
const FLOWER_COLOURS = ["#f28fb8", "#b98ad6", "#f6a6c9", "#9f7bd0", "#f4b0cc", "#c49be0", "#ea86b0"];

/** A guess's plant: a pot, a stem, a flower per letter in bloom, a seed per letter elsewhere. */
function Plant({ blooms, seeds, grow }) {
  return (
    <svg viewBox="0 0 48 58" className="sw-plant" data-grow={grow || undefined} aria-hidden="true">
      <g className="sw-plant__stem">
        <path d="M24 44V14" stroke="#6fae7a" strokeWidth="2.4" strokeLinecap="round" />
        {blooms > 1 && <path d="M24 34c-6-2-10-8-10-16M24 34c6-2 10-8 10-16" fill="none" stroke="#6fae7a" strokeWidth="2" strokeLinecap="round" />}
        {blooms > 3 && <path d="M24 38c-9-1-15-6-16-12M24 38c9-1 15-6 16-12" fill="none" stroke="#6fae7a" strokeWidth="1.8" strokeLinecap="round" />}
        <path d="M24 40c-5 0-8-3-9-6 4 0 8 2 9 6zM24 36c5 0 8-3 9-6-4 0-8 2-9 6z" fill="#8cc596" />
        {FLOWERS.slice(0, blooms).map(([x, y], i) => (
          <g key={i} className="sw-plant__flower" style={{ "--i": i }} transform={`translate(${x} ${y})`}>
            {[0, 72, 144, 216, 288].map((turn) => (
              <ellipse key={turn} cx="0" cy="-3.2" rx="2.4" ry="3.2" fill={FLOWER_COLOURS[i]} transform={`rotate(${turn})`} />
            ))}
            <circle r="1.8" fill="#ffd36e" />
          </g>
        ))}
      </g>
      <path d="M10 44h28l-3 12H13z" fill="#e7a27f" stroke="#8d5b47" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M9 42h30v4H9z" fill="#d98d6b" stroke="#8d5b47" strokeWidth="1.4" strokeLinejoin="round" />
      {Array.from({ length: seeds }, (_, i) => (
        <ellipse key={i} cx={14 + i * 3.4} cy="49.5" rx="1.3" ry="0.9" fill="#5d3b2c" />
      ))}
    </svg>
  );
}

/** A small flower for the count beside a plant (drawn: the UI font has no U+273F flower). */
function Bloom() {
  return (
    <svg viewBox="-5 -5 10 10" width="11" height="11" className="sw-bloom" aria-hidden="true">
      {[0, 72, 144, 216, 288].map((turn) => (
        <ellipse key={turn} cx="0" cy="-2.4" rx="1.8" ry="2.4" fill="#f28fb8" transform={`rotate(${turn})`} />
      ))}
      <circle r="1.4" fill="#ffd36e" />
    </svg>
  );
}

const countLine = (row) => `${row.blooms} in bloom, ${row.seeds} ${row.seeds === 1 ? "seed" : "seeds"}${Number.isInteger(row.bee) ? `, the bee on letter ${row.bee + 1}` : ""}`;

/** The places the bee has pinned, above the garden: the letter where the bee settled, a dash elsewhere. */
function Pins({ length, pinned }) {
  return (
    <div className="sw-pins" aria-label={`the word: ${length} letters${Object.keys(pinned).length ? `, the bee has shown ${Object.entries(pinned).map(([at, letter]) => `${letter} at ${Number(at) + 1}`).join(", ")}` : ""}`}>
      {Array.from({ length }, (_, i) => (
        <span key={i} className="sw-pin" data-pinned={pinned[i] ? true : undefined}>
          {pinned[i] ? (
            <>
              <Bee size={14} />
              <b>{pinned[i]}</b>
            </>
          ) : (
            <b aria-hidden="true">·</b>
          )}
        </span>
      ))}
    </div>
  );
}

/** The garden: one line a guess, its letters and its plant. */
function Garden({ guesses, rows, length, growRow }) {
  if (!rows.length) return null;
  return (
    <ol className="sw-garden" aria-label="your guesses">
      {rows.map((row, n) => {
        const word = guesses[n] ?? null;
        return (
          <li key={n} className="sw-line" aria-label={`guess ${n + 1}${word ? `, ${word}` : ""}: ${countLine(row)}`}>
            <span className="sw-line__word" style={{ "--n": length }}>
              {word
                ? [...word].map((letter, i) => (
                    <span key={i} className="sw-letter" data-bee={row.bee === i || undefined}>
                      {row.bee === i && <Bee size={12} />}
                      {letter}
                    </span>
                  ))
                : "· · ·"}
            </span>
            <Plant blooms={row.blooms} seeds={row.seeds} grow={growRow === n} />
            <span className="sw-line__count" aria-hidden="true">
              <Bloom /> {row.blooms} · ∘ {row.seeds}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Spread({ history }) {
  const won = Object.values(history).filter((r) => r.status === "won");
  const top = Math.max(6, ...won.map((r) => r.tries ?? 0));
  const counts = Array.from({ length: top }, (_, i) => won.filter((r) => r.tries === i + 1).length);
  const most = Math.max(1, ...counts);
  return (
    <div className="sw-spread" aria-label="how many tries your words took">
      {counts.map((count, i) => (
        <div key={i} className="sw-spread__bar">
          <span>{i + 1}</span>
          <i style={{ "--w": `${Math.max(8, (count / most) * 100)}%` }} data-empty={count === 0 || undefined}>
            {count}
          </i>
        </div>
      ))}
    </div>
  );
}

function Play({ today, onSticker }) {
  const puzzle = { ...today.puzzle, day: today.day };
  const length = puzzle.length ?? 5;
  const tries = triesFor(length);
  const client = useQueryClient();
  const reduced = useReducedMotion();
  const { key, note, missing } = useWordKey(puzzle);
  const [play, setPlay] = useState(today.play ?? { rows: [], tries: 0, solved: false, done: false, guesses: null, pinned: [] });
  const [guesses, remember] = useGuessLetters(puzzle, play);
  const [current, setCurrent] = useState("");
  const [message, setMessage] = useState(null);
  const [shake, setShake] = useState(0);
  const [growRow, setGrowRow] = useState(null);
  const [streak, setStreak] = useState(today.streak ?? 0);
  const [history, setHistory] = useState(() => readStore(HISTORY, {}));
  const busy = useRef(false);
  const field = useRef(null);
  const rows = play.rows;
  const status = wordStatus(rows, length);
  const pinned = pinnedLetters(guesses, rows);

  useEffect(() => {
    loadDictionary().catch(() => {});
  }, []);

  // A finished game shown again on another day's visit still counts in their history.
  useEffect(() => {
    if (status === "playing" || history[puzzle.day]) return;
    const next = { ...history, [puzzle.day]: { status, tries: rows.length } };
    setHistory(next);
    writeStore(HISTORY, next);
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  const say = useCallback((text) => setMessage({ text, key: Date.now() }), []);

  const submit = useCallback(async () => {
    if (busy.current) return;
    if (current.length !== length) {
      setShake((n) => n + 1);
      feel("oops");
      say(`${length} letters, please ♡`);
      return;
    }
    if (!key) {
      say("today’s word is still on its way. try again in a moment?");
      return;
    }
    busy.current = true;
    try {
      const words = dictionary ?? (await loadDictionary().catch(() => null));
      if (words && !words.has(current)) {
        setShake((n) => n + 1);
        feel("oops");
        say("hm, that one isn’t in my little dictionary");
        return;
      }
      // The guess as tags under today's key; the letters only in this phone's sealed list.
      const parts = guessMessages(current);
      const [pos, has] = await Promise.all([tagsOf(key, parts.pos), tagsOf(key, parts.has)]);
      const next = [...guesses, current];
      const list = await sealPart(GAME, "guesses", { words: next }).catch(() => null);
      const answer = await api(`/me/games/${GAME}/guess`, { method: "POST", body: { day: puzzle.day, pos, has, cls: parts.cls, ...(list ? { guesses: list } : {}) } });
      remember(next);
      setPlay(answer.play);
      setStreak(answer.streak);
      setCurrent("");
      setMessage(null);
      setGrowRow(answer.play.rows.length - 1);
      client.setQueryData(PUZZLE_KEY, (old) => (old ? { ...old, play: answer.play, streak: answer.streak } : old));
      const settle = reduced ? 0 : 700;
      const result = wordStatus(answer.play.rows, length);
      if (result === "won") {
        setTimeout(() => feel("win"), settle);
        // The stickers a find earns are the server's to give (the first find, three tries, a week).
        setTimeout(() => (answer.rewards ?? []).forEach((card) => onSticker?.(card)), settle);
      } else if (result === "lost") setTimeout(() => feel("oops"), settle);
      else feel(answer.row?.blooms ? "good" : "place");
    } catch (error) {
      say(error?.status === 409 ? "today’s word is done ♡" : error?.body?.message ?? "that guess didn’t go through. try again?");
      if (error?.status === 409) client.invalidateQueries({ queryKey: PUZZLE_KEY });
    } finally {
      busy.current = false;
    }
  }, [current, guesses, key, length, puzzle.day, remember, client, onSticker, reduced, say]);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), 2400);
    return () => clearTimeout(timer);
  }, [message]);

  const done = status !== "playing";
  const found = status === "won" ? guesses[rows.length - 1] : null;
  const left = tries - rows.length;

  return (
    <div className="sw-play" data-done={done || undefined}>
      <Pins length={length} pinned={done && found ? Object.fromEntries([...found].map((letter, i) => [i, letter])) : pinned} />
      <Garden guesses={guesses} rows={rows} length={length} growRow={growRow} />
      <p className="sw-message" role="status" key={message?.key}>
        {message?.text ?? (status === "playing" && rows.length === 0 ? (missing ? "today’s word is on its way from your partner’s phone…" : `a ${length}-letter word, picked for you ♡`) : "")}
      </p>
      {done ? (
        <div className="brain-done sw-done" data-status={status} data-just-finished={growRow !== null || undefined}>
          {status === "won" ? (
            <>
              <h3>{praise(rows.length, tries)}</h3>
              <p>
                {found ? (
                  <>
                    it was <b className="sw-answer">{found}</b>
                  </>
                ) : (
                  "found it"
                )}
                {streak > 1 && <> · {streak} days in a row</>}
              </p>
            </>
          ) : (
            <>
              <h3>so close, lovely</h3>
              <p>today’s word stays your partner’s secret. a new one tomorrow ♡</p>
            </>
          )}
          {status === "won" && note && (
            <p className="sw-note">
              <span>your partner’s note</span>
              {note}
            </p>
          )}
          <Spread history={history} />
          <p className="sw-tomorrow">a new secret word every day your partner sets one ✧</p>
        </div>
      ) : (
        <form
          className="sw-plant-form"
          data-shake={shake ? (shake % 2 ? "a" : "b") : undefined}
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <input
            ref={field}
            className="sw-field"
            style={{ "--n": length }}
            value={current}
            maxLength={length}
            disabled={!key}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            aria-label={`your guess, ${length} letters`}
            placeholder={"·".repeat(length)}
            onChange={(event) => {
              const word = event.target.value.toLowerCase().replace(/[^a-z]/g, "").slice(0, length);
              if (word.length > current.length) feel("tap");
              setCurrent(word);
            }}
          />
          <button type="submit" className="brain-btn sw-plant-button" disabled={!key || current.length !== length}>
            plant it ♡
          </button>
          <p className="sw-left">
            {left} {left === 1 ? "try" : "tries"} left
          </p>
        </form>
      )}
    </div>
  );
}

/** No word today: nothing set by the partner (there's no built-in tin), or no connection. */
function NoWord({ offline, waiting }) {
  return (
    <div className="sw-play">
      <p className="sw-message" role="status">
        {offline ? "the secret word needs a connection ♡ try again in a moment." : "no secret word for today yet. your partner sets them, a day at a time ♡"}
      </p>
      {!offline && waiting > 0 && <p className="sw-tomorrow">{waiting === 1 ? "one word is waiting for a day ahead ✧" : `${waiting} words are waiting for the days ahead ✧`}</p>}
    </div>
  );
}

export default function SecretWord({ onSticker }) {
  const query = usePuzzle();
  const today = query.data ?? null;
  const [editing, setEditing] = useState(false);
  return (
    <BrainGame
      id={GAME}
      className="sw-game"
      status={
        today ? (
          <>
            {dayLabel(today.day)}
            <small>{today.puzzle ? "picked by your partner ♡" : "no word yet"}</small>
          </>
        ) : (
          "today’s word"
        )
      }
      tools={<EditPencil compact label="the secret words" onClick={() => setEditing(true)} className="sw-picker-edit" />}
      howToTitle="the secret word"
      howTo={
        <ul>
          <li>
            your partner picks a word of <b>four to seven letters</b>. you get <b>four more tries than it has letters</b>.
          </li>
          <li>
            each guess grows a little plant: a <b>flower</b> for every letter in its right place, a <b>seed</b> for every letter that’s in the word somewhere else. the plant tells you how many, never which.
          </li>
          <li>
            <Bee size={16} /> the <b>bee</b> lands on one of your right letters each guess (one it hasn’t shown you yet) and pins it above the garden.
          </li>
          <li>your partner picks your words, a day at a time, with a little note for when you find one. nobody else, not even the app’s server, can see the word.</li>
        </ul>
      }
    >
      {today?.puzzle ? (
        <Play key={`${today.day}:${today.puzzle.id}`} today={today} onSticker={onSticker} />
      ) : today ? (
        <NoWord waiting={today.waiting} />
      ) : query.isError ? (
        <NoWord offline />
      ) : (
        <p className="sw-loading">opening today’s word…</p>
      )}
      {editing && (
        <Suspense fallback={null}>
          <WordPicker open={editing} onClose={() => setEditing(false)} loadDictionary={loadDictionary} />
        </Suspense>
      )}
    </BrainGame>
  );
}
