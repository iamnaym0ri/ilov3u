import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { celebrate } from "../../../../../shared/effects.js";
import Solo, { EndCard, Hand, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, fly, hop, land, nope, spring, stillness, swell } from "../../_solo/motion.js";
import { usePageHidden, useSize, useTimers } from "../_shared/PastimeShell.jsx";
import { load, save } from "../_shared/storage.js";
import { Still, picture, usePiece } from "../../_solo/paint.jsx";
import { HEIGHT, WIDTH, buildRound, hitTest, sceneArt } from "./scenes.js";
import "./Game.css";

// Look twice: an album on the desk, two pictures, five things changed. A finger that stays holds a magnifying glass over the spot,
// and a second glass lies over the same spot on the other picture, so they can be compared; letting go is the guess. What's found
// gets a ring in red pencil on both. The next pair is a leaf that turns over. Nothing presses: how long it took is told at the end.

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

/** A loose ring round a find: white under it, so it shows on any colour. `fresh`: a pencil comes and draws it now. */
function Ring({ diff, fresh, host, scale }) {
  const r = diff.r + 7;
  const d = RING.replace(/-?\d*\.?\d+/g, (n) => (n * r).toFixed(1));
  const node = useRef(null);
  useLayoutEffect(() => {
    if (!fresh || stillness()) return;
    const [under, red] = node.current.children;
    const steps = Array.from({ length: 27 }, (_, i) => (i / 26) ** 1.5 * (1.6 - (0.6 * i) / 26)); // (off gently, round in one go)
    for (const path of [under, red]) path.animate(steps.map((t) => ({ strokeDashoffset: 100 * (1 - t) })), { duration: 430, fill: "backwards" });
    const pencil = document.createElement("i");
    pencil.className = "spot-pencil";
    pencil.innerHTML = '<svg viewBox="0 0 46 46" width="46" height="46"><path d="M1.500 44.500 6 32.500 34 4.500C35.500 3 37.500 3 39 4.500L41.500 7C43 8.500 43 10.500 41.500 12L13.500 40Z" fill="#dc2f51"/><path d="M1.500 44.500 6 32.500 13.500 40Z" fill="#f6d9b4"/><path d="M34 4.500C35.500 3 37.500 3 39 4.500L41.500 7C43 8.500 43 10.500 41.500 12L38 15.500 30.500 8Z" fill="#f7b9c6"/><path d="M1.500 44.500 6 32.500 34 4.500C35.500 3 37.500 3 39 4.500L41.500 7C43 8.500 43 10.500 41.500 12L13.500 40ZM6 32.500 13.500 40M30.500 8 38 15.500" fill="none" stroke="#6b1730" stroke-width="2.200" stroke-linejoin="round"/></svg>';
    host.current.append(pencil);
    const long = red.getTotalLength();
    const at = (t) => {
      const p = red.getPointAtLength(long * t);
      return `${((diff.x + p.x) * scale).toFixed(1)}px ${(((diff.ring ?? diff.y) + p.y) * scale - 45).toFixed(1)}px`;
    };
    const wobble = (i) => `${(Math.sin(i * 0.9) * 5).toFixed(1)}deg`;
    const [first, last] = [at(0), at(1)];
    const away = (p, x, y) => p.split(" ").map((n, i) => `${parseFloat(n) + (i ? y : x)}px`).join(" ");
    pencil.animate([{ translate: first, rotate: wobble(0), opacity: 1 }, ...steps.slice(1).map((t, i) => ({ translate: at(t), rotate: wobble(i + 1), opacity: 1 })), ...[0.3, 0.7, 1].map((t) => ({ translate: away(last, 26 * t, -34 * t), rotate: `${14 * t}deg`, opacity: 1 - t }))], { duration: 480, fill: "both" }).finished.finally(() => pencil.remove());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <g ref={node} className="spot-ring" transform={`translate(${diff.x} ${diff.ring ?? diff.y})`}>
      <path d={d} pathLength="100" />
      <path d={d} pathLength="100" />
    </g>
  );
}

const GLASS = 58, NEAR = 1.75; // the glass: half its width, and how much nearer it brings things

// A page of a round is painted once (hundreds of little lines), large enough for the glass to look at too. Until that's done the
// drawing itself stands there: the same picture, sooner.
const BOX = [0, 0, WIDTH, HEIGHT], LARGE = 1.35;
const pageOf = (round, side) => [`spot:${round.n}:${side}`, () => ({ svg: sceneArt(round, side) }), BOX];

/** One leaf of the album with its picture in paper corners. */
function Page({ round, side, size, found, fresh, misses = [], hintId, glass, turn, onDown, onMove, onUp, onCancel, still, children }) {
  const hinted = hintId && round.diffs.find((each) => each.id === hintId);
  const host = useRef(null);
  const [w, h] = size;
  const [key, art] = pageOf(round, side);
  const url = usePiece(key, art, BOX, w * LARGE, { soon: true })?.url;
  return (
    <div className="spot-page" data-side={side} data-turn={turn || undefined} aria-hidden={still || undefined}>
      <div
        ref={host}
        className="spot-pic"
        data-side={side}
        style={{ width: w, height: h }}
        {...(still ? {} : { onPointerDown: (event) => onDown(event, side), onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: onCancel, role: "img", "aria-label": `${side === "top" ? "the first" : "the second"} picture of ${round.title}` })}
      >
        {url ? <img src={url} alt="" draggable="false" /> : <Still id={key} box={BOX} width={w} className="spot-still">{art()}</Still>}
        <i className="spot-corner" />
        <i className="spot-corner" />
        <i className="spot-corner" />
        <i className="spot-corner" />
        <svg className="spot-marks" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
          {round.diffs.filter((diff) => found.includes(diff.id)).map((diff) => <Ring key={diff.id} diff={diff} fresh={fresh === diff.id} host={host} scale={w / WIDTH} />)}
          {hinted && <circle key={hintId} className="spot-hint" cx={hinted.x} cy={hinted.y} r={hinted.r + 20} />}
          {misses.filter((miss) => miss.side === side).map((miss) => <circle key={miss.key} className="spot-miss" cx={miss.x} cy={miss.y} r="17" />)}
        </svg>
        {children}
        {glass && (
          <span className="spot-glass" data-side={side} data-off={glass === "off" || undefined} aria-hidden="true">
            <i>
              <img src={url ?? undefined} alt="" style={{ width: w * NEAR, height: h * NEAR }} />
            </i>
            <svg viewBox="0 0 172 172" width="172" height="172">
              <path className="spot-glass__stick" d="M103 103 156 156" />
              <path className="spot-glass__stick" d="M103 103 156 156" />
              <path className="spot-glass__neck" d="M99 99 112 112" />
              <circle cx="58" cy="58" r="56" />
              <circle cx="58" cy="58" r="56" />
              <path className="spot-glass__shine" d="M22 50C25 36 34 26 46 22M54 19.500l3-.3" />
            </svg>
          </span>
        )}
      </div>
    </div>
  );
}

const TURN = 520; // a leaf turns over, ms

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
  const [glass, setGlass] = useState(null); // "on" while a finger looks, "off" while the glasses are put away
  const [fresh, setFresh] = useState(null);
  const [old, setOld] = useState(null); // the round whose leaf is just turning over
  const [showDone, setShowDone] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [taught, setTaught] = useState(() => Boolean(load("seen-help", {})[GAME]));
  const round = useMemo(() => buildRound(state.round), [state.round]);
  const done = state.found.length >= round.diffs.length;
  const [counted, setCounted] = useState(initial.found.length); // how many hearts have arrived at the top
  const [stamped, setStamped] = useState(done);
  useLayoutEffect(() => {
    if (stamped) land(stamp.current, { high: 90, lean: 16, hard: 0.8, hit: () => (feel("set"), spring(book.current, { y: 3 }, {}, { kind: "lively" })) });
  }, [stamped]);
  const away = usePageHidden();
  const stage = useRef(null);
  const press = useRef(null);
  const [book, friend, stamp] = [useRef(null), useRef(null), useRef(null)];
  const timers = useTimers();
  const { width, height } = useSize(stage);
  const small = height < 480;
  const SPINE = small ? 18 : 26, EDGE = small ? 7 : 13; // between the two leaves, and round each picture
  const picWidth = Math.floor(Math.min(width - 48, ((height - SPINE - EDGE * 2 - 22) / 2) * (WIDTH / HEIGHT), 560)) || 320;

  // The next two pages are painted while these are being looked at, so a leaf turns over at once.
  useEffect(() => {
    if (height < 100) return undefined;
    const id = setTimeout(() => ["top", "bottom"].forEach((side) => picture(...pageOf(buildRound(state.round + 1), side), picWidth * LARGE)), 1500);
    return () => clearTimeout(id);
  }, [state.round, picWidth, height]);
  // The album is laid on the desk; from then on only its leaves move.
  useLayoutEffect(() => void spring(book.current, { y: 60, rotate: -2.5, scale: 0.96, opacity: 0 }, {}, { kind: "soft" }), []);
  useEffect(() => save(GAME, state), [state]);
  useEffect(() => {
    if (!done) return setShowDone(false);
    const id = setTimeout(() => setShowDone(true), 1650);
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
  // Both glasses lie over the same spot: the one under the finger a little higher, so the finger isn't in the way.
  const look = () => {
    const p = press.current;
    if (!p) return;
    p.frame = 0;
    const scale = picWidth / WIDTH;
    book.current?.querySelectorAll(".spot-glass").forEach((node) => {
      const [x, y] = [p.at.x * scale, p.at.y * scale];
      node.style.left = `${x - GLASS}px`;
      node.style.top = `${y - GLASS - (node.dataset.side === p.side ? 74 : 0)}px`;
      node.querySelector("img").style.translate = `${GLASS - 2 - x * NEAR}px ${GLASS - 2 - y * NEAR}px`;
    });
  };
  useLayoutEffect(look, [glass]); // eslint-disable-line react-hooks/exhaustive-deps
  const lookNow = () => {
    if (press.current?.looking) return;
    press.current.looking = true;
    setGlass("on");
    feel("lift", 0, { quiet: true });
  };
  function onDown(event, side) {
    if (done || old != null || press.current || !event.isPrimary) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const p = { id: event.pointerId, side, x: event.clientX, y: event.clientY, far: false, at: spot(event), frame: 0 };
    p.wait = setTimeout(() => press.current === p && lookNow(), 150); // (a quick tap is only a guess)
    press.current = p;
  }
  function onMove(event) {
    const p = press.current;
    if (!p || p.id !== event.pointerId) return;
    const far = Math.hypot(event.clientX - p.x, event.clientY - p.y);
    if (far > 18) p.far = true;
    if (far > 7) lookNow();
    p.at = spot(event);
    p.frame ||= requestAnimationFrame(look);
  }
  const putAway = () => {
    clearTimeout(press.current?.wait);
    cancelAnimationFrame(press.current?.frame);
    if (press.current?.looking) {
      setGlass("off");
      timers.later(() => setGlass((now) => (now === "off" ? null : now)), 170);
    }
    press.current = null;
  };
  function onUp(event) {
    const p = press.current;
    if (!p || p.id !== event.pointerId) return;
    putAway();
    // Sliding about is looking, not guessing.
    if (!p.far) guess(spot(event), p.side);
  }
  useEffect(() => () => clearTimeout(press.current?.wait), []);

  function guess({ x, y }, side) {
    const hit = hitTest(round, state.found, x, y);
    if (hit) {
      const found = [...state.found, hit];
      setState((all) => ({ ...all, found }));
      setFresh(hit);
      if (hintId === hit) setHintId(null);
      if (!taught) {
        save("seen-help", { ...load("seen-help", {}), [GAME]: Date.now() });
        setTaught(true);
      }
      feel("right", found.length - 1);
      count(round.diffs.find((diff) => diff.id === hit), side, found.length - 1);
      const key = Date.now();
      setNote({ text: found.length === round.diffs.length ? "all five!" : FOUND_LINES[(found.length + state.round) % FOUND_LINES.length], key });
      timers.later(() => setNote((old) => (old?.key === key ? null : old)), 1500);
      if (found.length === round.diffs.length) finish();
    } else if (!round.diffs.some((diff) => state.found.includes(diff.id) && Math.hypot(diff.x - x, diff.y - y) < diff.r + 12)) {
      const miss = { x, y, side, key: Math.random() };
      setMisses((old) => [...old.slice(-3), miss]);
      timers.later(() => setMisses((old) => old.filter((each) => each !== miss)), 600);
      nope(book.current?.querySelector(`.spot-page[data-side="${side}"] .spot-pic`), { far: 4 });
      feel("nope");
    }
  }

  /** A heart from what was found up to its place in the row at the top. */
  function count(diff, side, n) {
    const pic = book.current?.querySelector(`.spot-page[data-side="${side}"] .spot-pic`);
    const place = stage.current?.closest(".solo")?.querySelectorAll(".spot-found i")[n];
    if (!pic || !place || stillness()) return setCounted(n + 1);
    const [a, b, scale] = [pic.getBoundingClientRect(), stage.current.getBoundingClientRect(), picWidth / WIDTH];
    // (Once the ring is round it.)
    timers.later(() => {
      const at = { x: a.left + diff.x * scale, y: a.top + diff.y * scale };
      const heart = document.createElement("i");
      heart.className = "spot-heart";
      heart.style.left = `${at.x - b.left - 13}px`;
      heart.style.top = `${at.y - b.top - 13}px`;
      stage.current.append(heart);
      fly(heart, at, place.getBoundingClientRect(), {
        arc: 40,
        ms: 440,
        scale: [1.1, 0.7],
        hit: () => {
          heart.remove();
          setCounted((now) => Math.max(now, n + 1));
          swell(place, { much: 0.45 });
        },
      });
    }, 330);
    burst(pic, diff.x * scale, diff.y * scale, { count: 5, kinds: ["spark"], far: (diff.r + 12) * scale, size: 12, delay: 300 });
    timers.later(() => hop(friend.current, { high: 9 }), 260);
  }

  function finish() {
    const completed = (state.completed ?? 0) + 1;
    setState((all) => ({ ...all, completed }));
    // The last ring is drawn, then the stamp comes down on the page.
    timers.later(() => {
      setStamped(true);
      feel("win", 4);
    }, 560);
    const rect = stage.current?.getBoundingClientRect();
    if (rect) timers.later(() => celebrate({ x: (rect.left + rect.width / 2) / window.innerWidth, y: (rect.top + rect.height / 2) / window.innerHeight }, 0.8), 700);
    // The server counts finished pictures itself (the first, the tenth earn stickers).
    onFinish?.({});
  }

  function hint() {
    const left = round.diffs.filter((diff) => !state.found.includes(diff.id));
    if (!left.length) return;
    const pick = left[Math.floor(Math.random() * left.length)];
    setHintId(pick.id);
    setState((all) => ({ ...all, hints: all.hints + 1 }));
    feel("tap");
    timers.later(() => setHintId((id) => (id === pick.id ? null : id)), 2800);
  }

  // The lower leaf turns over the back of the album: on its other side is the next picture, and under it the one that goes with it.
  function next() {
    setMisses([]);
    setHintId(null);
    setNote(null);
    setFresh(null);
    setStamped(false);
    setCounted(0);
    if (!stillness()) {
      const from = { round, found: state.found };
      setOld(from);
      timers.later(() => setOld((now) => (now === from ? null : now)), TURN);
    }
    feel("slide");
    setState((all) => ({ round: all.round + 1, found: [], seconds: 0, hints: 0, completed: all.completed }));
  }

  const left = round.diffs.length - state.found.length;
  const words = note?.text ?? (hintId ? "somewhere in there" : !state.found.length ? "five things are different" : left ? `${NUMBERS[left]} more` : "all five!");
  const first = !taught && !glass && round.diffs[0];
  const picHeight = Math.round((picWidth * HEIGHT) / WIDTH);
  const page = { round, size: [picWidth, picHeight], found: state.found, fresh, misses, hintId, glass, onDown, onMove, onUp, onCancel: putAway };
  return (
    <Solo game={GAME} ground="plain" bests={false} status={<Found of={round.diffs.length} count={counted} title={round.title} />} rules={RULES} onHelp={setHelpOpen}>
      <Desk />
      <div className="solo-col spot">
        <div className="spot-stage" ref={stage}>
          <div ref={book} className="spot-book" style={{ "--edge": `${EDGE}px`, "--spine": `${SPINE}px` }}>
            {old && <Page key={`top-${old.round.n}`} still round={old.round} side="top" size={[picWidth, picHeight]} found={old.found} />}
            <Page key={`top-${round.n}`} {...page} side="top" turn={old && "down"} />
            <Page key={`bottom-${round.n}`} {...page} side="bottom">
              {first && <Hand x={(first.x / WIDTH) * picWidth} y={(first.y / HEIGHT) * picHeight} />}
              {stamped && (
                <span ref={stamp} className="spot-stamp" aria-hidden="true">
                  <b>all five</b>
                </span>
              )}
            </Page>
            {old && <Page key={`leaf-${old.round.n}`} still round={old.round} side="bottom" size={[picWidth, picHeight]} found={old.found} turn="up" />}
            <span className="spot-back" aria-hidden="true" />
          </div>
        </div>
        <div className="solo-foot">
          <i ref={friend} className="spot-friend">
            <Little size={72} mood={note ? "happy" : "awake"} sit={!note} />
          </i>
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

/** The desk from above: honey-coloured boards. */
const Desk = () => (
  <svg className="spot-place" viewBox="0 0 414 896" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path className="spot-place__line" d="M96 0V896M224 0V896M330 0V896M96 318H224M224 610H330M-10 740H96M330 214H424" />
    <path className="spot-place__grain" d="M28 40C40 140 20 240 34 330M60 420C52 520 72 600 58 690M150 20C162 90 146 170 156 260M186 380C176 500 196 600 182 860M262 60C252 200 276 300 262 560M300 650C292 720 306 800 298 880M372 260C360 380 384 500 370 700" />
  </svg>
);
