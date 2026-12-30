import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../../../../lib/api.js";
import { openKey, openPart, sealPart, tagsOf } from "../../../../../lib/gameSeal.js";
import Solo, { Go, Hand, Icon, Little, Say, useUs } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, fly, hop, nope, places, settle, spring, stillness, swing } from "../../_solo/motion.js";
import { useShow } from "../../_solo/show.jsx";
import { send } from "../common/air.js";
import { readStore, writeStore } from "../common/hooks.js";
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
//
// What one sees: a garden behind a fence, the partner's little one looking over it. The letters lie on the table like seeds; planted,
// they jump into a new bed and turn over on its sign, the plant comes up, and the bee carries her letter to its pot on the table.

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
function Plant({ blooms }) {
  return (
    <svg viewBox="0 0 60 72" className="sw-plant" aria-hidden="true">
      <g className="sw-plant__green" fill="none" stroke="#2f6446" strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round">
        {(FLOWERS[blooms] ?? FLOWERS[7]).map(([x, y], i) => (
          <path key={i} d={`M30 70Q30 ${Math.round((y + 70) / 2) + 4} ${x} ${y}`} />
        ))}
        {!blooms && <path d="M30 70Q31 60 29 53" />}
        <path d={blooms ? "M30 66C21 67 14 62 12 54 21 53 28 58 30 66ZM30 62C38 63 45 58 47 50 39 49 32 54 30 62Z" : "M29 54C22 55 16 51 14 44 22 43 28 47 29 54ZM29 54C29 46 34 40 42 39 43 47 37 53 29 54Z"} fill="#8bca8f" />
      </g>
      {(FLOWERS[blooms] ?? FLOWERS[7]).map(([x, y], i) => (
        <g key={i} transform={`translate(${x - 9.500} ${y - 9.500}) scale(.475)`}>
          <g className="sw-plant__flower">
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

/** The word as far as the bee has shown it: a pot for every letter, and a sign in it where she settled. */
function Pots({ length, pinned }) {
  return (
    <div className="sw-pots" role="img" aria-label={`the word: ${length} letters${Object.keys(pinned).length ? `, the bee has shown ${Object.entries(pinned).map(([at, letter]) => `${letter} at ${Number(at) + 1}`).join(", ")}` : ""}`}>
      {Array.from({ length }, (_, i) => (
        <span key={i} className="sw-pot">
          {pinned[i] && <b>{pinned[i]}</b>}
          <svg viewBox="0 0 46 34" aria-hidden="true" strokeLinejoin="round">
            <path d="M8 11h30l-4 18c-.5 2.500-2 3.500-4 3.500H16c-2 0-3.500-1-4-3.500Z" fill="#df8a5c" stroke="#7a3517" strokeWidth="2.200" />
            <path d="M12.500 14l3 14" stroke="#f7b78f" strokeWidth="2.600" strokeLinecap="round" />
            <path d="M5 2.500h36v9H5Z" fill="#ec9c6d" stroke="#7a3517" strokeWidth="2.200" />
          </svg>
          {pinned[i] && <Bee size={24} />}
        </span>
      ))}
    </div>
  );
}

/** The garden: a bed for every guess, its plant, its word on a sign, and the clue. The newest is nearest. */
function Garden({ guesses, rows, end }) {
  const list = useRef(null);
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [rows.length, end]);
  return (
    <div className="sw-garden" ref={list}>
      <ol aria-label="your guesses">
        {rows.map((row, n) => {
          const word = guesses[n] ?? null;
          return (
            <li key={n} className="sw-bed" aria-label={`guess ${n + 1}${word ? `, ${word}` : ""}: ${countLine(row)}`}>
              <Plant blooms={row.blooms} />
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

/** Behind it all: a morning, a hedge, a white fence, and the lawn the beds lie in. */
const Yard = () => (
  <div className="sw-yard" aria-hidden="true">
    <svg viewBox="0 0 414 120" preserveAspectRatio="xMidYMax slice">
      <path className="sw-cloud" d="M52 38c-9 0-12-11-3-14 0-12 18-14 22-4 9-5 18 3 14 10 6 2 4 8-2 8ZM306 27c-7 0-10-8-3-11 0-10 15-12 18-3 7-4 15 2 11 8 6 1 4 6-1 6Z" />
      <path className="sw-hedge" d="M-10 120V70c10-12 26-12 34-3 6-13 28-14 36-2 8-10 26-10 32 1 8-14 32-14 38 0 8-12 28-12 36 1 6-12 28-13 34-1 8-12 30-12 38 1 8-12 28-12 34 0 8-13 30-12 38 1 8-11 26-11 34 1 8-10 28-10 40 3v48Z" />
      <path className="sw-fence" d={`M-6 80H420v7H-6ZM-6 101H420v7H-6Z${Array.from({ length: 15 }, (_, i) => `M${i * 30 - 9} 122V73l8-9 8 9v49Z`).join("")}`} />
    </svg>
    <i className="sw-lawn">
      <svg viewBox="0 0 414 420" preserveAspectRatio="xMidYMin slice">
        <path className="sw-tuft" d="M58 64l-5-11M61 63v-14M64 64l6-10M332 118l-5-11M335 117v-14M338 118l6-10M112 214l-5-11M115 213v-14M118 214l6-10M388 286l-5-11M391 285v-14M394 286l6-10M44 338l-5-11M47 337v-14M50 338l6-10" />
        {[[352, 46], [150, 104], [40, 168], [236, 190], [376, 226], [176, 306], [352, 366]].map(([x, y]) => (
          <g key={x + y} transform={`translate(${x} ${y})`}>
            <path className="sw-daisy" d="M0-8a3.400 3.400 0 0 1 3 4.500A3.400 3.400 0 0 1 8 0a3.400 3.400 0 0 1-5 3.500A3.400 3.400 0 0 1 0 8a3.400 3.400 0 0 1-3-4.500A3.400 3.400 0 0 1-8 0a3.400 3.400 0 0 1 5-3.500A3.400 3.400 0 0 1 0-8Z" />
            <circle r="2.600" fill="#f3c95a" />
          </g>
        ))}
      </svg>
    </i>
  </div>
);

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
  const { key, note, missing } = useWordKey(puzzle);
  const [play, setPlay] = useState(today.play ?? { rows: [], tries: 0, solved: false, done: false, guesses: null, pinned: [] });
  const [guesses, remember] = useGuessLetters(puzzle, play);
  const [current, setCurrent] = useState("");
  const [message, setMessage] = useState(null);
  const [stage, cells, looker] = [useRef(null), useRef(null), useRef(null)];
  const show = useShow();
  const [growRow, setGrowRow] = useState(null);
  const [streak, setStreak] = useState(today.streak ?? 0);
  const [history, setHistory] = useState(() => readStore(HISTORY, {}));
  const busy = useRef(false);
  const field = useRef(null);
  const [taught, setTaught] = useState(() => readStore(HOWTO, false));
  const rows = play.rows;
  const last = rows.at(-1);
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

  const shake = () => {
    feel("nope");
    nope(cells.current, { far: 7 });
  };
  /**
   * A guess, planted (the server has said what comes of it): its letters jump into the new bed and turn over on the sign, the plant
   * comes up, its flowers open one by one, and the bee carries her letter to its pot. Typing goes on meanwhile.
   */
  const was = useRef(null);
  useLayoutEffect(() => {
    if (growRow === null || !stage.current) return;
    const row = rows[growRow];
    const bed = stage.current.querySelectorAll(".sw-bed")[growRow];
    if (!row || !bed || stillness()) return void feel(row?.blooms === length ? "win" : row?.blooms ? "right" : "set");
    if (was.current) settle(was.current);
    const [signs, flowers] = [bed.querySelectorAll(".sw-sign > span"), bed.querySelectorAll(".sw-plant__flower")];
    const turnsUp = (node, delay, way = "X") => node?.animate([{ transform: `rotate${way}(-90deg)`, opacity: 0 }, { transform: `rotate${way}(-78deg)`, opacity: 1, offset: 0.08 }, { transform: `rotate${way}(14deg)`, offset: 0.65 }, { transform: "none" }], { duration: 280, delay, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", fill: "backwards" });
    spring(bed, { y: 34, opacity: 0 }, {}, { kind: "set" });
    [...signs].forEach((sign, i) => {
      const cell = cells.current?.children[i];
      const seed = document.createElement("b");
      seed.className = "sw-seed";
      seed.textContent = sign.textContent;
      if (cell) send(stage.current, seed, cell.getBoundingClientRect(), sign.getBoundingClientRect(), { arc: 34, ms: 250, delay: i * 36, scale: [1, 0.86] });
      turnsUp(sign, 235 + i * 36);
    });
    const up = 250 + length * 30;
    bed.querySelector(".sw-plant__green").animate([{ transform: "scale(0.5, 0.02)" }, { transform: "scale(0.96, 1.1)", offset: 0.6 }, { transform: "none" }], { duration: 420, delay: up, easing: "cubic-bezier(0.25, 0.8, 0.35, 1)", fill: "backwards" });
    flowers.forEach((flower, i) => flower.animate([{ transform: "scale(0) rotate(-80deg)" }, { transform: "scale(1.2) rotate(8deg)", offset: 0.6 }, { transform: "none" }], { duration: 360, delay: up + 240 + i * 74, easing: "ease-out", fill: "backwards" }));
    bed.querySelectorAll(".sw-clue > span").forEach((count, i) => spring(count, { scale: 0 }, {}, { kind: "lively", delay: up + 300 + i * 90 }));
    show(async (rest) => {
      await rest(up);
      feel("set");
      await rest(250);
      for (let i = 0; i < row.blooms; i++) {
        feel("step", i, { quiet: i > 0 });
        await rest(74);
      }
      if (looker.current && row.blooms) hop(looker.current, { high: 9 + row.blooms * 2 });
      if (Number.isInteger(row.bee) && row.blooms < length) {
        feel("right");
        return;
      }
      if (row.blooms < length) return;
      await rest(260);
      feel("win");
      const plants = [...stage.current.querySelectorAll(".sw-plant")];
      plants.forEach((plant, i) => swing(plant, { far: 11, beat: 0.6, delay: i * 50 }));
      const [f, all] = [bed.querySelector(".sw-plant"), stage.current].map((node) => node.getBoundingClientRect());
      burst(stage.current, f.left - all.left + f.width / 2, f.top - all.top + 24, { count: 10, kinds: ["petal", "heart"], far: 80, up: 0.6 });
    });
    // The bee, from her letter on the sign to its pot.
    const pot = Number.isInteger(row.bee) ? stage.current.querySelectorAll(".sw-pot")[row.bee] : null;
    const bee = pot?.querySelector(".sw-bee");
    if (!bee || !signs[row.bee]) return;
    const away = up + 330 + row.blooms * 60;
    fly(bee, signs[row.bee].getBoundingClientRect(), bee.getBoundingClientRect(), { arc: 46, ms: 520, delay: away, scale: [0.7, 1] });
    bee.animate({ opacity: [0, 0] }, { duration: away });
    turnsUp(pot.querySelector("b"), away + 430, "Y");
  }, [growRow]); // eslint-disable-line react-hooks/exhaustive-deps
  // A breath of wind through the plants now and then.
  useEffect(() => {
    const timer = setInterval(() => !document.hidden && stage.current?.querySelectorAll(".sw-plant").forEach((plant, i) => i < 8 && swing(plant, { far: 3, beat: 1.500, beats: 2, delay: i * 130 })), 7000);
    return () => clearInterval(timer);
  }, []);

  const say = useCallback((text) => setMessage({ text, key: Date.now() }), []);

  const submit = useCallback(async () => {
    if (busy.current) return;
    if (current.length !== length) {
      shake();
      say(`${length} letters, please`);
      return;
    }
    if (!key) {
      say("today’s word is still on its way. try again in a moment");
      return;
    }
    busy.current = true;
    feel("lift");
    [...(cells.current?.children ?? [])].forEach((cell, i) => hop(cell, { high: 6, delay: i * 24 })); // (off it goes, while the server looks)
    try {
      const words = dictionary ?? (await loadDictionary().catch(() => null));
      if (words && !words.has(current)) {
        shake();
        say("that one isn’t in the dictionary");
        return;
      }
      // The guess as tags under today's key; the letters only in this phone's sealed list.
      const parts = guessMessages(current);
      const [pos, has] = await Promise.all([tagsOf(key, parts.pos), tagsOf(key, parts.has)]);
      const next = [...guesses, current];
      const list = await sealPart(GAME, "guesses", { words: next }).catch(() => null);
      const answer = await api(`/me/games/${GAME}/guess`, { method: "POST", body: { day: puzzle.day, pos, has, cls: parts.cls, ...(list ? { guesses: list } : {}) } });
      was.current = places(stage.current?.querySelectorAll(".sw-bed") ?? []);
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
      const wait = stillness() ? 0 : 1500;
      // The stickers a find earns are the server's to give (the first find, three tries, a week).
      if (wordStatus(answer.play.rows, length) === "won") setTimeout(() => (answer.rewards ?? []).forEach((card) => onSticker?.(card)), wait);
      else if (wordStatus(answer.play.rows, length) === "lost") setTimeout(() => feel("gone"), wait);
    } catch (error) {
      say(error?.status === 409 ? "today’s word is done" : error?.body?.message ?? "that guess didn’t go through. try again");
      if (error?.status === 409) client.invalidateQueries({ queryKey: PUZZLE_KEY });
    } finally {
      busy.current = false;
    }
  }, [current, guesses, key, length, puzzle.day, remember, client, onSticker, say, taught]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), 2400);
    return () => clearTimeout(timer);
  }, [message]);

  const done = status !== "playing";
  // The last plant is seen first; then the table makes way for the card.
  const [showDone, setShowDone] = useState(done);
  useEffect(() => {
    if (!done || showDone) return undefined;
    const timer = setTimeout(() => setShowDone(true), stillness() ? 500 : 2100);
    return () => clearTimeout(timer);
  }, [done, showDone]);
  const card = useRef(null);
  useLayoutEffect(() => {
    if (showDone && growRow !== null) spring(card.current, { y: 260 }, {}, { kind: "soft" });
  }, [showDone]); // eslint-disable-line react-hooks/exhaustive-deps
  const found = status === "won" ? guesses[rows.length - 1] : null;
  const left = tries - rows.length;

  const clueWords = last && (last.blooms || last.seeds ? [last.blooms && `${last.blooms} in the right place`, last.seeds && `${last.seeds} somewhere else`].filter(Boolean).join(", ") : "none of those are in it");
  const words = message?.text ?? (rows.length ? clueWords : missing ? `today’s word is on its way from ${them}’s phone` : `${length} letters, picked by ${them}`);

  return (
    <div ref={stage} className="solo-col sw-play" data-done={showDone || undefined}>
      <Yard />
      {rows.length > 0 && (
        <span className="sw-looker" aria-hidden="true">
          <i ref={looker}>
            <Little size={70} who="them" mood={last.blooms || done ? "happy" : "awake"} sit flip />
          </i>
        </span>
      )}
      {rows.length ? (
        <Garden guesses={guesses} rows={rows} end={showDone} />
      ) : (
        <div className="sw-garden sw-garden--empty">
          <Bed little />
        </div>
      )}
      {showDone ? (
        <div ref={card} className="sw-done" data-status={status}>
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
          <Pots length={length} pinned={pinned} />
          <Say at={message?.key ?? `${rows.length}-${missing}`}>{words}</Say>
          <form
            className="sw-form"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <span className="sw-write" data-off={!key || done || undefined}>
              {/* The letters as they're typed, each on its own card; the real field lies over them, unseen. */}
              <span ref={cells} className="sw-cells" aria-hidden="true">
                {Array.from({ length }, (_, i) => (
                  <i key={i} data-next={i === current.length || undefined}>
                    {current[i] && <b key={current[i]}>{current[i]}</b>}
                  </i>
                ))}
              </span>
              <input
                ref={field}
                value={current}
                maxLength={length}
                disabled={!key || done}
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="go"
                aria-label={`your guess, ${length} letters`}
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
    <svg viewBox="0 0 300 58" className="sw-empty__bed" strokeLinejoin="round" strokeLinecap="round">
      <path d="M14 40C10 22 40 14 76 13 120 8 180 8 226 13 262 15 290 22 286 40 282 52 240 54 150 54S18 52 14 40Z" fill="#9a6643" stroke="#5a3522" strokeWidth="2.800" />
      <path d="M34 30c30-8 60-11 92-12M176 18c26 1 54 4 78 10" fill="none" stroke="#bd8760" strokeWidth="3.400" />
      <path d="M58 38c6-4 13-4 18 0M136 34c6-5 18-5 24 0M214 39c5-4 13-4 18 0" fill="none" stroke="#5a3522" strokeWidth="2.400" opacity=".55" />
    </svg>
  </div>
);

/** No word today: nothing set by the partner (there's no built-in tin), or no connection. */
function NoWord({ offline, waiting, them, onPick, onRetry }) {
  return (
    <div className="solo-col sw-none">
      <Yard />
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
