// The show "stickers": a drawing that's nearly done on the pad the emoji are really made on (chat/emoji/Pad.jsx, cut.js). One line more,
// cut it out, and it's a sticker with a white edge to drop into the chat; their answer comes back. Nothing of it is kept or sent.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { still } from "../../shared/edit/motion.js";
import Pad from "../chat/emoji/Pad.jsx";
import { boundsOf, drawSticker } from "../chat/emoji/cut.js";
import { PAGE, hasInk, paintInk } from "../chat/emoji/ink.js";
import { BUNNY, READY, SMILE } from "./doodles.js";
import { Face, Finger, useAwake, useScript, useTried } from "./stage.jsx";
import "./stickers.css";

const INKS = [["ink", "#3a1b2c"], ["red", "#db2f51"], ["pink", "#ff9db4"], ["butter", "#ffd157"], ["green", "#58b368"], ["blue", "#4f8fe0"]];
const SIDE = 156;
const SAYS = ["hahaha it’s us", "keeping this one", "ok my turn"];

/** Strokes as a sticker's picture, its white edge on. */
function cutOut(strokes, size = 264) {
  const bounds = boundsOf({ strokes });
  return bounds ? drawSticker({ strokes }, bounds, { size, edge: true }).toDataURL() : null;
}
let ready = null;
const readyOnes = () => (ready ??= READY.map(([name, strokes]) => ({ name, src: cutOut(strokes, 200) })));

/** The page while it draws by itself. */
function Doodle({ strokes }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const px = Math.round(SIDE * Math.min(window.devicePixelRatio || 1, 3)), node = ref.current;
    if (node.width !== px) node.width = node.height = px;
    const ctx = node.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, px, px);
    ctx.setTransform(px / PAGE, 0, 0, px / PAGE, 0, 0);
    paintInk(ctx, strokes);
  }, [strokes]);
  return <canvas ref={ref} className="in-t__ink" aria-hidden="true" />;
}

