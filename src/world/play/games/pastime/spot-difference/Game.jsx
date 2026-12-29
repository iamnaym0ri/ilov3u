import { useEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../../../../lib/native.js";
import { celebrate } from "../../../../../shared/effects.js";
import Solo, { EndCard, Hand, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { prefersLessMotion, usePageHidden, useSize, useTimers } from "../_shared/PastimeShell.jsx";
import { play } from "../_shared/sound.js";
import { load, save } from "../_shared/storage.js";
import { HEIGHT, WIDTH, buildRound, hitTest, sceneSvg, svgUrl } from "./scenes.js";
import "./Game.css";

// Look twice: two pictures, five things changed. A finger on one picture shows the same spot on the
// other, so they can be compared; letting go is the guess. What's found is ringed in red thread on both.
// Nothing presses: how long it took is only told at the end.

const GAME = "spot-difference";
const FOUND_LINES = ["there it is", "sharp eyes", "that’s one", "ooh, nice", "well spotted"];
const NUMBERS = ["none", "one", "two", "three", "four", "five"];

function restore() {
  const saved = load(GAME);
  if (saved && Number.isInteger(saved.round) && Array.isArray(saved.found)) return saved;
  return { round: 0, found: [], seconds: 0, hints: 0, completed: 0 };
}

const clock = (seconds) => (seconds < 60 ? `${seconds} seconds` : `${Math.floor(seconds / 60)} min ${seconds % 60 ? `${seconds % 60} s` : ""}`.trim());

const RING = "M-.92 -.22C-.8 -.9 .22 -1.2 .76 -.7C1.28 -.18 1.1 .88 .16 1.02C-.72 1.12 -1.2 .4 -.98 -.24C-.86 -.68 -.5 -.98 -.12 -1.06";

/** A loose ring around a find, drawn by hand: white under it, so it shows on any colour. */
function Ring({ diff }) {
  const r = diff.r + 7;
  const d = RING.replace(/-?\d*\.?\d+/g, (n) => (n * r).toFixed(1));
  return (
    <g className="spot-ring" transform={`translate(${diff.x} ${diff.y})`}>
      <path d={d} pathLength="100" />
      <path d={d} pathLength="100" />
    </g>
  );
}

function Picture({ round, side, found, misses, hintId, peek, onDown, onMove, onUp, onCancel, label, children }) {
  const url = useMemo(() => svgUrl(sceneSvg(round, side)), [round, side]);
  const hinted = hintId && round.diffs.find((each) => each.id === hintId);
  return (
    <div className="spot-pic" data-side={side} onPointerDown={(event) => onDown(event, side)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel} role="img" aria-label={label}>
      <img src={url} alt="" draggable="false" />
      <svg className="spot-marks" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
        {round.diffs.filter((diff) => found.includes(diff.id)).map((diff) => <Ring key={diff.id} diff={diff} />)}
        {hinted && <circle key={hintId} className="spot-hint" cx={hinted.x} cy={hinted.y} r={hinted.r + 20} />}
        {misses.filter((miss) => miss.side === side).map((miss) => <circle key={miss.key} className="spot-miss" cx={miss.x} cy={miss.y} r="17" />)}
        {peek && (
          <g className="spot-peek" data-other={peek.side !== side || undefined} transform={`translate(${peek.x} ${peek.y})`}>
            <circle r="24" />
            <circle r="24" />
          </g>
        )}
      </svg>
      {children}
    </div>
  );
}

const RULES = (
  <ul>
    <li>the two pictures look the same, but five little things are different.</li>
    <li>a colour, a size, something turned round, something gone. tap it on either picture.</li>
    <li>keep a finger down to see the same spot on the other one.</li>
  </ul>
);

export default function SpotDifference({ onFinish }) {
  const initial = useMemo(restore, []);
  const [state, setState] = useState(initial);
  const [misses, setMisses] = useState([]);
  const [hintId, setHintId] = useState(null);
  const [note, setNote] = useState(null);
  const [peek, setPeek] = useState(null);
  const [showDone, setShowDone] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [taught, setTaught] = useState(() => Boolean(load("seen-help", {})[GAME]));
  const round = useMemo(() => buildRound(state.round), [state.round]);
  const done = state.found.length >= round.diffs.length;
  const away = usePageHidden();
  const stage = useRef(null);
  const press = useRef(null);
  const timers = useTimers();
  const { width, height } = useSize(stage);
  const gap = 20;
  const picWidth = Math.floor(Math.min(width - 28, ((height - gap - 16) / 2) * (WIDTH / HEIGHT), 560)) || 320;

  useEffect(() => save(GAME, state), [state]);
  useEffect(() => {
    if (!done) return setShowDone(false);
    const id = setTimeout(() => setShowDone(true), 1300);
    return () => clearTimeout(id);
  }, [done]);

  // How long it takes is counted quietly, never while the app is away or a card is open.
  useEffect(() => {
    if (away || helpOpen || done) return undefined;
    const id = setInterval(() => setState((old) => ({ ...old, seconds: old.seconds + 1 })), 1000);
    return () => clearInterval(id);
  }, [away, helpOpen, done]);

  const spot = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: Math.max(0, Math.min(WIDTH, ((event.clientX - rect.left) / rect.width) * WIDTH)), y: Math.max(0, Math.min(HEIGHT, ((event.clientY - rect.top) / rect.height) * HEIGHT)) };
  };
  function onDown(event, side) {
    if (done || press.current) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    press.current = { id: event.pointerId, side, x: event.clientX, y: event.clientY, far: false };
    setPeek({ ...spot(event), side });
  }
  function onMove(event) {
    const p = press.current;
    if (!p || p.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - p.x, event.clientY - p.y) > 18) p.far = true;
    setPeek({ ...spot(event), side: p.side });
  }
  function onUp(event) {
    const p = press.current;
    if (!p || p.id !== event.pointerId) return;
    press.current = null;
    setPeek(null);
    // Sliding about is looking, not guessing.
    if (!p.far) guess(spot(event), p.side);
  }
  function onCancel() {
    press.current = null;
    setPeek(null);
  }

  function guess({ x, y }, side) {
    const hit = hitTest(round, state.found, x, y);
    if (hit) {
      const found = [...state.found, hit];
      setState((old) => ({ ...old, found }));
      if (hintId === hit) setHintId(null);
      if (!taught) {
        save("seen-help", { ...load("seen-help", {}), [GAME]: Date.now() });
        setTaught(true);
      }
      play("chime", found.length + 2);
      haptic("light");
      const key = Date.now();
      setNote({ text: found.length === round.diffs.length ? "all five!" : FOUND_LINES[(found.length + state.round) % FOUND_LINES.length], key });
      timers.later(() => setNote((old) => (old?.key === key ? null : old)), 1500);
      if (found.length === round.diffs.length) finish();
    } else if (!round.diffs.some((diff) => state.found.includes(diff.id) && Math.hypot(diff.x - x, diff.y - y) < diff.r + 12)) {
      const miss = { x, y, side, key: Math.random() };
      setMisses((old) => [...old.slice(-3), miss]);
      timers.later(() => setMisses((old) => old.filter((each) => each !== miss)), 600);
      if (!prefersLessMotion()) stage.current?.querySelector(`[data-frame="${side}"]`)?.animate?.([{ transform: "none" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "none" }], { duration: 220, easing: "ease-in-out" });
      play("nope");
    }
  }

  function finish() {
    const completed = (state.completed ?? 0) + 1;
    setState((old) => ({ ...old, completed }));
    play("win", 4);
    haptic("success");
    const rect = stage.current?.getBoundingClientRect();
    if (rect) celebrate({ x: (rect.left + rect.width / 2) / window.innerWidth, y: (rect.top + rect.height / 2) / window.innerHeight }, 0.8);
    // The server counts finished pictures itself (the first, the tenth earn stickers).
    onFinish?.({});
  }

  function hint() {
    const left = round.diffs.filter((diff) => !state.found.includes(diff.id));
    if (!left.length) return;
    const pick = left[Math.floor(Math.random() * left.length)];
    setHintId(pick.id);
    setState((old) => ({ ...old, hints: old.hints + 1 }));
    play("tap");
    timers.later(() => setHintId((id) => (id === pick.id ? null : id)), 2800);
  }

  function next() {
    setMisses([]);
    setHintId(null);
    setNote(null);
    setState((old) => ({ round: old.round + 1, found: [], seconds: 0, hints: 0, completed: old.completed }));
  }

  const left = round.diffs.length - state.found.length;
  const words = note?.text ?? (hintId ? "somewhere in there" : !state.found.length ? "five things are different" : left ? `${NUMBERS[left]} more` : "all five!");
  const first = !taught && !peek && round.diffs[0];
  const picHeight = Math.round((picWidth * HEIGHT) / WIDTH);
  return (
    <Solo game={GAME} ground="apricot" bests={false} status={<Found of={round.diffs.length} count={state.found.length} title={round.title} />} rules={RULES} onHelp={setHelpOpen}>
      <div className="solo-col spot">
        <div className="spot-stage" ref={stage}>
          <div className="spot-pics" style={{ width: picWidth, gap }} key={state.round}>
            {["top", "bottom"].map((side) => (
              <div key={side} className="spot-frame" data-frame={side} style={{ width: picWidth, height: picHeight }}>
                <Picture round={round} side={side} found={state.found} misses={misses} hintId={hintId} peek={peek} onDown={onDown} onMove={onMove} onUp={onUp} onCancel={onCancel} label={`${side === "top" ? "the first" : "the second"} picture of ${round.title}`}>
                  {side === "bottom" && first && <Hand x={(first.x / WIDTH) * picWidth} y={(first.y / HEIGHT) * picHeight} />}
                </Picture>
              </div>
            ))}
          </div>
        </div>
        <div className="solo-foot">
          <Little size={72} mood={note ? "happy" : "awake"} sit={!note} />
          <Say at={note?.key ?? words}>{words}</Say>
          <Quiet icon="hint" onClick={hint} disabled={done || Boolean(hintId)}>
            hint
          </Quiet>
        </div>
      </div>
      <EndCard
        open={showDone}
        title="all five"
        line={`${round.title}, in ${clock(state.seconds)}${state.hints ? ` and ${state.hints} ${state.hints === 1 ? "hint" : "hints"}` : ""}. ${state.completed} ${state.completed === 1 ? "picture" : "pictures"} so far.`}
        again="next picture"
        onAgain={next}
      />
    </Solo>
  );
}

const Found = ({ count, of, title }) => (
  <>
    {title}
    <span className="spot-found" role="img" aria-label={`${count} of ${of} found`}>
      {Array.from({ length: of }, (_, i) => (
        <i key={i} data-on={i < count || undefined} />
      ))}
    </span>
  </>
);
