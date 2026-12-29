import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../../../../lib/api.js";
import { openKey, openPart, sealPart, tagsOf } from "../../../../../lib/gameSeal.js";
import Solo, { Go, Hand, Icon, Little, Say, useUs } from "../../_solo/Solo.jsx";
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
const HOWTO = "ilov3u:brain:secret-word:howto";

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
  if (tries === 1) return "first try!";
  if (tries === max) return "the very last try!";
  return `found in ${tries}`;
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

/** The bee: striped, two wings, on her way. */
function Bee({ size = 18 }) {
  return (
    <svg viewBox="0 0 40 34" width={size} height={size * 0.85} className="sw-bee" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <path d="M17 13C8 12 6 3 12 2.500 18 2 20.500 8 20 13ZM21 13C18.500 5 24 .5 28.500 3.500 33 6.500 28 12 21 13Z" fill="#e6f1ff" stroke="#46152a" strokeWidth="2.400" />
      <path d="M5.500 22C5.500 15.500 11.500 12 20 12 29.500 12 35.500 15.500 35.500 21.500 35.500 28 29 31.500 20.500 31.500 11.500 31.500 5.500 28 5.500 22Z" fill="#fbc94f" />
      <path d="M14 12.600h5.500v18.800H14ZM24 12.300l5.200 1.200v16.300L24 31.300Z" fill="#46152a" />
      <path d="M5.500 22C5.500 15.500 11.500 12 20 12 29.500 12 35.500 15.500 35.500 21.500 35.500 28 29 31.500 20.500 31.500 11.500 31.500 5.500 28 5.500 22Z" fill="none" stroke="#46152a" strokeWidth="2.400" />
      <path d="M32.500 19.500v1.600" stroke="#46152a" strokeWidth="2.600" />
    </svg>
  );
}

// Where a plant's flowers sit, for one to seven of them, and their colours.
const FLOWERS = [
  [],
  [[30, 16]],
  [[20, 23], [40, 15]],
  [[30, 12], [15, 27], [45, 27]],
  [[21, 13], [40, 14], [11, 31], [49, 32]],
  [[30, 10], [14, 19], [46, 19], [9, 36], [51, 36]],
  [[22, 10], [39, 10], [9, 22], [52, 22], [21, 28], [41, 30]],
  [[30, 9], [15, 14], [46, 14], [7, 30], [53, 30], [23, 28], [39, 29]],
];
const PETALS = "M20 19.400C13.800 15.400 12.900 6 18 5.400 19.300 5.300 20 6.800 20 7.500 20 6.800 20.700 5.300 22 5.400 27.100 6 26.200 15.400 20 19.400ZM20.700 19.600C22.600 12.500 31.200 9 33.200 13.700 33.700 15 32.500 16.100 31.800 16.400 32.500 16.100 34.200 16.300 34.500 17.700 35.600 22.700 26.600 25.300 20.700 19.600ZM20.400 20.500C27.700 19.600 33.700 26.700 29.900 30 28.800 30.900 27.300 30.100 26.800 29.500 27.300 30.100 27.600 31.900 26.300 32.600 21.900 35 17 27.200 20.400 20.500ZM19.600 20.500C23 27.200 18.100 35 13.700 32.600 12.400 31.900 12.700 30.100 13.200 29.500 12.700 30.100 11.200 30.900 10.100 30 6.300 26.700 12.300 19.600 19.600 20.500ZM19.300 19.600C13.400 25.300 4.400 22.700 5.500 17.700 5.800 16.300 7.500 16.100 8.200 16.400 7.500 16.100 6.300 15 6.800 13.700 8.800 9 17.400 12.500 19.300 19.600Z";
const DYES = [
  ["#f58aa8", "#a3234a"],
  ["#b48ae6", "#57328f"],
  ["#fba55f", "#9a4a16"],
  ["#7fa4ec", "#33498f"],
];
const Flower = ({ dye = 0 }) => (
  <>
    <path d={PETALS} fill={DYES[dye % 4][0]} stroke={DYES[dye % 4][1]} strokeWidth="3" strokeLinejoin="round" />
    <circle cx="20" cy="20" r="4.400" fill="#fde08f" stroke={DYES[dye % 4][1]} strokeWidth="2.400" />
  </>
);

