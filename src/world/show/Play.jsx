// The show "play": one card of the question game, answered by both, and then the last move of a round of four in a row; the score of the two
// counts it. The cards, the verdicts and the board are the game's own (play/ask, play/together/games/four-in-a-row); nothing is kept.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { COLS, ROWS, landingRow, lineThrough } from "../../../shared/duo/four-in-a-row.js";
import { haptic } from "../../lib/native.js";
import { still } from "../../shared/edit/motion.js";
import { party } from "../../shared/party.js";
import { BOX as ART_BOX, DeckArt } from "../play/ask/deckArt.jsx";
import { toned } from "../play/ask/sets.js";
import { verdict } from "../play/ask/sum.js";
import { Painted } from "../play/games/_solo/paint.jsx";
import { Back, Front, Lit, Piece } from "../play/together/games/four-in-a-row/Board.jsx";
import { fall } from "../play/together/games/four-in-a-row/fall.js";
import { Face, Finger, useAwake, useScript, useTried } from "./stage.jsx";
import "../play/ask/ask.css";
import "./play.css";

// Three of the 422 "most likely to" (lib/asks/ml.js), and whom the other one means: "me" is whoever holds the phone.
const CARDS = [
  ["open the snacks before the film has started", "them"],
  ["sing in the shower as if there were tickets", "me"],
  ["pet a cat for so long that we miss something", "me"],
];
/** "a": mine, hearts. "b": theirs, stars. Three hearts lie side by side, and it's my turn. */
const ROUND = (() => {
  const board = Array(COLS * ROWS).fill(null);
  for (const at of [37, 38, 39, 24]) board[at] = "a";
  for (const at of [36, 30, 31, 32]) board[at] = "b";
  return board;
})();
const WIN = 5;

const LEFT = "M24 11.500C30.500 19 17.500 27.500 24 40.500C23.200 40.500 4.500 29.200 4.500 15.800A10.200 10.200 0 0 1 24 11.500Z";
const RIGHT = "M24 11.500C30.500 19 17.500 27.500 24 40.500C24.800 40.500 43.500 29.200 43.500 15.800A10.200 10.200 0 0 0 24 11.500Z";
const Half = ({ whose, on = true }) => (
  <svg className="qa-half" data-whose={whose} data-on={on || undefined} viewBox="0 0 48 46" aria-hidden="true" focusable="false">
    <path d={whose === "me" ? LEFT : RIGHT} />
    {on && <path className="qa-half__shine" d={whose === "me" ? "M9.600 15.600A5.400 5.400 0 0 1 13.400 10.600" : "M29.800 11.400A5.600 5.600 0 0 1 35.400 10.300"} />}
  </svg>
);
const Number = ({ value }) => <b key={value} className="in-p__number">{value}</b>;