export default function Stickers({ them, live, onTried }) {
  const root = useRef(null), slot = useRef(null), pad = useRef(null), hand = useRef(null), cutButton = useRef(null);
  const awake = useAwake();
  const tried = useTried(onTried);
  const [tray] = useState(readyOnes);
  const [page, setPage] = useState(0); // a fresh page each time
  const [strokes, setStrokes] = useState(() => (still() && !live ? [...BUNNY, SMILE] : BUNNY));
  const [ink, setInk] = useState(INKS[1][1]);
  const [cut, setCut] = useState(null); // the sticker in hand
  const [mine, setMine] = useState(() => (still() ? { id: 0, src: tray[0].src, name: tray[0].name } : null));
  const [says, setSays] = useState(0);
  const [empty, setEmpty] = useState(0);
  const [finger, setFinger] = useState({ x: 250, y: 400, down: false });
  const count = useRef(0), timer = useRef(0), now = useRef(strokes);
  now.current = strokes;
  useEffect(() => () => clearTimeout(timer.current), []);

  const fresh = (first) => (setStrokes(first), setPage((n) => n + 1), setCut(null));
  const scissors = () => {
    const src = hasInk(now.current) ? cutOut(now.current) : null;
    if (!src) return setEmpty((n) => n + 1);
    if (live) haptic("success");
    return setCut({ src, name: "the one you drew" });
  };
  /** From where it's drawn now into the chat. */
  const drop = async (node, one) => {
    const from = node.getBoundingClientRect(), to = slot.current.getBoundingClientRect(), k = root.current.getBoundingClientRect().width / root.current.offsetWidth || 1;
    count.current += 1;
    const id = count.current, x = (from.left + from.width / 2 - to.left - to.width / 2) / k, y = (from.top + from.height / 2 - to.top - to.height / 2) / k;
    setMine({ id, ...one, from: still() ? null : { x, y, s: from.width / to.width } });
    setSays(0);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSays(id), still() ? 0 : 1100);
    if (!live) return;
    haptic("medium");
    tried();
  };
  const dropCut = () => (drop(hand.current, cut), fresh([]));

  // In hand: dragged with the finger, or tapped.
  const held = useRef(null);
  const down = (event) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    held.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, k: root.current.getBoundingClientRect().width / root.current.offsetWidth || 1 };
  };
  const move = (event) => {
    const at = held.current;
    if (!at || at.id !== event.pointerId) return;
    const dx = (event.clientX - at.x) / at.k, dy = (event.clientY - at.y) / at.k;
    if (!at.moved && Math.hypot(dx, dy) < 4) return;
    at.moved = true;
    at.dx = dx;
    at.dy = dy;
    hand.current.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${Math.max(-14, Math.min(14, dx / 9))}deg)`;
  };
  const up = (event) => {
    const at = held.current;
    if (!at || at.id !== event.pointerId) return;
    held.current = null;
    if (!at.moved) return;
    swallow.current = true;
    setTimeout(() => (swallow.current = false), 60);
    if (at.dy < -46 && event.type === "pointerup") return void dropCut();
    hand.current.animate([{ transform: hand.current.style.transform }, { transform: "none" }], { duration: 360, easing: "cubic-bezier(.34, 1.4, .64, 1)" });
    hand.current.style.transform = "";
  };
  const swallow = useRef(false);

  useScript(
    async ({ wait }) => {
      const spot = ([x, y]) => ({ x: 14 + (x / PAGE) * SIDE, y: 190 + (y / PAGE) * SIDE });
      fresh(BUNNY);
      setMine(null);
      setSays(0);
      await wait(500);
      const all = SMILE.points;
      setFinger({ ...spot(all[0]), down: false, ms: 600 });
      await wait(700);
      for (let i = 4; i < all.length; i += 3) {
        setFinger({ ...spot(all[i]), down: true, ms: 50 });
        setStrokes([...BUNNY, { ...SMILE, points: all.slice(0, i + 1) }]);
        await wait(52);
      }
      setStrokes([...BUNNY, SMILE]);
      setFinger({ ...spot(all.at(-1)), down: false, ms: 200 });
      await wait(380);
      setFinger({ x: 262, y: 318, down: false });
      await wait(620);
      setFinger({ x: 262, y: 318, down: true });
      scissors();
      await wait(260);
      setFinger({ x: 100, y: 272, down: false });
      await wait(900);
      setFinger({ x: 100, y: 272, down: true });
      await wait(160);
      setFinger({ x: 250, y: 400, down: false, ms: 700 });
      if (hand.current) drop(hand.current, { src: cutOut([...BUNNY, SMILE]), name: "a bunny" });
      fresh([]);
      await wait(3400);
    },
    !live && awake,
    { pause: 900 },
  );

  return (
    <div ref={root} className="in-t">
      <div className="in-t__chat">
        <span className="in-t__who" aria-hidden="true"><Face who={them} /></span>
        <p className="in-t__bubble">can you draw us?</p>
        <p key={says} className="in-t__bubble in-t__bubble--after" data-on={says || undefined} aria-live="polite">{says ? SAYS[says % SAYS.length] : ""}</p>
        <span ref={slot} className="in-t__slot">{mine && <Landed key={mine.id} {...mine} />}</span>
      </div>
      <div className="in-t__mat" aria-hidden="true">
        <svg viewBox="0 0 480 212" preserveAspectRatio="xMidYMin slice" focusable="false"><path d={MAT} /></svg>
      </div>
      <div key={`e${empty}`} className="in-t__pad" data-holds="" data-empty={empty || undefined} data-cut={cut ? "" : undefined}>
        {/* (The real pad is always there, under the one that draws by itself: the first stroke is theirs already.) */}
        <Pad key={page} ref={pad} side={SIDE} strokes={strokes} ink={ink} width={26} onChange={setStrokes} />
        {!live && <Doodle strokes={strokes} />}
      </div>
      {cut && (
        <button ref={hand} type="button" className="in-t__hand" data-holds="" aria-label={`drop ${cut.name} in the chat`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={() => !swallow.current && dropCut()}>
          <img src={cut.src} alt="" draggable={false} />
        </button>
      )}
      <div className="in-t__side">
        <p>{empty && !hasInk(strokes) ? "draw a line on it first ♡" : cut ? "pull it up into the chat" : strokes.length ? "give it a smile" : "a fresh page, for you"}</p>
        <div className="in-t__tray">
          {tray.map((one) => (
            <button key={one.name} type="button" aria-label={`drop ${one.name} in the chat`} onClick={(event) => drop(event.currentTarget, one)}><img src={one.src} alt="" draggable={false} /></button>
          ))}
        </div>
        {cut ? (
          <button type="button" className="in-t__cut" data-quiet="" onClick={() => fresh(BUNNY)}>draw again</button>
        ) : (
          <button ref={cutButton} type="button" className="in-t__cut" onClick={scissors}>
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="6" cy="7" r="2.700" /><circle cx="6" cy="17" r="2.700" /><path d="M8.400 8.400 20 17.500M8.400 15.600 20 6.500" /></svg>
            cut it out
          </button>
        )}
      </div>
      <div className="in-t__inks" role="group" aria-label="colour">
        {INKS.map(([name, colour]) => (
          <button key={name} type="button" aria-pressed={ink === colour} aria-label={name} style={{ "--c": colour }} onClick={() => (live && haptic("selection"), setInk(colour))}><i /></button>
        ))}
        <button type="button" aria-label="take the last line back" onClick={() => (pad.current?.undo(), live && haptic("light"))}>
          <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 5 4 9l4 4" /><path d="M4.500 9H14a5.500 5.500 0 0 1 0 11h-3" /></svg>
        </button>
      </div>
      <Finger {...finger} on={!live} />
    </div>
  );
}

/** What's in the chat: it comes from where it was let go, a little too big, and sits. */
function Landed({ src, name, from }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!from) return;
    const { x, y, s } = from;
    ref.current.animate([{ transform: `translate(${x}px, ${y}px) scale(${s})`, easing: "cubic-bezier(.3, .1, .3, 1)" }, { transform: "translate(0, -10px) scale(1.2) rotate(6deg)", offset: 0.55, easing: "cubic-bezier(.5, 0, .7, .4)" }, { transform: "scale(1.06, .9)", offset: 0.76, easing: "ease-out" }, { transform: "scale(.97, 1.03)", offset: 0.88 }, { transform: "none" }], { duration: 720 });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <img ref={ref} src={src} alt={`${name}, in the chat`} draggable={false} />;
}

// The cutting mat's own lines.
const MAT = Array.from({ length: 25 }, (_, i) => `M${i * 20} 0V212`).join("") + Array.from({ length: 11 }, (_, i) => `M0 ${i * 20 + 6}H480`).join("");