/** A guess's plant: a flower for every letter in its place. With none it is a sprout. */
function Plant({ blooms, grow }) {
  return (
    <svg viewBox="0 0 60 72" className="sw-plant" data-grow={grow || undefined} aria-hidden="true">
      <g className="sw-plant__green" fill="none" stroke="#2f6446" strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round">
        {(FLOWERS[blooms] ?? FLOWERS[7]).map(([x, y], i) => (
          <path key={i} d={`M30 70Q30 ${Math.round((y + 70) / 2) + 4} ${x} ${y}`} />
        ))}
        {!blooms && <path d="M30 70Q31 60 29 53" />}
        <path d={blooms ? "M30 66C21 67 14 62 12 54 21 53 28 58 30 66ZM30 62C38 63 45 58 47 50 39 49 32 54 30 62Z" : "M29 54C22 55 16 51 14 44 22 43 28 47 29 54ZM29 54C29 46 34 40 42 39 43 47 37 53 29 54Z"} fill="#8bca8f" />
      </g>
      {(FLOWERS[blooms] ?? FLOWERS[7]).map(([x, y], i) => (
        <g key={i} transform={`translate(${x - 9.500} ${y - 9.500}) scale(.475)`}>
          <g className="sw-plant__flower" style={{ "--i": i }}>
            <Flower dye={i} />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** The two marks of a clue, each with its count beside it: a flower (right place), a seed (elsewhere). */
const Bloom = ({ size = 24 }) => (
  <svg viewBox="3 3 34 34" width={size} height={size} className="sw-mark" aria-hidden="true">
    <Flower />
  </svg>
);
const Seed = ({ size = 19 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className="sw-mark" aria-hidden="true">
    <path d="M12 2.500C18 7 20.500 11.500 19.500 16 18.700 19.700 15.800 21.500 12 21.500S5.300 19.700 4.500 16C3.500 11.500 6 7 12 2.500Z" fill="#c88a55" stroke="#6d4127" strokeWidth="2.200" strokeLinejoin="round" />
    <path d="M9 11.500c-1 1.600-1.300 3-1 4.500" fill="none" stroke="#fbe3c4" strokeWidth="1.900" strokeLinecap="round" />
  </svg>
);

const countLine = (row) => `${row.blooms} in bloom, ${row.seeds} ${row.seeds === 1 ? "seed" : "seeds"}${Number.isInteger(row.bee) ? `, the bee on letter ${row.bee + 1}` : ""}`;

/** The word as far as the bee has shown it: a letter where she settled, a little hollow elsewhere. */
function Pins({ length, pinned, fresh }) {
  return (
    <div className="sw-pins" role="img" aria-label={`the word: ${length} letters${Object.keys(pinned).length ? `, the bee has shown ${Object.entries(pinned).map(([at, letter]) => `${letter} at ${Number(at) + 1}`).join(", ")}` : ""}`}>
      {Array.from({ length }, (_, i) => (
        <span key={i} className="sw-pin" data-pinned={pinned[i] ? true : undefined} data-fresh={fresh === i || undefined}>
          {pinned[i] && (
            <>
              <Bee size={24} />
              <b>{pinned[i]}</b>
            </>
          )}
        </span>
      ))}
    </div>
  );
}

/** The garden: a bed for every guess, its plant, its word on a sign, and the clue. The newest is nearest. */
function Garden({ guesses, rows, growRow }) {
  const list = useRef(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [rows.length]);
  return (
    <div className="sw-garden" ref={list}>
      <ol aria-label="your guesses">
        {rows.map((row, n) => {
          const word = guesses[n] ?? null;
          return (
            <li key={n} className="sw-bed" data-new={growRow === n || undefined} aria-label={`guess ${n + 1}${word ? `, ${word}` : ""}: ${countLine(row)}`}>
              <Plant blooms={row.blooms} grow={growRow === n} />
              <span className="sw-sign">
                {word
                  ? [...word].map((letter, i) => (
                      <span key={i} data-bee={row.bee === i || undefined}>
                        {letter}
                      </span>
                    ))
                  : "· · ·"}
              </span>
              <span className="sw-clue" aria-hidden="true">
                <span data-none={!row.blooms || undefined}>
                  <Bloom /> {row.blooms}
                </span>
                <span data-none={!row.seeds || undefined}>
                  <Seed /> {row.seeds}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** How many tries the found words took, once there are a few of them. */
function Spread({ history, now }) {
  const won = Object.values(history).filter((r) => r.status === "won");
  if (won.length < 3) return null;
  const top = Math.max(6, ...won.map((r) => r.tries ?? 0));
  const counts = Array.from({ length: top }, (_, i) => won.filter((r) => r.tries === i + 1).length);
  const most = Math.max(1, ...counts);
  return (
    <div className="sw-spread" role="img" aria-label={`tries your words took: ${counts.map((count, i) => (count ? `${count} in ${i + 1}` : "")).filter(Boolean).join(", ")}`}>
      {counts.map((count, i) => (
        <span key={i} data-now={now === i + 1 || undefined}>
          <i style={{ "--h": count / most }} />
          {i + 1}
        </span>
      ))}
    </div>
  );
}

function Play({ today, onSticker, them, onPick }) {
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
  const [taught, setTaught] = useState(() => readStore(HOWTO, false));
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
      say(`${length} letters, please`);
      return;
    }
    if (!key) {
      say("today’s word is still on its way. try again in a moment");
      return;
    }
    busy.current = true;
    try {
      const words = dictionary ?? (await loadDictionary().catch(() => null));
      if (words && !words.has(current)) {
        setShake((n) => n + 1);
        feel("oops");
        say("that one isn’t in the dictionary");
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
      if (!taught) {
        writeStore(HOWTO, true);
        setTaught(true);
      }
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
      say(error?.status === 409 ? "today’s word is done" : error?.body?.message ?? "that guess didn’t go through. try again");
      if (error?.status === 409) client.invalidateQueries({ queryKey: PUZZLE_KEY });
    } finally {
      busy.current = false;
    }
  }, [current, guesses, key, length, puzzle.day, remember, client, onSticker, reduced, say, taught]);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), 2400);
    return () => clearTimeout(timer);
  }, [message]);

  const done = status !== "playing";
  const found = status === "won" ? guesses[rows.length - 1] : null;
  const left = tries - rows.length;

  const last = rows.at(-1);
  const clueWords = last && (last.blooms || last.seeds ? [last.blooms && `${last.blooms} in the right place`, last.seeds && `${last.seeds} somewhere else`].filter(Boolean).join(", ") : "none of those are in it");
  const words = message?.text ?? (rows.length ? clueWords : missing ? `today’s word is on its way from ${them}’s phone` : `${length} letters, picked by ${them}`);

  return (
    <div className="solo-col sw-play" data-done={done || undefined}>
      {rows.length ? (
        <Garden guesses={guesses} rows={rows} growRow={growRow} />
      ) : (
        <div className="sw-garden sw-garden--empty">
          <Bed little />
        </div>
      )}
      {done ? (
        <div className="sw-done" data-status={status} data-now={growRow !== null || undefined}>
          <span className="solo-end__two" aria-hidden="true">
            <Little who="me" size={66} mood={status === "won" ? "happy" : "awake"} sit={status !== "won"} />
            <Little who="them" size={66} mood={status === "won" ? "happy" : "awake"} sit={status !== "won"} flip />
          </span>
          {status === "won" ? (
            <>
              <h2 className="solo-card__title">{praise(rows.length, tries)}</h2>
              <p className="solo-end__line">
                {found ? (
                  <>
                    it was <b className="sw-answer">{found}</b>
                  </>
                ) : (
                  "you found it"
                )}
                {streak > 1 && <>, {streak} days in a row</>}
              </p>
            </>
          ) : (
            <>
              <h2 className="solo-card__title">so close</h2>
              <p className="solo-end__line">today’s word stays {them}’s secret</p>
            </>
          )}
          {status === "won" && note && (
            <p className="sw-note">
              {note}
              <span>{them}</span>
            </p>
          )}
          <Spread history={history} now={status === "won" ? rows.length : null} />
          <Go onClick={onPick}>pick a word for {them}</Go>
        </div>
      ) : (
        <div className="solo-table sw-table">
          <Pins length={length} pinned={pinned} fresh={growRow === rows.length - 1 ? last?.bee : null} />
          <Say at={message?.key ?? `${rows.length}-${missing}`}>{words}</Say>
          <form
            className="sw-form"
            data-shake={shake ? (shake % 2 ? "a" : "b") : undefined}
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <span className="sw-write">
              <input
                ref={field}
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
              {!taught && key && !current && <Hand x="72%" y="50%" />}
            </span>
            <button type="submit" className="solo-go" disabled={!key || current.length !== length}>
              plant it
            </button>
          </form>
          <p className="sw-left">
            {left} {left === 1 ? "try" : "tries"} left
          </p>
        </div>
      )}
    </div>
  );
}

/** A bed with nothing in it yet, and the two of them beside it. */
const Bed = ({ little = false }) => (
  <div className="sw-empty" aria-hidden="true">
    {little && (
      <span className="sw-empty__two">
        <Little who="me" size={92} sit />
        <Little who="them" size={92} sit flip />
      </span>
    )}
    <svg viewBox="0 0 300 74" className="sw-empty__bed">
      <path d="M22 26C40 12 60 18 78 14S118 4 150 9 214 6 236 15 268 14 279 26V46H22Z" fill="#8a5a3c" stroke="#5a3522" strokeWidth="3" strokeLinejoin="round" />
      <path d="M60 24c5-5 14-5 19 0M138 19c6-5 17-5 23 0M218 25c5-5 14-5 19 0" fill="none" stroke="#5a3522" strokeWidth="2.600" strokeLinecap="round" opacity=".6" />
      <path d="M10 30H290L282 70H18Z" fill="var(--k-wood)" stroke="var(--k-wood-line)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M14 49H286" stroke="var(--k-wood-line)" strokeWidth="2" opacity=".55" />
      <path d="M30 39h26M200 60h34M92 60h18" stroke="var(--k-wood-line)" strokeWidth="2" strokeLinecap="round" opacity=".4" />
    </svg>
  </div>
);

/** No word today: nothing set by the partner (there's no built-in tin), or no connection. */
function NoWord({ offline, waiting, them, onPick, onRetry }) {
  return (
    <div className="solo-col sw-none">
      <Bed little />
      <h2 className="solo-card__title">{offline ? "no connection" : "nothing planted today"}</h2>
      <p className="solo-end__line">{offline ? "the secret word needs one, for a moment" : waiting > 0 ? (waiting === 1 ? "one word is waiting for a day ahead" : `${waiting} words are waiting for the days ahead`) : `${them} picks your words, and you pick ${them}’s`}</p>
      <Go onClick={offline ? onRetry : onPick}>{offline ? "try again" : `pick a word for ${them}`}</Go>
    </div>
  );
}

export default function SecretWord({ onSticker }) {
  const query = usePuzzle();
  const today = query.data ?? null;
  const [editing, setEditing] = useState(false);
  const us = useUs();
  const them = us.them.name ?? "your partner";
  const pick = () => setEditing("list");
  const plant = () => setEditing("new");
  return (
    <Solo
      game={GAME}
      ground="mint"
      bests={false}
      status={
        <>
          {today ? dayLabel(today.day) : "today’s word"}
          {today?.puzzle && (
            <button type="button" className="sw-pick" onClick={pick}>
              <Icon name="pencil" size={19} />
              {them}’s words
            </button>
          )}
        </>
      }
      rules={
        <ul>
          <li>
            {them} picks a word of four to seven letters. every guess grows a plant: a <b>flower</b> <Bloom size={18} /> for each letter in its right place, a <b>seed</b> <Seed size={16} /> for each one that belongs somewhere else.
          </li>
          <li>
            the <b>bee</b> <Bee size={19} /> shows you one right letter a guess, above your word.
          </li>
          <li>you get four more tries than it has letters. nobody but the two of you can see the word.</li>
        </ul>
      }
    >
      {today?.puzzle ? (
        <Play key={`${today.day}:${today.puzzle.id}`} today={today} onSticker={onSticker} them={them} onPick={plant} />
      ) : today ? (
        <NoWord waiting={today.waiting} them={them} onPick={plant} />
      ) : query.isError ? (
        <NoWord offline onRetry={() => query.refetch()} />
      ) : (
        <p className="sw-loading">opening today’s word…</p>
      )}
      {editing && (
        <Suspense fallback={null}>
          <WordPicker open fresh={editing === "new"} onClose={() => setEditing(false)} loadDictionary={loadDictionary} />
        </Suspense>
      )}
    </Solo>
  );
}