export default function Play({ me, them, live, onTried }) {
  const awake = useAwake();
  const tried = useTried(onTried);
  const calm = still();
  const [n, setN] = useState(0);
  const [mine, setMine] = useState(() => (calm && !live ? "them" : null)); // "me" or "them"
  const [said, setSaid] = useState(calm && !live); // the card has turned
  const [both, setBoth] = useState(calm && !live);
  const [scene, setScene] = useState("card");
  const [score, setScore] = useState([11, 10]);
  const [round, setRound] = useState({ board: ROUND, last: null, line: null, from: null });
  const [busy, setBusy] = useState(false);
  const [finger, setFinger] = useState({ x: 172, y: 420, down: false });
  const grid = useRef(null), root = useRef(null);
  const timers = useRef(new Set());
  const later = (ms, fn) => {
    const id = setTimeout(() => (timers.current.delete(id), fn()), calm ? Math.min(ms, 60) : ms);
    timers.current.add(id);
  };
  const stop = () => (timers.current.forEach(clearTimeout), timers.current.clear());
  useEffect(() => stop, []);

  const [words, theirs] = CARDS[n % CARDS.length];
  const two = { me, them }, called = (who) => (who === "me" ? "you" : them.name);
  const said2 = mine && { set: "ml", same: mine === theirs, mine: { who: mine }, theirs: { who: theirs } };

  const answer = (who) => {
    if (mine) return;
    if (live) haptic("light");
    setMine(who);
    later(760, () => (setBoth(true), live && haptic("medium")));
    later(1420, () => setSaid(true));
    later(1700, () => live && tried());
  };
  const toRound = () => {
    setRound({ board: ROUND, last: null, line: null, from: null });
    setBusy(false);
    setScene("round");
    if (live) haptic("light");
  };
  const toCard = () => {
    stop();
    setN((was) => was + 1);
    setMine(null);
    setBoth(false);
    setSaid(false);
    setScene("card");
    if (live) haptic("light");
  };
  const put = (board, col, owner) => {
    const at = landingRow(board, col) * COLS + col, next = [...board];
    next[at] = owner;
    return { board: next, last: at, line: null, from: owner };
  };
  const drop = (col) => {
    if (busy || round.line || landingRow(round.board, col) < 0) return;
    const next = put(round.board, col, "a"), line = lineThrough(next.board, next.last);
    setBusy(true);
    setRound(next);
    if (live) haptic("light");
    later(line ? 760 : 900, () => {
      if (line) {
        setRound({ ...next, line });
        setScore(([a, b]) => [a + 1, b]);
        if (!live) return;
        haptic("success");
        party({ from: grid.current?.children[line[1]] ?? grid.current });
        return;
      }
      // (They play anywhere but where it would be over: the fourth heart stays to be found.)
      const free = [0, 6, 1, 4, 2, 3].filter((one) => landingRow(next.board, one) >= 0).map((one) => put(next.board, one, "b")).find((one) => !lineThrough(one.board, one.last));
      if (free) setRound(free);
      later(700, () => setBusy(false));
    });
  };
  // What's new falls in from over the board.
  useLayoutEffect(() => {
    if (round.last === null || calm || round.line) return;
    const node = grid.current?.children[round.last]?.firstChild;
    const cell = grid.current ? grid.current.offsetHeight / ROWS : 30;
    const way = fall({ high: (Math.floor(round.last / COLS) + 1.3) * cell, turn: (round.last % 7) * 3 - 8 });
    node?.animate(way.frames, { duration: way.ms, fill: "backwards" });
    if (live) later(way.hits[0], () => haptic("light"));
  }, [round]); // eslint-disable-line react-hooks/exhaustive-deps

  const now = useRef({});
  now.current = { answer, toRound, toCard, drop };
  useScript(
    async ({ wait }) => {
      const tap = async (x, y, act) => {
        setFinger({ x, y, down: false });
        await wait(640);
        setFinger({ x, y, down: true });
        act();
        await wait(260);
        setFinger({ x, y, down: false });
      };
      if (now.current.played) now.current.toCard();
      await wait(900);
      await tap(225, 288, () => now.current.answer("them"));
      setFinger({ x: 172, y: 420, down: false });
      await wait(3600);
      now.current.toRound();
      await wait(900);
      await tap(253, 240, () => now.current.drop(WIN));
      setFinger({ x: 172, y: 420, down: false });
      await wait(3600);
      now.current.toCard();
    },
    !live && awake,
    { pause: 400 },
  );

  const lead = score[0] - score[1];
  return (
    <div ref={root} className="in-p qa-cloth" data-scene={scene}>
      <div className="in-p__score" role="img" aria-label={`the score: you ${score[0]}, ${them.name} ${score[1]}`}>
        <span className="in-p__face"><Face who={me} /></span>
        <Number value={score[0]} />
        <span className="in-p__rope">
          <svg viewBox="0 0 120 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8C30 20 90 20 120 8" vectorEffect="non-scaling-stroke" /></svg>
          <i style={{ transform: `translateX(${lead * -9}px)` }}><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15 3.5 9A4.6 4.6 0 0 1 12 6.6 4.6 4.6 0 0 1 20.5 9c0 6-8.5 11.5-8.5 11.5Z" /></svg></i>
        </span>
        <Number value={score[1]} />
        <span className="in-p__face"><Face who={them} /></span>
      </div>

      <div className="in-p__cards" style={toned("ml")} inert={scene !== "card"}>
        <i className="in-p__under" /><i className="in-p__under" />
        <div key={n} className="in-p__card" data-dealt={n ? "" : undefined}>
          <div className="in-p__side" data-away={said || undefined} inert={said}>
            <div className="qa-face in-p__paper">
              <p className="qa-kick"><Painted id="qa-art-ml" box={ART_BOX} width={34} now><DeckArt set="ml" /></Painted></p>
              <p className="in-p__q"><small>who’s most likely to</small>{words}?</p>
              <div className="in-p__who" data-chosen={mine || undefined}>
                {["me", "them"].map((who) => (
                  <button key={who} type="button" data-who={who} aria-label={called(who)} onClick={() => answer(who)}>
                    <span className="in-p__pic"><Face who={two[who]} /></span>
                    <b>{called(who)}</b>
                    <span className="in-p__halves" aria-hidden="true">{mine === who && <Half whose="me" />}{both && theirs === who && <Half whose="them" />}</span>
                  </button>
                ))}
                <span className="in-p__seat" aria-hidden="true"><Half whose="me" on={!mine} /><Half whose="them" on={!both} /></span>
              </div>
            </div>
          </div>
          <div className="in-p__side in-p__side--said" data-away={!said || undefined} inert={!said}>
            <div className="qa-face in-p__paper">
              {said2 && (
                <div className="in-p__meant" data-same={said2.same || undefined}>
                  {(said2.same ? [mine] : [mine, theirs]).map((who, i) => <span key={i} className="in-p__pic"><Face who={two[who]} />{said2.same ? <span className="in-p__whole"><Half whose="me" /><Half whose="them" /></span> : <span className="in-p__whole"><Half whose={i ? "them" : "me"} /></span>}</span>)}
                </div>
              )}
              <p className="in-p__verdict">{said2 && verdict(said2, them.name)}</p>
              <button type="button" className="in-p__next" onClick={toRound}>and a game?</button>
            </div>
          </div>
        </div>
      </div>

      <div className="in-p__round" inert={scene !== "round"}>
        <span className="in-p__hover" data-gone={busy || round.line ? "" : undefined} aria-hidden="true"><Piece owner="a" /></span>
        <div className="in-p__board">
          <Back />
          <div ref={grid} className="in-p__grid">
            {round.board.map((owner, at) => <span key={at} className="four__cell">{owner && <span className="four__fall" data-win={round.line?.includes(at) || undefined} style={{ "--i": round.line?.indexOf(at) }}><Piece owner={owner} ring={Boolean(round.line?.includes(at))} /></span>}</span>)}
          </div>
          <Front />
          {round.line && !calm && <><Lit /><Lit odd /></>}
          <div className="in-p__columns">{Array.from({ length: COLS }, (_, col) => <button key={col} type="button" data-win={(col === WIN && !busy && !round.line) || undefined} aria-label={`drop a heart in column ${col + 1}`} onClick={() => drop(col)} />)}</div>
        </div>
        <p className="in-p__says" aria-live="polite">{round.line ? "four in a row. one more for you" : "your move. three hearts already"}</p>
        {round.line && live && <button type="button" className="in-p__next in-p__next--on" onClick={toCard}>another card</button>}
      </div>
      <Finger {...finger} on={!live} />
    </div>
  );
}
