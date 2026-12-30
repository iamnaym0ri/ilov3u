import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { haptic } from "../../../../../lib/native.js";
import Solo, { Choice, EndCard, Hand, Little, Quiet, Say, Tool } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, clear, hop, spring, stillness, sway } from "../../_solo/motion.js";
import { Roll, useShow } from "../../_solo/show.jsx";
import { usePageHidden, useSize } from "../_shared/PastimeShell.jsx";
import { load, save } from "../_shared/storage.js";
import { picture as paint } from "../../_solo/paint.jsx";
import { HEIGHT, WIDTH, scenePicture } from "../spot-difference/scenes.js";
import { SIZES, canSlide, isPuzzle, isSolved, newPuzzle, slide } from "./engine.js";
import { PeekButton, PieceBoard } from "./Pieces.jsx";
import "./Game.css";

// Us, in pieces: a picture in its frame on the hallway wall, and under it the sideboard. On it stands the little print it's put
// together from; its drawer holds the other pictures, the sizes and the two small tools.

const GAME = "slide-us";

// Our own drawn pictures. A photo of the two of you goes as a puzzle for your partner (phase 7b):
// "us, in pieces" in play together (shared/duo/us-in-pieces.js), sealed, caption and all.
const PICTURES = [0, 1, 2, 3].map((i) => {
  const picture = scenePicture(i, 11 + i * 7);
  return { id: picture.id, art: picture.art, caption: picture.title };
});
/** Their addresses, each once it's painted (so many fine lines are drawn once, not for every piece): the one that's needed first. */
function usePrints(first) {
  const [urls, setUrls] = useState({});
  useEffect(() => {
    let here = true;
    const mine = [...PICTURES].sort((a, b) => (b.id === first) - (a.id === first)).map((each) => {
      const one = paint(`slide:${each.id}`, () => ({ svg: each.art() }), [0, 0, WIDTH, HEIGHT], 390);
      one.users++;
      one.making.then(() => here && one.url && setUrls((old) => ({ ...old, [each.id]: one.url })));
      return one;
    });
    return () => {
      here = false;
      mine.forEach((one) => one.users--);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return urls;
}
const SIZE_WORDS = SIZES.map((n) => [n, `${n}×${n}`, { 3: "gentle", 4: "a while", 5: "an evening" }[n]]);

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
const moves = (n) => `${n} ${n === 1 ? "move" : "moves"}`;

function restore() {
  const saved = load(GAME) ?? {};
  const n = SIZES.includes(saved.n) ? saved.n : 3;
  const picture = PICTURES.find((each) => each.id === saved.pictureId) ?? PICTURES[0];
  const kept = isPuzzle(saved.puzzle) && saved.puzzle.n === n && saved.pictureId === picture.id ? saved.puzzle : null;
  return { pictureId: picture.id, n, puzzle: kept ?? newPuzzle(n), seconds: kept && Number.isInteger(saved.seconds) ? saved.seconds : 0, solved: saved.solved ?? 0, best: saved.best ?? {}, taught: saved.taught ?? Boolean(saved.solved) };
}

/** What there is to say about the pieces as they lie now. */
function said({ n, tiles, moves: made }, title) {
  const home = tiles.filter((tile, i) => tile === i && i < n * n - 1).length;
  if (home === n * n - 1) return "all in one piece";
  if (!made) return "slide the pieces home";
  if (home >= n * n - 4) return "nearly there";
  if (tiles.slice(0, n).every((tile, i) => tile === i)) return "the first row is home";
  return title;
}

const WELL = 186; // how far the drawer comes out, px

/** The wall: a quiet paper with sprigs, and the rail the frame hangs from. */
const Wall = () => (
  <svg className="slide-wall" aria-hidden="true">
    <defs>
      <pattern id="slide-paper" width="58" height="92" patternUnits="userSpaceOnUse">
        <path className="slide-wall__stripe" d="M0 0h29v92H0z" />
        <g className="slide-wall__sprig">
          <path d="M14.500 30v-13M14.500 25c-4 0-6-2-6.500-5 4-.500 6 1.500 6.500 5ZM14.500 21c4 0 6-2 6.500-5-4-.500-6 1.500-6.500 5ZM43.500 76v-13M43.500 71c-4 0-6-2-6.500-5 4-.500 6 1.500 6.500 5ZM43.500 67c4 0 6-2 6.500-5-4-.500-6 1.500-6.500 5Z" />
        </g>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#slide-paper)" />
  </svg>
);
const Cord = () => (
  <svg className="slide-cord" viewBox="0 0 200 52" preserveAspectRatio="none" aria-hidden="true">
    <path d="M18 52 100 5 182 52" vectorEffect="non-scaling-stroke" />
    <path d="M18 52 100 5 182 52" vectorEffect="non-scaling-stroke" />
  </svg>
);
const Hook = () => (
  <svg className="slide-hook" viewBox="0 0 30 40" aria-hidden="true">
    <path className="slide-hook__back" d="M10 2h10l3 6-3 16H10L7 8Z" />
    <path className="slide-hook__bow" d="M15 14v11c0 6 8 6 8 .5" />
    <circle cx="15" cy="9.500" r="2.400" />
  </svg>
);

export default function SlideUs({ onFinish }) {
  const navigate = useNavigate();
  const [state, setState] = useState(restore);
  const [peek, setPeek] = useState(false);
  const [numbers, setNumbers] = useState(false);
  const [finished, setFinished] = useState(false);
  const [help, setHelp] = useState(false);
  const [open, setOpen] = useState(false);
  const [away, setAway] = useState(false); // (left the app: the clock waits for the next touch)
  const hidden = usePageHidden();
  useEffect(() => void (hidden && setAway(true)), [hidden]);
  const [wall, frame, mine, print, stage] = [useRef(null), useRef(null), useRef(null), useRef(null), useRef(null)];
  const show = useShow();

  const { n, puzzle, seconds, taught } = state;
  const at = PICTURES.findIndex((each) => each.id === state.pictureId);
  const picture = PICTURES[at];
  const prints = usePrints(picture.id);
  const best = state.best[`${picture.id}:${n}`];
  const solved = isSolved(puzzle);
  const running = !solved && !peek && !help && !hidden && !away && puzzle.moves > 0;

  useEffect(() => save(GAME, state), [state]);
  // The clock runs from the first slide on, and only while somebody is playing.
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setState((old) => ({ ...old, seconds: old.seconds + 1 })), 1000);
    return () => clearInterval(id);
  }, [running]);

  // The drawer takes room: the sideboard comes up as far as it must, and the frame draws back from it.
  const size = useSize(stage);
  const shut = size.height < 620 ? 112 : 150;
  const rise = Math.max(0, WELL + 72 - shut);
  const room = Math.max(1, size.height - shut - 12 - 88);
  const back = open ? Math.max(0.5, (room - rise) / room) : 1;

  /** The next one: the frame is taken off its hook and another hung there; the same frame with a new cut stays. */
  function begin(id, count) {
    const other = id !== picture.id;
    const next = () => {
      setFinished(false);
      setState((old) => ({ ...old, pictureId: id, n: count, puzzle: newPuzzle(count), seconds: 0 }));
    };
    feel(other ? "gone" : "slide");
    if (!other || stillness()) return next();
    show(async () => {
      const high = frame.current.getBoundingClientRect().height / back + 70;
      await clear([frame.current], { to: { y: -high, rotate: -5, opacity: 1 }, ms: 240 });
      next();
      feel("set");
      await spring(frame.current, { y: -high, rotate: 4 }, {}, { kind: [210, 25] });
      sway(frame.current, 1.3);
    });
  }
  const choose = (id, count = n) => (id !== picture.id || count !== n) && begin(id, count);

  function go(index) {
    if (solved || !canSlide(puzzle, index)) return;
    setAway(false);
    if (open) setOpen(false);
    const next = slide(puzzle, index);
    if (!isSolved(next)) return setState((old) => ({ ...old, puzzle: next, taught: true }));
    const key = `${picture.id}:${n}`;
    setState((old) => {
      const kept = old.best[key];
      const record = !kept || next.moves < kept.moves ? { moves: next.moves, seconds: old.seconds } : kept;
      return { ...old, puzzle: next, taught: true, solved: old.solved + 1, best: { ...old.best, [key]: record } };
    });
    show(async (rest) => {
      await rest(620);
      feel("win", 0);
      sway(frame.current, 1.8);
      const [a, b] = [frame.current.getBoundingClientRect(), stage.current.getBoundingClientRect()];
      burst(stage.current, a.left - b.left + a.width / 2, a.top - b.top + a.height * 0.46, { count: 9, kinds: ["heart", "petal"], far: a.width * 0.5, size: 19 });
      hop(mine.current, { high: 20 });
      await rest(1050);
      setFinished(true);
    });
    // The server gives the stickers (the first picture, a first five by five) from the report.
    onFinish?.({ size: n });
  }
  // (Something in the tray came to a stop: the frame feels it.)
  const knock = useCallback((x, y) => {
    if (x) sway(frame.current, -0.55 * x, { beat: 420, beats: 2 });
    else spring(frame.current, { y: 2.500 * y }, {}, { kind: "lively" });
  }, []);

  const words = said(puzzle, picture.caption);
  const record = best && best.moves === puzzle.moves;
  return (
    <Solo
      game={GAME}
      ground="sky"
      bests={false}
      onHelp={setHelp}
      status={
        <>
          <span className="slide-count">
            <Roll value={puzzle.moves} /> <small>{puzzle.moves === 1 ? "move" : "moves"}</small>
          </span>
          <span className="slide-count">
            <b>{clock(seconds)}</b>
          </span>
          {best && (
            <span className="slide-count slide-count--best">
              <small>best</small> <b>{best.moves}</b>
            </span>
          )}
        </>
      }
      rules={
        <ul>
          <li>
            pull or tap a piece in line with the gap. the ones between go along.
          </li>
          <li>
            hold the little <b>print</b> to see the whole picture.
          </li>
          <li>
            the <b>drawer</b> has more pictures, other sizes and numbers for the pieces.
          </li>
        </ul>
      }
    >
      <Wall />
      <div ref={stage} className="slide" style={{ "--shut": `${shut}px`, "--rise": `${open ? -rise : 0}px`, "--back": back }}>
        <div className="slide-room" ref={wall}>
          <span className="slide-rail" aria-hidden="true" />
          <div className="slide-back">
            <Hook />
            <div className="slide-hang" ref={frame}>
              <Cord />
              <div className="slide-frame" data-solved={solved || undefined}>
                {prints[picture.id] && <PieceBoard src={prints[picture.id]} puzzle={puzzle} solved={solved} onSlide={solved ? undefined : go} onKnock={knock} numbers={numbers} peek={peek} peekFrom={print} opens="whole" label={`a sliding puzzle, ${n} by ${n}`}>
                  {!taught && !puzzle.moves && <Hand move="right" x={`${((n - 1.500) / n) * 100}%`} y={`${((n - 0.500) / n) * 100}%`} />}
                </PieceBoard>}
              </div>
            </div>
          </div>
        </div>
        <div className="slide-side">
          <div className="slide-top">
            <PeekButton src={prints[picture.id]} onPeek={setPeek} up={peek} from={print} />
            <Say at={words}>{words}</Say>
            <i ref={mine}>
              <Little who="them" size={78} mood={solved ? "happy" : "awake"} sit={!solved} flip />
            </i>
          </div>
          <div className="slide-body">
            <div className="slide-drawer" data-open={open || undefined}>
              <div className="slide-tray" inert={!open || undefined}>
                <div className="slide-pictures" role="radiogroup" aria-label="the pictures">
                  {PICTURES.map((each) => (
                    <button key={each.id} type="button" role="radio" aria-checked={each.id === picture.id} className="slide-thumb solo-touch" onClick={() => choose(each.id)} aria-label={each.caption || "a drawn picture"}>
                      <img src={prints[each.id]} alt="" draggable="false" />
                    </button>
                  ))}
                </div>
                <Choice label="how many pieces" value={n} options={SIZE_WORDS} onChange={(count) => choose(picture.id, count)} />
                <div className="slide-tools">
                  <Tool icon={<b className="slide-123">123</b>} aria-pressed={numbers} onClick={() => (setNumbers((on) => !on), feel("tap"))}>
                    numbers
                  </Tool>
                  <Tool icon="again" onClick={() => begin(picture.id, n)}>
                    mix again
                  </Tool>
                </div>
              </div>
              <button type="button" className="slide-front" aria-expanded={open} aria-label={open ? "close the drawer" : `the drawer: ${picture.caption}, ${n} by ${n}. pictures and sizes`} onClick={() => (feel(open ? "gone" : "slide"), setOpen(!open))}>
                <i aria-hidden="true" />
                <span aria-hidden="true">{open ? "close" : `pictures & sizes`}</span>
                <i aria-hidden="true" />
              </button>
            </div>
            <button type="button" className="slide-front slide-front--send" onClick={() => (haptic("light"), navigate("/world/play?duo=us-in-pieces"))}>
              <span>cut up a photo of us for them</span>
            </button>
          </div>
        </div>
      </div>
      <EndCard
        open={finished}
        title="all in one piece"
        line={`${n}×${n} in ${moves(puzzle.moves)} and ${clock(seconds)}${record ? ", your best yet" : best ? `. your best is ${best.moves}` : ""}`}
        again="next picture"
        onAgain={() => begin(PICTURES[(at + 1) % PICTURES.length].id, n)}
        more={
          <>
            <Quiet onClick={() => setFinished(false)}>look at it</Quiet>
            <Quiet icon="again" onClick={() => begin(picture.id, n)}>
              mix it again
            </Quiet>
          </>
        }
      />
    </Solo>
  );
}
